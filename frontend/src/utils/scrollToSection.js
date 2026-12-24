/**
 * Scrolls to an in-page section/landmark target, updates the URL hash,
 * and transfers keyboard focus to the target element.
 *
 * @param {string} href - Anchor href starting with '#' (e.g. '#projects').
 */
export function scrollToSection(href) {
  const targetId = href.replace(/^#/, "");
  const el = document.getElementById(targetId);
  if (!el) return;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  el.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  });

  if (window.location.hash !== href) {
    window.history.pushState(null, "", href);
  }

  el.focus({ preventScroll: true });
}
