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

const VALIDATION_LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie']);

const formatValidationDetailMessage = (fieldName, detail) => {
  const errType = detail?.type || '';
  const ctx = detail?.ctx || {};
  const rawMsg = typeof detail?.msg === 'string' ? detail.msg : 'Invalid value.';

  if (errType === 'missing') {
    return 'This field is required.';
  }

  if (errType === 'string_too_short' && typeof ctx.min_length === 'number') {
    const unit = ctx.min_length === 1 ? 'character' : 'characters';
    return `Must be at least ${ctx.min_length} ${unit}.`;
  }

  if (errType === 'string_too_long' && typeof ctx.max_length === 'number') {
    const unit = ctx.max_length === 1 ? 'character' : 'characters';
    return `Must be at most ${ctx.max_length} ${unit}.`;
  }

  if (
    errType === 'value_error' &&
    (fieldName === 'email' || rawMsg.toLowerCase().includes('email address'))
  ) {
    return 'Please enter a valid email address.';
  }

  if (errType === 'string_type') {
    return 'Must be a valid text value.';
  }

  let cleaned = rawMsg.replace(/^Value error,\s*/i, '').trim();
  if (!cleaned) return 'Invalid value.';
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  if (!cleaned.endsWith('.')) cleaned += '.';
  return cleaned;
};

/**
 * Extract normalized field-level validation errors from an API error object.
 * Prefers error.fieldErrors (from backend field_errors) and falls back to parsing error.details.
 */
export const getFieldErrors = (error) => {
  if (!error || typeof error !== 'object') return {};

  const directFieldErrors = error.fieldErrors || error.response?.data?.field_errors;
  if (
    directFieldErrors &&
    typeof directFieldErrors === 'object' &&
    !Array.isArray(directFieldErrors)
  ) {
    const normalized = {};
    for (const [key, value] of Object.entries(directFieldErrors)) {
      if (typeof value === 'string' && value.trim()) {
        normalized[key] = value;
      }
    }
    if (Object.keys(normalized).length > 0) {
      return normalized;
    }
  }

  const details = error.details || error.response?.data?.details;
  if (!Array.isArray(details)) return {};

  const parsed = {};
  for (const item of details) {
    if (!item || typeof item !== 'object' || !Array.isArray(item.loc) || item.loc.length === 0) {
      continue;
    }
    let parts = item.loc;
    if (parts.length > 1 && VALIDATION_LOCATION_PREFIXES.has(parts[0])) {
      parts = parts.slice(1);
    } else if (parts.length === 1 && VALIDATION_LOCATION_PREFIXES.has(parts[0])) {
      continue;
    }
    const fieldName = parts.map(String).join('.');
    if (!fieldName || parsed[fieldName]) continue;
    parsed[fieldName] = formatValidationDetailMessage(fieldName, item);
  }

  return parsed;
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
