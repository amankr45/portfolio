import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import {
  createProject,
  deleteProject,
  getProjects,
  updateProject,
} from '../../../api';
import {
  extractFieldErrors,
  isValidHttpUrl,
} from '../../../utils/adminFormValidation';
import FileUploadDropzone from '../FileUploadDropzone';

const EMPTY_PROJECT = {
  title: '',
  code_name: '',
  status: 'DEPLOYED',
  featured: false,
  description: '',
  github_url: '',
  live_url: '',
  image_url: '',
  display_order: 0,
  technologies: [],
  highlights: [],
};

const statusPillClass = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'DEPLOYED') return 'primary';
  if (s === 'ACTIVE') return 'secondary';
  if (s === 'IN_DEV') return 'tertiary';
  return 'muted';
};

const mapProjectToForm = (project) => ({
  title: project.title || '',
  code_name: project.code_name || '',
  status: project.status || 'DEPLOYED',
  featured: Boolean(project.featured),
  description: project.description || '',
  github_url: project.github_url || '',
  live_url: project.live_url || '',
  image_url: project.image_url || '',
  display_order: project.display_order ?? 0,
  technologies: (project.technologies || []).map((t) =>
    typeof t === 'string' ? t : t.technology
  ),
  highlights: (project.highlights || []).map((h) =>
    typeof h === 'string' ? h : h.highlight
  ),
});

export default function ProjectsTab({ notify }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [errors, setErrors] = useState({});
  const [techInput, setTechInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProjects = async (selectIdAfter) => {
    setLoading(true);
    try {
      const response = await getProjects();
      const list = response.data || [];
      setProjects(list);

      if (selectIdAfter) {
        const found = list.find((p) => p.id === selectIdAfter);
        if (found) {
          setSelectedId(found.id);
          setIsNew(false);
          setForm(mapProjectToForm(found));
          setErrors({});
          return;
        }
      }

      if (list.length > 0 && !isNew) {
        const current = list.find((p) => p.id === selectedId) || list[0];
        setSelectedId(current.id);
        setForm(mapProjectToForm(current));
        setErrors({});
      } else if (list.length === 0) {
        setSelectedId(null);
        setIsNew(true);
        setForm(EMPTY_PROJECT);
        setErrors({});
      }
    } catch (err) {
      notify(err?.message || 'Failed to load projects.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.code_name.toLowerCase().includes(q) ||
        (p.status || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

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

  const handleSelect = (project) => {
    setIsNew(false);
    setSelectedId(project.id);
    setForm(mapProjectToForm(project));
    setErrors({});
    setTechInput('');
    setHighlightInput('');
  };

  const handleNew = () => {
    setIsNew(true);
    setSelectedId(null);
    setForm({ ...EMPTY_PROJECT, display_order: projects.length });
    setErrors({});
    setTechInput('');
    setHighlightInput('');
  };

  const handleDiscard = () => {
    setErrors({});
    if (isNew) {
      if (projects.length > 0) {
        handleSelect(projects[0]);
      } else {
        setForm(EMPTY_PROJECT);
      }
    } else {
      const existing = projects.find((p) => p.id === selectedId);
      if (existing) setForm(mapProjectToForm(existing));
    }
  };

  const addTech = () => {
    const val = techInput.trim();
    if (!val) return;
    if (!form.technologies.includes(val)) {
      setForm((prev) => ({
        ...prev,
        technologies: [...prev.technologies, val],
      }));
    }
    setTechInput('');
  };

  const removeTech = (tech) => {
    setForm((prev) => ({
      ...prev,
      technologies: prev.technologies.filter((t) => t !== tech),
    }));
  };

  const addHighlight = () => {
    const val = highlightInput.trim();
    if (!val) return;
    setForm((prev) => ({
      ...prev,
      highlights: [...prev.highlights, val],
    }));
    setHighlightInput('');
  };

  const removeHighlight = (index) => {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== index),
    }));
  };

  const validateProject = (payload) => {
    const nextErrors = {};
    if (!payload.title) {
      nextErrors.title = 'Project title is required.';
    } else if (payload.title.length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (payload.title.length > 200) {
      nextErrors.title = 'Title must be at most 200 characters.';
    }

    if (!payload.code_name) {
      nextErrors.code_name = 'Code name is required.';
    } else if (payload.code_name.length < 3) {
      nextErrors.code_name = 'Code name must be at least 3 characters.';
    } else if (payload.code_name.length > 100) {
      nextErrors.code_name = 'Code name must be at most 100 characters.';
    }

    if (!payload.description) {
      nextErrors.description = 'Description is required.';
    } else if (payload.description.length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    } else if (payload.description.length > 3000) {
      nextErrors.description = 'Description must be at most 3000 characters.';
    }

    if (!payload.github_url) {
      nextErrors.github_url = 'GitHub URL is required.';
    } else if (!isValidHttpUrl(payload.github_url)) {
      nextErrors.github_url = 'Enter a valid http(s):// URL.';
    }

    if (payload.live_url && !isValidHttpUrl(payload.live_url)) {
      nextErrors.live_url = 'Enter a valid http(s):// URL.';
    }

    if (payload.image_url && !isValidHttpUrl(payload.image_url)) {
      nextErrors.image_url = 'Enter a valid http(s):// URL.';
    }

    if (Number.isNaN(Number(form.display_order)) || Number(form.display_order) < 0) {
      nextErrors.display_order = 'Display order must be 0 or higher.';
    }

    return nextErrors;
  };

  const handleSave = async (event) => {
    event?.preventDefault();
    const payload = {
      title: form.title.trim(),
      code_name: form.code_name.trim(),
      description: form.description.trim(),
      github_url: form.github_url.trim(),
      live_url: form.live_url.trim() || null,
      image_url: form.image_url.trim() || null,
      status: form.status,
      featured: Boolean(form.featured),
      display_order: Number(form.display_order) || 0,
      technologies: form.technologies.map((technology) => ({ technology })),
      highlights: form.highlights.map((highlight) => ({ highlight })),
    };

    const clientErrors = validateProject(payload);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      notify('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      if (isNew) {
        const res = await createProject(payload);
        notify('Project created successfully.');
        await loadProjects(res.data?.id);
      } else {
        const res = await updateProject(selectedId, payload);
        notify('Project updated successfully.');
        await loadProjects(res.data?.id || selectedId);
      }
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
      }
      notify(err?.message || 'Failed to save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !selectedId) return;
    setSaving(true);
    try {
      await deleteProject(selectedId);
      notify('Project deleted.');
      setSelectedId(null);
      await loadProjects();
    } catch (err) {
      notify(err?.message || 'Failed to delete project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="cms-list-pane">
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Projects</h1>
            <button
              type="button"
              className="cms-btn cms-btn-primary cms-btn-sm"
              onClick={handleNew}
            >
              <Plus size={14} />
              <span>New Project</span>
            </button>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <div className="cms-empty-state">Loading projects...</div>
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">No projects found.</div>
          ) : (
            filtered.map((project) => (
              <button
                key={project.id}
                type="button"
                className={`cms-list-row ${
                  !isNew && selectedId === project.id ? 'selected' : ''
                }`}
                onClick={() => handleSelect(project)}
              >
                <span className="cms-row-title">{project.title}</span>
                <div className="cms-row-meta">
                  <span className="cms-row-code">{project.code_name}</span>
                  <span
                    className={`cms-status-pill ${statusPillClass(project.status)}`}
                  >
                    {project.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <main className="cms-editor-pane">
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <h2 className="cms-pane-title">
              {isNew ? 'New Project' : 'Edit Project'}
            </h2>
            {form.code_name && (
              <span className="cms-code-badge">{form.code_name}</span>
            )}
          </div>
          {!isNew && selectedId && (
            <button
              type="button"
              className="cms-btn cms-btn-danger-ghost cms-btn-sm"
              onClick={handleDelete}
              disabled={saving}
            >
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          )}
        </div>

        <form
          className="cms-editor-scroll"
          id="project-editor-form"
          onSubmit={handleSave}
          noValidate
        >
          <div className="cms-form-container">
            <div className="cms-grid-12">
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="project-title">
                  Title <span className="cms-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="project-title"
                  className={`cms-input ${errors.title ? 'cms-input-error' : ''}`}
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Personal Portfolio Website"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'project-title-error' : 'project-title-hint'}
                  required
                />
                <span id="project-title-hint" className="cms-field-hint">
                  3–200 characters
                </span>
                {errors.title && (
                  <span id="project-title-error" className="cms-field-error" role="alert">
                    {errors.title}
                  </span>
                )}
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="project-codename">
                  Code Name <span className="cms-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="project-codename"
                  className={`cms-input mono ${errors.code_name ? 'cms-input-error' : ''}`}
                  type="text"
                  value={form.code_name}
                  onChange={(e) => updateField('code_name', e.target.value)}
                  placeholder="PROJECT_FOLIO"
                  aria-invalid={Boolean(errors.code_name)}
                  aria-describedby={
                    errors.code_name ? 'project-codename-error' : 'project-codename-hint'
                  }
                  required
                />
                <span id="project-codename-hint" className="cms-field-hint">
                  3–100 characters
                </span>
                {errors.code_name && (
                  <span id="project-codename-error" className="cms-field-error" role="alert">
                    {errors.code_name}
                  </span>
                )}
              </div>
            </div>

            <div className="cms-grid-12" style={{ alignItems: 'end' }}>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-status">
                  Status <span className="cms-required" aria-hidden="true">*</span>
                </label>
                <select
                  id="project-status"
                  className="cms-select mono accent-text"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  <option value="DEPLOYED">DEPLOYED</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="IN_DEV">IN_DEV</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div className="cms-col-6">
                <div className="cms-toggle-card">
                  <div>
                    <span className="cms-toggle-title">Featured Project</span>
                    <span className="cms-toggle-sub">
                      Pin to portfolio homepage
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.featured}
                    aria-label="Toggle Featured Project"
                    className={`cms-switch ${form.featured ? 'checked' : ''}`}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, featured: !prev.featured }))
                    }
                  >
                    <span className="cms-switch-knob" />
                  </button>
                </div>
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="project-description">
                Description <span className="cms-required" aria-hidden="true">*</span>
              </label>
              <textarea
                id="project-description"
                className={`cms-textarea ${errors.description ? 'cms-input-error' : ''}`}
                rows={3}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the project architecture and impact..."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'project-description-error' : 'project-description-hint'
                }
                required
              />
              <span id="project-description-hint" className="cms-field-hint">
                10–3000 characters ({form.description.trim().length} entered)
              </span>
              {errors.description && (
                <span id="project-description-error" className="cms-field-error" role="alert">
                  {errors.description}
                </span>
              )}
            </div>

            <div className="cms-grid-12">
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-github">
                  GitHub URL <span className="cms-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="project-github"
                  className={`cms-input ${errors.github_url ? 'cms-input-error' : ''}`}
                  type="url"
                  value={form.github_url}
                  onChange={(e) => updateField('github_url', e.target.value)}
                  placeholder="https://github.com/amankr45/portfolio"
                  aria-invalid={Boolean(errors.github_url)}
                  aria-describedby={errors.github_url ? 'project-github-error' : undefined}
                  required
                />
                <span className="cms-field-hint">Full http(s):// repository URL</span>
                {errors.github_url && (
                  <span id="project-github-error" className="cms-field-error" role="alert">
                    {errors.github_url}
                  </span>
                )}
              </div>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-live">
                  Live URL
                </label>
                <input
                  id="project-live"
                  className={`cms-input ${errors.live_url ? 'cms-input-error' : ''}`}
                  type="url"
                  value={form.live_url}
                  onChange={(e) => updateField('live_url', e.target.value)}
                  placeholder="https://aman.dev"
                  aria-invalid={Boolean(errors.live_url)}
                  aria-describedby={errors.live_url ? 'project-live-error' : undefined}
                />
                <span className="cms-field-hint">Optional http(s):// demo URL</span>
                {errors.live_url && (
                  <span id="project-live-error" className="cms-field-error" role="alert">
                    {errors.live_url}
                  </span>
                )}
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="tech-stack-input">
                Tech Stack
              </label>
              <div className="cms-chips-box">
                {form.technologies.map((tech) => (
                  <span key={tech} className="cms-chip">
                    <span>{tech}</span>
                    <button
                      type="button"
                      className="cms-chip-remove"
                      aria-label={`Remove ${tech}`}
                      onClick={() => removeTech(tech)}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                <input
                  id="tech-stack-input"
                  type="text"
                  className="cms-chip-input"
                  placeholder="+ Add technology (press Enter)..."
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTech();
                    }
                  }}
                />
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="project-highlight-input">
                Key Highlights
              </label>
              <div className="cms-highlights-list">
                {form.highlights.map((item, idx) => (
                  <div key={`${item}-${idx}`} className="cms-highlight-row">
                    <input
                      className="cms-input"
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const updated = [...form.highlights];
                        updated[idx] = e.target.value;
                        setForm({ ...form, highlights: updated });
                      }}
                    />
                    <button
                      type="button"
                      className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                      onClick={() => removeHighlight(idx)}
                      aria-label="Remove highlight"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                <div className="cms-highlight-row">
                  <input
                    id="project-highlight-input"
                    className="cms-input"
                    type="text"
                    placeholder="+ Add highlight..."
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary cms-btn-sm"
                    onClick={addHighlight}
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <FileUploadDropzone
              label="Project Image"
              folder="projects"
              accept="image/png,image/jpeg,image/webp"
              buttonText="Upload Image"
              currentUrl={form.image_url}
              onUploaded={(url) => {
                updateField('image_url', url);
                notify('Project image uploaded. Click Save Changes to persist.');
              }}
              onError={(msg) => notify(msg, 'error')}
            />

            <div className="cms-grid-12">
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="project-image-url">
                  Image URL
                </label>
                <input
                  id="project-image-url"
                  className={`cms-input mono ${errors.image_url ? 'cms-input-error' : ''}`}
                  type="url"
                  value={form.image_url}
                  onChange={(e) => updateField('image_url', e.target.value)}
                  placeholder="https://..."
                  aria-invalid={Boolean(errors.image_url)}
                  aria-describedby={errors.image_url ? 'project-image-url-error' : undefined}
                />
                {errors.image_url && (
                  <span id="project-image-url-error" className="cms-field-error" role="alert">
                    {errors.image_url}
                  </span>
                )}
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="project-order">
                  Display Order
                </label>
                <input
                  id="project-order"
                  className={`cms-input mono ${errors.display_order ? 'cms-input-error' : ''}`}
                  type="number"
                  min={0}
                  value={form.display_order}
                  onChange={(e) => updateField('display_order', e.target.value)}
                  aria-invalid={Boolean(errors.display_order)}
                  aria-describedby={errors.display_order ? 'project-order-error' : undefined}
                />
                <span className="cms-field-hint">0 or higher</span>
                {errors.display_order && (
                  <span id="project-order-error" className="cms-field-error" role="alert">
                    {errors.display_order}
                  </span>
                )}
              </div>
            </div>
          </div>
        </form>

        <footer className="cms-editor-footer">
          <div className="cms-footer-actions">
            <button
              type="button"
              className="cms-btn cms-btn-secondary"
              onClick={handleDiscard}
              disabled={saving}
            >
              Discard
            </button>
            <button
              type="submit"
              form="project-editor-form"
              className="cms-btn cms-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </footer>
      </main>
    </>
  );
}
