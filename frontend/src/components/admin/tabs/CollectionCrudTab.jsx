import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, Trash2 } from 'lucide-react';
import FileUploadDropzone from '../FileUploadDropzone';
import InlineErrorBanner from '../InlineErrorBanner';
import { ListRowSkeletons } from '../AdminSkeletons';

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
  const [loadError, setLoadError] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState(emptyItem);
  const [saving, setSaving] = useState(false);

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
    return next;
  };

  const loadItems = async (selectIdAfter) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.list();
      const list = res.data || [];
      setItems(list);

      if (selectIdAfter) {
        const found = list.find((i) => i.id === selectIdAfter);
        if (found) {
          setIsNew(false);
          setSelectedId(found.id);
          setForm(normalizeForForm(found));
          return;
        }
      }

      if (list.length > 0 && !isNew) {
        const current = list.find((i) => i.id === selectedId) || list[0];
        setSelectedId(current.id);
        setForm(normalizeForForm(current));
      } else if (list.length === 0) {
        setIsNew(true);
        setSelectedId(null);
        setForm(emptyItem);
      }
    } catch (err) {
      const message = err?.message || `Failed to load ${title.toLowerCase()}.`;
      setLoadError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsNew(false);
    setSelectedId(null);
    setSearch('');
    setLoadError(null);
    setMobileView('list');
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
    setForm(normalizeForForm(item));
    setMobileView('editor');
  };

  const handleNew = () => {
    setIsNew(true);
    setSelectedId(null);
    setForm({ ...emptyItem, display_order: items.length });
    setMobileView('editor');
  };

  const handleDiscard = () => {
    if (isNew) {
      if (items.length > 0) handleSelect(items[0]);
      else setForm(emptyItem);
    } else {
      const existing = items.find((i) => i.id === selectedId);
      if (existing) setForm(normalizeForForm(existing));
    }
  };

  const buildPayload = () => {
    const payload = {};
    fields.forEach((f) => {
      const val = form[f.name];
      if (f.type === 'boolean') {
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

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = buildPayload();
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
      <section className={`cms-list-pane ${mobileView === 'editor' ? 'cms-mobile-hidden' : ''}`}>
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
            <ListRowSkeletons label={`Loading ${title.toLowerCase()}...`} />
          ) : loadError ? (
            <InlineErrorBanner
              title={`Failed to load ${title.toLowerCase()}`}
              message={loadError}
              onRetry={() => loadItems()}
              retrying={loading}
            />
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

      <main className={`cms-editor-pane ${mobileView === 'list' ? 'cms-mobile-hidden' : ''}`}>
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm cms-mobile-back-btn"
              onClick={() => setMobileView('list')}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to list</span>
            </button>
            <h2 className="cms-pane-title">
              {isNew ? `New ${singular}` : `Edit ${singular}`}
            </h2>
            {!isNew && selectedId && (
              <span className="cms-code-badge">ID_{selectedId}</span>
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

        <form className="cms-editor-scroll" id={formId} onSubmit={handleSave}>
          <div className="cms-form-container">
            <div className="cms-grid-12">
              {fields.map((field) => {
                const colClass = `cms-col-${field.col || 12}`;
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
                          className={`cms-switch ${form[field.name] ? 'checked' : ''}`}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              [field.name]: !prev[field.name],
                            }))
                          }
                        >
                          <span className="cms-switch-knob" />
                        </button>
                      </div>
                    </div>
                  );
                }

                if (field.type === 'textarea') {
                  return (
                    <div key={field.name} className={`${colClass} cms-field`}>
                      <label className="cms-label" htmlFor={`${formId}-${field.name}`}>
                        {field.label}
                      </label>
                      <textarea
                        id={`${formId}-${field.name}`}
                        className="cms-textarea"
                        rows={3}
                        value={form[field.name] ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, [field.name]: e.target.value })
                        }
                        placeholder={field.placeholder || ''}
                        required={Boolean(field.required)}
                      />
                    </div>
                  );
                }

                return (
                  <div key={field.name} className={`${colClass} cms-field`}>
                    <label className="cms-label" htmlFor={`${formId}-${field.name}`}>
                      {field.label}
                    </label>
                    <input
                      id={`${formId}-${field.name}`}
                      className={`cms-input ${field.mono ? 'mono' : ''}`}
                      type={field.type || 'text'}
                      min={field.type === 'number' ? 0 : undefined}
                      value={form[field.name] ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, [field.name]: e.target.value })
                      }
                      placeholder={field.placeholder || ''}
                      required={Boolean(field.required)}
                    />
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
                  setForm((prev) => ({ ...prev, [uploadConfig.field]: url }));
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
