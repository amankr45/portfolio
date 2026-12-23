/**
 * Portfolio Data Adapter
 *
 * Transforms backend API response to frontend expected format
 * Handles snake_case to camelCase conversion and data restructuring
 */

import * as mockData from '../data/mock';

/**
 * Check whether an external URL is valid and non-placeholder
 * Filters out null, undefined, empty strings, and '#' dead anchors.
 */
export const isValidExternalUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.length > 0 && trimmed !== '#';
};

/**
 * Normalize a project status string into a CSS modifier class name
 */
export const getStatusClassName = (status) => {
  const normalized = (status || 'ACTIVE')
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-');
  return `status-${normalized}`;
};

/**
 * Adapt a single backend ProjectResponse to frontend format
 */
export const adaptProject = (project) => {
  if (!project) return null;
  return {
    id: project.id,
    title: project.title,
    codeName: project.code_name || project.codeName || `PROJECT_${project.id}`,
    description: project.description || '',
    techStack: Array.isArray(project.technologies)
      ? project.technologies.map((t) => (typeof t === 'string' ? t : t.name))
      : project.techStack || [],
    highlights: Array.isArray(project.highlights)
      ? project.highlights.map((h) => (typeof h === 'string' ? h : h.text))
      : [],
    github: project.github_url ?? project.github ?? null,
    live: project.live_url ?? project.live ?? null,
    image: project.image_url ?? project.image ?? null,
    status: project.status || 'ACTIVE',
    featured: Boolean(project.featured),
  };
};

/**
 * Adapt backend PortfolioResponse to frontend expected format
 *
 * Backend structure:
 *   { personal_info, projects, skills, achievements }
 *
 * Frontend structure:
 *   { personalInfo, projectsData, skillsData, achievementsData, metrics, aboutData }
 *
 * @param {Object} backendData - Raw response from /api/portfolio
 * @returns {Object} Adapted data ready for frontend components
 */
export const adaptPortfolioResponse = (backendData) => {
  if (!backendData) {
    return {
      personalInfo: mockData.personalInfo,
      projectsData: mockData.projectsData,
      skillsData: mockData.skillsData,
      achievementsData: mockData.achievementsData,
      metrics: mockData.metrics,
      aboutData: mockData.aboutData,
    };
  }

  // Handle missing personal info - fallback to mock
  const personalInfo = backendData?.personal_info
    ? {
        id: backendData.personal_info.id,
        name: backendData.personal_info.name,
        tagline: backendData.personal_info.tagline,
        heroTitle: (backendData.personal_info.hero_title || '').split(',').map((s) => s.trim()),
        heroDescription: backendData.personal_info.hero_description,
        email: backendData.personal_info.email,
        github: backendData.personal_info.github,
        linkedin: backendData.personal_info.linkedin,
        location: backendData.personal_info.location,
        resumeUrl: backendData.personal_info.resume_url,
        status: backendData.personal_info.status,
      }
    : mockData.personalInfo;

  // Transform projects data
  const projectsData = backendData?.projects
    ? backendData.projects.map(adaptProject)
    : mockData.projectsData;

  // Transform skills data - group by category
  const skillsData = backendData?.skills
    ? {
        categories: backendData.skills.map((category) => ({
          name: category.name,
          skills: (category.skills || []).map((skill) => ({
            name: skill.name,
            level: skill.proficiency,
            icon: skill.icon,
          })),
        })),
      }
    : mockData.skillsData;

  // Transform achievements data
  const achievementsData = backendData?.achievements
    ? backendData.achievements.map((achievement) => ({
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        issuer: achievement.issuer,
        achievementDate: achievement.achievement_date,
        image: achievement.image_url,
        featured: achievement.featured || false,
      }))
    : mockData.achievementsData;

  // Compute metrics from data
  const metrics = [
    {
      label: 'PROBLEMS_SOLVED',
      value: '100+', // Static for now, could be computed from API
    },
    {
      label: 'PROJECTS_BUILT',
      value: `${projectsData.length}+`,
    },
    {
      label: 'STACK',
      value: 'FULL_STACK',
    },
  ];

  return {
    personalInfo,
    projectsData,
    skillsData,
    achievementsData,
    metrics,
    aboutData: mockData.aboutData, // Static for now
  };
};

/**
 * Adapt backend errors to user-friendly messages
 */
export const getErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred';

  if (typeof error === 'string') return error;

  // Handle standardized error format from API client
  if (error.message) return error.message;

  // Handle axios error
  if (error.response?.data?.error) return error.response.data.error;

  return 'Failed to load portfolio data. Please try again.';
};

/**
 * Merge partial data with existing data
 * Useful for incremental updates
 */
export const mergePortfolioData = (existing, partial) => {
  return {
    personalInfo: { ...existing.personalInfo, ...partial.personalInfo },
    projectsData: partial.projectsData || existing.projectsData,
    skillsData: partial.skillsData || existing.skillsData,
    achievementsData: partial.achievementsData || existing.achievementsData,
    metrics: partial.metrics || existing.metrics,
    aboutData: partial.aboutData || existing.aboutData,
  };
};
