import { useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { loadSession, saveSession } from './api.js';
import Login from './pages/Login.jsx';
import TicketList from './pages/TicketList.jsx';
import NewTicket from './pages/NewTicket.jsx';
import TicketDetail from './pages/TicketDetail.jsx';

const ROLE_LABELS = { requester: 'ผู้แจ้ง', agent: 'เจ้าหน้าที่', admin: 'ผู้ดูแลระบบ' };

export default function App() {
  const [session, setSession] = useState(loadSession());
  const navigate = useNavigate();

  function logout() {
    saveSession(null);
    setSession(null);
    navigate('/login');
  }

  if (!session) {
    return (
      <main>
        <Routes>
          <Route path="/login" element={<Login onLogin={setSession} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    );
  }

  return (
    <>
      <header className="topbar">
        <Link to="/tickets">Helpdesk คณะวิทยาการสารสนเทศ</Link>
        <span>
          {session.user.name} ({ROLE_LABELS[session.user.role]})
          <button type="button" onClick={logout}>
            ออกจากระบบ
          </button>
        </span>
      </header>
      <main>
        <Routes>
          <Route path="/tickets" element={<TicketList />} />
          <Route path="/tickets/new" element={<NewTicket />} />
          <Route path="/tickets/:id" element={<TicketDetail session={session} />} />
          <Route path="*" element={<Navigate to="/tickets" replace />} />
        </Routes>
      </main>
    </>
  );
}
