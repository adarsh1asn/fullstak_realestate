const API = process.env.NEXT_PUBLIC_API_URL
  || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000/api' : '');

export const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('token') : null);

export async function api(path, { method = 'GET', body, form } = {}) {
  if (!API) {
    throw new Error('API is not configured. Set NEXT_PUBLIC_API_URL to your deployed backend URL, including /api.');
  }

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const baseUrl = API.replace(/\/+$/, '');
  const route = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${baseUrl}${route}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined), cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
