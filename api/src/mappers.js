const { slaState } = require('./domain/sla');

function ticketFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    urgency: row.urgency,
    impact: row.impact,
    priority: row.priority,
    status: row.status,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_name,
    createdAt: row.created_at,
    dueAt: row.due_at,
    resolvedAt: row.resolved_at,
    reopenCount: row.reopen_count,
    escalated: Boolean(row.escalated),
    rating: row.rating,
    commentCount: row.comment_count,
  };
}

function toTicketResponse(ticket, now) {
  return { ...ticket, slaState: slaState(ticket, now) };
}

function commentFromRow(row) {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    body: row.body,
    internal: Boolean(row.internal),
    createdAt: row.created_at,
  };
}

module.exports = { ticketFromRow, toTicketResponse, commentFromRow };
