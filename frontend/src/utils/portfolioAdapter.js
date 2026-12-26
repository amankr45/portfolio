/**
 * Portfolio Data Adapter
 *
 * Transforms backend API response to frontend expected format
 * Handles snake_case to camelCase conversion and data restructuring
 */

import { API_BASE_URL } from '../api/client';
import * as mockData from '../data/mock';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Normalize a project status string into a safe lowercase hyphenated CSS token.
 * Replaces all spaces and underscores with hyphens and strips unsafe characters.
 */
export const normalizeStatusKey = (status) => {
  if (!status || typeof status !== 'string') return 'default';
  const normalized = status
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return normalized || 'default';
};

/**
 * Format a project status for display.
 */
export const formatProjectStatus = (status) => {
  if (!status || typeof status !== 'string') return '';
  return status
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
};

/**
 * Normalize a skill category name for case-insensitive icon lookup.
 */
export const normalizeCategoryKey = (name) => {
  if (!name || typeof name !== 'string') return '';
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
};

const normalizeMockProjects = (projects) =>
  projects.map((project) => ({
    ...project,
    statusKey: project.statusKey || normalizeStatusKey(project.status),
  }));

const normalizeMockSkills = (skills) => ({
  ...skills,
  categories: (skills?.categories || []).map((category) => ({
    ...category,
    categoryKey: category.categoryKey || normalizeCategoryKey(category.name),
  })),
});

/**
 * Format an ISO date string (YYYY-MM-DD) as "Mon YYYY" without timezone drift.
 */
export const formatMonthYear = (dateStr) => {
  if (!dateStr) return '';
  if (typeof dateStr === 'string') {
    const match = dateStr.match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
    if (match) {
      const year = match[1];
      const monthIdx = parseInt(match[2], 10) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        return `${MONTH_NAMES[monthIdx]} ${year}`;
      }
      return year;
    }
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return `${MONTH_NAMES[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
};

/**
 * Format a start/end date pair into a readable range like "Jan 2025 - Present".
 */
export const formatDateRange = (startDate, endDate, isCurrent = false) => {
  const start = formatMonthYear(startDate);
  if (!start) return '';
  if (isCurrent || !endDate) {
    return `${start} - Present`;
  }
  const end = formatMonthYear(endDate);
  return end ? `${start} - ${end}` : start;
};

/**
 * Resolve backend-relative upload paths (e.g. /uploads/resumes/...) against API_BASE_URL.
 */
export const resolveAssetUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/')) {
    return `${API_BASE_URL.replace(/\/$/, '')}${trimmed}`;
  }
  return trimmed;
};

/**
 * Validate that a resume URL points to a real document rather than an empty value,
 * "#" placeholder, or non-document profile link.
 */
export const isValidResumeUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#' || trimmed.startsWith('#')) return false;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return false;

  if (trimmed.startsWith('/uploads/resumes/')) {
    return lower.endsWith('.pdf');
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const pathname = parsed.pathname.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();

    if (
      pathname.endsWith('.pdf') ||
      pathname.endsWith('.doc') ||
      pathname.endsWith('.docx') ||
      pathname.includes('/uploads/resumes/') ||
      pathname.includes('/resume') ||
      pathname.includes('/cv')
    ) {
      return true;
    }

    if (
      hostname === 'drive.google.com' ||
      hostname === 'docs.google.com'
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
};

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
 * Return trimmed valid external URL or null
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

/**
 * Normalize structured label/value profile items (About highlights and Hero metrics).
 */
export const normalizeProfileItems = (items) => {
  if (!Array.isArray(items)) return [];
  return items
    .filter(
      (item) =>
        item &&
        typeof item.label === 'string' &&
        item.label.trim() &&
        typeof item.value === 'string' &&
        item.value.trim()
    )
    .slice(0, 6)
    .map((item) => ({
      label: item.label.trim(),
      value: item.value.trim(),
    }));
};

/**
 * Adapt, filter to featured & valid URLs, and sort social links by displayOrder.
 */
export const adaptSocialLinks = (rawLinks) => {
  if (!Array.isArray(rawLinks)) return [];
  return rawLinks
    .map((link) => ({
      id: link.id,
      platform: typeof link.platform === 'string' ? link.platform.trim() : '',
      url: isValidSocialUrl(link.url) ? link.url.trim() : null,
      icon: link.icon || null,
      username: link.username || null,
      featured: Boolean(link.featured),
      displayOrder: link.display_order ?? link.displayOrder ?? 0,
    }))
    .filter((link) => link.featured && link.platform && link.url)
    .sort((a, b) => a.displayOrder - b.displayOrder || (a.id ?? 0) - (b.id ?? 0));
};

/**
 * Normalize a project status string into a CSS modifier class name
 */
export const getStatusClassName = (status) =>
  `status-${normalizeStatusKey(status || 'ACTIVE')}`;

/**
 * Adapt a single backend ProjectResponse to frontend format
 */
export const adaptProject = (project) => {
  if (!project) return null;
  const status = project.status || 'ACTIVE';
  return {
    id: project.id,
    title: project.title,
    codeName: project.code_name || project.codeName || `PROJECT_${project.id}`,
    description: project.description || '',
    techStack: Array.isArray(project.technologies)
      ? project.technologies.map((t) => (typeof t === 'string' ? t : t.technology || t.name))
      : project.techStack || [],
    highlights: Array.isArray(project.highlights)
      ? project.highlights.map((h) => (typeof h === 'string' ? h : h.highlight || h.text))
      : [],
    github: sanitizeExternalUrl(project.github_url ?? project.github),
    live: sanitizeExternalUrl(project.live_url ?? project.live),
    image: sanitizeExternalUrl(project.image_url ?? project.image),
    status,
    statusKey: normalizeStatusKey(status),
    featured: Boolean(project.featured),
  };
};

/**
 * Adapt backend PortfolioResponse to frontend expected format
 *
 * Backend structure:
 *   { personal_info, projects, skills, achievements, experiences, educations, certificates }
 *
 * Frontend structure:
 *   {
 *     personalInfo, projectsData, skillsData, achievementsData,
 *     experiencesData, educationsData, certificatesData, metrics, aboutData
 *   }
 *
 * @param {Object} backendData - Raw response from /portfolio
 * @returns {Object} Adapted data ready for frontend components
 */
export const adaptPortfolioResponse = (backendData) => {
  if (!backendData) {
    return {
      personalInfo: mockData.personalInfo,
      projectsData: normalizeMockProjects(mockData.projectsData),
      skillsData: normalizeMockSkills(mockData.skillsData),
      achievementsData: mockData.achievementsData,
      experiencesData: mockData.experiencesData,
      educationsData: mockData.educationsData,
      certificatesData: mockData.certificatesData,
      socialLinksData: adaptSocialLinks(mockData.socialLinksData),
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
        resumeUrl: resolveAssetUrl(backendData.personal_info.resume_url),
        status: backendData.personal_info.status,
        aboutBio: backendData.personal_info.about_bio ?? null,
        aboutHighlights: normalizeProfileItems(backendData.personal_info.about_highlights),
        heroMetrics: normalizeProfileItems(backendData.personal_info.hero_metrics),
      }
    : mockData.personalInfo;

  // Transform projects data
  const projectsData = Array.isArray(backendData?.projects)
    ? backendData.projects.map((project) => {
        const status = project.status || 'ACTIVE';
        return {
          id: project.id,
          title: project.title,
          codeName: project.code_name,
          description: project.description,
          techStack: (project.technologies || []).map((t) => t.technology || t.name),
          highlights: (project.highlights || []).map((h) => h.highlight || h.text),
          github: sanitizeExternalUrl(project.github_url),
          live: sanitizeExternalUrl(project.live_url),
          image: sanitizeExternalUrl(project.image_url),
          status,
          statusKey: normalizeStatusKey(status),
          featured: project.featured || false,
        };
      })
    : normalizeMockProjects(mockData.projectsData);

  // Transform skills data - group by category
  const skillsData = Array.isArray(backendData?.skills)
    ? {
        categories: backendData.skills.map((category) => ({
          name: category.name,
          categoryKey: normalizeCategoryKey(category.name),
          skills: (category.skills || []).map((skill) => ({
            name: skill.name,
            level: skill.proficiency,
            icon: skill.icon,
          })),
        })),
      }
    : normalizeMockSkills(mockData.skillsData);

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
    ? backendData.experiences.map((exp) => ({
        id: exp.id,
        companyName: exp.company_name,
        position: exp.position,
        employmentType: exp.employment_type,
        location: exp.location,
        startDate: exp.start_date,
        endDate: exp.end_date,
        currentlyWorking: Boolean(exp.currently_working),
        dateRange: formatDateRange(exp.start_date, exp.end_date, exp.currently_working),
        description: exp.description,
        companyLogo: exp.company_logo,
        displayOrder: exp.display_order ?? 0,
      }))
    : mockData.experiencesData;

  // Transform educations data
  const educationsData = Array.isArray(backendData?.educations)
    ? backendData.educations.map((edu) => ({
        id: edu.id,
        institutionName: edu.institution_name,
        degree: edu.degree,
        fieldOfStudy: edu.field_of_study,
        location: edu.location,
        startDate: edu.start_date,
        endDate: edu.end_date,
        currentlyStudying: Boolean(edu.currently_studying),
        dateRange: formatDateRange(edu.start_date, edu.end_date, edu.currently_studying),
        grade: edu.grade,
        description: edu.description,
        institutionLogo: edu.institution_logo,
        displayOrder: edu.display_order ?? 0,
      }))
    : mockData.educationsData;

  // Transform certificates data
  const certificatesData = Array.isArray(backendData?.certificates)
    ? backendData.certificates.map((cert) => ({
        id: cert.id,
        title: cert.title,
        issuer: cert.issuer,
        issueDate: cert.issue_date,
        expiryDate: cert.expiry_date,
        dateRange: cert.expiry_date
          ? formatDateRange(cert.issue_date, cert.expiry_date, false)
          : formatMonthYear(cert.issue_date),
        credentialId: cert.credential_id,
        credentialUrl: cert.credential_url,
        imageUrl: cert.image_url,
        featured: Boolean(cert.featured),
        displayOrder: cert.display_order ?? 0,
      }))
    : mockData.certificatesData;

  // Transform social links - sorted by displayOrder and filtered to featured valid links
  const socialLinksData = Array.isArray(backendData?.social_links)
    ? adaptSocialLinks(backendData.social_links)
    : adaptSocialLinks(mockData.socialLinksData);

  // Build About section data from personal_info with safe legacy fallbacks
  const rawAboutBio =
    typeof backendData?.personal_info?.about_bio === 'string'
      ? backendData.personal_info.about_bio.trim()
      : '';
  const customHighlights = normalizeProfileItems(
    backendData?.personal_info?.about_highlights
  );
  const aboutData = {
    title: mockData.aboutData.title,
    description: rawAboutBio || mockData.aboutData.description,
    highlights:
      customHighlights.length > 0
        ? customHighlights
        : mockData.aboutData.highlights,
  };

  // Build Hero metrics from personal_info while keeping Projects Built dynamically computed
  // when no custom override exists
  const computedProjectsMetric = {
    label: 'Projects Built',
    value: `${projectsData.length}+`,
  };
  const customMetrics = normalizeProfileItems(
    backendData?.personal_info?.hero_metrics
  );
  let metrics;
  if (customMetrics.length > 0) {
    const hasProjectsOverride = customMetrics.some(
      (m) => m.label.toLowerCase() === 'projects built'
    );
    metrics =
      hasProjectsOverride || customMetrics.length >= 6
        ? customMetrics
        : [...customMetrics, computedProjectsMetric];
  } else {
    metrics = [
      {
        label: 'Problems Solved',
        value: '100+',
      },
      computedProjectsMetric,
      {
        label: 'Stack',
        value: 'Full Stack',
      },
    ];
  }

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
    aboutData,
  };
};

/**
 * Format a single Pydantic/FastAPI validation error item into plain user text
 */
const formatValidationDetailMessage = (fieldName, detail) => {
  if (!detail) return null;
  if (typeof detail === 'string') return detail;
  const errType = detail?.type || '';
  const ctx = detail?.ctx || {};
  const rawMsg = typeof detail?.msg === 'string' ? detail.msg.trim() : '';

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
 * Extract normalized field-level validation errors from an API error object.
 * Prefers error.fieldErrors (from backend field_errors) and falls back to parsing error.details.
 *
 * @param {Object} error - Standardized API error or Axios error
 * @param {string[]|null} [allowedFields] - Optional list of form field names to match
 * @returns {Object.<string, string>} Map of field name to error message
 */
const VALIDATION_LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie']);

export const getFieldErrors = (error, allowedFields = null) => {
  if (!error || typeof error !== 'object') return {};

  const directFieldErrors = error.fieldErrors || error.response?.data?.field_errors;
  if (
    directFieldErrors &&
    typeof directFieldErrors === 'object' &&
    !Array.isArray(directFieldErrors)
  ) {
    const normalized = {};
    for (const [key, value] of Object.entries(directFieldErrors)) {
      if (Array.isArray(allowedFields) && !allowedFields.includes(key)) continue;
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
    if (Array.isArray(allowedFields) && !allowedFields.includes(fieldName)) continue;
    parsed[fieldName] = formatValidationDetailMessage(fieldName, item);
  }

  return parsed;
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
  const normalizedMessage = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  const details = error.details ?? error.response?.data?.details;
  const baseMessage = error.message || error.response?.data?.error;

  if (Array.isArray(details) && details.length > 0) {
    const detailMessages = details
      .map((item) => {
        const loc = Array.isArray(item?.loc) ? item.loc : [];
        const field = loc.length > 0 ? String(loc[loc.length - 1]) : '';
        return formatValidationDetailMessage(field, item);
      })
      .filter(Boolean);
    if (
      detailMessages.length > 0 &&
      (!baseMessage || baseMessage === 'Request validation failed')
    ) {
      return [...new Set(detailMessages)].join(' ');
    }
  }

  // Translate timeout failures into plain language
  if (
    code === 'ECONNABORTED' ||
    code === 'ETIMEDOUT' ||
    /timeout/i.test(normalizedMessage)
  ) {
    return 'The request timed out while connecting to the server. Please try again.';
  }

  // Translate network failures into plain language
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
    experiencesData: partial.experiencesData || existing.experiencesData,
    educationsData: partial.educationsData || existing.educationsData,
    certificatesData: partial.certificatesData || existing.certificatesData,
    socialLinksData: partial.socialLinksData || existing.socialLinksData,
    metrics: partial.metrics || existing.metrics,
    aboutData: partial.aboutData || existing.aboutData,
  };
};
