import { useEffect, useState } from "react";

/**
 * Lightweight IntersectionObserver hook with one-shot visibility trigger.
 *
 * @param {React.RefObject<Element | null>} ref - Target element ref
 * @param {Object} [options]
 * @param {string} [options.rootMargin="-80px"] - IntersectionObserver rootMargin
 * @param {boolean} [options.once=true] - Stop observing once visible
 * @returns {boolean} Whether the element has entered the viewport
 */
const useInView = (ref, { rootMargin = "-80px", once = true } = {}) => {
  const [isInView, setIsInView] = useState(() => {
    if (typeof window === "undefined") return false;
    if (typeof IntersectionObserver === "undefined") return true;
    return (
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    );
  });

  useEffect(() => {
    if (once && isInView) return;

    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (once) {
            observer.unobserve(entry.target);
          }
        } else if (!once) {
          setIsInView(false);
        }
      },
      { rootMargin },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [ref, rootMargin, once, isInView]);

  return isInView;
};

export default useInView;
