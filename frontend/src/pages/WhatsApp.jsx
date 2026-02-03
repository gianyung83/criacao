import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function WhatsApp() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');

  async function loadStatus() {
    try {
      const response = await apiFetch('/api/whatsapp/status');
      setStatus(response.data);
    } catch (err) {
      setError(err.error || 'Erro ao carregar status');
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function handleStart() {
    await apiFetch('/api/whatsapp/start', { method: 'POST' });
    loadStatus();
  }

  async function handleStop() {
    await apiFetch('/api/whatsapp/stop', { method: 'POST' });
    loadStatus();
  }

  return (
    <div className="panel">
      <h1>WhatsApp</h1>
      {error && <p className="error">{error}</p>}
      {!status && <p>Carregando...</p>}
      {status && (
        <div>
          <p>Status: {status.status}</p>
          {status.qrDataUrl && <img className="qr" src={status.qrDataUrl} alt="QR Code" />}
          {status.error && <p className="error">{status.error}</p>}
        </div>
      )}
      <div className="actions">
        <button className="btn" onClick={handleStart}>Iniciar</button>
        <button className="btn" onClick={handleStop}>Parar</button>
      </div>
    </div>
  );
}
