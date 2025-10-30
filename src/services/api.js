import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const leagueService = {
  getAll: () => api.get('/leagues'),
};

export const teamService = {
  getAll: () => api.get('/teams'),
};

export const subscriptionService = {
  subscribe: (data) => api.post('/api/subscriptions/email', data),
};

export default api;