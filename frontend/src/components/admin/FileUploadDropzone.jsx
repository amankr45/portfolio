import React, { useId, useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Upload } from 'lucide-react';
import { resolveAssetUrl, uploadFile } from '../../api';
import CmsField from './CmsField';

export default function FileUploadDropzone({
  label = 'Upload Asset',
  folder = 'projects',
  accept = 'image/png,image/jpeg,image/webp',
  buttonText = 'Upload Image',
  currentUrl = '',
  isPdf = false,
  onUploaded,
  onError,
}) {
  const inputRef = useRef(null);
  const buttonTextId = useId();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const response = await uploadFile(file, folder);
      const absoluteUrl = resolveAssetUrl(response.data?.file_url);
      if (onUploaded) {
        onUploaded(absoluteUrl, response.data);
      }
    } catch (err) {
      if (onError) {
        onError(err?.message || 'File upload failed.');
      }
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  return (
    <CmsField label={label}>
      {({ id, labelId }) => (
        <div
          className={`cms-dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="cms-dropzone-left">
            <div className="cms-dropzone-icon">
              {currentUrl && !isPdf ? (
                <img
                  src={currentUrl}
                  alt={label}
                  className="cms-dropzone-thumb"
                />
              ) : isPdf ? (
                <FileText size={20} aria-hidden="true" />
              ) : (
                <ImageIcon size={20} aria-hidden="true" />
              )}
            </div>
            <div className="cms-dropzone-text">
              <span className="cms-dropzone-title">
                {uploading
                  ? 'Uploading file...'
                  : isPdf
                    ? 'Drop PDF here or browse'
                    : 'Drop image here or browse'}
              </span>
              <span className="cms-dropzone-folder">
                Target folder: <strong>{folder}</strong>
              </span>
            </div>
          </div>

          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={accept}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <button
            type="button"
            className="cms-btn cms-btn-secondary cms-btn-sm"
            disabled={uploading}
            aria-labelledby={`${labelId} ${buttonTextId}`}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} aria-hidden="true" />
            <span id={buttonTextId}>
              {uploading ? 'Uploading...' : buttonText}
            </span>
          </button>
        </div>
      )}
    </CmsField>
  );
}
