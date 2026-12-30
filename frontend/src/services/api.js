import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEYS = {
  access: 'careerpilot_access_token',
  refresh: 'careerpilot_refresh_token',
};

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_KEYS.access),
  getRefresh: () => localStorage.getItem(TOKEN_KEYS.refresh),
  setTokens: ({ access, refresh }) => {
    if (access) localStorage.setItem(TOKEN_KEYS.access, access);
    if (refresh) localStorage.setItem(TOKEN_KEYS.refresh, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEYS.access);
    localStorage.removeItem(TOKEN_KEYS.refresh);
  },
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?.url?.includes('/login/') &&
      !originalRequest?.url?.includes('/register/') &&
      !originalRequest?.url?.includes('/token/refresh/')
    ) {
      const refresh = tokenStorage.getRefresh();
      if (refresh) {
        originalRequest._retry = true;
        try {
          const res = await axios.post(`${API_BASE_URL}/token/refresh/`, { refresh });
          tokenStorage.setTokens({ access: res.data.access });
          originalRequest.headers.Authorization = `Bearer ${res.data.access}`;
          return apiClient(originalRequest);
        } catch {
          tokenStorage.clear();
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'An unexpected error occurred.') {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === 'string') {
    const trimmed = data.trim();
    if (trimmed.startsWith('<')) {
      const status = err?.response?.status || 500;
      return `Server returned an unexpected error (HTTP ${status}). Please check the backend logs.`;
    }
    return trimmed.slice(0, 200) || fallback;
  }
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
    return data.non_field_errors[0];
  }
  if (typeof data === 'object') {
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val[0]) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  }
  return fallback;
}

export const authService = {
  register: (payload) => apiClient.post('/register/', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/login/', payload).then((r) => r.data),
  me: () => apiClient.get('/me/').then((r) => r.data),
};

export const resumeService = {
  upload: (file, { preview = false } = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    if (preview) {
      formData.append('preview', 'true');
    }
    return apiClient
      .post('/resume/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};

export const profileService = {
  get: () => apiClient.get('/profile/').then((r) => r.data),
  update: (payload) => apiClient.put('/profile/update/', payload).then((r) => r.data),
};

export const opportunityService = {
  search: (payload) => apiClient.post('/opportunities/search/', payload).then((r) => r.data),
  list: (params = {}) => apiClient.get('/opportunities/', { params }).then((r) => r.data),
  detail: (id) => apiClient.get(`/opportunities/${id}/`).then((r) => r.data),
  getSavedMatches: () => apiClient.get('/opportunities/match/').then((r) => r.data),
  match: (payload = {}) => apiClient.post('/opportunities/match/', payload).then((r) => r.data),
};

export const companyService = {
  research: (payload) => apiClient.post('/company/research/', payload).then((r) => r.data),
  list: () => apiClient.get('/companies/').then((r) => r.data),
};

export const outreachService = {
  list: () => apiClient.get('/outreach/').then((r) => r.data),
  generate: (payload) => apiClient.post('/outreach/generate/', payload).then((r) => r.data),
  approve: (payload) => apiClient.post('/outreach/approve/', payload).then((r) => r.data),
};

export const applicationService = {
  autofill: (opportunityId) =>
    apiClient.post('/application/autofill/', { opportunity_id: opportunityId }).then((r) => r.data),
  list: (params = {}) => apiClient.get('/applications/', { params }).then((r) => r.data),
  updateStatus: (id, status) =>
    apiClient.patch(`/applications/${id}/`, { status }).then((r) => r.data),
};

export const agentService = {
  logs: () => apiClient.get('/agents/logs/').then((r) => r.data),
};

export const pathfinderService = {
  generate: (payload) => apiClient.post('/pathfinder/generate/', payload).then((r) => r.data),
  blueprint: (payload) => apiClient.post('/pathfinder/blueprint/', payload).then((r) => r.data),
  listSaved: () => apiClient.get('/pathfinder/projects/').then((r) => r.data),
  save: (payload) => apiClient.post('/pathfinder/projects/save/', payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/pathfinder/projects/${id}/`),
};

export const answerAceService = {
  generateQuestion: (payload) => apiClient.post('/answerace/question/', payload).then((r) => r.data),
  evaluate: (payload) => apiClient.post('/answerace/evaluate/', payload).then((r) => r.data),
  listSessions: () => apiClient.get('/answerace/sessions/').then((r) => r.data),
};

export const networkService = {
  discover: (payload) => apiClient.post('/network/discover/', payload).then((r) => r.data),
  listContacts: () => apiClient.get('/network/contacts/').then((r) => r.data),
  saveContact: (payload) => apiClient.post('/network/contacts/', payload).then((r) => r.data),
  updateContact: (id, payload) =>
    apiClient.patch(`/network/contacts/${id}/`, payload).then((r) => r.data),
  generateMessage: (payload) =>
    apiClient.post('/network/message/generate/', payload).then((r) => r.data),
  listMessages: () => apiClient.get('/network/messages/').then((r) => r.data),
  updateMessage: (id, payload) =>
    apiClient.patch(`/network/messages/${id}/`, payload).then((r) => r.data),
  sendMessage: (id, payload) =>
    apiClient.post(`/network/messages/${id}/send/`, payload).then((r) => r.data),
  smtpStatus: () => apiClient.get('/network/smtp-status/').then((r) => r.data),
};
