import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

const tabs = ['Empresa', 'Integrações', 'Pipeline', 'Usuários', 'Diagnóstico'];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('Empresa');
  const [settings, setSettings] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [pipeline, setPipeline] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/settings').then((res) => setSettings(res.data)).catch(() => {});
    apiFetch('/api/integrations/catalog').then((res) => setCatalog(res.data)).catch(() => {});
    apiFetch('/api/integrations').then((res) => setIntegrations(res.data)).catch(() => {});
    apiFetch('/api/pipeline').then((res) => setPipeline(res.data)).catch(() => {});
    apiFetch('/api/users').then((res) => setUsers(res.data)).catch(() => {});
  }, []);

  async function handleSaveSettings(event) {
    event.preventDefault();
    try {
      const response = await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      setSettings(response.data);
    } catch (err) {
      setError(err.error || 'Erro ao salvar settings');
    }
  }

  async function handleSaveIntegration(provider, config) {
    try {
      await apiFetch(`/api/integrations/${provider}`, {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      const updated = await apiFetch('/api/integrations');
      setIntegrations(updated.data);
    } catch (err) {
      setError(err.error || 'Erro ao salvar integração');
    }
  }

  async function handleSavePipeline() {
    try {
      const stages = pipeline.map((stage) => stage.name);
      const response = await apiFetch('/api/pipeline', {
        method: 'PUT',
        body: JSON.stringify({ stages })
      });
      setPipeline(response.data);
    } catch (err) {
      setError(err.error || 'Erro ao salvar pipeline');
    }
  }

  async function handleCreateUser(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const payload = Object.fromEntries(form.entries());
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const response = await apiFetch('/api/users');
      setUsers(response.data);
      event.target.reset();
    } catch (err) {
      setError(err.error || 'Erro ao criar usuário');
    }
  }

  return (
    <div className="panel">
      <h1>Settings</h1>
      {error && <p className="error">{error}</p>}
      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'tab active' : 'tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Empresa' && settings && (
        <form onSubmit={handleSaveSettings}>
          <label>
            Company Name
            <input value={settings.companyName || ''} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
          </label>
          <label>
            Timezone
            <input value={settings.timezone || ''} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
          </label>
          <button className="btn" type="submit">Salvar</button>
        </form>
      )}

      {activeTab === 'Integrações' && (
        <div className="stack">
          {catalog.map((item) => {
            const integration = integrations.find((i) => i.provider === item.provider);
            return (
              <div key={item.provider} className="card">
                <h3>{item.displayName}</h3>
                <IntegrationForm
                  item={item}
                  integration={integration}
                  onSave={handleSaveIntegration}
                />
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'Pipeline' && (
        <div>
          <ul>
            {pipeline.map((stage, index) => (
              <li key={stage.id || index}>
                <input
                  value={stage.name}
                  onChange={(e) => {
                    const updated = [...pipeline];
                    updated[index] = { ...stage, name: e.target.value };
                    setPipeline(updated);
                  }}
                />
              </li>
            ))}
          </ul>
          <button className="btn" onClick={handleSavePipeline}>Salvar Pipeline</button>
        </div>
      )}

      {activeTab === 'Usuários' && (
        <div>
          <form onSubmit={handleCreateUser}>
            <label>
              Nome
              <input name="name" required />
            </label>
            <label>
              Email
              <input name="email" required />
            </label>
            <label>
              Senha
              <input name="password" type="password" required />
            </label>
            <label>
              Role
              <select name="role" defaultValue="OPERATOR">
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
                <option value="OPERATOR">OPERATOR</option>
                <option value="VIEWER">VIEWER</option>
              </select>
            </label>
            <button className="btn" type="submit">Criar usuário</button>
          </form>
          <ul>
            {users.map((user) => (
              <li key={user.id}>{user.name} - {user.role}</li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'Diagnóstico' && (
        <div>
          <p>Use /api/health e /api/tenant/ping para diagnóstico rápido.</p>
        </div>
      )}
    </div>
  );
}

function IntegrationForm({ item, integration, onSave }) {
  const [config, setConfig] = useState(() => integration?.config || {});
  useEffect(() => {
    setConfig(integration?.config || {});
  }, [integration]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(item.provider, config);
      }}
    >
      {item.fields.map((field) => (
        <label key={field.name}>
          {field.label}
          <input
            type={field.type === 'password' ? 'password' : 'text'}
            value={config[field.name] || ''}
            onChange={(e) => setConfig({ ...config, [field.name]: e.target.value })}
          />
        </label>
      ))}
      <button className="btn" type="submit">Salvar</button>
      {integration && <p>Status: {integration.lastTestStatus}</p>}
    </form>
  );
}
