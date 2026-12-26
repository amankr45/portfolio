import React, { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  ExternalLink,
  Globe,
  Link2,
  Mail,
  Plus,
  X,
} from 'lucide-react';
import {
  createPersonalInfo,
  getPersonalInfo,
  getProjects,
  getSocialLinks,
  updatePersonalInfo,
} from '../../../api';
import * as mockData from '../../../data/mock';
import {
  adaptSocialLinks,
  normalizeProfileItems,
} from '../../../utils/portfolioAdapter';
import { GitHubIcon, LinkedInIcon } from '../../BrandIcons';
import FileUploadDropzone from '../FileUploadDropzone';

const MAX_LIST_ITEMS = 6;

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
  about_bio: '',
  about_highlights: [],
  hero_metrics: [],
};

const normalizeFormProfile = (data = {}) => ({
  name: data?.name ?? '',
  tagline: data?.tagline ?? '',
  hero_title: data?.hero_title ?? '',
  hero_description: data?.hero_description ?? '',
  email: data?.email ?? '',
  github: data?.github ?? '',
  linkedin: data?.linkedin ?? '',
  location: data?.location ?? '',
  resume_url: data?.resume_url ?? '',
  status: data?.status ?? 'AVAILABLE_FOR_OPPORTUNITIES',
  about_bio: data?.about_bio ?? '',
  about_highlights: Array.isArray(data?.about_highlights)
    ? data.about_highlights.map((item) => ({
        label: item?.label ?? '',
        value: item?.value ?? '',
      }))
    : [],
  hero_metrics: Array.isArray(data?.hero_metrics)
    ? data.hero_metrics.map((item) => ({
        label: item?.label ?? '',
        value: item?.value ?? '',
      }))
    : [],
});

const renderPreviewSocialIcon = (link, size = 14) => {
  const key = `${link?.icon || ''} ${link?.platform || ''}`.toLowerCase();
  if (key.includes('github')) return <GitHubIcon size={size} />;
  if (key.includes('linkedin')) return <LinkedInIcon size={size} />;
  if (key.includes('mail') || key.includes('email')) return <Mail size={size} />;
  if (
    key.includes('code') ||
    key.includes('leetcode') ||
    key.includes('hackerrank') ||
    key.includes('codeforces')
  ) {
    return <Code2 size={size} />;
  }
  if (key.includes('globe') || key.includes('web') || key.includes('site')) {
    return <Globe size={size} />;
  }
  return <Link2 size={size} />;
};

export default function ProfileTab({ notify }) {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [initial, setInitial] = useState(EMPTY_PROFILE);
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedLabel, setLastSavedLabel] = useState('Synced');
  const [featuredSocialLinks, setFeaturedSocialLinks] = useState([]);
  const [projectsCount, setProjectsCount] = useState(mockData.projectsData.length);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const [profileRes, socialRes, projectsRes] = await Promise.allSettled([
        getPersonalInfo(),
        getSocialLinks(),
        getProjects(),
      ]);

      if (profileRes.status === 'fulfilled') {
        const normalized = normalizeFormProfile(profileRes.value.data);
        setForm(normalized);
        setInitial(normalized);
        setExists(true);
      } else if (profileRes.reason?.status === 404) {
        setExists(false);
        setForm(EMPTY_PROFILE);
        setInitial(EMPTY_PROFILE);
      } else {
        notify(
          profileRes.reason?.message || 'Failed to load profile.',
          'error'
        );
      }

      if (socialRes.status === 'fulfilled' && Array.isArray(socialRes.value.data)) {
        setFeaturedSocialLinks(adaptSocialLinks(socialRes.value.data));
      }

      if (projectsRes.status === 'fulfilled' && Array.isArray(projectsRes.value.data)) {
        setProjectsCount(projectsRes.value.data.length);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initial),
    [form, initial]
  );

  const updateListItem = (field, index, key, value) => {
    setForm((prev) => {
      const next = [...prev[field]];
      next[index] = { ...next[index], [key]: value };
      return { ...prev, [field]: next };
    });
  };

  const addListItem = (field) => {
    setForm((prev) => {
      if (prev[field].length >= MAX_LIST_ITEMS) return prev;
      return {
        ...prev,
        [field]: [...prev[field], { label: '', value: '' }],
      };
    });
  };

  const removeListItem = (field, index) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const invalidHighlight = form.about_highlights.some(
      (item) => !item.label.trim() || !item.value.trim()
    );
    if (invalidHighlight) {
      notify(
        'Each About highlight requires both a non-empty label and value.',
        'error'
      );
      return;
    }

    const invalidMetric = form.hero_metrics.some(
      (item) => !item.label.trim() || !item.value.trim()
    );
    if (invalidMetric) {
      notify(
        'Each Hero metric requires both a non-empty label and value.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const trimmedBio = form.about_bio.trim();
      const cleanedHighlights = form.about_highlights.map((item) => ({
        label: item.label.trim(),
        value: item.value.trim(),
      }));
      const cleanedMetrics = form.hero_metrics.map((item) => ({
        label: item.label.trim(),
        value: item.value.trim(),
      }));

      const payload = {
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        hero_title: form.hero_title.trim(),
        hero_description: form.hero_description.trim(),
        email: form.email.trim(),
        github: form.github.trim(),
        linkedin: form.linkedin.trim(),
        location: form.location.trim(),
        resume_url: form.resume_url.trim(),
        status: form.status.trim(),
        about_bio: trimmedBio || null,
        about_highlights: cleanedHighlights.length > 0 ? cleanedHighlights : null,
        hero_metrics: cleanedMetrics.length > 0 ? cleanedMetrics : null,
      };
      const res = exists
        ? await updatePersonalInfo(payload)
        : await createPersonalInfo(payload);
      const normalized = normalizeFormProfile(res.data);
      setForm(normalized);
      setInitial(normalized);
      setExists(true);
      setLastSavedLabel('Last saved: Just now');
      notify('Profile updated and live on portfolio.');
    } catch (err) {
      notify(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const previewBio =
    form.about_bio.trim() || mockData.aboutData.description;

  const previewHighlights = useMemo(() => {
    const valid = normalizeProfileItems(form.about_highlights);
    return valid.length > 0 ? valid : mockData.aboutData.highlights;
  }, [form.about_highlights]);

  const previewMetrics = useMemo(() => {
    const computedProjectsMetric = {
      label: 'Projects Built',
      value: `${projectsCount}+`,
    };
    const valid = normalizeProfileItems(form.hero_metrics);
    if (valid.length > 0) {
      const hasProjectsOverride = valid.some(
        (m) => m.label.toLowerCase() === 'projects built'
      );
      return hasProjectsOverride || valid.length >= MAX_LIST_ITEMS
        ? valid
        : [...valid, computedProjectsMetric];
    }
    return [
      { label: 'Problems Solved', value: '100+' },
      computedProjectsMetric,
      { label: 'Stack', value: 'Full Stack' },
    ];
  }, [form.hero_metrics, projectsCount]);

  if (loading) {
    return (
      <main className="cms-editor-pane">
        <div className="cms-empty-state">Loading personal profile...</div>
      </main>
    );
  }

  return (
    <div className="cms-profile-layout">
      <main className="cms-editor-pane cms-profile-editor">
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <div>
              <h2 className="cms-pane-title">Personal Profile</h2>
              <p className="cms-pane-subtitle">
                Configure your public developer identity, bio, highlights, and key portfolio metrics.
              </p>
            </div>
            <span className="cms-code-badge">PUT /personal-info</span>
          </div>
          {form.resume_url && (
            <a
              href={form.resume_url}
              target="_blank"
              rel="noreferrer"
              className="cms-topbar-link"
            >
              <span>Open Resume</span>
              <ExternalLink size={14} />
            </a>
          )}
        </div>

        <form className="cms-editor-scroll" id="profile-editor-form" onSubmit={handleSave}>
          <div className="cms-form-container">
            <div className="cms-grid-12">
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-name">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  className="cms-input"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-status">
                  Availability Status
                </label>
                <div className="cms-status-input-wrap">
                  <span className="cms-status-dot" aria-hidden="true" />
                  <input
                    id="profile-status"
                    className="cms-input mono cms-status-input"
                    type="text"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="profile-tagline">
                Tagline
              </label>
              <input
                id="profile-tagline"
                className="cms-input"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                required
              />
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="profile-hero-title">
                Hero Title (comma-separated lines)
              </label>
              <input
                id="profile-hero-title"
                className="cms-input"
                type="text"
                value={form.hero_title}
                onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
                required
              />
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="profile-hero-desc">
                Hero Description
              </label>
              <textarea
                id="profile-hero-desc"
                className="cms-textarea"
                rows={3}
                value={form.hero_description}
                onChange={(e) =>
                  setForm({ ...form, hero_description: e.target.value })
                }
                required
              />
            </div>

            {/* SECTION_02: About Section */}
            <section className="cms-section-card" aria-labelledby="cms-about-heading">
              <div className="cms-section-card-header">
                <h3 id="cms-about-heading" className="cms-section-card-title">
                  About Section
                </h3>
                <span className="cms-section-tag">SECTION_02</span>
              </div>

              <div className="cms-field">
                <label className="cms-label" htmlFor="profile-about-bio">
                  About Bio
                </label>
                <textarea
                  id="profile-about-bio"
                  className="cms-textarea"
                  rows={3}
                  placeholder="Leave blank to display the default biography fallback..."
                  value={form.about_bio}
                  onChange={(e) => setForm({ ...form, about_bio: e.target.value })}
                />
              </div>

              <div className="cms-field">
                <div className="cms-repeater-header">
                  <span className="cms-label">About Highlights</span>
                  <span className="cms-repeater-count">
                    {form.about_highlights.length} / {MAX_LIST_ITEMS} items
                  </span>
                </div>

                {form.about_highlights.length > 0 ? (
                  <div className="cms-repeater-list" id="highlights-list">
                    {form.about_highlights.map((item, idx) => (
                      <div key={idx} className="cms-repeater-row">
                        <input
                          type="text"
                          aria-label={`Highlight ${idx + 1} label`}
                          className="cms-input mono cms-repeater-key"
                          placeholder="FOCUS"
                          maxLength={100}
                          value={item.label}
                          onChange={(e) =>
                            updateListItem('about_highlights', idx, 'label', e.target.value)
                          }
                          required
                        />
                        <input
                          type="text"
                          aria-label={`Highlight ${idx + 1} value`}
                          className="cms-input cms-repeater-val"
                          placeholder="Full-Stack Development"
                          maxLength={255}
                          value={item.value}
                          onChange={(e) =>
                            updateListItem('about_highlights', idx, 'value', e.target.value)
                          }
                          required
                        />
                        <button
                          type="button"
                          aria-label={`Remove highlight ${idx + 1}`}
                          className="cms-icon-remove-btn"
                          onClick={() => removeListItem('about_highlights', idx)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="cms-repeater-hint">
                    No custom highlights saved — visitors see the default 4 highlight cards until you add entries.
                  </p>
                )}

                <div className="cms-repeater-actions">
                  <button
                    type="button"
                    id="add-highlight-btn"
                    className="cms-btn cms-btn-secondary cms-btn-sm"
                    onClick={() => addListItem('about_highlights')}
                    disabled={form.about_highlights.length >= MAX_LIST_ITEMS}
                  >
                    <Plus size={14} />
                    <span>Add Highlight</span>
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION_03: Hero Key Metrics */}
            <section className="cms-section-card" aria-labelledby="cms-metrics-heading">
              <div className="cms-section-card-header">
                <h3 id="cms-metrics-heading" className="cms-section-card-title">
                  Hero Key Metrics
                </h3>
                <span className="cms-section-tag">SECTION_03</span>
              </div>

              <div className="cms-field">
                <div className="cms-repeater-header">
                  <span className="cms-label">Key Metrics</span>
                  <span className="cms-repeater-count">
                    {form.hero_metrics.length} / {MAX_LIST_ITEMS} items
                  </span>
                </div>

                {form.hero_metrics.length > 0 ? (
                  <div className="cms-repeater-list" id="metrics-list">
                    {form.hero_metrics.map((item, idx) => {
                      const isProjectsBuilt =
                        item.label.trim().toLowerCase() === 'projects built';
                      return (
                        <div key={idx} className="cms-repeater-row">
                          <div className="cms-repeater-val-wrap">
                            <input
                              type="text"
                              aria-label={`Metric ${idx + 1} label`}
                              className="cms-input"
                              placeholder="Problems Solved"
                              maxLength={100}
                              value={item.label}
                              onChange={(e) =>
                                updateListItem('hero_metrics', idx, 'label', e.target.value)
                              }
                              required
                            />
                            {isProjectsBuilt && (
                              <span className="cms-auto-badge">Custom override</span>
                            )}
                          </div>
                          <input
                            type="text"
                            aria-label={`Metric ${idx + 1} value`}
                            className="cms-input mono cms-repeater-key"
                            placeholder="100+"
                            maxLength={255}
                            value={item.value}
                            onChange={(e) =>
                              updateListItem('hero_metrics', idx, 'value', e.target.value)
                            }
                            required
                          />
                          <button
                            type="button"
                            aria-label={`Remove metric ${idx + 1}`}
                            className="cms-icon-remove-btn"
                            onClick={() => removeListItem('hero_metrics', idx)}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="cms-repeater-hint">
                    Using default Hero metrics. <strong>Projects Built</strong> ({projectsCount}+) is auto-counted automatically unless you add a custom &ldquo;Projects Built&rdquo; row.
                  </p>
                )}

                <div className="cms-repeater-actions">
                  <button
                    type="button"
                    id="add-metric-btn"
                    className="cms-btn cms-btn-secondary cms-btn-sm"
                    onClick={() => addListItem('hero_metrics')}
                    disabled={form.hero_metrics.length >= MAX_LIST_ITEMS}
                  >
                    <Plus size={14} />
                    <span>Add Metric</span>
                  </button>
                </div>
              </div>
            </section>

            <div className="cms-grid-12">
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-email">
                  Email
                </label>
                <input
                  id="profile-email"
                  className="cms-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-location">
                  Location
                </label>
                <input
                  id="profile-location"
                  className="cms-input"
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="cms-grid-12">
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-github">
                  GitHub URL
                </label>
                <input
                  id="profile-github"
                  className="cms-input"
                  type="url"
                  value={form.github}
                  onChange={(e) => setForm({ ...form, github: e.target.value })}
                  required
                />
              </div>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="profile-linkedin">
                  LinkedIn URL
                </label>
                <input
                  id="profile-linkedin"
                  className="cms-input"
                  type="url"
                  value={form.linkedin}
                  onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                  required
                />
              </div>
            </div>

            <FileUploadDropzone
              label="Resume PDF"
              folder="resumes"
              accept="application/pdf"
              buttonText="Upload Resume PDF"
              currentUrl={form.resume_url}
              isPdf
              onUploaded={(url) => {
                setForm((prev) => ({ ...prev, resume_url: url }));
                notify('Resume PDF uploaded to resumes folder. Save Changes to apply.');
              }}
              onError={(msg) => notify(msg, 'error')}
            />

            <div className="cms-field">
              <label className="cms-label" htmlFor="profile-resume-url">
                Resume URL
              </label>
              <input
                id="profile-resume-url"
                className="cms-input mono"
                type="text"
                value={form.resume_url}
                onChange={(e) => setForm({ ...form, resume_url: e.target.value })}
                required
              />
            </div>
          </div>
        </form>

        <footer className="cms-editor-footer">
          <span className="cms-footer-status">
            {isDirty ? 'Unsaved changes' : lastSavedLabel}
          </span>
          <div className="cms-footer-actions">
            <button
              type="button"
              className="cms-btn cms-btn-secondary"
              onClick={() => setForm(initial)}
              disabled={saving || !isDirty}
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

      {/* Right Live Portfolio Preview Panel */}
      <aside className="cms-preview-pane" aria-label="Live Portfolio Preview">
        <div className="cms-preview-header">
          <h3 className="cms-preview-title">Live Portfolio Preview</h3>
          <span className={`cms-sync-badge ${isDirty ? 'draft' : ''}`}>
            <span className="cms-sync-dot" aria-hidden="true" />
            {isDirty ? 'Draft' : 'Synced'}
          </span>
        </div>

        {/* 1. Compact Hero Card */}
        <div className="cms-preview-card">
          <div className="cms-preview-terminal-bar">
            <div className="cms-preview-dots" aria-hidden="true">
              <span className="dot red" />
              <span className="dot yellow" />
              <span className="dot green" />
              <span className="cms-preview-path">~/aman-dev/hero</span>
            </div>
            <span className="cms-preview-status-pill">
              <span className="cms-sync-dot" aria-hidden="true" />
              {form.status || 'OPEN_TO_WORK'}
            </span>
          </div>

          <div className="cms-preview-identity">
            <div className="cms-preview-name">{form.name || 'Aman Kumar'}</div>
            <p className="cms-preview-desc">
              {form.hero_description || mockData.personalInfo.heroDescription}
            </p>
          </div>

          <div className="cms-preview-metrics-grid">
            {previewMetrics.map((metric, idx) => (
              <div key={idx} className="cms-preview-metric-box">
                <div className="cms-preview-metric-val">{metric.value}</div>
                <div className="cms-preview-metric-label">{metric.label}</div>
              </div>
            ))}
          </div>

          {featuredSocialLinks.length > 0 && (
            <div className="cms-preview-social-pills">
              {featuredSocialLinks.map((link) => (
                <span key={link.id || link.platform} className="cms-preview-pill">
                  <span className="cms-preview-pill-icon">
                    {renderPreviewSocialIcon(link, 13)}
                  </span>
                  <span>{link.platform}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 2. Compact About Card */}
        <div className="cms-preview-card">
          <div className="cms-preview-card-bar">
            <span className="cms-preview-tag">ABOUT_ME</span>
            <span className="cms-preview-file">README.md</span>
          </div>
          <p className="cms-preview-bio">{previewBio}</p>
          <div className="cms-preview-highlights-grid">
            {previewHighlights.map((item, idx) => (
              <div key={idx} className="cms-preview-highlight-box">
                <div className="cms-preview-highlight-label">{item.label}</div>
                <div className="cms-preview-highlight-val">{item.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Compact Footer Bar */}
        <div className="cms-preview-footer-card">
          <span className="cms-preview-footer-name">
            {form.name || 'Aman Kumar'}
          </span>
          <div className="cms-preview-footer-icons">
            {featuredSocialLinks.length > 0 ? (
              featuredSocialLinks.map((link) => (
                <span
                  key={link.id || link.platform}
                  className="cms-preview-footer-icon"
                  title={link.platform}
                >
                  {renderPreviewSocialIcon(link, 15)}
                </span>
              ))
            ) : (
              <>
                <span className="cms-preview-footer-icon" title="GitHub">
                  <GitHubIcon size={15} />
                </span>
                <span className="cms-preview-footer-icon" title="LinkedIn">
                  <LinkedInIcon size={15} />
                </span>
              </>
            )}
            {form.email &&
              !featuredSocialLinks.some(
                (l) =>
                  l.url?.toLowerCase() === `mailto:${form.email.trim().toLowerCase()}`
              ) && (
                <span className="cms-preview-footer-icon" title="Email">
                  <Mail size={15} />
                </span>
              )}
          </div>
        </div>
      </aside>
    </div>
  );
}
