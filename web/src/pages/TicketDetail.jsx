import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { CATEGORY_LABELS, URGENCY_LABELS, IMPACT_LABELS, STATUS_LABELS, SLA_LABELS, messageFor } from '../labels.js';
import { formatDateTime } from '../format.js';
import Field from '../components/Field.jsx';
import ErrorList from '../components/ErrorList.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';

export default function TicketDetail({ session }) {
  const { id } = useParams();
  const user = session.user;
  const isStaff = user.role === 'agent' || user.role === 'admin';

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [assigneeId, setAssigneeId] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [internal, setInternal] = useState(false);
  const [score, setScore] = useState('5');
  const [errors, setErrors] = useState([]);

  const load = useCallback(async () => {
    try {
      setTicket(await api(`/tickets/${id}`));
    } catch (err) {
      setErrors([err.status === 404 ? 'ไม่พบเรื่องที่ต้องการ' : messageFor(err)]);
    }
  }, [id]);

  useEffect(() => {
    load();
    if (isStaff) {
      api('/agents').then(setAgents).catch(() => setAgents([]));
    }
  }, [load, isStaff]);

  async function run(action) {
    setErrors([]);
    try {
      await action();
      await load();
    } catch (err) {
      setErrors([messageFor(err)]);
    }
  }

  const changeStatus = (status) => run(() => api(`/tickets/${id}/status`, { method: 'PATCH', body: { status } }));
  const assign = () => run(() => api(`/tickets/${id}/assign`, { method: 'PATCH', body: { assigneeId: Number(assigneeId) } }));
  const rate = () => run(() => api(`/tickets/${id}/rating`, { method: 'POST', body: { score: Number(score) } }));
  const addComment = (event) => {
    event.preventDefault();
    return run(async () => {
      await api(`/tickets/${id}/comments`, { method: 'POST', body: { body: commentBody, internal } });
      setCommentBody('');
      setInternal(false);
    });
  };

  if (!ticket) {
    return <ErrorList errors={errors} />;
  }

  const isOwner = ticket.requesterId === user.id;
  const canCloseOrCancel = isOwner || user.role === 'admin';
  const canReopen = isOwner || isStaff;
  const commentsOpen = ticket.status !== 'closed' && ticket.status !== 'cancelled';

  return (
    <section className="card">
      <h1>
        #{ticket.id} {ticket.title}
      </h1>
      <ErrorList errors={errors} />
      <dl className="details">
        <dt>ความสำคัญ</dt>
        <dd>
          <PriorityBadge priority={ticket.priority} />
        </dd>
        <dt>สถานะ</dt>
        <dd>{STATUS_LABELS[ticket.status]}</dd>
        <dt>SLA</dt>
        <dd>{SLA_LABELS[ticket.slaState]}</dd>
        <dt>ประเภท</dt>
        <dd>{CATEGORY_LABELS[ticket.category]}</dd>
        <dt>ความเร่งด่วน / ผลกระทบ</dt>
        <dd>
          {URGENCY_LABELS[ticket.urgency]} / {IMPACT_LABELS[ticket.impact]}
        </dd>
        <dt>ผู้แจ้ง</dt>
        <dd>{ticket.requesterName}</dd>
        <dt>ผู้รับผิดชอบ</dt>
        <dd>{ticket.assigneeName || '-'}</dd>
        <dt>แจ้งเมื่อ</dt>
        <dd>{formatDateTime(ticket.createdAt)}</dd>
        <dt>กำหนดเสร็จ</dt>
        <dd>{formatDateTime(ticket.dueAt)}</dd>
        {ticket.rating !== null && (
          <>
            <dt>คะแนนความพึงพอใจ</dt>
            <dd>{ticket.rating} / 5</dd>
          </>
        )}
      </dl>
      <p className="description">{ticket.description}</p>

      <div className="actions">
        {isStaff && (ticket.status === 'new' || ticket.status === 'assigned') && (
          <span className="inline">
            <label htmlFor="assignee">มอบหมายให้</label>
            <select id="assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">เลือกเจ้าหน้าที่</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.level}, งานค้าง {a.openCount})
                </option>
              ))}
            </select>
            <button type="button" disabled={!assigneeId} onClick={assign}>
              มอบหมาย
            </button>
          </span>
        )}
        {isStaff && ticket.status === 'assigned' && (
          <button type="button" onClick={() => changeStatus('in_progress')}>
            เริ่มดำเนินการ
          </button>
        )}
        {isStaff && (ticket.status === 'assigned' || ticket.status === 'in_progress') && (
          <button type="button" onClick={() => changeStatus('on_hold')}>
            พักไว้
          </button>
        )}
        {isStaff && ticket.status === 'on_hold' && (
          <button type="button" onClick={() => changeStatus('in_progress')}>
            ดำเนินการต่อ
          </button>
        )}
        {isStaff && ticket.status === 'in_progress' && (
          <button type="button" onClick={() => changeStatus('resolved')}>
            แก้ไขแล้ว
          </button>
        )}
        {canCloseOrCancel && ticket.status === 'new' && (
          <button type="button" onClick={() => changeStatus('cancelled')}>
            ยกเลิกเรื่อง
          </button>
        )}
        {canCloseOrCancel && ticket.status === 'resolved' && (
          <button type="button" onClick={() => changeStatus('closed')}>
            ปิดเรื่อง
          </button>
        )}
        {canReopen && ticket.status === 'resolved' && (
          <button type="button" onClick={() => changeStatus('in_progress')}>
            เปิดเรื่องอีกครั้ง
          </button>
        )}
        {isOwner && ticket.status === 'closed' && ticket.rating === null && (
          <span className="inline">
            <label htmlFor="score">ให้คะแนน</label>
            <select id="score" value={score} onChange={(e) => setScore(e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <button type="button" onClick={rate}>
              ส่งคะแนน
            </button>
          </span>
        )}
      </div>

      <h2>ความคิดเห็น</h2>
      <ul className="comments">
        {ticket.comments.length === 0 && <li>ยังไม่มีความคิดเห็น</li>}
        {ticket.comments.map((c) => (
          <li key={c.id} className={c.internal ? 'internal' : ''}>
            <strong>{c.authorName}</strong> <small>{formatDateTime(c.createdAt)}</small>
            {c.internal && <em> (บันทึกภายใน)</em>}
            <p>{c.body}</p>
          </li>
        ))}
      </ul>
      {commentsOpen && (
        <form onSubmit={addComment} noValidate>
          <Field id="comment" label="เพิ่มความคิดเห็น">
            <textarea id="comment" rows={3} value={commentBody} onChange={(e) => setCommentBody(e.target.value)} />
          </Field>
          {isStaff && (
            <label className="inline">
              <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
              บันทึกภายใน (เห็นเฉพาะเจ้าหน้าที่)
            </label>
          )}
          <button type="submit">ส่งความคิดเห็น</button>
        </form>
      )}
    </section>
  );
}
