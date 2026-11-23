const MAX_OPEN_TICKETS = 10;

const ok = () => ({ ok: true });
const fail = (code) => ({ ok: false, kind: 'conflict', code });

// ตรวจตามลำดับ และคืนเหตุผลของข้อแรกที่ไม่ผ่าน
function checkAssignment({ agent, ticket, openCount }) {
  if (!agent || agent.role !== 'agent') {
    return fail('not_an_agent');
  }
  if (ticket.status !== 'new' && ticket.status !== 'assigned') {
    return fail('ticket_not_assignable');
  }
  if (Number(ticket.priority.slice(1)) < 1 && agent.level !== 'senior') {
    return fail('senior_required');
  }
  if (openCount > MAX_OPEN_TICKETS) {
    return fail('workload_exceeded');
  }
  return ok();
}

module.exports = { MAX_OPEN_TICKETS, checkAssignment };
