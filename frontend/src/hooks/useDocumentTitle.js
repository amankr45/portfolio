import { useEffect } from "react";

export const SITE_TITLE_SUFFIX = "Aman Kumar";

/**
 * Updates document.title when the component mounts or title changes.
 * Satisfies WCAG 2.2 SC 2.4.2 (Page Titled).
 *
 * @param {string} title - Full descriptive page title.
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    if (typeof document === "undefined" || !title) return;
    document.title = title;
  }, [title]);
}

export default useDocumentTitle;
