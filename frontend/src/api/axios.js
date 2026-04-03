import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

function dispatchConnection(online) {
  window.dispatchEvent(
    new CustomEvent('finance-api-connection', { detail: { online } }),
  );
}

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

function getStoredTokens() {
  return {
    accessToken: localStorage.getItem('accessToken'),
    refreshToken: localStorage.getItem('refreshToken'),
  };
}

function clearStoredAuth() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
}

export function applyLogoutRedirect() {
  clearStoredAuth();
  if (window.location.pathname !== '/') {
    window.location.href = '/';
  }
}

api.interceptors.request.use(
  (config) => {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => {
    dispatchConnection(true);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const isNetworkError = !error.response && error.message === 'Network Error';
    const isTimeout = error.code === 'ECONNABORTED';

    if (isNetworkError || isTimeout) {
      dispatchConnection(false);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (originalRequest.url?.includes('/auth/refresh')) {
        applyLogoutRedirect();
        return Promise.reject(error);
      }
      if (originalRequest.url?.includes('/auth/login')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      const { refreshToken } = getStoredTokens();
      if (!refreshToken) {
        applyLogoutRedirect();
        return Promise.reject(error);
      }

      isRefreshing = true;
      try {
        const { data } = await axios.post(`${baseURL}/auth/refresh`, {
          refreshToken,
        });
        const payload = data.data || data;
        const newAccess = payload.accessToken;
        const newRefresh = payload.refreshToken;
        if (newAccess) localStorage.setItem('accessToken', newAccess);
        if (newRefresh) localStorage.setItem('refreshToken', newRefresh);
        processQueue(null, newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        dispatchConnection(true);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        applyLogoutRedirect();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export const auth = {
  login: (body) => axios.post(`${baseURL}/auth/login`, body),
  logout: (body) => api.post('/auth/logout', body),
  refresh: (body) => axios.post(`${baseURL}/auth/refresh`, body),
  me: () => api.get('/auth/me'),
};

export const records = {
  list: (params) => api.get('/records', { params }),
  create: (body) => api.post('/records', body),
  update: (id, body) => api.patch(`/records/${id}`, body),
  remove: (id) => api.delete(`/records/${id}`),
};

export const users = {
  list: (params) => api.get('/users', { params }),
  create: (body) => api.post('/users', body),
  update: (id, body) => api.patch(`/users/${id}`, body),
  changeRole: (id, body) => api.patch(`/users/${id}/role`, body),
  changeStatus: (id, body) => api.patch(`/users/${id}/status`, body),
};

export const dashboard = {
  summary: () => api.get('/dashboard/summary'),
  trends: (params) => api.get('/dashboard/trends', { params }),
  aiSummary: () => api.get('/dashboard/ai-summary'),
  chat: (body) => api.post('/dashboard/chat', body),
};

export { baseURL };
