import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import FileUploadDropzone from '../FileUploadDropzone';
import ConfirmDialog from '../ConfirmDialog';

export default function CollectionCrudTab({ config, notify, onDirtyChange }) {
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
  const [initialForm, setInitialForm] = useState(emptyItem);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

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

  const serializeForm = (data) => {
    const normalized = {};
    fields.forEach((f) => {
      const val = data?.[f.name];
      if (f.type === 'boolean') {
        normalized[f.name] = Boolean(val);
      } else if (f.type === 'number') {
        normalized[f.name] = Number(val) || 0;
      } else {
        normalized[f.name] = val ?? '';
      }
    });
    return JSON.stringify(normalized);
  };

  const isDirty = useMemo(
    () => serializeForm(form) !== serializeForm(initialForm),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, initialForm, fields]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange?.(false);
  }, [onDirtyChange]);

  const loadItems = async (selectIdAfter) => {
    setLoading(true);
    try {
      const res = await api.list();
      const list = res.data || [];
      setItems(list);

      if (selectIdAfter) {
        const found = list.find((i) => i.id === selectIdAfter);
        if (found) {
          const normalized = normalizeForForm(found);
          setIsNew(false);
          setSelectedId(found.id);
          setForm(normalized);
          setInitialForm(normalized);
          return;
        }
      }

      if (list.length > 0 && !isNew) {
        const current = list.find((i) => i.id === selectedId) || list[0];
        const normalized = normalizeForForm(current);
        setSelectedId(current.id);
        setForm(normalized);
        setInitialForm(normalized);
      } else if (list.length === 0) {
        setIsNew(true);
        setSelectedId(null);
        setForm(emptyItem);
        setInitialForm(emptyItem);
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

  const applySelect = (item) => {
    const normalized = normalizeForForm(item);
    setIsNew(false);
    setSelectedId(item.id);
    setForm(normalized);
    setInitialForm(normalized);
  };

  const applyNew = () => {
    const nextForm = { ...emptyItem, display_order: items.length };
    setIsNew(true);
    setSelectedId(null);
    setForm(nextForm);
    setInitialForm(nextForm);
  };

  const handleSelect = (item) => {
    if (!isNew && selectedId === item.id) return;
    if (isDirty) {
      setPendingAction({ type: 'select', item });
      return;
    }
    applySelect(item);
  };

  const handleNew = () => {
    if (isNew && !isDirty) return;
    if (isDirty) {
      setPendingAction({ type: 'new' });
      return;
    }
    applyNew();
  };

  const handleConfirmPendingAction = () => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;
    if (action.type === 'select') {
      applySelect(action.item);
    } else if (action.type === 'new') {
      applyNew();
    }
  };

  const handleDiscard = () => {
    if (isNew) {
      if (items.length > 0) applySelect(items[0]);
      else {
        setForm(emptyItem);
        setInitialForm(emptyItem);
      }
    } else {
      const existing = items.find((i) => i.id === selectedId);
      if (existing) {
        const normalized = normalizeForForm(existing);
        setForm(normalized);
        setInitialForm(normalized);
      }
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
      setConfirmDeleteOpen(false);
      notify(`${singular} deleted.`);
      setSelectedId(null);
      await loadItems();
    } catch (err) {
      notify(err?.message || `Failed to delete ${singular.toLowerCase()}.`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeItem = items.find((i) => i.id === selectedId);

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
              const isSelected = !isNew && selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`cms-list-row ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelect(item)}
                >
                  <div className="cms-row-header">
                    <span className="cms-row-title">{getRowTitle(item)}</span>
                    {badge && (
                      <span className={`cms-status-pill ${badge.variant || 'primary'}`}>
                        {badge.label}
                      </span>
                    )}
                  </div>
                  <div className="cms-row-meta">
                    <span className="cms-row-code">{getRowCode(item)}</span>
                    {isSelected && isDirty && (
                      <span className="cms-row-unsaved">● UNSAVED</span>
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
              <span className="cms-code-badge">ID_{selectedId}</span>
            )}
            {isDirty && (
              <span className="cms-unsaved-badge">
                <span className="cms-unsaved-dot" aria-hidden="true" />
                Unsaved changes
              </span>
            )}
          </div>
          {!isNew && selectedId && (
            <button
              type="button"
              className="cms-btn cms-btn-danger-ghost cms-btn-sm"
              onClick={() => setConfirmDeleteOpen(true)}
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

      <ConfirmDialog
        open={confirmDeleteOpen && Boolean(activeItem)}
        variant="danger"
        title={`Delete ${singular.toLowerCase()}?`}
        description={
          activeItem ? (
            <>
              Permanently delete <strong>{getRowTitle(activeItem)}</strong>?
              This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        variant="warning"
        title="Discard unsaved changes?"
        description={`You have unsaved edits to this ${singular.toLowerCase()}. Switching items will permanently discard those changes.`}
        confirmLabel="Discard changes"
        cancelLabel="Stay here"
        onConfirm={handleConfirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </>
  );
}
