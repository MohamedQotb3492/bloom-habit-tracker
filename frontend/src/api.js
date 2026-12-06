const TOKEN_KEY = 'bloom-token';
const USER_KEY = 'bloom-user';

let unauthorizedHandler = null;

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function isTokenExpired(token) {
  try {
    const [, payload] = token.split('.');
    if (!payload) return true;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + (4 - normalized.length % 4) % 4, '=');
    const { exp } = JSON.parse(atob(padded));
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export const getToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isTokenExpired(token)) {
    signOut();
    return null;
  }
  return token;
};

export const getUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
  catch { return null; }
};

async function request(path, options = {}) {
  const { auth = true, ...fetchOptions } = options;
  const token = auth ? getToken() : null;
  const response = await fetch(path, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...fetchOptions.headers,
    },
  });
  if (!response.ok) {
    if (auth && response.status === 401) {
      signOut();
      unauthorizedHandler?.();
      const err = new Error('Your session expired. Please sign in again.');
      err.status = 401;
      throw err;
    }
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || body.title || Object.values(body.errors || {}).flat().join(' ') || message;
    } catch { /* keep the status message */ }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  async login(usernameOrEmail, password) {
    const result = await request('/api/auth/login', { method: 'POST', auth: false, body: JSON.stringify({ usernameOrEmail, password }) });
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    return result.user;
  },
  async register(details) {
    const result = await request('/api/auth/register', { method: 'POST', auth: false, body: JSON.stringify(details) });
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    return result.user;
  },
  async me() {
    const profile = await request('/api/users/me');
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    return profile;
  },
  async updateMe(name) {
    const profile = await request('/api/users/me', { method: 'PUT', body: JSON.stringify({ name }) });
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    return profile;
  },
  async deleteMe() {
    await request('/api/users/me', { method: 'DELETE' });
    signOut();
  },
  goals: (sortBy = 'date') => request(`/api/goals?sortBy=${encodeURIComponent(sortBy)}`),
  goal: (id) => request(`/api/goals/${id}`),
  createGoal: (data) => request('/api/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal: (id, data) => request(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteGoal: (id) => request(`/api/goals/${id}`, { method: 'DELETE' }),
  categories: () => request('/api/categories'),
  createCategory: (name) => request('/api/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  habitsByGoal: (goalId, sortBy = 'date') =>
    request(`/api/goals/${goalId}/habits?sortBy=${encodeURIComponent(sortBy)}`),
  habit: (id) => request(`/api/habits/${id}`),
  createHabit: (data) => request('/api/habits', { method: 'POST', body: JSON.stringify(data) }),
  updateHabit: (id, data) => request(`/api/habits/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  moveHabitToGoal: (id, goalId) =>
    request(`/api/habits/${id}/goal`, { method: 'PATCH', body: JSON.stringify({ goalId }) }),
  removeHabitFromGoal: (goalId, habitId) =>
    request(`/api/goals/${goalId}/habits/${habitId}`, { method: 'DELETE' }),
  deleteHabit: (id) => request(`/api/habits/${id}`, { method: 'DELETE' }),
  habitCheckIns: (habitId, days = 35) =>
    request(`/api/habits/${habitId}/check-ins?days=${encodeURIComponent(days)}`),
  checkInToday: (habitId, data = {}) =>
    request(`/api/habits/${habitId}/check-ins`, { method: 'POST', body: JSON.stringify(data) }),
  checkInYesterday: (habitId, data = {}) =>
    request(`/api/habits/${habitId}/check-ins/yesterday`, { method: 'POST', body: JSON.stringify(data) }),
  upsertCheckInToday: (habitId, data = {}) =>
    request(`/api/habits/${habitId}/check-ins`, { method: 'PUT', body: JSON.stringify(data) }),
  upsertCheckInYesterday: (habitId, data = {}) =>
    request(`/api/habits/${habitId}/check-ins/yesterday`, { method: 'PUT', body: JSON.stringify(data) }),
  undoCheckInToday: (habitId) =>
    request(`/api/habits/${habitId}/check-ins`, { method: 'DELETE' }),
  undoCheckInYesterday: (habitId) =>
    request(`/api/habits/${habitId}/check-ins/yesterday`, { method: 'DELETE' }),
  habitStats: (habitId) => request(`/api/habits/${habitId}/check-ins/stats`),
  habitStreak: (habitId) => request(`/api/habits/${habitId}/streak`),
  streaksSummary: () => request('/api/streaks/summary'),
  badges: () => request('/api/badges'),
  myBadges: (habitId) =>
    request(habitId != null ? `/api/badges/me?habitId=${encodeURIComponent(habitId)}` : '/api/badges/me'),
  friends: () => request('/api/friends'),
  pendingFriendRequests: () => request('/api/friends/requests/pending'),
  sendFriendRequest: (username) =>
    request('/api/friends/requests', { method: 'POST', body: JSON.stringify({ username }) }),
  acceptFriendRequest: (id) =>
    request(`/api/friends/requests/${id}/accept`, { method: 'POST' }),
  declineFriendRequest: (id) =>
    request(`/api/friends/requests/${id}/decline`, { method: 'POST' }),
  removeFriendship: (id) =>
    request(`/api/friends/${id}`, { method: 'DELETE' }),
  friendGoals: (friendId, sortBy = 'date') =>
    request(`/api/friends/${friendId}/goals?sortBy=${encodeURIComponent(sortBy)}`),
};

export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
