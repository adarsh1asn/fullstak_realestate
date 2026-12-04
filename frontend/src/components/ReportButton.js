'use client';

import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ReportButton({ propertyId }) {
  const { user } = useAuth();
  const [message, setMessage] = useState('');

  async function report() {
    if (!user) {
      setMessage('Sign in to report this listing.');
      return;
    }
    const reason = prompt('Why are you reporting this listing?');
    if (!reason) return;
    try {
      await api(`/properties/${propertyId}/report`, { method: 'POST', body: { reason } });
      setMessage('Listing reported. An administrator will review it.');
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  return (
    <div>
      <button type="button" className="button-secondary" onClick={report}>Report listing</button>
      {message && <small>{message}</small>}
    </div>
  );
}
