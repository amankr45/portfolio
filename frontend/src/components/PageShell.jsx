import React from "react";
import SkipLink from "./SkipLink";
import { Header } from "./Header";

/**
 * Shared page shell that provides consistent SkipLink, Header, optional top
 * status banner slot, focusable main landmark, and optional footer.
 */
const PageShell = ({
  personalInfo,
  banner = null,
  footer = null,
  className = "",
  mainId = "main-content",
  mainClassName = "",
  mainProps = {},
  children,
}) => {
  const wrapperClass = className ? `portfolio-app ${className}` : "portfolio-app";

  return (
    <div className={wrapperClass}>
      <SkipLink target={`#${mainId}`} />
      <Header personalInfo={personalInfo} />
      {banner}
      <main
        id={mainId}
        tabIndex={-1}
        className={mainClassName || undefined}
        {...mainProps}
      >
        {children}
      </main>
      {footer}
    </div>
  );
};

export default PageShell;
