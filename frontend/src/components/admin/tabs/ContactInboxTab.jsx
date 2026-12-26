import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Reply,
  Search,
  Trash2,
} from 'lucide-react';
import {
  bulkDeleteContacts,
  bulkUpdateContactStatus,
  deleteContact,
  exportContactsCsv,
  getContactSummary,
  getContacts,
  updateContact,
} from '../../../api';

const MAX_BULK_SELECTION = 100;

const STATUS_FILTERS = [
  { key: '', label: 'All', countKey: 'total' },
  { key: 'unread', label: 'Unread', countKey: 'unread' },
  { key: 'read', label: 'Read', countKey: 'read' },
  { key: 'archived', label: 'Archived', countKey: 'archived' },
];

const PAGE_SIZE = 50;

const statusClass = (status) => {
  if (status === 'unread') return 'primary';
  if (status === 'read') return 'secondary';
  return 'muted';
};

const normalizeContactsPayload = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.items)) return payload.items;
  return [];
};

const buildReplyMailto = (email, subject) => {
  const safeEmail = (email || '').trim();
  const trimmedSubject = (subject || '').trim();
  const replySubject = /^re:\s*/i.test(trimmedSubject)
    ? trimmedSubject
    : `Re: ${trimmedSubject}`;
  return `mailto:${safeEmail}?subject=${encodeURIComponent(replySubject)}`;
};

const extractFilenameFromDisposition = (headerValue) => {
  if (!headerValue || typeof headerValue !== 'string') return null;
  const match = headerValue.match(/filename="?([^";]+)"?/i);
  return match ? match[1] : null;
};

const computeSummaryFromList = (list) => {
  const counts = { total: list.length, unread: 0, read: 0, archived: 0 };
  for (const item of list) {
    const status = item.status || 'unread';
    if (status === 'unread') counts.unread += 1;
    else if (status === 'read') counts.read += 1;
    else if (status === 'archived') counts.archived += 1;
  }
  return counts;
};

export default function ContactInboxTab({ notify, onUnreadChange }) {
  const [contacts, setContacts] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    unread: 0,
    read: 0,
    archived: 0,
  });
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [checkedIds, setCheckedIds] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const selectAllRef = useRef(null);

  const applySummary = useCallback(
    (nextSummary) => {
      setSummary(nextSummary);
      if (onUnreadChange) {
        onUnreadChange(nextSummary.unread);
      }
    },
    [onUnreadChange]
  );

  const loadInbox = useCallback(
    async (targetOffset = offset, targetStatus = statusFilter) => {
      setLoading(true);
      try {
        const [contactsRes, summaryRes] = await Promise.all([
          getContacts({
            limit: PAGE_SIZE,
            offset: targetOffset,
            status: targetStatus || undefined,
          }),
          getContactSummary().catch(() => null),
        ]);
        const payload = contactsRes.data || {};
        const list = normalizeContactsPayload(payload);
        const serverTotal =
          typeof payload.total === 'number' ? payload.total : list.length;
        const serverHasMore = Boolean(payload.has_more);

        setContacts(list);
        setTotal(serverTotal);
        setHasMore(serverHasMore);
        setOffset(targetOffset);

        if (summaryRes?.data && typeof summaryRes.data.total === 'number') {
          applySummary({
            total: summaryRes.data.total,
            unread: summaryRes.data.unread ?? 0,
            read: summaryRes.data.read ?? 0,
            archived: summaryRes.data.archived ?? 0,
          });
        } else if (!targetStatus) {
          applySummary(computeSummaryFromList(list));
        }

        setSelectedId((prev) => {
          if (list.length === 0) return null;
          const exists = list.find((c) => c.id === prev);
          return exists ? exists.id : list[0].id;
        });
      } catch (err) {
        notify(err?.message || 'Failed to load contact inbox.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [applySummary, notify, offset, statusFilter]
  );

  useEffect(() => {
    loadInbox(0, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.message || '').toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const active = contacts.find((c) => c.id === selectedId);

  const visibleIds = useMemo(() => filtered.map((c) => c.id), [filtered]);
  const selectedVisibleCount = useMemo(
    () => visibleIds.filter((id) => checkedIds.has(id)).length,
    [visibleIds, checkedIds]
  );
  const allVisibleChecked =
    visibleIds.length > 0 &&
    selectedVisibleCount === Math.min(visibleIds.length, MAX_BULK_SELECTION);
  const someVisibleChecked =
    selectedVisibleCount > 0 && !allVisibleChecked;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleChecked;
    }
  }, [someVisibleChecked]);

  const handleStatusFilterChange = (nextStatus) => {
    if (nextStatus === statusFilter) return;
    setStatusFilter(nextStatus);
    setCheckedIds(new Set());
    loadInbox(0, nextStatus);
  };

  const handlePreviousPage = () => {
    if (offset === 0 || loading || busy) return;
    setCheckedIds(new Set());
    loadInbox(Math.max(0, offset - PAGE_SIZE), statusFilter);
  };

  const handleNextPage = () => {
    if (!hasMore || loading || busy) return;
    setCheckedIds(new Set());
    loadInbox(offset + PAGE_SIZE, statusFilter);
  };

  const toggleRowCheck = (id) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (next.size >= MAX_BULK_SELECTION) {
          notify(
            `You can select up to ${MAX_BULK_SELECTION} messages at a time.`,
            'error'
          );
          return prev;
        }
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedVisibleCount > 0) {
      setCheckedIds(new Set());
      return;
    }
    const capped = visibleIds.slice(0, MAX_BULK_SELECTION);
    setCheckedIds(new Set(capped));
    if (visibleIds.length > MAX_BULK_SELECTION) {
      notify(`Selected the first ${MAX_BULK_SELECTION} visible messages.`);
    }
  };

  const handleBulkStatus = async (nextStatus) => {
    const ids = Array.from(checkedIds);
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const res = await bulkUpdateContactStatus(ids, nextStatus);
      const idSet = new Set(ids);
      const affected = res.data?.affected_count ?? ids.length;

      if (res.data?.summary) {
        applySummary(res.data.summary);
      }

      if (statusFilter && statusFilter !== nextStatus) {
        const remaining = contacts.filter((item) => !idSet.has(item.id));
        const nextTotal =
          res.data?.summary && typeof res.data.summary[statusFilter] === 'number'
            ? res.data.summary[statusFilter]
            : Math.max(0, total - (contacts.length - remaining.length));

        if (remaining.length === 0 && offset > 0) {
          const targetOffset =
            nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
          setCheckedIds(new Set());
          await loadInbox(targetOffset, statusFilter);
        } else {
          setContacts(remaining);
          setTotal(nextTotal);
          setHasMore(offset + remaining.length < nextTotal);
          setSelectedId((prevSelected) => {
            if (prevSelected && remaining.some((c) => c.id === prevSelected)) {
              return prevSelected;
            }
            return remaining.length > 0 ? remaining[0].id : null;
          });
          setCheckedIds(new Set());
        }
      } else {
        setContacts((prev) =>
          prev.map((item) =>
            idSet.has(item.id) ? { ...item, status: nextStatus } : item
          )
        );
        setCheckedIds(new Set());
      }

      notify(
        `${affected} ${affected === 1 ? 'message' : 'messages'} marked as ${nextStatus}.`
      );
    } catch (err) {
      notify(err?.message || 'Failed to update selected messages.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(checkedIds);
    if (ids.length === 0) return;
    const confirmed = window.confirm(
      `Delete ${ids.length} selected ${ids.length === 1 ? 'message' : 'messages'}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await bulkDeleteContacts(ids);
      const idSet = new Set(ids);
      const affected = res.data?.affected_count ?? ids.length;

      if (res.data?.summary) {
        applySummary(res.data.summary);
      }

      const remaining = contacts.filter((item) => !idSet.has(item.id));
      const summaryKey = statusFilter || 'total';
      const nextTotal =
        res.data?.summary && typeof res.data.summary[summaryKey] === 'number'
          ? res.data.summary[summaryKey]
          : Math.max(0, total - (contacts.length - remaining.length));

      setCheckedIds(new Set());

      if (remaining.length === 0 && offset > 0) {
        const targetOffset =
          nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
        await loadInbox(targetOffset, statusFilter);
      } else {
        setContacts(remaining);
        setTotal(nextTotal);
        setHasMore(offset + remaining.length < nextTotal);
        setSelectedId((prevSelected) => {
          if (prevSelected && remaining.some((c) => c.id === prevSelected)) {
            return prevSelected;
          }
          return remaining.length > 0 ? remaining[0].id : null;
        });
      }

      notify(
        `${affected} ${affected === 1 ? 'message' : 'messages'} deleted.`
      );
    } catch (err) {
      notify(err?.message || 'Failed to delete selected messages.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await exportContactsCsv({
        status: statusFilter || undefined,
        q: search.trim() || undefined,
      });
      const blob =
        res.data instanceof Blob
          ? res.data
          : new Blob([res.data || ''], { type: 'text/csv;charset=utf-8' });
      const disposition = res.headers?.get?.('content-disposition');
      const fallbackDate = new Date().toISOString().slice(0, 10);
      const filename =
        extractFilenameFromDisposition(disposition) ||
        `contacts-export-${fallbackDate}.csv`;

      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);

      notify(`Exported ${filename}.`);
    } catch (err) {
      notify(err?.message || 'Failed to export contacts CSV.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleStatusChange = async (statusValue) => {
    if (!active) return;
    setBusy(true);
    try {
      const res = await updateContact(active.id, { status: statusValue });
      const updated = res.data || { ...active, status: statusValue };
      const prevStatus = active.status || 'unread';
      const nextStatus = updated.status || statusValue;

      if (prevStatus !== nextStatus) {
        const nextSummary = { ...summary };
        if (nextSummary[prevStatus] !== undefined) {
          nextSummary[prevStatus] = Math.max(0, nextSummary[prevStatus] - 1);
        }
        if (nextSummary[nextStatus] !== undefined) {
          nextSummary[nextStatus] += 1;
        }
        applySummary(nextSummary);
      }

      if (statusFilter && nextStatus !== statusFilter) {
        const remaining = contacts.filter((c) => c.id !== active.id);
        const nextTotal = Math.max(0, total - 1);
        setCheckedIds((prev) => {
          const next = new Set(prev);
          next.delete(active.id);
          return next;
        });
        if (remaining.length === 0 && offset > 0) {
          const targetOffset =
            nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
          await loadInbox(targetOffset, statusFilter);
        } else {
          setContacts(remaining);
          setTotal(nextTotal);
          setHasMore(offset + remaining.length < nextTotal);
          setSelectedId(remaining.length > 0 ? remaining[0].id : null);
        }
      } else {
        setContacts((prev) =>
          prev.map((item) => (item.id === active.id ? updated : item))
        );
      }

      notify(`Message marked as ${nextStatus}.`);
    } catch (err) {
      notify(err?.message || 'Failed to update message status.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!active) return;
    setBusy(true);
    try {
      await deleteContact(active.id);
      const prevStatus = active.status || 'unread';
      const nextSummary = {
        ...summary,
        total: Math.max(0, summary.total - 1),
      };
      if (nextSummary[prevStatus] !== undefined) {
        nextSummary[prevStatus] = Math.max(0, nextSummary[prevStatus] - 1);
      }
      applySummary(nextSummary);

      const nextTotal = Math.max(0, total - 1);
      const remaining = contacts.filter((c) => c.id !== active.id);

      setCheckedIds((prev) => {
        const next = new Set(prev);
        next.delete(active.id);
        return next;
      });
      notify('Message deleted.');

      if (remaining.length === 0 && offset > 0) {
        const targetOffset =
          nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
        await loadInbox(targetOffset, statusFilter);
      } else {
        setContacts(remaining);
        setTotal(nextTotal);
        setHasMore(offset + remaining.length < nextTotal);
        setSelectedId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (err) {
      notify(err?.message || 'Failed to delete message.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const rangeStart = total === 0 || contacts.length === 0 ? 0 : offset + 1;
  const rangeEnd = total === 0 ? 0 : offset + contacts.length;

  return (
    <>
      <section className="cms-list-pane cms-inbox-list-pane">
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Contact Inbox</h1>
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm cms-export-btn"
              onClick={handleExportCsv}
              disabled={exporting || loading}
            >
              <Download size={14} />
              <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder="Search messages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div
            className="cms-filter-pills"
            role="tablist"
            aria-label="Filter messages by status"
          >
            {STATUS_FILTERS.map((pill) => {
              const isActive = statusFilter === pill.key;
              return (
                <button
                  key={pill.key || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cms-filter-pill ${isActive ? 'active' : ''}`}
                  onClick={() => handleStatusFilterChange(pill.key)}
                  disabled={loading || busy}
                >
                  <span>{pill.label}</span>
                  <span className="cms-filter-pill-count">
                    {summary[pill.countKey] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {checkedIds.size > 0 && (
          <div
            className="cms-bulk-bar"
            role="toolbar"
            aria-label="Bulk triage actions"
          >
            <label className="cms-bulk-select-all">
              <input
                ref={selectAllRef}
                type="checkbox"
                className="cms-inbox-checkbox"
                checked={allVisibleChecked}
                onChange={handleToggleSelectAll}
                aria-label="Toggle select all visible messages"
              />
              <span className="cms-bulk-count">
                {checkedIds.size} selected
              </span>
            </label>
            <div className="cms-bulk-actions">
              <button
                type="button"
                className="cms-bulk-icon-btn"
                title="Mark Read"
                aria-label="Mark Read"
                disabled={busy}
                onClick={() => handleBulkStatus('read')}
              >
                <CheckCircle2 size={15} />
              </button>
              <button
                type="button"
                className="cms-bulk-icon-btn"
                title="Mark Unread"
                aria-label="Mark Unread"
                disabled={busy}
                onClick={() => handleBulkStatus('unread')}
              >
                <Mail size={15} />
              </button>
              <button
                type="button"
                className="cms-bulk-icon-btn"
                title="Archive"
                aria-label="Archive"
                disabled={busy}
                onClick={() => handleBulkStatus('archived')}
              >
                <Archive size={15} />
              </button>
              <button
                type="button"
                className="cms-bulk-icon-btn danger"
                title="Delete"
                aria-label="Delete"
                disabled={busy}
                onClick={handleBulkDelete}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        )}

        <div className="cms-list-body">
          {loading ? (
            <div className="cms-empty-state">Loading inbox...</div>
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">
              {statusFilter || search.trim()
                ? 'No matching contact messages.'
                : 'No contact messages yet.'}
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = selectedId === item.id;
              const isChecked = checkedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`cms-inbox-row ${isSelected ? 'selected' : ''} ${
                    isChecked ? 'checked' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    className="cms-inbox-checkbox"
                    checked={isChecked}
                    onChange={() => toggleRowCheck(item.id)}
                    aria-label={`Select message ${item.subject}`}
                  />
                  <button
                    type="button"
                    className="cms-inbox-row-main"
                    onClick={() => setSelectedId(item.id)}
                  >
                    <div className="cms-inbox-row-top">
                      <span
                        className={`cms-row-title ${
                          item.status === 'read' ? 'muted' : ''
                        }`}
                      >
                        {item.subject}
                      </span>
                      <span
                        className={`cms-status-pill ${statusClass(item.status)}`}
                      >
                        {item.status || 'unread'}
                      </span>
                    </div>
                    <span className="cms-row-code">{item.name}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <footer className="cms-list-footer" aria-label="Contact inbox pagination">
          <span className="cms-pagination-meta">
            {total > 0 ? `${rangeStart}–${rangeEnd} of ${total}` : '0 of 0'}
          </span>
          <div className="cms-pagination-actions">
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm"
              onClick={handlePreviousPage}
              disabled={loading || busy || offset === 0}
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm"
              onClick={handleNextPage}
              disabled={loading || busy || !hasMore}
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </footer>
      </section>

      <main className="cms-editor-pane">
        {!active ? (
          <div className="cms-empty-state">
            <Mail size={28} />
            <span>Select a message to inspect or triage.</span>
          </div>
        ) : (
          <>
            <div className="cms-editor-header">
              <div className="cms-editor-title-group">
                <h2 className="cms-pane-title">{active.subject}</h2>
                <span className={`cms-status-pill ${statusClass(active.status)}`}>
                  {active.status || 'unread'}
                </span>
              </div>
              <button
                type="button"
                className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                onClick={handleDelete}
                disabled={busy}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            </div>

            <div className="cms-editor-scroll">
              <div className="cms-form-container">
                <div className="cms-message-card">
                  <div className="cms-message-meta-grid">
                    <div className="cms-grid-12">
                      <div className="cms-col-6 cms-field">
                        <span className="cms-label">Sender</span>
                        <span className="cms-message-sender">{active.name}</span>
                      </div>
                      <div className="cms-col-6 cms-field">
                        <span className="cms-label">Email</span>
                        <a
                          href={`mailto:${active.email}`}
                          className="cms-message-email"
                        >
                          {active.email}
                        </a>
                      </div>
                    </div>
                    <div className="cms-field">
                      <span className="cms-label">Received</span>
                      <span className="cms-row-code">
                        {active.created_at
                          ? new Date(active.created_at).toLocaleString()
                          : '—'}
                      </span>
                    </div>
                  </div>
                  <div className="cms-message-body">{active.message}</div>
                </div>
              </div>
            </div>

            <footer className="cms-editor-footer">
              <a
                href={buildReplyMailto(active.email, active.subject)}
                className="cms-btn cms-btn-primary cms-reply-btn"
              >
                <Reply size={15} />
                <span>Reply</span>
              </a>
              <div className="cms-footer-actions">
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={busy || active.status === 'unread'}
                  onClick={() => handleStatusChange('unread')}
                >
                  <Mail size={14} />
                  <span>Mark Unread</span>
                </button>
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={busy || active.status === 'archived'}
                  onClick={() => handleStatusChange('archived')}
                >
                  <Archive size={14} />
                  <span>Archive</span>
                </button>
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={busy || active.status === 'read'}
                  onClick={() => handleStatusChange('read')}
                >
                  <CheckCircle2 size={14} />
                  <span>Mark as Read</span>
                </button>
              </div>
            </footer>
          </>
        )}
      </main>
    </>
  );
}
