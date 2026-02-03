import React, { useState } from 'react';
import { apiFetch } from '../api';
import { setSession } from '../storage';

export default function Register({ onRegister }) {
  const [tenantId, setTenantId] = useState('cinergya');
  const [name, setName] = useState('');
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
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      });
      const login = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      const session = { tenantId, token: login.data.token, user: login.data.user };
      setSession(session);
      onRegister(session);
    } catch (err) {
      setError(err.error || 'Falha no cadastro');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <h1>Registro</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Tenant ID
          <input value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
        </label>
        <label>
          Nome
          <input value={name} onChange={(e) => setName(e.target.value)} />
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
        <button className="btn" disabled={loading}>{loading ? 'Salvando...' : 'Criar conta'}</button>
      </form>
    </div>
  );
}
