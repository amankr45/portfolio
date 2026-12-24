/**
 * Portfolio API Endpoints
 *
 * Centralized functions for portfolio-related API calls
 */

import apiClient from './client';

/**
 * Fetch complete portfolio data (all sections)
 */
export const getPortfolio = () => apiClient.get('/portfolio');

/**
 * Fetch all projects
 */
export const getProjects = () => apiClient.get('/projects');

/**
 * Fetch project by ID
 */
export const getProjectById = (id) => apiClient.get(`/projects/${id}`);

/**
 * Fetch featured projects
 */
export const getFeaturedProjects = () => apiClient.get('/projects?featured=true');

/**
 * Create a new project
 */
export const createProject = (data) => apiClient.post('/projects', data);

/**
 * Fetch all skills
 */
export const getSkills = () => apiClient.get('/skills');

/**
 * Fetch skills by category
 */
export const getSkillsByCategory = (categoryId) => 
  apiClient.get(`/skills?category=${categoryId}`);

/**
 * Fetch all skill categories
 */
export const getSkillCategories = () => apiClient.get('/skill-categories');

/**
 * Fetch all achievements
 */
export const getAchievements = () => apiClient.get('/achievements');

/**
 * Fetch featured achievements
 */
export const getFeaturedAchievements = () => 
  apiClient.get('/achievements?featured=true');

/**
 * Fetch all certificates
 */
export const getCertificates = () => apiClient.get('/certificates');

/**
 * Fetch featured certificates
 */
export const getFeaturedCertificates = () => 
  apiClient.get('/certificates?featured=true');

/**
 * Fetch all experience entries
 */
export const getExperience = () => apiClient.get('/experience');

/**
 * Fetch all education entries
 */
export const getEducation = () => apiClient.get('/education');

/**
 * Fetch personal info
 */
export const getPersonalInfo = () => apiClient.get('/personal-info');

/**
 * Update personal info
 */
export const updatePersonalInfo = (data) => 
  apiClient.put('/personal-info', data);

/**
 * Fetch social links
 */
export const getSocialLinks = () => apiClient.get('/social-links');

/**
 * Fetch featured social links
 */
export const getFeaturedSocialLinks = () => 
  apiClient.get('/social-links?featured=true');

/**
 * Fetch all contacts
 */
export const getContacts = () => apiClient.get('/contacts');

/**
 * Fetch contact field validation constraints
 */
export const getContactConstraints = () => apiClient.get('/contacts/constraints');

/**
 * Create a new contact/message
 */
export const createContact = (data) => apiClient.post('/contacts', data);

/**
 * Upload a file
 */
export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);

  return apiClient.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
