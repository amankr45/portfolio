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
  if (!error) return 'An unknown error occurred. Please try again.';

  const code = typeof error === 'object' ? error.code || error.originalError?.code : undefined;
  const rawMessage =
    typeof error === 'string'
      ? error
      : error.response?.data?.error ||
        error.response?.data?.detail ||
        error.message ||
        error.originalError?.message ||
        '';

  const normalizedMessage = String(rawMessage).trim();

  // Translate Axios timeout failures into plain language
  if (
    code === 'ECONNABORTED' ||
    code === 'ETIMEDOUT' ||
    /timeout/i.test(normalizedMessage)
  ) {
    return 'The request timed out while connecting to the server. Please try again.';
  }

  // Translate Axios / browser network failures into plain language
  const hasNetworkCode = code === 'ERR_NETWORK';
  const hasNetworkText =
    /^network error$/i.test(normalizedMessage) ||
    /failed to fetch/i.test(normalizedMessage) ||
    /network request failed/i.test(normalizedMessage);
  const hasUnansweredRequest =
    typeof error === 'object' &&
    !error.status &&
    !error.response &&
    Boolean(error.originalError && !error.originalError.response && error.originalError.request);

  if (hasNetworkCode || hasNetworkText || hasUnansweredRequest) {
    return 'Unable to reach the server right now. Please check your connection and try again.';
  }

  if (normalizedMessage) return normalizedMessage;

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
