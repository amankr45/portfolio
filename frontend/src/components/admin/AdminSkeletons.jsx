import React from 'react';

export function ListRowSkeletons({ count = 5, label = 'Loading items...' }) {
  return (
    <div className="cms-skeleton-list" role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="cms-skeleton-row" aria-hidden="true">
          <div className="cms-skeleton-block cms-skeleton-title" />
          <div className="cms-skeleton-row-meta">
            <div className="cms-skeleton-block cms-skeleton-code" />
            <div className="cms-skeleton-block cms-skeleton-pill" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileFormSkeleton() {
  return (
    <main className="cms-editor-pane" role="status" aria-busy="true" aria-label="Loading personal profile...">
      <div className="cms-editor-header" aria-hidden="true">
        <div className="cms-editor-title-group">
          <div className="cms-skeleton-block cms-skeleton-heading" />
          <div className="cms-skeleton-block cms-skeleton-pill" />
        </div>
      </div>
      <div className="cms-editor-scroll" aria-hidden="true">
        <div className="cms-form-container">
          <div className="cms-grid-12">
            <div className="cms-col-6 cms-field">
              <div className="cms-skeleton-block cms-skeleton-label" />
              <div className="cms-skeleton-block cms-skeleton-input" />
            </div>
            <div className="cms-col-6 cms-field">
              <div className="cms-skeleton-block cms-skeleton-label" />
              <div className="cms-skeleton-block cms-skeleton-input" />
            </div>
          </div>

          <div className="cms-field">
            <div className="cms-skeleton-block cms-skeleton-label" />
            <div className="cms-skeleton-block cms-skeleton-input" />
          </div>

          <div className="cms-field">
            <div className="cms-skeleton-block cms-skeleton-label" />
            <div className="cms-skeleton-block cms-skeleton-input" />
          </div>

          <div className="cms-field">
            <div className="cms-skeleton-block cms-skeleton-label" />
            <div className="cms-skeleton-block cms-skeleton-textarea" />
          </div>

          <div className="cms-grid-12">
            <div className="cms-col-6 cms-field">
              <div className="cms-skeleton-block cms-skeleton-label" />
              <div className="cms-skeleton-block cms-skeleton-input" />
            </div>
            <div className="cms-col-6 cms-field">
              <div className="cms-skeleton-block cms-skeleton-label" />
              <div className="cms-skeleton-block cms-skeleton-input" />
            </div>
          </div>

          <div className="cms-skeleton-block cms-skeleton-dropzone" />
        </div>
      </div>
    </main>
  );
}

export function MediaGridSkeleton({ count = 6 }) {
  return (
    <div className="cms-media-grid" role="status" aria-busy="true" aria-label="Loading uploaded files...">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="cms-media-card cms-skeleton-media-card" aria-hidden="true">
          <div className="cms-skeleton-block cms-skeleton-media-preview" />
          <div className="cms-media-body">
            <div className="cms-skeleton-block cms-skeleton-media-name" />
            <div className="cms-media-meta">
              <div className="cms-skeleton-block cms-skeleton-code" />
              <div className="cms-skeleton-block cms-skeleton-size" />
            </div>
            <div className="cms-media-actions">
              <div className="cms-skeleton-block cms-skeleton-btn-grow" />
              <div className="cms-skeleton-block cms-skeleton-btn-icon" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
