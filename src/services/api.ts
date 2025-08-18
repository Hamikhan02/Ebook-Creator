import axios, { AxiosResponse } from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL:  'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // For development: add a dummy token if none exists
      console.log('No token found, using development mode');
      config.headers.Authorization = `Bearer dev-token`;
    }
    
    // Debug logging for all requests
    console.log('=== API REQUEST DEBUG ===');
    console.log('URL:', config.url);
    console.log('Method:', config.method);
    console.log('Data:', config.data);
    console.log('Headers:', config.headers);
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (name: string, email: string, password: string) =>
    api.post('/auth/register', { name, email, password }),
  
  profile: () => api.get('/auth/profile'),
  
  updateProfile: (data: any) => api.put('/auth/profile', data),
  
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword }),
  
  logout: () => api.post('/auth/logout'),
  
  verify: () => api.get('/auth/verify'),
};

// Projects API
export const projectsAPI = {
  getAll: (params?: any) => api.get('/projects', { params }),
  
  getById: (id: string) => api.get(`/projects/${id}`),
  
  create: (data: any) => api.post('/projects', data),
  
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  
  delete: (id: string) => api.delete(`/projects/${id}`),
  
  getStats: (id: string) => api.get(`/projects/${id}/stats`),
  getActivity: (id: string, page?: number, limit?: number) => api.get(`/projects/${id}/activity`, { params: { page, limit } }),
  
  addCollaborator: (id: string, email: string, role: string) =>
    api.post(`/projects/${id}/collaborators`, { email, role }),
  
  updateCollaborator: (id: string, userId: string, role: string) =>
    api.put(`/projects/${id}/collaborators/${userId}`, { role }),
  
  removeCollaborator: (id: string, userId: string) =>
    api.delete(`/projects/${id}/collaborators/${userId}`),
};

// Chapters API
export const chaptersAPI = {
  getByProject: (projectId: string, params?: any) =>
    api.get(`/chapters/project/${projectId}`, { params }),
  
  getById: (id: string) => api.get(`/chapters/${id}`),
  
  create: (data: any) => api.post('/chapters', data),
  
  update: (id: string, data: any) => api.put(`/chapters/${id}`, data),
  
  delete: (id: string) => api.delete(`/chapters/${id}`),
  
  reorder: (projectId: string, chapterIds: string[]) =>
    api.put(`/chapters/project/${projectId}/reorder`, { chapterIds }),
  
  addComment: (id: string, content: string, position: any) =>
    api.post(`/chapters/${id}/comments`, { content, position }),
  
  resolveComment: (id: string, commentId: string) =>
    api.put(`/chapters/${id}/comments/${commentId}/resolve`),
  restoreRevision: (chapterId: string, revisionId: string) =>
    api.put(`/chapters/${chapterId}/revisions/${revisionId}/restore`),
};

// Media API
export const mediaAPI = {
  getByProject: (projectId: string, params?: any) =>
    api.get(`/media/project/${projectId}`, { params }),
  
  getById: (id: string) => api.get(`/media/${id}`),
  
  upload: (projectId: string, file: File, description?: string, tags?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (description) formData.append('description', description);
    if (tags) formData.append('tags', tags);
    
    return api.post(`/media/upload/${projectId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  update: (id: string, data: any) => api.put(`/media/${id}`, data),
  
  delete: (id: string) => api.delete(`/media/${id}`),
  
  addUsage: (id: string, chapterId: string) =>
    api.post(`/media/${id}/usage/${chapterId}`),
  
  getStats: (projectId: string) => api.get(`/media/project/${projectId}/stats`),
};

// Users API
export const usersAPI = {
  getAll: (params?: any) => api.get('/users', { params }),
  
  getById: (id: string) => api.get(`/users/${id}`),
  
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  
  delete: (id: string) => api.delete(`/users/${id}`),
  
  search: (query: string, limit?: number) =>
    api.get('/users/search/collaboration', { params: { query, limit } }),
  
  getDashboard: (id: string) => api.get(`/users/${id}/dashboard`),
};

// Exports API
export const exportsAPI = {
  getByProject: (projectId: string) => api.get(`/exports/project/${projectId}`),
  
  create: (projectId: string, format: string, options?: any) =>
    api.post(`/exports/project/${projectId}`, { format, options }),
  
  getStatus: (id: string) => api.get(`/exports/${id}/status`),
  
  download: (id: string) => api.get(`/exports/${id}/download`),
  
  delete: (id: string) => api.delete(`/exports/${id}`),
  
  getFormats: () => api.get('/exports/formats'),
};

// Versions API
export const versionsAPI = {
  list: (projectId: string) => api.get(`/project/${projectId}/versions`),
  create: (projectId: string, versionTag: string, title?: string, changelog?: string) =>
    api.post(`/project/${projectId}/versions`, { versionTag, title, changelog }),
  publish: (projectId: string, versionTag: string, published: boolean) =>
    api.put(`/project/${projectId}/versions/${versionTag}/publish`, { published }),
};

// Notifications API (in-app)
export const notificationsAPI = {
  list: (page?: number, limit?: number, unread?: boolean) =>
    api.get('/notifications', { params: { page, limit, unread } }),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  acceptInvite: (id: string) => api.post(`/notifications/${id}/accept`),
  declineInvite: (id: string) => api.post(`/notifications/${id}/decline`),
};
// AI API
export const aiAPI = {
  summarize: (text: string) => api.post('/ai/summarize', { text }),
  suggest: (text: string, goals?: string) => api.post('/ai/suggest', { text, goals }),
  altText: (payload: { filename?: string; description?: string }) => api.post('/ai/alt-text', payload),
  cover: (prompt: string) => api.post('/ai/cover', { prompt }),
};

export default api; 