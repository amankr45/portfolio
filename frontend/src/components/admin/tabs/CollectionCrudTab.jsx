import React, { useEffect, useMemo, useState } from 'react';
import {
  AtSign,
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Globe,
  Link2,
  Mail,
  Play,
  Plus,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from '../../BrandIcons';
import {
  extractFieldErrors,
  isValidHttpUrl,
} from '../../../utils/adminFormValidation';
import FileUploadDropzone from '../FileUploadDropzone';

const CUSTOM_OPTION_VALUE = '__custom__';

const ICON_PREVIEW_MAP = {
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  code: Code2,
  mail: Mail,
  globe: Globe,
  twitter: AtSign,
  youtube: Play,
  instagram: Camera,
  terminal: Terminal,
  briefcase: Briefcase,
  book: BookOpen,
  link: Link2,
};

const normalizeOptions = (options = []) =>
  options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

export default function CollectionCrudTab({ config, notify }) {
  const {
    title,
    singular,
    api,
    emptyItem,
    fields,
    getRowTitle,
    getRowCode,
    getRowBadge,
    uploadConfig,
  } = config;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState(emptyItem);
  const [customModes, setCustomModes] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const computeCustomModes = (nextForm) => {
    const nextModes = {};
    fields.forEach((f) => {
      if ((f.type === 'select' || f.type === 'icon') && f.allowCustom) {
        const optionValues = new Set(
          normalizeOptions(f.options).map((opt) => opt.value)
        );
        const val = nextForm[f.name];
        nextModes[f.name] = Boolean(val) && !optionValues.has(val);
      }
    });
    return nextModes;
  };

  const normalizeForForm = (item) => {
    const next = { ...emptyItem };
    fields.forEach((f) => {
      const val = item?.[f.name];
      if (f.type === 'boolean') {
        next[f.name] = Boolean(val);
      } else if (f.type === 'number') {
        next[f.name] = val ?? 0;
      } else {
        next[f.name] = val ?? '';
      }
    });
    fields.forEach((f) => {
      if (f.disabledWhen && next[f.disabledWhen]) {
        next[f.name] = '';
      }
    });
    return next;
  };

  const applyFormState = (nextForm) => {
    setForm(nextForm);
    setCustomModes(computeCustomModes(nextForm));
    setErrors({});
  };

  const loadItems = async (selectIdAfter) => {
    setLoading(true);
    try {
      const res = await api.list();
      const list = res.data || [];
      setItems(list);

      if (selectIdAfter) {
        const found = list.find((i) => i.id === selectIdAfter);
        if (found) {
          setIsNew(false);
          setSelectedId(found.id);
          applyFormState(normalizeForForm(found));
          return;
        }
      }

      if (list.length > 0 && !isNew) {
        const current = list.find((i) => i.id === selectedId) || list[0];
        setSelectedId(current.id);
        applyFormState(normalizeForForm(current));
      } else if (list.length === 0) {
        setIsNew(true);
        setSelectedId(null);
        applyFormState(normalizeForForm(emptyItem));
      }
    } catch (err) {
      notify(err?.message || `Failed to load ${title.toLowerCase()}.`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsNew(false);
    setSelectedId(null);
    setSearch('');
    setErrors({});
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        (getRowTitle(item) || '').toLowerCase().includes(q) ||
        (getRowCode(item) || '').toLowerCase().includes(q)
    );
  }, [items, search, getRowTitle, getRowCode]);

  const handleSelect = (item) => {
    setIsNew(false);
    setSelectedId(item.id);
    applyFormState(normalizeForForm(item));
  };

  const handleNew = () => {
    setIsNew(true);
    setSelectedId(null);
    applyFormState(normalizeForForm({ ...emptyItem, display_order: items.length }));
  };

  const handleDiscard = () => {
    if (isNew) {
      if (items.length > 0) handleSelect(items[0]);
      else applyFormState(normalizeForForm(emptyItem));
    } else {
      const existing = items.find((i) => i.id === selectedId);
      if (existing) applyFormState(normalizeForForm(existing));
    }
  };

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

  const handleToggleBoolean = (field) => {
    const nextValue = !form[field.name];
    setForm((prev) => {
      const next = { ...prev, [field.name]: nextValue };
      if (nextValue && field.clearsField) {
        next[field.clearsField] = '';
      }
      return next;
    });
    clearFieldError(field.name);
    if (nextValue && field.clearsField) {
      clearFieldError(field.clearsField);
    }
  };

  const buildPayload = () => {
    const payload = {};
    fields.forEach((f) => {
      const val = form[f.name];
      if (f.disabledWhen && form[f.disabledWhen]) {
        payload[f.name] = null;
      } else if (f.type === 'boolean') {
        payload[f.name] = Boolean(val);
      } else if (f.type === 'number') {
        payload[f.name] = Number(val) || 0;
      } else {
        const trimmed = typeof val === 'string' ? val.trim() : val;
        payload[f.name] = trimmed === '' ? null : trimmed;
      }
    });
    return payload;
  };

  const validateForm = (payload) => {
    const nextErrors = {};
    fields.forEach((f) => {
      if (f.type === 'boolean') return;
      if (f.disabledWhen && form[f.disabledWhen]) return;

      const value = payload[f.name];
      if (f.type === 'number') {
        const num = Number(form[f.name]);
        if (Number.isNaN(num) || num < 0) {
          nextErrors[f.name] = 'Must be 0 or higher.';
        }
        return;
      }

      const strVal = typeof value === 'string' ? value : '';
      if (f.required && !strVal) {
        nextErrors[f.name] = `${f.label} is required.`;
        return;
      }

      if (strVal) {
        if (f.minLength && strVal.length < f.minLength) {
          nextErrors[f.name] = `Must be at least ${f.minLength} characters.`;
        } else if (f.maxLength && strVal.length > f.maxLength) {
          nextErrors[f.name] = `Must be at most ${f.maxLength} characters.`;
        } else if (f.type === 'url' && !isValidHttpUrl(strVal)) {
          nextErrors[f.name] = 'Enter a valid http(s):// URL.';
        }
      }
    });
    return nextErrors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const payload = buildPayload();
    const clientErrors = validateForm(payload);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      notify('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      if (isNew) {
        const res = await api.create(payload);
        notify(`${singular} created.`);
        await loadItems(res.data?.id);
      } else {
        const res = await api.update(selectedId, payload);
        notify(`${singular} updated.`);
        await loadItems(res.data?.id || selectedId);
      }
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
      }
      notify(err?.message || `Failed to save ${singular.toLowerCase()}.`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !selectedId) return;
    setSaving(true);
    try {
      await api.remove(selectedId);
      notify(`${singular} deleted.`);
      setSelectedId(null);
      await loadItems();
    } catch (err) {
      notify(err?.message || `Failed to delete ${singular.toLowerCase()}.`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const formId = `crud-form-${title.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <>
      <section className="cms-list-pane">
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">{title}</h1>
            <button
              type="button"
              className="cms-btn cms-btn-primary cms-btn-sm"
              onClick={handleNew}
            >
              <Plus size={14} />
              <span>New {singular}</span>
            </button>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder={`Search ${title.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <div className="cms-empty-state">Loading {title.toLowerCase()}...</div>
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">No {title.toLowerCase()} found.</div>
          ) : (
            filtered.map((item) => {
              const badge = getRowBadge ? getRowBadge(item) : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`cms-list-row ${
                    !isNew && selectedId === item.id ? 'selected' : ''
                  }`}
                  onClick={() => handleSelect(item)}
                >
                  <span className="cms-row-title">{getRowTitle(item)}</span>
                  <div className="cms-row-meta">
                    <span className="cms-row-code">{getRowCode(item)}</span>
                    {badge && (
                      <span className={`cms-status-pill ${badge.variant || 'primary'}`}>
                        {badge.label}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      <main className="cms-editor-pane">
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <h2 className="cms-pane-title">
              {isNew ? `New ${singular}` : `Edit ${singular}`}
            </h2>
            {!isNew && selectedId && (
              <span className="cms-code-badge">Saved Record</span>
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
          id={formId}
          onSubmit={handleSave}
          noValidate
        >
          <div className="cms-form-container">
            <div className="cms-grid-12">
              {fields.map((field) => {
                const colClass = `cms-col-${field.col || 12}`;
                const fieldId = `${formId}-${field.name}`;
                const errorMsg = errors[field.name];
                const isDisabled = Boolean(field.disabledWhen && form[field.disabledWhen]);
                const activeHint = isDisabled && field.disabledHint ? field.disabledHint : field.hint;

                if (field.type === 'boolean') {
                  return (
                    <div key={field.name} className={colClass}>
                      <div className="cms-toggle-card">
                        <div>
                          <span className="cms-toggle-title">{field.label}</span>
                          {field.hint && (
                            <span className="cms-toggle-sub">{field.hint}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(form[field.name])}
                          aria-label={field.label}
                          className={`cms-switch ${form[field.name] ? 'checked' : ''}`}
                          onClick={() => handleToggleBoolean(field)}
                        >
                          <span className="cms-switch-knob" />
                        </button>
                      </div>
                    </div>
                  );
                }

                if (field.type === 'select' || field.type === 'icon') {
                  const normalizedOptions = normalizeOptions(field.options);
                  const optionValues = new Set(normalizedOptions.map((o) => o.value));
                  const currentVal = form[field.name] ?? '';
                  const isCustomMode =
                    Boolean(field.allowCustom) &&
                    (Boolean(customModes[field.name]) ||
                      (Boolean(currentVal) && !optionValues.has(currentVal)));
                  const selectValue = isCustomMode ? CUSTOM_OPTION_VALUE : currentVal;
                  const PreviewIcon =
                    field.type === 'icon'
                      ? ICON_PREVIEW_MAP[(currentVal || '').toLowerCase()] || Link2
                      : null;

                  return (
                    <div key={field.name} className={`${colClass} cms-field`}>
                      <label className="cms-label" htmlFor={fieldId}>
                        {field.label}
                        {field.required && (
                          <span className="cms-required" aria-hidden="true">*</span>
                        )}
                      </label>
                      <div className={field.type === 'icon' ? 'cms-icon-picker-row' : undefined}>
                        {field.type === 'icon' && (
                          <span
                            className="cms-icon-preview"
                            title={currentVal ? `Icon preview: ${currentVal}` : 'Default link icon'}
                            aria-hidden="true"
                          >
                            <PreviewIcon size={16} />
                          </span>
                        )}
                        <select
                          id={fieldId}
                          className={`cms-select ${errorMsg ? 'cms-input-error' : ''}`}
                          value={selectValue}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            if (nextVal === CUSTOM_OPTION_VALUE) {
                              setCustomModes((prev) => ({ ...prev, [field.name]: true }));
                              if (optionValues.has(currentVal)) {
                                updateField(field.name, '');
                              }
                            } else {
                              setCustomModes((prev) => ({ ...prev, [field.name]: false }));
                              updateField(field.name, nextVal);
                            }
                          }}
                          aria-invalid={Boolean(errorMsg)}
                          aria-describedby={errorMsg ? `${fieldId}-error` : undefined}
                        >
                          {!field.required && (
                            <option value="">
                              {field.type === 'icon' ? 'Default icon' : 'Select an option'}
                            </option>
                          )}
                          {normalizedOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                          {field.allowCustom && (
                            <option value={CUSTOM_OPTION_VALUE}>
                              {field.type === 'icon' ? 'Custom icon key...' : 'Custom...'}
                            </option>
                          )}
                        </select>
                      </div>
                      {isCustomMode && (
                        <input
                          id={`${fieldId}-custom`}
                          className={`cms-input mono ${errorMsg ? 'cms-input-error' : ''}`}
                          type="text"
                          value={currentVal}
                          onChange={(e) => updateField(field.name, e.target.value)}
                          placeholder={
                            field.type === 'icon'
                              ? 'Enter custom icon key...'
                              : `Enter custom ${field.label.toLowerCase()}...`
                          }
                          aria-label={`Custom ${field.label}`}
                          aria-invalid={Boolean(errorMsg)}
                        />
                      )}
                      {activeHint && (
                        <span className="cms-field-hint">{activeHint}</span>
                      )}
                      {errorMsg && (
                        <span id={`${fieldId}-error`} className="cms-field-error" role="alert">
                          {errorMsg}
                        </span>
                      )}
                    </div>
                  );
                }

                if (field.type === 'textarea') {
                  return (
                    <div key={field.name} className={`${colClass} cms-field`}>
                      <label className="cms-label" htmlFor={fieldId}>
                        {field.label}
                        {field.required && (
                          <span className="cms-required" aria-hidden="true">*</span>
                        )}
                      </label>
                      <textarea
                        id={fieldId}
                        className={`cms-textarea ${errorMsg ? 'cms-input-error' : ''}`}
                        rows={3}
                        value={form[field.name] ?? ''}
                        onChange={(e) => updateField(field.name, e.target.value)}
                        placeholder={field.placeholder || ''}
                        required={Boolean(field.required)}
                        disabled={isDisabled}
                        aria-invalid={Boolean(errorMsg)}
                        aria-describedby={errorMsg ? `${fieldId}-error` : undefined}
                      />
                      {activeHint && (
                        <span className="cms-field-hint">{activeHint}</span>
                      )}
                      {errorMsg && (
                        <span id={`${fieldId}-error`} className="cms-field-error" role="alert">
                          {errorMsg}
                        </span>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={field.name} className={`${colClass} cms-field`}>
                    <label className="cms-label" htmlFor={fieldId}>
                      {field.label}
                      {field.required && (
                        <span className="cms-required" aria-hidden="true">*</span>
                      )}
                    </label>
                    <input
                      id={fieldId}
                      className={`cms-input ${field.mono ? 'mono' : ''} ${
                        errorMsg ? 'cms-input-error' : ''
                      }`}
                      type={field.type || 'text'}
                      min={field.type === 'number' ? 0 : undefined}
                      value={isDisabled ? '' : form[field.name] ?? ''}
                      onChange={(e) => updateField(field.name, e.target.value)}
                      placeholder={field.placeholder || ''}
                      required={Boolean(field.required) && !isDisabled}
                      disabled={isDisabled}
                      aria-invalid={Boolean(errorMsg)}
                      aria-describedby={errorMsg ? `${fieldId}-error` : undefined}
                    />
                    {activeHint && (
                      <span className="cms-field-hint">{activeHint}</span>
                    )}
                    {errorMsg && (
                      <span id={`${fieldId}-error`} className="cms-field-error" role="alert">
                        {errorMsg}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {uploadConfig && (
              <FileUploadDropzone
                label={uploadConfig.label}
                folder={uploadConfig.folder}
                accept="image/png,image/jpeg,image/webp"
                buttonText="Upload Image"
                currentUrl={form[uploadConfig.field] || ''}
                onUploaded={(url) => {
                  updateField(uploadConfig.field, url);
                  notify('Image uploaded. Click Save Changes to persist.');
                }}
                onError={(msg) => notify(msg, 'error')}
              />
            )}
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
              form={formId}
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
