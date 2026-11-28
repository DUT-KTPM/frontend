import axios from 'axios';

// Base URL identifies the PUBLIC Gateway. Call relative public paths, e.g. /users.
// No authentication interceptors, automatic mutation retry or service calls in initialization.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || '/api',
  timeout: 10_000,
  headers: { Accept: 'application/json' },
});
