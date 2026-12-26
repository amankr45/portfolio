import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileText, Trash2 } from 'lucide-react';
import {
  deleteUploadedFile,
  getUploadedFiles,
  resolveAssetUrl,
} from '../../../api';
import FileUploadDropzone from '../FileUploadDropzone';

const PAGE_SIZE = 24;

const FOLDERS = [
  'projects',
  'resumes',
  'profile',
  'certificates',
  'companies',
  'education',
  'achievements',
  'temp',
];

export default function MediaUploadsTab({ notify }) {
  const [folder, setFolder] = useState('projects');
  const [files, setFiles] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);

  const loadFilesPage = async (
    targetFolder,
    { offset = 0, append = false } = {}
  ) => {
    const requestId = ++requestIdRef.current;
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await getUploadedFiles(targetFolder, {
        limit: PAGE_SIZE,
        offset,
      });
      if (requestId !== requestIdRef.current) return;

      const payload = res.data;
      const items = Array.isArray(payload) ? payload : payload?.items || [];
      const nextTotal = Array.isArray(payload)
        ? items.length
        : payload?.total ?? items.length;
      const more = Array.isArray(payload) ? false : Boolean(payload?.has_more);

      setFiles((prev) => {
        if (!append) return items;
        const seen = new Set(prev.map((item) => item.file_path));
        const merged = [...prev];
        for (const item of items) {
          if (!seen.has(item.file_path)) {
            seen.add(item.file_path);
            merged.push(item);
          }
        }
        return merged;
      });
      setTotal(nextTotal);
      setHasMore(more);
      setNextOffset(offset + items.length);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      notify(err?.message || 'Failed to load uploaded files.', 'error');
    } finally {
      if (requestId === requestIdRef.current) {
        if (append) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    }
  };

  useEffect(() => {
    setFiles([]);
    setTotal(0);
    setHasMore(false);
    setNextOffset(0);
    loadFilesPage(folder, { offset: 0, append: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    loadFilesPage(folder, { offset: nextOffset, append: true });
  };

  const handleCopy = async (fileUrl) => {
    const full = resolveAssetUrl(fileUrl);
    try {
      await navigator.clipboard.writeText(full);
      notify('Asset URL copied to clipboard.');
    } catch {
      notify(full);
    }
  };

  const handleDelete = async (filePath) => {
    try {
      await deleteUploadedFile(filePath);
      setFiles((prev) => prev.filter((item) => item.file_path !== filePath));
      setTotal((prev) => Math.max(0, prev - 1));
      setNextOffset((prev) => Math.max(0, prev - 1));
      notify('File deleted.');
    } catch (err) {
      notify(err?.message || 'Failed to delete file.', 'error');
    }
  };

  const handleUploaded = (_absoluteUrl, uploadedFile) => {
    notify(`File uploaded to ${folder}.`);
    if (!uploadedFile?.file_path) return;

    const newItem = {
      ...uploadedFile,
      folder: uploadedFile.folder || folder,
    };

    setFiles((prev) => {
      if (prev.some((item) => item.file_path === newItem.file_path)) {
        return prev;
      }
      return [newItem, ...prev];
    });
    setTotal((prev) => prev + 1);
  };

  return (
    <main className="cms-editor-pane">
      <div className="cms-editor-header">
        <div className="cms-editor-title-group">
          <h2 className="cms-pane-title">Media Uploads</h2>
          <span className="cms-code-badge">POST /upload?folder={folder}</span>
        </div>
        <select
          className="cms-select mono accent-text"
          style={{ width: 180 }}
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          aria-label="Upload folder"
        >
          {FOLDERS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      <div className="cms-editor-scroll">
        <div className="cms-form-container" style={{ maxWidth: 960 }}>
          <FileUploadDropzone
            label={`Upload to ${folder}`}
            folder={folder}
            accept="image/png,image/jpeg,image/webp,application/pdf"
            buttonText="Upload File"
            isPdf={folder === 'resumes'}
            onUploaded={handleUploaded}
            onError={(msg) => notify(msg, 'error')}
          />

          {loading ? (
            <div className="cms-empty-state">Loading files...</div>
          ) : files.length === 0 ? (
            <div className="cms-empty-state">
              No uploaded assets in <strong>{folder}</strong> yet.
            </div>
          ) : (
            <>
              <div className="cms-media-grid">
                {files.map((item) => {
                  const fullUrl = resolveAssetUrl(item.file_url);
                  const isImage = (item.content_type || '').startsWith('image/');
                  return (
                    <div key={item.file_path} className="cms-media-card">
                      <div className="cms-media-preview">
                        {isImage ? (
                          <img
                            src={fullUrl}
                            alt={item.filename}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <FileText size={32} />
                        )}
                      </div>
                      <div className="cms-media-body">
                        <span className="cms-media-name" title={item.filename}>
                          {item.filename}
                        </span>
                        <div className="cms-media-meta">
                          <span>{item.folder}</span>
                          <span>{Math.max(1, Math.round(item.file_size / 1024))} KB</span>
                        </div>
                        <div className="cms-media-actions">
                          <button
                            type="button"
                            className="cms-btn cms-btn-secondary cms-btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleCopy(item.file_url)}
                          >
                            <Copy size={13} />
                            <span>Copy URL</span>
                          </button>
                          <button
                            type="button"
                            className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                            onClick={() => handleDelete(item.file_path)}
                            aria-label={`Delete ${item.filename}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <div className="cms-media-pagination">
                  <span className="cms-media-count">
                    Showing {files.length} of {total} assets
                  </span>
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? 'Loading...' : 'Load More'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
