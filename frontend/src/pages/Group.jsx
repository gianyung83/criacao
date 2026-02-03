import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function Group() {
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState('');

  async function loadTenants() {
    try {
      const response = await apiFetch('/api/group/tenants', { headers: { 'x-master-key': prompt('MASTER_ADMIN_KEY') || '' } });
      setTenants(response.data);
    } catch (err) {
      setError(err.error || 'Erro ao carregar tenants');
    }
  }

  useEffect(() => {
    loadTenants();
  }, []);

  async function handleCreateTenant(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const payload = Object.fromEntries(form.entries());
    try {
      await apiFetch('/api/group/tenants', {
        method: 'POST',
        headers: { 'x-master-key': payload.masterKey },
        body: JSON.stringify({ tenantId: payload.tenantId, companyName: payload.companyName })
      });
      loadTenants();
    } catch (err) {
      setError(err.error || 'Erro ao criar tenant');
    }
  }

  async function handleCreateAdmin(tenantId) {
    const name = prompt('Nome');
    const email = prompt('Email');
    const password = prompt('Senha');
    const masterKey = prompt('MASTER_ADMIN_KEY');
    if (!name || !email || !password || !masterKey) return;
    await apiFetch(`/api/group/tenants/${tenantId}/admin`, {
      method: 'POST',
      headers: { 'x-master-key': masterKey },
      body: JSON.stringify({ name, email, password })
    });
    loadTenants();
  }

  async function handleImpersonate(tenantId) {
    const masterKey = prompt('MASTER_ADMIN_KEY');
    if (!masterKey) return;
    const response = await apiFetch('/api/group/impersonate', {
      method: 'POST',
      headers: { 'x-master-key': masterKey },
      body: JSON.stringify({ tenantId })
    });
    const data = response.data;
    localStorage.setItem('madu-session', JSON.stringify({ tenantId: data.tenantId, token: data.token }));
    window.location.href = '/dashboard';
  }

  return (
    <div className="panel">
      <h1>Group Controller</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleCreateTenant}>
        <label>
          Tenant ID
          <input name="tenantId" required />
        </label>
        <label>
          Company Name
          <input name="companyName" required />
        </label>
        <label>
          Master Key
          <input name="masterKey" required />
        </label>
        <button className="btn" type="submit">Criar tenant</button>
      </form>
      <ul>
        {tenants.map((tenant) => (
          <li key={tenant.id}>
            {tenant.companyName} ({tenant.id})
            <button className="btn small" onClick={() => handleCreateAdmin(tenant.id)}>Criar admin</button>
            <button className="btn small" onClick={() => handleImpersonate(tenant.id)}>Impersonate</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
