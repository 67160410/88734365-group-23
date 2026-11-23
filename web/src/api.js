const STORAGE_KEY = 'helpdesk_session';

export class ApiError extends Error {
  constructor(status, code, details) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details || [];
  }
}

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // เบราว์เซอร์ที่ปิดการเก็บข้อมูลจะต้องเข้าสู่ระบบใหม่ทุกครั้ง
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const session = loadSession();
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (session && session.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = (data && data.error) || {};
    if (response.status === 401 && path !== '/auth/login') {
      saveSession(null);
      window.location.assign('/login');
    }
    throw new ApiError(response.status, error.code || 'unknown_error', error.details);
  }
  return data;
}
