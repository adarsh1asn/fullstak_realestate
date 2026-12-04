'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import ChatBox from '../../components/ChatBox';
import BackBar from '../../components/BackBar';
import { useAuth } from '../../context/AuthContext';
import { chatService } from '../../services/chatService';

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    chatService.conversations()
      .then((items) => {
        setConversations(items);
        setSelected(items[0] || null);
      })
      .catch((requestError) => setError(requestError.message));
  }, [user]);

  if (loading) return <><BackBar backHref="/" /><p className="page-loading">Loading messages…</p></>;
  if (!user) return <><BackBar backHref="/" /><section className="page-card"><h1>Messages</h1><p>Sign in to chat with property owners.</p><Link className="button-link" href="/login">Sign in</Link></section></>;

  return (
    <section className="page-section">
      <BackBar backHref="/" />
      <h1>Messages</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="messages-layout">
        <aside className="conversation-list">
          {conversations.map((conversation) => {
            const other = conversation.participants?.find((person) => person._id !== user.id);
            return <button key={conversation._id} className={selected?._id === conversation._id ? 'conversation selected' : 'conversation'} onClick={() => setSelected(conversation)}>
              <strong>{other?.name || 'Conversation'}</strong>
              <span>{conversation.property?.title || 'Property listing'}</span>
              <small>{conversation.lastMessage || 'Start a conversation'}</small>
            </button>;
          })}
          {!conversations.length && <p className="empty-state">No conversations yet. Contact an owner from a property listing.</p>}
        </aside>
        <div className="message-panel">
          {selected ? <ChatBox key={selected._id} conversationId={selected._id} /> : <p>Select a conversation to view messages.</p>}
        </div>
      </div>
    </section>
  );
}
