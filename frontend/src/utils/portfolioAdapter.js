/**
 * Portfolio Data Adapter
 *
 * Transforms backend API response to frontend expected format
 * Handles snake_case to camelCase conversion and data restructuring
 */

import * as mockData from '../data/mock';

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
    ? backendData.projects.map((project) => ({
        id: project.id,
        title: project.title,
        codeName: project.code_name,
        description: project.description,
        techStack: (project.technologies || []).map((t) => t.name),
        highlights: (project.highlights || []).map((h) => h.text),
        github: project.github_url,
        live: project.live_url,
        image: project.image_url,
        status: project.status || 'ACTIVE',
        featured: project.featured || false,
      }))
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
 * Format a single Pydantic/FastAPI validation error item into plain user text
 */
const formatValidationDetailMessage = (field, item) => {
  const type = item?.type || '';
  const msg = typeof item?.msg === 'string' ? item.msg.trim() : '';
  const ctx = item?.ctx || {};

  if (type === 'string_too_short' && ctx.min_length != null) {
    return `Must be at least ${ctx.min_length} characters.`;
  }

  if (type === 'string_too_long' && ctx.max_length != null) {
    return `Must be at most ${ctx.max_length} characters.`;
  }

  if (type === 'missing') {
    return 'This field is required.';
  }

  if (field === 'email' && (type === 'value_error' || /email/i.test(msg))) {
    return 'Please enter a valid email address.';
  }

  if (msg) {
    return msg.replace(/^Value error,\s*/i, '');
  }

  return 'Invalid value.';
};

/**
 * Parse FastAPI/Pydantic HTTP 422 validation error details into a per-field map
 *
 * Maps each item in error.details using the last entry in `loc`
 * (e.g. `name`, `email`, `subject`, `message`) to plain user text.
 *
 * @param {Object} error - Standardized API client error or Axios error
 * @returns {Object<string, string>} Map of field names to readable error messages
 */
export const parseValidationErrors = (error) => {
  const details = error?.details || error?.response?.data?.details;
  if (!Array.isArray(details) || details.length === 0) {
    return {};
  }

  return details.reduce((acc, item) => {
    const loc = item?.loc;
    if (!Array.isArray(loc) || loc.length === 0) {
      return acc;
    }

    const field = String(loc[loc.length - 1]);
    if (!field || field === 'body' || acc[field]) {
      return acc;
    }

    acc[field] = formatValidationDetailMessage(field, item);
    return acc;
  }, {});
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
