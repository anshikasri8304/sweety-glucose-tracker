import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';

export default function AuthPage({ mode, onLogin }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      onLogin(await api(`/auth/${mode}`, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>Sweety</h1>
      <p className="muted">Track your blood glucose, one reading at a time.</p>
      <form className="card" onSubmit={submit} noValidate>
        <h2>{isRegister ? 'Create account' : 'Log in'}</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={change} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={change} autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        <button type="submit" disabled={busy}>{isRegister ? 'Sign up' : 'Log in'}</button>
        <p className="muted">
          {isRegister ? (
            <>Already registered? <Link to="/login">Log in</Link></>
          ) : (
            <>New here? <Link to="/register">Create an account</Link></>
          )}
        </p>
      </form>
    </main>
  );
}
