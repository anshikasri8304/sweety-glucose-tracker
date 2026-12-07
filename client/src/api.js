const SESSION_KEY = 'sweety.session';

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = loadSession()?.token;
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // An expired token: clear it and return to the login page.
    if (response.status === 401 && token) {
      saveSession(null);
      window.location.assign('/login');
    }
    const error = new Error(data.error || 'Something went wrong. Please try again.');
    error.fields = data.fields;
    throw error;
  }
  return data;
}
