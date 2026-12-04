import { api } from './api';

export const chatService = {
  conversations: () => api('/conversations'),
  messages: (conversationId) => api(`/conversations/${conversationId}/messages`),
  start: (propertyId) => api('/conversations', { method: 'POST', body: { propertyId } }),
};
