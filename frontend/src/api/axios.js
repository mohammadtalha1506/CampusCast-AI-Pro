import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('campuscast_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle token expiry
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('campuscast_refresh_token');
        if (refreshToken) {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          if (data.success) {
            localStorage.setItem('campuscast_token', data.data.token);
            originalRequest.headers.Authorization = `Bearer ${data.data.token}`;
            return api(originalRequest);
          }
        }
      } catch {
        // Refresh failed - redirect to login
      }

      localStorage.removeItem('campuscast_token');
      localStorage.removeItem('campuscast_refresh_token');
      localStorage.removeItem('campuscast_user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
