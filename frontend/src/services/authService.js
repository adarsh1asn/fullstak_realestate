import { api } from './api';

export const authService = {
  login: (credentials) => api('/auth/login', { method: 'POST', body: credentials }),
  register: (details) => api('/auth/register', { method: 'POST', body: details }),
  me: () => api('/auth/me'),
};
