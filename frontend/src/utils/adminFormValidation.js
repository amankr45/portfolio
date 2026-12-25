/**
 * Shared validation helpers and curated option presets for Admin CMS forms.
 */

export const AVAILABILITY_STATUS_PRESETS = [
  {
    value: 'AVAILABLE_FOR_OPPORTUNITIES',
    label: 'Available for Opportunities',
  },
  {
    value: 'OPEN_TO_WORK',
    label: 'Open to Work',
  },
  {
    value: 'OPEN_TO_FREELANCE',
    label: 'Open to Freelance',
  },
  {
    value: 'NOT_AVAILABLE',
    label: 'Not Currently Available',
  },
];

export const EMPLOYMENT_TYPE_PRESETS = [
  'Full-Time',
  'Part-Time',
  'Internship',
  'Contract',
  'Freelance',
  'Self-Employed',
];

export const SOCIAL_ICON_PRESETS = [
  { value: 'github', label: 'GitHub' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'code', label: 'Code / LeetCode' },
  { value: 'mail', label: 'Email' },
  { value: 'globe', label: 'Website / Globe' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'terminal', label: 'Terminal / Dev' },
  { value: 'briefcase', label: 'Portfolio / Work' },
  { value: 'book', label: 'Blog / Docs' },
  { value: 'link', label: 'Generic Link' },
];

export const isValidHttpUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidResumeUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('/uploads/resumes/')) {
    return (
      !trimmed.includes('..') &&
      trimmed.length > '/uploads/resumes/.pdf'.length - 1 &&
      trimmed.toLowerCase().endsWith('.pdf')
    );
  }

  return isValidHttpUrl(trimmed);
};

export const isValidEmail = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
};

const LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie']);

const normalizeErrorLoc = (loc) => {
  if (!Array.isArray(loc) || loc.length === 0) return null;
  const parts = [...loc];
  if (parts.length > 1 && LOCATION_PREFIXES.has(parts[0])) {
    parts.shift();
  } else if (parts.length === 1 && LOCATION_PREFIXES.has(parts[0])) {
    return null;
  }
  return parts.map(String).join('.');
};

const formatValidationDetailItem = (item) => {
  if (!item || typeof item !== 'object') {
    return typeof item === 'string' ? item : 'Invalid value.';
  }
  const type = item.type || '';
  const ctx = item.ctx || {};
  const rawMsg = String(item.msg || 'Invalid value.');

  if (type === 'missing') {
    return 'This field is required.';
  }
  if (type === 'string_too_short' && ctx.min_length !== undefined) {
    const unit = ctx.min_length === 1 ? 'character' : 'characters';
    return `Must be at least ${ctx.min_length} ${unit}.`;
  }
  if (type === 'string_too_long' && ctx.max_length !== undefined) {
    const unit = ctx.max_length === 1 ? 'character' : 'characters';
    return `Must be at most ${ctx.max_length} ${unit}.`;
  }
  const cleaned = rawMsg.replace(/^Value error,\s*/i, '');
  if (!cleaned) return 'Invalid value.';
  const capitalized = cleaned[0].toUpperCase() + cleaned.slice(1);
  return capitalized.endsWith('.') ? capitalized : `${capitalized}.`;
};

/**
 * Extracts a flat { [fieldName]: errorMessage } map from an API error object.
 * Supports both custom backend { field_errors, details } and standard FastAPI { detail: [...] }.
 */
export const extractFieldErrors = (err) => {
  const result = {};
  if (!err || typeof err !== 'object') {
    return result;
  }

  if (err.fieldErrors && typeof err.fieldErrors === 'object') {
    Object.entries(err.fieldErrors).forEach(([key, msg]) => {
      if (key && typeof msg === 'string' && msg) {
        result[key] = msg;
      }
    });
  }

  const rawItems = Array.isArray(err.validationErrors)
    ? err.validationErrors
    : Array.isArray(err.details)
      ? err.details
      : Array.isArray(err.detail)
        ? err.detail
        : [];

  rawItems.forEach((item) => {
    const fieldName = normalizeErrorLoc(item?.loc);
    if (fieldName && !result[fieldName]) {
      result[fieldName] = formatValidationDetailItem(item);
    }
  });

  return result;
};

export const parseHeroTitleLines = (heroTitle) => {
  if (!heroTitle || typeof heroTitle !== 'string') {
    return ['', '', ''];
  }
  const parts = heroTitle
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return ['', '', ''];
  }
  return parts;
};

export const serializeHeroTitleLines = (lines) => {
  if (!Array.isArray(lines)) return '';
  return lines
    .map((line) => String(line ?? '').trim())
    .filter((line) => line.length > 0)
    .join(', ');
};
