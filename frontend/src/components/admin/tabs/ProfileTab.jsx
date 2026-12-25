import React, { useEffect, useState } from 'react';
import { ExternalLink, Plus, X } from 'lucide-react';
import {
  createPersonalInfo,
  getPersonalInfo,
  resolveAssetUrl,
  updatePersonalInfo,
} from '../../../api';
import {
  AVAILABILITY_STATUS_PRESETS,
  extractFieldErrors,
  isValidEmail,
  isValidHttpUrl,
  isValidResumeUrl,
  parseHeroTitleLines,
  serializeHeroTitleLines,
} from '../../../utils/adminFormValidation';
import FileUploadDropzone from '../FileUploadDropzone';

const CUSTOM_STATUS_VALUE = '__custom__';

const PRESET_STATUS_VALUES = new Set(
  AVAILABILITY_STATUS_PRESETS.map((preset) => preset.value)
);

const EMPTY_PROFILE = {
  name: '',
  tagline: '',
  hero_title: '',
  hero_description: '',
  email: '',
  github: '',
  linkedin: '',
  location: '',
  resume_url: '',
  status: 'AVAILABLE_FOR_OPPORTUNITIES',
};

export default function ProfileTab({ notify }) {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [initial, setInitial] = useState(EMPTY_PROFILE);
  const [heroLines, setHeroLines] = useState(['', '', '']);
  const [useCustomStatus, setUseCustomStatus] = useState(false);
  const [errors, setErrors] = useState({});
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const syncFormState = (data) => {
    const normalized = { ...EMPTY_PROFILE, ...data };
    setForm(normalized);
    setHeroLines(parseHeroTitleLines(normalized.hero_title));
    setUseCustomStatus(
      Boolean(normalized.status) && !PRESET_STATUS_VALUES.has(normalized.status)
    );
    setErrors({});
  };

  const loadProfile = async () => {
    setLoading(true);
    try {
      const response = await getPersonalInfo();
      const data = response.data || EMPTY_PROFILE;
      syncFormState(data);
      setInitial({ ...EMPTY_PROFILE, ...data });
      setExists(true);
    } catch (err) {
      if (err?.status === 404) {
        setExists(false);
        syncFormState(EMPTY_PROFILE);
        setInitial(EMPTY_PROFILE);
      } else {
        notify(err?.message || 'Failed to load profile.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearFieldError = (fieldName) => {
    setErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const updateField = (fieldName, value) => {
    setForm((prev) => ({ ...prev, [fieldName]: value }));
    clearFieldError(fieldName);
  };

  const handleStatusSelectChange = (value) => {
    clearFieldError('status');
    if (value === CUSTOM_STATUS_VALUE) {
      setUseCustomStatus(true);
      if (PRESET_STATUS_VALUES.has(form.status)) {
        setForm((prev) => ({ ...prev, status: '' }));
      }
    } else {
      setUseCustomStatus(false);
      setForm((prev) => ({ ...prev, status: value }));
    }
  };

  const updateHeroLine = (index, value) => {
    const updated = [...heroLines];
    updated[index] = value;
    setHeroLines(updated);
    setForm((prev) => ({
      ...prev,
      hero_title: serializeHeroTitleLines(updated),
    }));
    clearFieldError('hero_title');
  };

  const addHeroLine = () => {
    setHeroLines((prev) => [...prev, '']);
  };

  const removeHeroLine = (index) => {
    if (heroLines.length <= 1) return;
    const updated = heroLines.filter((_, idx) => idx !== index);
    setHeroLines(updated);
    setForm((prev) => ({
      ...prev,
      hero_title: serializeHeroTitleLines(updated),
    }));
    clearFieldError('hero_title');
  };

  const validateProfile = (payload) => {
    const nextErrors = {};
    if (!payload.name) nextErrors.name = 'Full name is required.';
    if (!payload.status) nextErrors.status = 'Availability status is required.';
    if (!payload.tagline) nextErrors.tagline = 'Tagline is required.';
    if (!payload.hero_title) {
      nextErrors.hero_title = 'Enter at least one hero headline line.';
    }
    if (!payload.hero_description) {
      nextErrors.hero_description = 'Hero description is required.';
    }
    if (!payload.email) {
      nextErrors.email = 'Email is required.';
    } else if (!isValidEmail(payload.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!payload.location) nextErrors.location = 'Location is required.';
    if (!payload.github) {
      nextErrors.github = 'GitHub URL is required.';
    } else if (!isValidHttpUrl(payload.github)) {
      nextErrors.github = 'Enter a valid http(s):// URL.';
    }
    if (!payload.linkedin) {
      nextErrors.linkedin = 'LinkedIn URL is required.';
    } else if (!isValidHttpUrl(payload.linkedin)) {
      nextErrors.linkedin = 'Enter a valid http(s):// URL.';
    }
    if (!payload.resume_url) {
      nextErrors.resume_url = 'Resume URL or uploaded PDF path is required.';
    } else if (!isValidResumeUrl(payload.resume_url)) {
      nextErrors.resume_url =
        'Enter a valid /uploads/resumes/*.pdf path or an http(s):// URL.';
    }
    return nextErrors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const payload = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      hero_title: serializeHeroTitleLines(heroLines),
      hero_description: form.hero_description.trim(),
      email: form.email.trim(),
      github: form.github.trim(),
      linkedin: form.linkedin.trim(),
      location: form.location.trim(),
      resume_url: form.resume_url.trim(),
      status: form.status.trim(),
    };

    const clientErrors = validateProfile(payload);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      notify('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const res = exists
        ? await updatePersonalInfo(payload)
        : await createPersonalInfo(payload);
      const saved = { ...EMPTY_PROFILE, ...(res.data || payload) };
      syncFormState(saved);
      setInitial(saved);
      setExists(true);
      notify('Profile updated and live on portfolio.');
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
      }
      notify(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="cms-editor-pane">
        <div className="cms-empty-state">Loading personal profile...</div>
      </main>
    );
  }

  const selectedStatusValue = useCustomStatus
    ? CUSTOM_STATUS_VALUE
    : PRESET_STATUS_VALUES.has(form.status)
      ? form.status
      : CUSTOM_STATUS_VALUE;

  const resolvedResumeHref = form.resume_url
    ? resolveAssetUrl(form.resume_url)
    : '';

  return (
    <main className="cms-editor-pane">
      <div className="cms-editor-header">
        <div className="cms-editor-title-group">
          <h2 className="cms-pane-title">Personal Profile</h2>
          <span className="cms-code-badge">
            {exists ? 'Live on Portfolio' : 'New Profile'}
          </span>
        </div>
        {resolvedResumeHref && (
          <a
            href={resolvedResumeHref}
            target="_blank"
            rel="noreferrer"
            className="cms-topbar-link"
          >
            <span>Open Resume</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>

      <form
        className="cms-editor-scroll"
        id="profile-editor-form"
        onSubmit={handleSave}
        noValidate
      >
        <div className="cms-form-container">
          <div className="cms-grid-12">
            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-name">
                Full Name <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <input
                id="profile-name"
                className={`cms-input ${errors.name ? 'cms-input-error' : ''}`}
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'profile-name-error' : undefined}
                required
              />
              {errors.name && (
                <span id="profile-name-error" className="cms-field-error" role="alert">
                  {errors.name}
                </span>
              )}
            </div>

            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-status-select">
                Availability Status <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <select
                id="profile-status-select"
                className={`cms-select ${errors.status ? 'cms-input-error' : ''}`}
                value={selectedStatusValue}
                onChange={(e) => handleStatusSelectChange(e.target.value)}
                aria-invalid={Boolean(errors.status)}
              >
                {AVAILABILITY_STATUS_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
                <option value={CUSTOM_STATUS_VALUE}>Custom status...</option>
              </select>
              {selectedStatusValue === CUSTOM_STATUS_VALUE && (
                <input
                  id="profile-status"
                  className={`cms-input mono ${errors.status ? 'cms-input-error' : ''}`}
                  type="text"
                  placeholder="e.g. OPEN_TO_INTERNSHIPS"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  aria-label="Custom availability status"
                  aria-invalid={Boolean(errors.status)}
                  aria-describedby={errors.status ? 'profile-status-error' : undefined}
                  required
                />
              )}
              <span className="cms-field-hint">
                Displayed in the hero profile terminal card.
              </span>
              {errors.status && (
                <span id="profile-status-error" className="cms-field-error" role="alert">
                  {errors.status}
                </span>
              )}
            </div>
          </div>

          <div className="cms-field">
            <label className="cms-label" htmlFor="profile-tagline">
              Tagline <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <input
              id="profile-tagline"
              className={`cms-input ${errors.tagline ? 'cms-input-error' : ''}`}
              type="text"
              value={form.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              aria-invalid={Boolean(errors.tagline)}
              aria-describedby={errors.tagline ? 'profile-tagline-error' : undefined}
              required
            />
            {errors.tagline && (
              <span id="profile-tagline-error" className="cms-field-error" role="alert">
                {errors.tagline}
              </span>
            )}
          </div>

          <div className="cms-field">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <label className="cms-label" htmlFor="profile-hero-line-0">
                Hero Title Lines <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                className="cms-btn cms-btn-secondary cms-btn-sm"
                onClick={addHeroLine}
              >
                <Plus size={13} />
                <span>Add Line</span>
              </button>
            </div>
            <div className="cms-hero-lines-list">
              {heroLines.map((line, index) => (
                <div key={`hero-line-${index}`} className="cms-hero-line-row">
                  <span className={`cms-hero-line-badge ${index === 1 ? 'accent' : ''}`}>
                    {index === 1 ? 'LINE 2 · ACCENT' : `LINE ${index + 1}`}
                  </span>
                  <input
                    id={`profile-hero-line-${index}`}
                    className={`cms-input ${errors.hero_title ? 'cms-input-error' : ''}`}
                    type="text"
                    value={line}
                    placeholder={
                      index === 0
                        ? 'Crafting'
                        : index === 1
                          ? 'Efficient'
                          : index === 2
                            ? 'Code'
                            : `Headline line ${index + 1}`
                    }
                    onChange={(e) => updateHeroLine(index, e.target.value)}
                    aria-invalid={Boolean(errors.hero_title)}
                  />
                  {heroLines.length > 1 && (
                    <button
                      type="button"
                      className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                      onClick={() => removeHeroLine(index)}
                      aria-label={`Remove hero line ${index + 1}`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <span className="cms-field-hint">
              Each row renders on a separate line in the hero headline (Line 2 is highlighted).
            </span>
            {errors.hero_title && (
              <span className="cms-field-error" role="alert">
                {errors.hero_title}
              </span>
            )}
          </div>

          <div className="cms-field">
            <label className="cms-label" htmlFor="profile-hero-desc">
              Hero Description <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <textarea
              id="profile-hero-desc"
              className={`cms-textarea ${errors.hero_description ? 'cms-input-error' : ''}`}
              rows={3}
              value={form.hero_description}
              onChange={(e) => updateField('hero_description', e.target.value)}
              aria-invalid={Boolean(errors.hero_description)}
              aria-describedby={errors.hero_description ? 'profile-hero-desc-error' : undefined}
              required
            />
            {errors.hero_description && (
              <span id="profile-hero-desc-error" className="cms-field-error" role="alert">
                {errors.hero_description}
              </span>
            )}
          </div>

          <div className="cms-grid-12">
            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-email">
                Email <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <input
                id="profile-email"
                className={`cms-input ${errors.email ? 'cms-input-error' : ''}`}
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'profile-email-error' : undefined}
                required
              />
              {errors.email && (
                <span id="profile-email-error" className="cms-field-error" role="alert">
                  {errors.email}
                </span>
              )}
            </div>
            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-location">
                Location <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <input
                id="profile-location"
                className={`cms-input ${errors.location ? 'cms-input-error' : ''}`}
                type="text"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
                aria-invalid={Boolean(errors.location)}
                aria-describedby={errors.location ? 'profile-location-error' : undefined}
                required
              />
              {errors.location && (
                <span id="profile-location-error" className="cms-field-error" role="alert">
                  {errors.location}
                </span>
              )}
            </div>
          </div>

          <div className="cms-grid-12">
            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-github">
                GitHub URL <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <input
                id="profile-github"
                className={`cms-input ${errors.github ? 'cms-input-error' : ''}`}
                type="url"
                placeholder="https://github.com/username"
                value={form.github}
                onChange={(e) => updateField('github', e.target.value)}
                aria-invalid={Boolean(errors.github)}
                aria-describedby={errors.github ? 'profile-github-error' : undefined}
                required
              />
              {errors.github && (
                <span id="profile-github-error" className="cms-field-error" role="alert">
                  {errors.github}
                </span>
              )}
            </div>
            <div className="cms-col-6 cms-field">
              <label className="cms-label" htmlFor="profile-linkedin">
                LinkedIn URL <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <input
                id="profile-linkedin"
                className={`cms-input ${errors.linkedin ? 'cms-input-error' : ''}`}
                type="url"
                placeholder="https://linkedin.com/in/username"
                value={form.linkedin}
                onChange={(e) => updateField('linkedin', e.target.value)}
                aria-invalid={Boolean(errors.linkedin)}
                aria-describedby={errors.linkedin ? 'profile-linkedin-error' : undefined}
                required
              />
              {errors.linkedin && (
                <span id="profile-linkedin-error" className="cms-field-error" role="alert">
                  {errors.linkedin}
                </span>
              )}
            </div>
          </div>

          <FileUploadDropzone
            label="Resume PDF"
            folder="resumes"
            accept="application/pdf"
            buttonText="Upload Resume PDF"
            currentUrl={resolvedResumeHref}
            isPdf
            onUploaded={(url, fileData) => {
              const nextResumeUrl = fileData?.file_url || url;
              updateField('resume_url', nextResumeUrl);
              notify('Resume PDF uploaded to resumes folder. Save Changes to apply.');
            }}
            onError={(msg) => notify(msg, 'error')}
          />

          <div className="cms-field">
            <label className="cms-label" htmlFor="profile-resume-url">
              Resume URL or Uploaded Path <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <input
              id="profile-resume-url"
              className={`cms-input mono ${errors.resume_url ? 'cms-input-error' : ''}`}
              type="text"
              placeholder="/uploads/resumes/resume.pdf or https://example.com/resume.pdf"
              value={form.resume_url}
              onChange={(e) => updateField('resume_url', e.target.value)}
              aria-invalid={Boolean(errors.resume_url)}
              aria-describedby={
                errors.resume_url ? 'profile-resume-url-error' : 'profile-resume-url-hint'
              }
              required
            />
            <span id="profile-resume-url-hint" className="cms-field-hint">
              Accepts an uploaded /uploads/resumes/*.pdf path or a full http(s):// URL.
            </span>
            {errors.resume_url && (
              <span id="profile-resume-url-error" className="cms-field-error" role="alert">
                {errors.resume_url}
              </span>
            )}
          </div>
        </div>
      </form>

      <footer className="cms-editor-footer">
        <div className="cms-footer-actions">
          <button
            type="button"
            className="cms-btn cms-btn-secondary"
            onClick={() => syncFormState(initial)}
            disabled={saving}
          >
            Discard
          </button>
          <button
            type="submit"
            form="profile-editor-form"
            className="cms-btn cms-btn-primary"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </footer>
    </main>
  );
}
