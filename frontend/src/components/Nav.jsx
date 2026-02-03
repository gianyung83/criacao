import React from 'react';
import { Link } from 'react-router-dom';

export default function Nav({ onLogout }) {
  return (
    <nav className="nav">
      <div className="nav-brand">MADU</div>
      <div className="nav-links">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/leads">Leads</Link>
        <Link to="/conversations">Conversas</Link>
        <Link to="/whatsapp">WhatsApp</Link>
        <Link to="/settings">Settings</Link>
        <Link to="/group">Group</Link>
      </div>
      <button className="btn" onClick={onLogout}>Sair</button>
    </nav>
  );
}
