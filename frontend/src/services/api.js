import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:5000'),
  withCredentials: true,
  timeout: 15_000
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !/\/auth\/(login|register)/.test(error.config?.url || '')) {
      window.dispatchEvent(new CustomEvent('marketpulse:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
