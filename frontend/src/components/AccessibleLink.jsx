import React from "react";
import { Link } from "../utils/router";

const hasVisibleText = (node) => {
  if (typeof node === "string") {
    return node.trim().length > 0;
  }
  if (typeof node === "number") {
    return true;
  }
  if (Array.isArray(node)) {
    return node.some(hasVisibleText);
  }
  if (React.isValidElement(node)) {
    return hasVisibleText(node.props?.children);
  }
  return false;
};

const AccessibleLink = ({
  href,
  to,
  replace,
  state,
  children,
  icon,
  iconPosition = "start",
  label,
  srSuffix,
  external = false,
  target,
  rel,
  "aria-label": ariaLabel,
  ...rest
}) => {
  const hasText = hasVisibleText(children);
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  const trimmedSuffix = typeof srSuffix === "string" ? srSuffix.trim() : "";
  const trimmedAriaLabel = typeof ariaLabel === "string" ? ariaLabel.trim() : "";

  if (!hasText && !trimmedLabel && !trimmedAriaLabel && import.meta.env?.DEV) {
    console.warn(
      "AccessibleLink: Icon-only links must provide a non-empty `label` prop (or `aria-label`) for accessibility."
    );
  }

  const resolvedTarget = external ? (target ?? "_blank") : target;
  const resolvedRel = external ? (rel ?? "noopener noreferrer") : rel;

  const resolvedAriaLabel = trimmedAriaLabel
    ? external && !/opens in new tab/i.test(trimmedAriaLabel)
      ? `${trimmedAriaLabel}, opens in new tab`
      : trimmedAriaLabel
    : undefined;

  let srText = "";
  if (!resolvedAriaLabel) {
    if (!hasText) {
      if (trimmedLabel) {
        srText = `${trimmedLabel}${external ? ", opens in new tab" : ""}`;
      } else if (external) {
        srText = "opens in new tab";
      }
    } else if (trimmedSuffix) {
      srText = ` ${trimmedSuffix}${external ? ", opens in new tab" : ""}`;
    } else if (external) {
      srText = ", opens in new tab";
    }
  }

  const decorativeIcon = React.isValidElement(icon)
    ? React.cloneElement(icon, {
        "aria-hidden": "true",
        focusable: "false",
      })
    : null;

  const linkContent = (
    <>
      {iconPosition !== "end" && decorativeIcon}
      {children}
      {iconPosition === "end" && decorativeIcon}
      {srText && <span className="sr-only">{srText}</span>}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        replace={replace}
        state={state}
        target={resolvedTarget}
        rel={resolvedRel}
        aria-label={resolvedAriaLabel}
        {...rest}
      >
        {linkContent}
      </Link>
    );
  }

  return (
    <a
      href={href}
      target={resolvedTarget}
      rel={resolvedRel}
      aria-label={resolvedAriaLabel}
      {...rest}
    >
      {linkContent}
    </a>
  );
};

export default AccessibleLink;
