import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function Dashboard() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/settings')
      .then((response) => setSettings(response.data))
      .catch((err) => setError(err.error || 'Erro ao carregar settings'));
  }, []);

  return (
    <div className="panel">
      <h1>Dashboard</h1>
      {error && <p className="error">{error}</p>}
      {!settings && !error && <p>Carregando...</p>}
      {settings && (
        <div>
          <p><strong>Empresa:</strong> {settings.companyName}</p>
          <p><strong>Timezone:</strong> {settings.timezone}</p>
          <p><strong>Status:</strong> Configurado</p>
        </div>
      )}
    </div>
  );
}
