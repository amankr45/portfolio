import React, { useEffect, useRef, useState } from "react";
import LiveAnnouncer from "./LiveAnnouncer";

const decorateIcon = (icon) =>
  React.isValidElement(icon)
    ? React.cloneElement(icon, {
        "aria-hidden": "true",
        focusable: "false",
      })
    : null;

const CopyButton = ({
  value,
  idleLabel = "Copy",
  copiedLabel = "Copied!",
  idleIcon = null,
  copiedIcon = null,
  successMessage = "Copied to clipboard.",
  errorMessage = "Clipboard unavailable.",
  copiedDurationMs = 2000,
  errorDurationMs = 4000,
  className = "",
  copiedClassName = "",
  onStatusChange,
  ...rest
}) => {
  const [status, setStatus] = useState("idle");
  const [announcement, setAnnouncement] = useState("");
  const timerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = (durationMs) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      setStatus("idle");
      setAnnouncement("");
      onStatusChange?.("idle");
    }, durationMs);
  };

  const handleCopy = async () => {
    const resolvedValue = typeof value === "function" ? value() : value;
    const textToCopy = typeof resolvedValue === "string" ? resolvedValue : "";

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!textToCopy || !navigator?.clipboard?.writeText) {
      setStatus("error");
      setAnnouncement(errorMessage);
      onStatusChange?.("error");
      scheduleReset(errorDurationMs);
      return;
    }

    try {
      await navigator.clipboard.writeText(textToCopy);
      if (!isMountedRef.current) return;
      setStatus("copied");
      setAnnouncement(successMessage);
      onStatusChange?.("copied");
      scheduleReset(copiedDurationMs);
    } catch {
      if (!isMountedRef.current) return;
      setStatus("error");
      setAnnouncement(errorMessage);
      onStatusChange?.("error");
      scheduleReset(errorDurationMs);
    }
  };

  const isCopied = status === "copied";
  const resolvedClassName = [
    className,
    isCopied && copiedClassName ? copiedClassName : "",
  ]
    .filter(Boolean)
    .join(" ");

  const activeIcon = decorateIcon(isCopied ? copiedIcon : idleIcon);

  return (
    <>
      <button
        type="button"
        className={resolvedClassName || undefined}
        onClick={handleCopy}
        {...rest}
      >
        {activeIcon}
        <span>{isCopied ? copiedLabel : idleLabel}</span>
      </button>
      <LiveAnnouncer message={announcement} politeness="polite" />
    </>
  );
};

export default CopyButton;
