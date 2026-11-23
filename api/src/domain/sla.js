const HOUR_MS = 60 * 60 * 1000;

const SLA_HOURS = { P1: 4, P2: 8, P3: 24, P4: 72 };

const OPEN_STATUSES = ['new', 'assigned', 'in_progress', 'on_hold'];

function isOpen(status) {
  return OPEN_STATUSES.includes(status);
}

function computeDueAt(priority, createdAt) {
  return new Date(createdAt.getTime() + SLA_HOURS[priority] * HOUR_MS);
}

function slaState(ticket, now) {
  if (ticket.status === 'cancelled') {
    return 'n/a';
  }
  if (!isOpen(ticket.status)) {
    return ticket.resolvedAt <= ticket.dueAt ? 'met' : 'breached';
  }
  return now >= ticket.dueAt ? 'overdue' : 'ok';
}

function shouldEscalate(ticket, now) {
  return (
    isOpen(ticket.status) &&
    now > ticket.dueAt &&
    ticket.priority !== 'P4' &&
    !ticket.escalated
  );
}

module.exports = { HOUR_MS, SLA_HOURS, OPEN_STATUSES, isOpen, computeDueAt, slaState, shouldEscalate };
