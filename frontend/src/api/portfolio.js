/**
 * Portfolio API Endpoints
 *
 * Centralized functions for portfolio and CMS API calls.
 */

import apiClient, { API_BASE_URL } from './client';

/**
 * Resolve a backend-returned relative upload URL (e.g. /uploads/projects/x.png)
 * into an absolute HTTP URL suitable for HttpUrl validation and previews.
 */
export const resolveAssetUrl = (fileUrl) => {
  if (!fileUrl) return '';
  if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
  const normalizedBase = API_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`;
  return `${normalizedBase}${normalizedPath}`;
};

// ==========================================================
// Auth
// ==========================================================

export const loginAdmin = (credentials) =>
  apiClient.post('/auth/login', credentials);

export const getCurrentAdmin = () => apiClient.get('/auth/me');

// ==========================================================
// Portfolio (Public)
// ==========================================================

export const getPortfolio = () => apiClient.get('/portfolio');

// ==========================================================
// Personal Info
// ==========================================================

export const getPersonalInfo = () => apiClient.get('/personal-info');

export const createPersonalInfo = (data) =>
  apiClient.post('/personal-info', data);

export const updatePersonalInfo = (data) =>
  apiClient.put('/personal-info', data);

// ==========================================================
// Projects
// ==========================================================

export const getProjects = () => apiClient.get('/projects');

export const getProjectById = (id) => apiClient.get(`/projects/${id}`);

export const getFeaturedProjects = () => apiClient.get('/projects/featured');

export const createProject = (data) => apiClient.post('/projects', data);

export const updateProject = (id, data) =>
  apiClient.patch(`/projects/${id}`, data);

export const deleteProject = (id) => apiClient.delete(`/projects/${id}`);

// ==========================================================
// Skill Categories & Skills
// ==========================================================

export const getSkillCategories = () => apiClient.get('/skill-categories');

export const createSkillCategory = (data) =>
  apiClient.post('/skill-categories', data);

export const updateSkillCategory = (id, data) =>
  apiClient.patch(`/skill-categories/${id}`, data);

export const deleteSkillCategory = (id) =>
  apiClient.delete(`/skill-categories/${id}`);

export const getSkills = () => apiClient.get('/skill-categories');

export const getSkillsByCategory = (categoryId) =>
  apiClient.get(`/skill-categories/${categoryId}/skills`);

export const createSkill = (categoryId, data) =>
  apiClient.post(`/skill-categories/${categoryId}/skills`, data);

export const updateSkill = (skillId, data) =>
  apiClient.patch(`/skills/${skillId}`, data);

export const deleteSkill = (skillId) => apiClient.delete(`/skills/${skillId}`);

// ==========================================================
// Experience
// ==========================================================

export const getExperience = () => apiClient.get('/experiences');

export const createExperience = (data) => apiClient.post('/experiences', data);

export const updateExperience = (id, data) =>
  apiClient.patch(`/experiences/${id}`, data);

export const deleteExperience = (id) => apiClient.delete(`/experiences/${id}`);

// ==========================================================
// Education
// ==========================================================

export const getEducation = () => apiClient.get('/educations');

export const createEducation = (data) => apiClient.post('/educations', data);

export const updateEducation = (id, data) =>
  apiClient.patch(`/educations/${id}`, data);

export const deleteEducation = (id) => apiClient.delete(`/educations/${id}`);

// ==========================================================
// Certificates
// ==========================================================

export const getCertificates = () => apiClient.get('/certificates');

export const getFeaturedCertificates = () =>
  apiClient.get('/certificates/featured');

export const createCertificate = (data) => apiClient.post('/certificates', data);

export const updateCertificate = (id, data) =>
  apiClient.patch(`/certificates/${id}`, data);

export const deleteCertificate = (id) => apiClient.delete(`/certificates/${id}`);

// ==========================================================
// Achievements
// ==========================================================

export const getAchievements = () => apiClient.get('/achievements');

export const getFeaturedAchievements = () =>
  apiClient.get('/achievements/featured');

export const createAchievement = (data) => apiClient.post('/achievements', data);

export const updateAchievement = (id, data) =>
  apiClient.patch(`/achievements/${id}`, data);

export const deleteAchievement = (id) => apiClient.delete(`/achievements/${id}`);

// ==========================================================
// Social Links
// ==========================================================

export const getSocialLinks = () => apiClient.get('/social-links');

export const getFeaturedSocialLinks = () =>
  apiClient.get('/social-links/featured');

export const createSocialLink = (data) => apiClient.post('/social-links', data);

export const updateSocialLink = (id, data) =>
  apiClient.patch(`/social-links/${id}`, data);

export const deleteSocialLink = (id) => apiClient.delete(`/social-links/${id}`);

// ==========================================================
// Contacts
// ==========================================================

export const getContactSummary = () => apiClient.get('/contacts/summary');

export const getContacts = (params = {}) => {
  const queryParams = {};
  if (params && typeof params === 'object') {
    if (params.status) queryParams.status = params.status;
    if (params.limit !== undefined) queryParams.limit = params.limit;
    if (params.offset !== undefined) queryParams.offset = params.offset;
  }
  return apiClient.get('/contacts', {
    params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
  });
};

export const exportContactsCsv = ({ status, q } = {}) =>
  apiClient.get('/contacts/export', {
    params: { status, q },
    responseType: 'blob',
  });

export const bulkUpdateContactStatus = (contactIds, status) =>
  apiClient.post('/contacts/bulk-status', {
    contact_ids: contactIds,
    status,
  });

export const bulkDeleteContacts = (contactIds) =>
  apiClient.post('/contacts/bulk-delete', {
    contact_ids: contactIds,
  });

export const getContactConstraints = () => apiClient.get('/contacts/constraints');

export const createContact = (data) => apiClient.post('/contacts', data);

export const updateContact = (id, data) =>
  apiClient.patch(`/contacts/${id}`, data);

export const deleteContact = (id) => apiClient.delete(`/contacts/${id}`);

// ==========================================================
// File Uploads
// ==========================================================

export const getUploadedFiles = (folder) =>
  apiClient.get('/upload', {
    params: folder ? { folder } : undefined,
  });

export const uploadFile = (file, folder = 'temp') => {
  const formData = new FormData();
  formData.append('file', file);

  return apiClient.post('/upload', formData, {
    params: { folder },
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const deleteUploadedFile = (filePath) =>
  apiClient.delete('/upload', {
    params: { file_path: filePath },
  });
