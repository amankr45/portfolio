/**
 * API Module Exports
 *
 * Central export for all API functions
 */

export { default as apiClient } from './client';

export {
  getPortfolio,
  getProjects,
  getProjectById,
  getFeaturedProjects,
  createProject,
  getSkills,
  getSkillsByCategory,
  getSkillCategories,
  getAchievements,
  getFeaturedAchievements,
  getCertificates,
  getFeaturedCertificates,
  getExperience,
  getEducation,
  getPersonalInfo,
  updatePersonalInfo,
  getSocialLinks,
  getFeaturedSocialLinks,
  getContacts,
  getContactConstraints,
  createContact,
  uploadFile,
} from './portfolio';
