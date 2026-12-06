const TOKEN_KEY = 'bloom-token';
const USER_KEY = 'bloom-user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
  catch { return null; }
};

async function request(path, options = {}) {
  const token = getToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || body.title || Object.values(body.errors || {}).flat().join(' ') || message;
    } catch { /* keep the status message */ }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  async login(usernameOrEmail, password) {
    const result = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ usernameOrEmail, password }) });
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    return result.user;
  },
  async register(details) {
    const result = await request('/api/auth/register', { method: 'POST', body: JSON.stringify(details) });
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    return result.user;
  },
  goals: (sortBy = 'date') => request(`/api/goals?sortBy=${encodeURIComponent(sortBy)}`),
  createGoal: (data) => request('/api/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal: (id, data) => request(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteGoal: (id) => request(`/api/goals/${id}`, { method: 'DELETE' }),
  categories: () => request('/api/categories'),
  createCategory: (name) => request('/api/categories', { method: 'POST', body: JSON.stringify({ name }) }),
};

export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
