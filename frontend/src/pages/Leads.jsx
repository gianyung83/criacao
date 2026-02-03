import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function loadLeads() {
    try {
      const response = await apiFetch('/api/leads');
      setLeads(response.data);
    } catch (err) {
      setError(err.error || 'Erro ao carregar leads');
    }
  }

  useEffect(() => {
    loadLeads();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({ name })
      });
      setName('');
      loadLeads();
    } catch (err) {
      setError(err.error || 'Erro ao criar lead');
    }
  }

  return (
    <div className="panel">
      <h1>Leads</h1>
      <form onSubmit={handleCreate}>
        <label>
          Nome do lead
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn" type="submit">Criar</button>
      </form>
      {error && <p className="error">{error}</p>}
      <ul>
        {leads.map((lead) => (
          <li key={lead.id}>{lead.name} - {lead.status}</li>
        ))}
      </ul>
    </div>
  );
}
