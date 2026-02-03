import React, { useState } from 'react';
import { apiFetch } from '../api';
import { setSession } from '../storage';

export default function Login({ onLogin }) {
  const [tenantId, setTenantId] = useState('cinergya');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      setSession({ tenantId });
      const response = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      const session = { tenantId, token: response.data.token, user: response.data.user };
      setSession(session);
      onLogin(session);
    } catch (err) {
      setError(err.error || 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <h1>Login</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Tenant ID
          <input value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
        </label>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Senha
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
      </form>
    </div>
  );
}
