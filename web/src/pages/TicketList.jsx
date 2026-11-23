import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { STATUS_LABELS, SLA_LABELS, messageFor } from '../labels.js';
import { formatDateTime } from '../format.js';
import PriorityBadge from '../components/PriorityBadge.jsx';
import ErrorList from '../components/ErrorList.jsx';

const PAGE_SIZE = 20;

export default function TicketList() {
  const [filters, setFilters] = useState({ status: '', priority: '', q: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams({ page, pageSize: PAGE_SIZE });
    for (const [key, value] of Object.entries(filters)) {
      if (value) {
        params.set(key, value);
      }
    }
    let cancelled = false;
    api(`/tickets?${params}`)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setErrors([]);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrors([messageFor(err)]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filters, page]);

  const changeFilter = (name) => (event) => {
    setFilters({ ...filters, [name]: event.target.value });
    setPage(1);
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <section>
      <div className="toolbar">
        <h1>รายการแจ้งเรื่อง</h1>
        <Link className="button" to="/tickets/new">
          แจ้งเรื่องใหม่
        </Link>
      </div>
      <div className="filters">
        <label>
          สถานะ
          <select value={filters.status} onChange={changeFilter('status')}>
            <option value="">ทั้งหมด</option>
            {Object.entries(STATUS_LABELS).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label>
          ความสำคัญ
          <select value={filters.priority} onChange={changeFilter('priority')}>
            <option value="">ทั้งหมด</option>
            {['P1', 'P2', 'P3', 'P4'].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label>
          ค้นหาหัวข้อ
          <input value={filters.q} onChange={changeFilter('q')} />
        </label>
      </div>
      <ErrorList errors={errors} />
      {data && (
        <>
          <p>ทั้งหมด {data.total} รายการ</p>
          <table>
            <thead>
              <tr>
                <th>รหัส</th>
                <th>หัวข้อ</th>
                <th>ความสำคัญ</th>
                <th>สถานะ</th>
                <th>SLA</th>
                <th>กำหนดเสร็จ</th>
                <th>ผู้รับผิดชอบ</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((ticket) => (
                <tr key={ticket.id}>
                  <td>#{ticket.id}</td>
                  <td>
                    <Link to={`/tickets/${ticket.id}`}>{ticket.title}</Link>
                  </td>
                  <td>
                    <PriorityBadge priority={ticket.priority} />
                  </td>
                  <td>{STATUS_LABELS[ticket.status]}</td>
                  <td className={`sla-${ticket.slaState.replace('/', '')}`}>{SLA_LABELS[ticket.slaState]}</td>
                  <td>{formatDateTime(ticket.dueAt)}</td>
                  <td>{ticket.assigneeName || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              ก่อนหน้า
            </button>
            <span>
              หน้า {page} จาก {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              ถัดไป
            </button>
          </div>
        </>
      )}
    </section>
  );
}
