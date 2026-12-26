import React, { useState } from "react";
import { Terminal } from "lucide-react";

const ProjectCover = ({ image, title, codeName, variant = "card" }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const hasValidImage = Boolean(image && image.trim() && failedSrc !== image);

  return (
    <div className={`project-cover project-cover-${variant}`}>
      {hasValidImage ? (
        <img
          src={image}
          alt={title || codeName || "Project preview"}
          className="project-cover-img"
          loading={variant === "card" ? "lazy" : "eager"}
          onError={() => setFailedSrc(image)}
        />
      ) : (
        <div
          className="project-cover-fallback"
          role="img"
          aria-label={`${title || codeName} preview banner`}
        >
          <div className="project-cover-grid" aria-hidden="true" />
          <div className="project-cover-glow" aria-hidden="true" />
          <div className="project-cover-fallback-inner">
            <span className="project-cover-prompt">
              <Terminal size={variant === "hero" ? 20 : 14} />
              <span>~/projects/{(codeName || "project").toLowerCase()}</span>
            </span>
            <span className="project-cover-codename">
              {codeName || "PROJECT_PREVIEW"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectCover;
