const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../auth');
const { AppError, ValidationError } = require('../domain/errors');
const { computePriority } = require('../domain/priority');
const { computeDueAt } = require('../domain/sla');
const { STATUSES, checkTransition } = require('../domain/transitions');
const { checkAssignment } = require('../domain/assignment');
const {
  validateTicketInput,
  validateComment,
  validateRating,
  parsePaging,
} = require('../domain/validation');
const { ticketFromRow, toTicketResponse, commentFromRow } = require('../mappers');

const router = express.Router();
router.use(authenticate);

const PRIORITIES = ['P1', 'P2', 'P3', 'P4'];
const MAX_COMMENTS_PER_TICKET = 200;
const HTTP_STATUS_BY_KIND = { invalid: 400, forbidden: 403, conflict: 409 };

const SELECT_TICKET = `
  SELECT t.*, ru.name AS requester_name, au.name AS assignee_name
  FROM tickets t
  JOIN users ru ON ru.id = t.requester_id
  LEFT JOIN users au ON au.id = t.assignee_id`;

function isStaff(user) {
  return user.role === 'agent' || user.role === 'admin';
}

function throwIfFailed(result) {
  if (!result.ok) {
    throw new AppError(HTTP_STATUS_BY_KIND[result.kind], result.code);
  }
}

async function requireTicket(idParam) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(404, 'not_found');
  }
  const rows = await db.query(`${SELECT_TICKET} WHERE t.id = ?`, [id]);
  if (rows.length === 0) {
    throw new AppError(404, 'not_found');
  }
  return ticketFromRow(rows[0]);
}

function assertCanView(user, ticket) {
  if (user.role === 'requester' && ticket.requesterId !== user.id) {
    throw new AppError(403, 'forbidden');
  }
}

router.post('/', async (req, res) => {
  const errors = validateTicketInput(req.body);
  if (errors.length > 0) {
    throw new ValidationError('validation_failed', errors);
  }
  const { title, description, category, urgency, impact } = req.body;
  const now = req.app.locals.clock();
  const priority = computePriority({ urgency, impact, category });
  const dueAt = computeDueAt(priority, now);

  const result = await db.query(
    `INSERT INTO tickets
       (title, description, category, urgency, impact, priority, status, requester_id, created_at, due_at)
     VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
    [title.trim(), description.trim(), category, urgency, impact, priority, req.user.id, now, dueAt],
  );
  const ticket = await requireTicket(result.insertId);
  res.json(toTicketResponse(ticket, now));
});

router.get('/', async (req, res) => {
  const { page, pageSize, errors } = parsePaging(req.query);
  const { status, priority, q } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) {
    errors.push({ field: 'status', code: 'invalid_value' });
  }
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    errors.push({ field: 'priority', code: 'invalid_value' });
  }
  if (errors.length > 0) {
    throw new ValidationError('validation_failed', errors);
  }

  const where = [];
  const params = [];
  if (req.user.role === 'requester') {
    where.push('t.requester_id = ?');
    params.push(req.user.id);
  }
  if (status) {
    where.push('t.status = ?');
    params.push(status);
  }
  if (priority) {
    where.push('t.priority = ?');
    params.push(priority);
  }
  if (q) {
    where.push('t.title LIKE ?');
    params.push(`%${String(q).replace(/[\\%_]/g, '\\$&')}%`);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const [{ total }] = await db.query(`SELECT COUNT(*) AS total FROM tickets t ${whereSql}`, params);
  const includeInternal = isStaff(req.user) ? 1 : 0;
  const rows = await db.query(
    `SELECT t.*, ru.name AS requester_name, au.name AS assignee_name,
            (SELECT COUNT(*) FROM comments c
              WHERE c.ticket_id = t.id AND (c.internal = 0 OR ? = 1)) AS comment_count
     FROM tickets t
     JOIN users ru ON ru.id = t.requester_id
     LEFT JOIN users au ON au.id = t.assignee_id
     ${whereSql}
     ORDER BY t.created_at DESC, t.id DESC
     LIMIT ? OFFSET ?`,
    [includeInternal, ...params, pageSize, (page - 1) * pageSize],
  );

  const now = req.app.locals.clock();
  res.json({
    items: rows.map((row) => toTicketResponse(ticketFromRow(row), now)),
    total: Number(total),
    page,
    pageSize,
  });
});

router.get('/:id', async (req, res) => {
  const ticket = await requireTicket(req.params.id);

  const includeInternal = 1;
  const comments = await db.query(
    `SELECT c.*, u.name AS author_name, u.role AS author_role
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.ticket_id = ? AND (c.internal = 0 OR ? = 1)
     ORDER BY c.created_at, c.id`,
    [ticket.id, includeInternal],
  );
  const now = req.app.locals.clock();
  res.json({ ...toTicketResponse(ticket, now), comments: comments.map(commentFromRow) });
});

router.patch('/:id/assign', requireRole('agent', 'admin'), async (req, res) => {
  const assigneeId = Number((req.body || {}).assigneeId);
  if (!Number.isInteger(assigneeId) || assigneeId < 1) {
    throw new ValidationError('validation_failed', [{ field: 'assigneeId', code: 'invalid_value' }]);
  }
  const ticket = await requireTicket(req.params.id);
  const agents = await db.query('SELECT id, role, level, active FROM users WHERE id = ?', [assigneeId]);
  if (agents.length === 0) {
    throw new AppError(404, 'assignee_not_found');
  }
  const agent = { ...agents[0], active: Boolean(agents[0].active) };
  const [{ openCount }] = await db.query(
    `SELECT COUNT(*) AS openCount FROM tickets
     WHERE assignee_id = ? AND status IN ('assigned', 'in_progress', 'on_hold') AND id <> ?`,
    [assigneeId, ticket.id],
  );

  throwIfFailed(checkAssignment({ agent, ticket, openCount: Number(openCount) }));

  await db.query("UPDATE tickets SET assignee_id = ?, status = 'assigned' WHERE id = ?", [
    assigneeId,
    ticket.id,
  ]);
  const updated = await requireTicket(ticket.id);
  res.json(toTicketResponse(updated, req.app.locals.clock()));
});

router.patch('/:id/status', async (req, res) => {
  const to = (req.body || {}).status;
  if (typeof to !== 'string') {
    throw new ValidationError('validation_failed', [{ field: 'status', code: 'required' }]);
  }
  const ticket = await requireTicket(req.params.id);
  assertCanView(req.user, ticket);
  if (to === 'assigned') {
    throw new AppError(400, 'use_assign_endpoint');
  }

  const now = req.app.locals.clock();
  throwIfFailed(
    checkTransition({
      from: ticket.status,
      to,
      role: req.user.role,
      isOwner: ticket.requesterId === req.user.id,
      resolvedAt: ticket.resolvedAt,
      reopenCount: ticket.reopenCount,
      now,
    }),
  );

  const changes = { status: to };
  if (to === 'resolved') {
    changes.resolved_at = now;
  }
  if (ticket.status === 'resolved' && to === 'in_progress') {
    changes.resolved_at = null;
    changes.reopen_count = ticket.reopenCount + 1;
  }
  await db.query('UPDATE tickets SET ? WHERE id = ?', [changes, ticket.id]);

  const updated = await requireTicket(ticket.id);
  res.json(toTicketResponse(updated, now));
});

router.post('/:id/comments', async (req, res) => {
  const errors = validateComment(req.body);
  if (errors.length > 0) {
    throw new ValidationError('validation_failed', errors);
  }
  const ticket = await requireTicket(req.params.id);
  assertCanView(req.user, ticket);

  const internal = Boolean(req.body.internal);
  if (internal && !isStaff(req.user)) {
    throw new AppError(403, 'forbidden');
  }
  if (ticket.status === 'closed' || ticket.status === 'cancelled') {
    throw new AppError(409, 'ticket_closed');
  }

  const now = req.app.locals.clock();
  const result = await db.query(
    'INSERT INTO comments (ticket_id, author_id, body, internal, created_at) VALUES (?, ?, ?, ?, ?)',
    [ticket.id, req.user.id, req.body.body.trim(), internal ? 1 : 0, now],
  );
  res.status(201).json({ id: result.insertId });
});

router.post('/:id/rating', async (req, res) => {
  const score = (req.body || {}).score;
  const errors = validateRating(score);
  if (errors.length > 0) {
    throw new ValidationError('validation_failed', errors);
  }
  const ticket = await requireTicket(req.params.id);
  if (ticket.requesterId !== req.user.id) {
    throw new AppError(403, 'forbidden');
  }
  if (ticket.status !== 'closed') {
    throw new AppError(409, 'rating_not_allowed');
  }
  if (ticket.rating != null) {
    throw new AppError(409, 'already_rated');
  }
  await db.query('UPDATE tickets SET rating = ? WHERE id = ?', [score, ticket.id]);
  res.json({ id: ticket.id, rating: score });
});

module.exports = router;
