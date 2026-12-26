import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  createPersonalInfo,
  getPersonalInfo,
  updatePersonalInfo,
} from '../../../api';
import FileUploadDropzone from '../FileUploadDropzone';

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

const normalizeProfile = (data = {}) => ({
  name: data.name ?? '',
  tagline: data.tagline ?? '',
  hero_title: data.hero_title ?? '',
  hero_description: data.hero_description ?? '',
  email: data.email ?? '',
  github: data.github ?? '',
  linkedin: data.linkedin ?? '',
  location: data.location ?? '',
  resume_url: data.resume_url ?? '',
  status: data.status ?? 'AVAILABLE_FOR_OPPORTUNITIES',
});

export default function ProfileTab({ notify, onDirtyChange }) {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [initial, setInitial] = useState(EMPTY_PROFILE);
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isDirty = useMemo(
    () =>
      JSON.stringify(normalizeProfile(form)) !==
      JSON.stringify(normalizeProfile(initial)),
    [form, initial]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange?.(false);
  }, [onDirtyChange]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const response = await getPersonalInfo();
      const data = response.data || EMPTY_PROFILE;
      setForm(data);
      setInitial(data);
      setExists(true);
    } catch (err) {
      if (err?.status === 404) {
        setExists(false);
        setForm(EMPTY_PROFILE);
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

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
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
      };
      const res = exists
        ? await updatePersonalInfo(payload)
        : await createPersonalInfo(payload);
      setForm(res.data);
      setInitial(res.data);
      setExists(true);
      notify('Profile updated and live on portfolio.');
    } catch (err) {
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

  return (
    <main className="cms-editor-pane">
      <div className="cms-editor-header">
        <div className="cms-editor-title-group">
          <h2 className="cms-pane-title">Personal Profile</h2>
          <span className="cms-code-badge">PUT /personal-info</span>
          {isDirty && (
            <span className="cms-unsaved-badge">
              <span className="cms-unsaved-dot" aria-hidden="true" />
              Unsaved changes
            </span>
          )}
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
              <input
                id="profile-status"
                className="cms-input mono"
                type="text"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                required
              />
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
              type="url"
              value={form.resume_url}
              onChange={(e) => setForm({ ...form, resume_url: e.target.value })}
              required
            />
          </div>
        </div>
      </form>

      <footer className="cms-editor-footer">
        {isDirty && (
          <div className="cms-footer-status">
            <span className="cms-unsaved-dot" aria-hidden="true" />
            <span>Unsaved changes</span>
          </div>
        )}
        <div className="cms-footer-actions">
          <button
            type="button"
            className="cms-btn cms-btn-secondary"
            onClick={() => setForm(initial)}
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
