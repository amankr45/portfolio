import React from "react";
import { scrollToSection } from "../utils/scrollToSection";

/**
 * Reusable skip link that bypasses repeated navigation landmarks.
 * Reuses `.skip-link` and `.skip-link:focus-visible` styles from App.css.
 */
const SkipLink = ({ target = "#main-content", children = "Skip to main content" }) => {
  const handleClick = (event) => {
    event.preventDefault();
    scrollToSection(target);
  };

  return (
    <a href={target} className="skip-link" onClick={handleClick}>
      {children}
    </a>
  );
};

export default SkipLink;
