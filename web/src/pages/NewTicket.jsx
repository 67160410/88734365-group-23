import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { CATEGORY_LABELS, URGENCY_LABELS, IMPACT_LABELS, FIELD_LABELS, messageFor } from '../labels.js';
import Field from '../components/Field.jsx';
import ErrorList from '../components/ErrorList.jsx';

function Options({ labels }) {
  return Object.entries(labels).map(([value, text]) => (
    <option key={value} value={value}>
      {text}
    </option>
  ));
}

export default function NewTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'software',
    urgency: 'medium',
    impact: 'individual',
  });
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const update = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const ticket = await api('/tickets', { method: 'POST', body: form });
      navigate(`/tickets/${ticket.id}`);
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h1>แจ้งเรื่องใหม่</h1>
      <ErrorList errors={errors} />
      <Field id="title" label="หัวข้อ">
        <input id="title" value={form.title} onChange={update('title')} />
      </Field>
      <Field id="description" label="รายละเอียด">
        <textarea id="description" rows={5} value={form.description} onChange={update('description')} />
      </Field>
      <Field id="category" label="ประเภท">
        <select id="category" value={form.category} onChange={update('category')}>
          <Options labels={CATEGORY_LABELS} />
        </select>
      </Field>
      <Field id="urgency" label="ความเร่งด่วน">
        <select id="urgency" value={form.urgency} onChange={update('urgency')}>
          <Options labels={URGENCY_LABELS} />
        </select>
      </Field>
      <Field id="impact" label="ผลกระทบ">
        <select id="impactLevel" value={form.impact} onChange={update('impact')}>
          <Options labels={IMPACT_LABELS} />
        </select>
      </Field>
      <button type="submit">
        แจ้งเรื่อง
      </button>
    </form>
  );
}
