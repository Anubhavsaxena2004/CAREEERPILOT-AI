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
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
    return data.non_field_errors[0];
  }
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val[0]) return `${firstKey}: ${val[0]}`;
    if (typeof val === 'string') return `${firstKey}: ${val}`;
  }
  return fallback;
}

export const authService = {
  register: (payload) => apiClient.post('/register/', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/login/', payload).then((r) => r.data),
  me: () => apiClient.get('/me/').then((r) => r.data),
};

export const resumeService = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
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

/**
 * Preview-only client data for endpoints not yet implemented in backend
 * (POST /api/application/autofill/, GET /api/applications/, GET /api/agents/logs/).
 */
export const previewMockService = {
  getApplications: () => [
    {
      id: 'preview-1',
      role: 'Backend Engineering Intern',
      company: 'CareerPilot Demo Labs',
      location: 'Remote',
      status: 'Applied',
      appliedDate: '2026-12-18',
      isPreview: true,
    },
    {
      id: 'preview-2',
      role: 'Full-Stack Software Intern',
      company: 'DataForge Systems',
      location: 'Remote',
      status: 'Interview',
      appliedDate: '2026-12-15',
      isPreview: true,
    },
    {
      id: 'preview-3',
      role: 'Python Developer Intern',
      company: 'CloudScale AI',
      location: 'Hybrid',
      status: 'Pending',
      appliedDate: '2026-12-20',
      isPreview: true,
    },
  ],
  getAgentLogs: () => [
    {
      id: 'log-1',
      agent: 'ProfileAgent',
      action: 'Extracted candidate skills from uploaded resume',
      status: 'Completed',
      timestamp: 'Just now',
      isPreview: true,
    },
    {
      id: 'log-2',
      agent: 'DiscoveryAgent',
      action: 'Normalized opportunity search parameters',
      status: 'Completed',
      timestamp: '5m ago',
      isPreview: true,
    },
    {
      id: 'log-3',
      agent: 'OutreachAgent',
      action: 'Generated personalized draft awaiting user approval',
      status: 'Pending Approval',
      timestamp: '12m ago',
      isPreview: true,
    },
  ],
};
