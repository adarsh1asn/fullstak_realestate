'use client';
import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function InquiryForm({ propertyId }) {
  const [f, setF] = useState({ phone: '', message: '' });
  const [msg, setMsg] = useState('');
  const { user } = useAuth();
  async function send(e) {
    e.preventDefault();
    if (!user) {
      setMsg('Sign in to contact the property owner.');
      return;
    }
    try { await api('/inquiries', { method: 'POST', body: { propertyId, ...f } }); setMsg('Inquiry sent'); }
    catch (err) { setMsg(err.message); }
  }
  return (
    <form onSubmit={send} className="card body" style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
      <h3>Contact owner</h3>
      <input placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <textarea placeholder="I'm interested in this property…" required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <button>Send inquiry</button>{msg && <small>{msg}</small>}
    </form>
  );
}
