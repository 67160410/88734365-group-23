const { HOUR_MS } = require('./sla');

const MAX_REOPEN = 2;
const REOPEN_WINDOW_HOURS = 72;

const STATUSES = ['new', 'assigned', 'in_progress', 'on_hold', 'resolved', 'closed', 'cancelled'];

const FLOW = {
  new: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'on_hold'],
  in_progress: ['on_hold', 'resolved'],
  on_hold: ['in_progress', 'resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
  cancelled: [],
};

const ok = () => ({ ok: true });
const fail = (kind, code) => ({ ok: false, kind, code });

function isStaff(role) {
  return role === 'agent' || role === 'admin';
}

function checkTransition({ from, to, role, isOwner, resolvedAt, reopenCount, now }) {
  if (!STATUSES.includes(to)) {
    return fail('invalid', 'invalid_status');
  }
  if (!FLOW[from].includes(to)) {
    return fail('conflict', 'invalid_transition');
  }

  if (to === 'cancelled' || to === 'closed') {
    return isOwner || role === 'admin' ? ok() : fail('forbidden', 'not_allowed');
  }

  const isReopen = from === 'resolved' && to === 'in_progress';
  if (isReopen) {
    if (!isOwner && !isStaff(role)) {
      return fail('forbidden', 'not_allowed');
    }
    const hoursSinceResolved = (now.getTime() - resolvedAt.getTime()) / HOUR_MS;
    if (hoursSinceResolved >= REOPEN_WINDOW_HOURS) {
      return fail('conflict', 'reopen_window_expired');
    }
    if (reopenCount > MAX_REOPEN) {
      return fail('conflict', 'reopen_limit_reached');
    }
    return ok();
  }

  return isStaff(role) ? ok() : fail('forbidden', 'not_allowed');
}

module.exports = { MAX_REOPEN, REOPEN_WINDOW_HOURS, STATUSES, FLOW, checkTransition };
