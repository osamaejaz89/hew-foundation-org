import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

// Base URL must be [ip]:[port]/api so paths are /admin/families, /user/login, etc. (no /api in path)
const raw = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/?$/, '');
const baseURL = raw.endsWith('/api') ? raw : `${raw}/api`;

const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

const clearSessionAndRedirect = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) return null;

      const response = await axios.post(
        `${baseURL}/user/refresh_token`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const accessToken =
        response?.data?.accessToken || response?.data?.token || null;
      const nextRefresh = response?.data?.refreshToken || refreshToken;
      if (!accessToken) return null;

      localStorage.setItem('authToken', accessToken);
      localStorage.setItem('refreshToken', nextRefresh);
      return accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

// Add request interceptor to add auth token and fix FormData uploads
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

// Add response interceptor to refresh once on 401, then redirect
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    const status = error.response?.status;
    const url = String(original?.url || '');
    const isAuthPath =
      url.includes('/user/login') ||
      url.includes('/user/admin-login') ||
      url.includes('/user/refresh_token');

    if (status === 401 && original && !original._retry && !isAuthPath) {
      original._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      }
      clearSessionAndRedirect();
    } else if (status === 401 && !isAuthPath) {
      clearSessionAndRedirect();
    }

    return Promise.reject(error);
  }
);

export async function logoutFromServer(): Promise<void> {
  const token = localStorage.getItem('authToken');
  const refreshToken = localStorage.getItem('refreshToken');
  if (!token) return;
  try {
    await apiClient.post('/user/logout', { refreshToken });
  } catch {
    // ignore — local clear still happens
  }
}

export default apiClient;
