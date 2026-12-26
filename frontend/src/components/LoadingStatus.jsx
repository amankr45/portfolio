import React from "react";

const LoadingStatus = ({ label = "Loading", className = "", ...rest }) => {
  const resolvedClassName = ["loader", className].filter(Boolean).join(" ");

  return (
    <div
      className={resolvedClassName}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      {...rest}
    >
      <span className="loader-text">{label}</span>
      <div className="loader-bar" aria-hidden="true">
        <div className="loader-bar-fill" />
      </div>
    </div>
  );
};

export default LoadingStatus;
