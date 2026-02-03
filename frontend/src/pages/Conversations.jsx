import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function Conversations() {
  const [conversations, setConversations] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/wa/conversations')
      .then((response) => setConversations(response.data))
      .catch((err) => setError(err.error || 'Erro ao carregar conversas'));
  }, []);

  return (
    <div className="panel">
      <h1>Conversas</h1>
      {error && <p className="error">{error}</p>}
      <ul>
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            {conversation.title} - {conversation.status}
          </li>
        ))}
      </ul>
    </div>
  );
}
