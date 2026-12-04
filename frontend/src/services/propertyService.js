import { api } from './api';

export const propertyService = {
  search: (query = '') => api(`/properties${query ? `?${query}` : ''}`),
  mine: () => api('/properties/mine'),
};
