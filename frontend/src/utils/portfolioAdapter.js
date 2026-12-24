/**
 * Portfolio Data Adapter
 *
 * Transforms backend API response to frontend expected format
 * Handles snake_case to camelCase conversion and data restructuring
 */

import * as mockData from '../data/mock';

/**
 * Validate external HTTP/HTTPS URLs (rejects '#', empty strings, and non-HTTP schemes)
 */
export const isValidExternalUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return false;
  return /^https?:\/\//i.test(trimmed);
};

/**
 * Return trimmed valid HTTP/HTTPS URL or null
 */
export const sanitizeExternalUrl = (url) =>
  isValidExternalUrl(url) ? url.trim() : null;

/**
 * Validate social link URLs (supports http://, https://, and mailto:)
 */
export const isValidSocialUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return false;
  return /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed);
};

const sanitizeSocialUrl = (url) => (isValidSocialUrl(url) ? url.trim() : null);

const sortByDisplayOrder = (items) =>
  [...items].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

/**
 * Adapt backend PortfolioResponse to frontend expected format
 *
 * Backend structure:
 *   { personal_info, projects, skills, achievements, experiences, educations, certificates, social_links }
 *
 * Frontend structure:
 *   { personalInfo, projectsData, skillsData, achievementsData, experiencesData, educationsData, certificatesData, socialLinksData, metrics, aboutData }
 *
 * @param {Object} backendData - Raw response from /portfolio
 * @returns {Object} Adapted data ready for frontend components
 */
export const adaptPortfolioResponse = (backendData) => {
  if (!backendData) {
    return {
      personalInfo: mockData.personalInfo,
      projectsData: mockData.projectsData,
      skillsData: mockData.skillsData,
      achievementsData: mockData.achievementsData,
      experiencesData: mockData.experiencesData,
      educationsData: mockData.educationsData,
      certificatesData: mockData.certificatesData,
      socialLinksData: mockData.socialLinksData,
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
        github: sanitizeExternalUrl(backendData.personal_info.github),
        linkedin: sanitizeExternalUrl(backendData.personal_info.linkedin),
        location: backendData.personal_info.location,
        resumeUrl: sanitizeExternalUrl(backendData.personal_info.resume_url),
        status: backendData.personal_info.status,
      }
    : mockData.personalInfo;

  // Transform projects data
  const projectsData = Array.isArray(backendData?.projects)
    ? backendData.projects.map((project) => ({
        id: project.id,
        title: project.title,
        codeName: project.code_name,
        description: project.description,
        techStack: (project.technologies || []).map((t) => t.name),
        highlights: (project.highlights || []).map((h) => h.text),
        github: sanitizeExternalUrl(project.github_url),
        live: sanitizeExternalUrl(project.live_url),
        image: sanitizeExternalUrl(project.image_url),
        status: project.status || 'ACTIVE',
        featured: project.featured || false,
      }))
    : mockData.projectsData;

  // Transform skills data - group by category
  const skillsData = Array.isArray(backendData?.skills)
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
  const achievementsData = Array.isArray(backendData?.achievements)
    ? backendData.achievements.map((achievement) => ({
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        issuer: achievement.issuer,
        achievementDate: achievement.achievement_date,
        image: sanitizeExternalUrl(achievement.image_url),
        featured: achievement.featured || false,
      }))
    : mockData.achievementsData;

  // Transform experiences data
  const experiencesData = Array.isArray(backendData?.experiences)
    ? sortByDisplayOrder(
        backendData.experiences.map((exp) => ({
          id: exp.id,
          companyName: exp.company_name,
          position: exp.position,
          employmentType: exp.employment_type,
          location: exp.location,
          startDate: exp.start_date,
          endDate: exp.end_date,
          currentlyWorking: Boolean(exp.currently_working),
          description: exp.description,
          companyLogo: sanitizeExternalUrl(exp.company_logo),
          displayOrder: exp.display_order ?? 0,
        }))
      )
    : mockData.experiencesData;

  // Transform educations data
  const educationsData = Array.isArray(backendData?.educations)
    ? sortByDisplayOrder(
        backendData.educations.map((edu) => ({
          id: edu.id,
          institutionName: edu.institution_name,
          degree: edu.degree,
          fieldOfStudy: edu.field_of_study,
          location: edu.location,
          startDate: edu.start_date,
          endDate: edu.end_date,
          currentlyStudying: Boolean(edu.currently_studying),
          grade: edu.grade,
          description: edu.description,
          institutionLogo: sanitizeExternalUrl(edu.institution_logo),
          displayOrder: edu.display_order ?? 0,
        }))
      )
    : mockData.educationsData;

  // Transform certificates data
  const certificatesData = Array.isArray(backendData?.certificates)
    ? sortByDisplayOrder(
        backendData.certificates.map((cert) => ({
          id: cert.id,
          title: cert.title,
          issuer: cert.issuer,
          issueDate: cert.issue_date,
          expiryDate: cert.expiry_date,
          credentialId: cert.credential_id,
          credentialUrl: sanitizeExternalUrl(cert.credential_url),
          imageUrl: sanitizeExternalUrl(cert.image_url),
          featured: Boolean(cert.featured),
          displayOrder: cert.display_order ?? 0,
        }))
      )
    : mockData.certificatesData;

  // Transform social links data and filter out invalid URLs
  const socialLinksData = Array.isArray(backendData?.social_links)
    ? sortByDisplayOrder(
        backendData.social_links
          .map((link) => ({
            id: link.id,
            platform: link.platform,
            url: sanitizeSocialUrl(link.url),
            icon: link.icon,
            username: link.username,
            featured: Boolean(link.featured),
            displayOrder: link.display_order ?? 0,
          }))
          .filter((link) => Boolean(link.url))
      )
    : mockData.socialLinksData;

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
    experiencesData,
    educationsData,
    certificatesData,
    socialLinksData,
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
    experiencesData: partial.experiencesData || existing.experiencesData,
    educationsData: partial.educationsData || existing.educationsData,
    certificatesData: partial.certificatesData || existing.certificatesData,
    socialLinksData: partial.socialLinksData || existing.socialLinksData,
    metrics: partial.metrics || existing.metrics,
    aboutData: partial.aboutData || existing.aboutData,
  };
};
