const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../auth');
const { OPEN_STATUSES, shouldEscalate } = require('../domain/sla');
const { STATUSES } = require('../domain/transitions');

const router = express.Router();
router.use(authenticate);

function round2(value) {
  return value === null || value === undefined ? null : Math.round(Number(value) * 100) / 100;
}

router.get('/agents', requireRole('agent', 'admin'), async (_req, res) => {
  const rows = await db.query(
    `SELECT u.id, u.name, u.level, u.active,
            (SELECT COUNT(*) FROM tickets t
              WHERE t.assignee_id = u.id AND t.status IN ('assigned', 'in_progress', 'on_hold')) AS open_count
     FROM users u WHERE u.role = 'agent' ORDER BY u.name`,
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      level: r.level,
      active: Boolean(r.active),
      openCount: Number(r.open_count),
    })),
  );
});

router.post('/admin/escalate', requireRole('admin'), async (req, res) => {
  const now = req.app.locals.clock();
  const rows = await db.query('SELECT id, status, priority, due_at, escalated FROM tickets WHERE status IN (?) AND escalated = 0', [
    OPEN_STATUSES,
  ]);
  const ids = rows
    .filter((row) =>
      shouldEscalate(
        { status: row.status, priority: row.priority, dueAt: row.due_at, escalated: Boolean(row.escalated) },
        now,
      ),
    )
    .map((row) => row.id);

  if (ids.length > 0) {
    try {
      await db.query('UPDATE tickets SET escalated = 1 WHERE id IN (?)', [ids]);
    } catch (err) {}
  }
  res.json({ escalated: ids.length, ticketIds: ids });
});

router.get('/stats/summary', requireRole('agent', 'admin'), async (req, res) => {
  const now = req.app.locals.clock();

  const statusRows = await db.query('SELECT status, COUNT(*) AS n FROM tickets GROUP BY status');
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  let total = 0;
  for (const row of statusRows) {
    byStatus[row.status] = Number(row.n);
    total += Number(row.n);
  }

  const [{ n: overdue }] = await db.query(
    'SELECT COUNT(*) AS n FROM tickets WHERE status IN (?) AND due_at < ?',
    [OPEN_STATUSES, now],
  );
  const [resolution] = await db.query(
    `SELECT AVG(TIMESTAMPDIFF(SECOND, created_at, resolved_at)) / 3600 AS hours
     FROM tickets WHERE resolved_at IS NOT NULL`,
  );
  const ticketRows = await db.query('SELECT id, created_at FROM tickets');
  let firstResponseTotal = 0;
  let firstResponseCount = 0;
  for (const ticketRow of ticketRows) {
    const [reply] = await db.query(
      `SELECT MIN(c.created_at) AS first_at
       FROM comments c JOIN users u ON u.id = c.author_id
       WHERE c.ticket_id = ? AND u.role IN ('agent', 'admin') AND c.internal = 0`,
      [ticketRow.id],
    );
    if (reply.first_at) {
      firstResponseTotal += (reply.first_at - ticketRow.created_at) / 3600000;
      firstResponseCount += 1;
    }
  }
  const firstResponse = { hours: firstResponseCount > 0 ? firstResponseTotal / firstResponseCount : null };

  res.json({
    total,
    byStatus,
    overdue: Number(overdue),
    avgResolutionHours: round2(resolution.hours),
    avgFirstResponseHours: round2(firstResponse.hours),
  });
});

module.exports = router;
