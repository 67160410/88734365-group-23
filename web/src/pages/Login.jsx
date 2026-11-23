import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, saveSession } from '../api.js';
import { messageFor } from '../labels.js';
import Field from '../components/Field.jsx';
import ErrorList from '../components/ErrorList.jsx';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: { email, password } });
      saveSession(data);
      onLogin(data);
      navigate('/tickets');
    } catch (err) {
      setErrors([err.status === 400 ? 'กรุณากรอกอีเมลและรหัสผ่าน' : messageFor(err)]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card narrow" onSubmit={handleSubmit} noValidate>
      <h1>เข้าสู่ระบบ</h1>
      <ErrorList errors={errors} />
      <Field id="email" label="อีเมล">
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field id="password" label="รหัสผ่าน">
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <button type="submit" disabled={submitting}>
        เข้าสู่ระบบ
      </button>
    </form>
  );
}
