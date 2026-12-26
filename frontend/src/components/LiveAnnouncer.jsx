import React from "react";

const LiveAnnouncer = ({
  message = "",
  politeness = "polite",
  atomic = true,
  className = "",
  ...rest
}) => {
  const isAssertive = politeness === "assertive";
  const resolvedClassName = ["sr-only", className].filter(Boolean).join(" ");

  return (
    <div
      role={isAssertive ? "alert" : "status"}
      aria-live={isAssertive ? "assertive" : "polite"}
      aria-atomic={atomic ? "true" : "false"}
      className={resolvedClassName}
      {...rest}
    >
      {message}
    </div>
  );
};

export default LiveAnnouncer;
