'use client';
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getToken } from '../services/api';
import { chatService } from '../services/chatService';
import { useAuth } from '../context/AuthContext';

export default function ChatBox({ propertyId, conversationId }) {
  const [open, setOpen] = useState(false);
  const [convoId, setConvoId] = useState(conversationId || null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState('');
  const [error, setError] = useState('');
  const socket = useRef(null);
  const { user } = useAuth();

  async function connectToConversation(id) {
    try {
      setConvoId(id);
      setMessages(await chatService.messages(id));
      socket.current?.disconnect();
      socket.current = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000', { auth: { token: getToken() } });
      socket.current.emit('join', id);
      socket.current.on('connect_error', (err) => setError(err.message || 'Chat connection failed'));
      socket.current.on('message', (m) => setMessages((prev) => (prev.some((x) => x._id === m._id) ? prev : [...prev, m])));
      socket.current.on('typing', ({ user: typingUser }) => { setTyping(`${typingUser} is typing…`); setTimeout(() => setTyping(''), 1500); });
      setError('');
      setOpen(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    if (conversationId) connectToConversation(conversationId);
    return () => socket.current?.disconnect();
  }, [conversationId]);

  async function start() {
    if (!user) {
      setError('Sign in to chat with the property owner.');
      return;
    }
    try {
      const convo = await chatService.start(propertyId);
      await connectToConversation(convo._id);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket.current || !convoId) return;
    socket.current.emit('message', { conversationId: convoId, text: text.trim() });
    setText('');
  };

  if (!open) return <><button onClick={start}>Chat with owner</button>{error && <p className="form-error">{error}</p>}</>;
  return (
    <div>
      <div className="chat">
        {messages.map((m) => <div key={m._id} className={String(m.sender) === user?.id ? 'me' : ''}>{m.text}</div>)}
        <small>{typing}</small>
      </div>
      <form onSubmit={send} className="row" style={{ marginTop: 8 }}>
        <input style={{ flex: 1 }} value={text} onChange={(e) => { setText(e.target.value); socket.current?.emit('typing', convoId); }} placeholder="Type a message" />
        <button>Send</button>
      </form>
    </div>
  );
}
