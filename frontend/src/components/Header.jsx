import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Menu, X, ExternalLink, ArrowRight, Terminal, FileText } from "lucide-react";
import { navLinks } from "../data/mock";
import { GitHubIcon } from "./BrandIcons";
import AccessibleLink from "./AccessibleLink";
import { isValidExternalUrl, isValidSocialUrl } from "../utils/portfolioAdapter";
import { scrollToSection } from "../utils/scrollToSection";

const VALID_HASHES = new Set(navLinks.map((link) => link.href));
const LAST_SECTION_HASH = navLinks[navLinks.length - 1]?.href || "#contact";

const resolveSectionHash = (hash) => (VALID_HASHES.has(hash) ? hash : "#home");

const getScrollBehavior = () => {
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return "auto";
  }
  return "smooth";
};

const Header = ({ personalInfo }) => {
  const githubUrl = personalInfo?.github || "https://github.com/amankr45";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState(() =>
    typeof window !== "undefined" ? resolveSectionHash(window.location.hash) : "#home"
  );
  const mobileMenuBtnRef = useRef(null);
  const suppressSpyUntilRef = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();
  const isProjectDetailRoute = location.pathname.startsWith("/projects");
  const effectiveActiveLink = isProjectDetailRoute ? "#projects" : activeLink;

  const scrollTo = useCallback(
    (href) => {
      const targetHash = resolveSectionHash(href);
      const targetId = targetHash.slice(1);
      setMobileOpen(false);
      if (location.pathname !== "/") {
        navigate(`/${targetHash}`, { state: { scrollTo: targetId } });
        return;
      }
      setActiveLink(targetHash);
      suppressSpyUntilRef.current = Date.now() + 600;
      scrollToSection(targetHash);
    },
    [location.pathname, navigate]
  );

  useEffect(() => {
    let rafId = null;

    const handleScrollFrame = () => {
      rafId = null;
      const isScrolled = window.scrollY > 50;
      setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));

      if (isProjectDetailRoute || Date.now() < suppressSpyUntilRef.current) {
        return;
      }

      if (window.scrollY <= 10) {
        setActiveLink((prev) => (prev === "#home" ? prev : "#home"));
        return;
      }

      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight > window.innerHeight && scrollBottom >= docHeight - 24) {
        setActiveLink((prev) => (prev === LAST_SECTION_HASH ? prev : LAST_SECTION_HASH));
      }
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(handleScrollFrame);
    };

    const observedSections = isProjectDetailRoute
      ? []
      : navLinks.reduce((acc, link) => {
          const id = link.href.slice(1);
          const el = document.getElementById(id);
          if (el) {
            acc.push({ href: link.href, el });
          }
          return acc;
        }, []);

    let observer = null;
    if (observedSections.length > 0 && typeof IntersectionObserver !== "undefined") {
      const sectionIndexByHref = new Map(
        observedSections.map((section, index) => [section.href, index])
      );
      const visibleHrefs = new Set();

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const href = `#${entry.target.id}`;
            if (entry.isIntersecting) {
              visibleHrefs.add(href);
            } else {
              visibleHrefs.delete(href);
            }
          }

          if (isProjectDetailRoute || Date.now() < suppressSpyUntilRef.current) {
            return;
          }

          let nextActive = null;

          if (visibleHrefs.size > 0) {
            for (let i = observedSections.length - 1; i >= 0; i -= 1) {
              if (visibleHrefs.has(observedSections[i].href)) {
                nextActive = observedSections[i].href;
                break;
              }
            }
          } else {
            let highestAboveIndex = -1;
            let lowestBelowIndex = Infinity;

            for (const entry of entries) {
              const index = sectionIndexByHref.get(`#${entry.target.id}`);
              if (index === undefined) continue;
              const rootTop = entry.rootBounds ? entry.rootBounds.top : 120;
              if (entry.boundingClientRect.top <= rootTop) {
                if (index > highestAboveIndex) highestAboveIndex = index;
              } else if (index < lowestBelowIndex) {
                lowestBelowIndex = index;
              }
            }

            if (highestAboveIndex !== -1) {
              nextActive = observedSections[highestAboveIndex].href;
            } else if (lowestBelowIndex !== Infinity) {
              nextActive = observedSections[Math.max(0, lowestBelowIndex - 1)].href;
            }
          }

          if (nextActive !== null) {
            setActiveLink((prev) => (prev === nextActive ? prev : nextActive));
          }
        },
        {
          rootMargin: "-120px 0px -70% 0px",
          threshold: 0,
        }
      );

      for (const { el } of observedSections) {
        observer.observe(el);
      }
    }

    const syncFromLocationHash = () => {
      if (isProjectDetailRoute) return;
      const targetHash = resolveSectionHash(window.location.hash);
      setActiveLink(targetHash);
      suppressSpyUntilRef.current = Date.now() + 600;
      const targetEl = document.getElementById(targetHash.slice(1));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      }
    };

    // Handle initial URL hash on mount
    if (!isProjectDetailRoute && window.location.hash) {
      const initialHash = resolveSectionHash(window.location.hash);
      if (initialHash !== "#home") {
        suppressSpyUntilRef.current = Date.now() + 600;
        const targetEl = document.getElementById(initialHash.slice(1));
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }
    }

    handleScrollFrame();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("hashchange", syncFromLocationHash);
    window.addEventListener("popstate", syncFromLocationHash);

    return () => {
      if (observer) {
        observer.disconnect();
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("hashchange", syncFromLocationHash);
      window.removeEventListener("popstate", syncFromLocationHash);
    };
  }, [isProjectDetailRoute]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);
  return (
    <header className={`header-nav ${scrolled ? "header-scrolled" : ""}`}>
      <div className="header-inner">
        <a
          href="/#home"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("#home");
          }}
          className="header-brand"
        >
          <Terminal size={18} className="brand-icon" />
          <span>Aman Kumar</span>
        </a>

        <nav className="header-links-desktop" aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={`/${link.href}`}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(link.href);
              }}
              aria-current={effectiveActiveLink === link.href ? "location" : undefined}
              className={`nav-link ${effectiveActiveLink === link.href ? "nav-link-active" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <AccessibleLink
          href={githubUrl}
          external
          label="Visit GitHub profile"
          icon={<GitHubIcon size={16} />}
          className="header-github-btn"
        />

        <button
          ref={mobileMenuBtnRef}
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mobile-menu"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={`/${link.href}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(link.href);
                }}
                aria-current={effectiveActiveLink === link.href ? "location" : undefined}
                className={`mobile-link ${effectiveActiveLink === link.href ? "nav-link-active" : ""}`}
              >
                {link.label}
              </a>
            ))}
            <AccessibleLink
              href={githubUrl}
              external
              icon={<GitHubIcon size={16} />}
              onClick={() => setMobileOpen(false)}
              className="mobile-link mobile-github-link"
            >
              <span>GitHub</span>
            </AccessibleLink>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

const Hero = ({ personalInfo, metrics, educationsData = [], socialLinksData = [] }) => {
  const prefersReducedMotion = useReducedMotion();
  const statusText = "Available for work";
  const [typedIndex, setTypedIndex] = useState(() =>
    prefersReducedMotion ? statusText.length : 0
  );
  const hasValidResume = isValidExternalUrl(personalInfo?.resumeUrl);
  const hasValidGithub = isValidExternalUrl(personalInfo?.github);
  const primaryEducation = Array.isArray(educationsData) && educationsData.length > 0
    ? educationsData[0]
    : null;
  const educationSummary = primaryEducation
    ? [primaryEducation.degree, primaryEducation.fieldOfStudy].filter(Boolean).join(" — ")
    : null;
  const validSocialLinks = Array.isArray(socialLinksData)
    ? socialLinksData.filter((link) => isValidSocialUrl(link?.url))
    : [];

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }
    if (typedIndex < statusText.length) {
      const timer = setTimeout(() => setTypedIndex((i) => i + 1), 50);
      return () => clearTimeout(timer);
    }
  }, [prefersReducedMotion, typedIndex, statusText.length]);

  const displayedStatusText = prefersReducedMotion
    ? statusText
    : statusText.slice(0, typedIndex);

  return (
    <section id="home" tabIndex={-1} className="hero-section">
      <div className="hero-bg-grid" />
      <div className="hero-content">
        <div className="hero-left">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="hero-status"
          >
            <span className="status-line" />
            <span className="status-text">
              {displayedStatusText}
              <span className="cursor-blink">_</span>
            </span>
          </motion.div>

          <motion.h1
            className="hero-title"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            {personalInfo.heroTitle[0]}
            <br />
            <span className="hero-accent">{personalInfo.heroTitle[1]}</span>
            <br />
            {personalInfo.heroTitle[2]}
          </motion.h1>

          <motion.p
            className="hero-desc"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            {personalInfo.heroDescription}
          </motion.p>

          <motion.div
            className="hero-ctas"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            <a
              href="#contact"
              className="cta-primary"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("#contact");
              }}
            >
              Get in Touch <ArrowRight size={16} />
            </a>
            {hasValidResume && (
              <AccessibleLink
                href={personalInfo.resumeUrl}
                external
                icon={<ExternalLink size={14} />}
                iconPosition="end"
                className="cta-resume"
              >
                <FileText size={15} aria-hidden="true" focusable="false" /> View Resume
              </AccessibleLink>
            )}
            {hasValidGithub && (
              <AccessibleLink
                href={personalInfo.github}
                external
                icon={<ExternalLink size={14} />}
                iconPosition="end"
                className="cta-secondary"
              >
                View Source
              </AccessibleLink>
            )}
          </motion.div>
        </div>

        <motion.div
          className="hero-right"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="metrics-card">
            <div className="metrics-header">
              <span className="metrics-dot active" />
              <span className="metrics-label">Key Metrics</span>
            </div>
            {metrics.map((m, i) => (
              <div key={i} className="metrics-row">
                <span className="metrics-key">{m.label}</span>
                <span className="metrics-value">{m.value}</span>
              </div>
            ))}
            <div className="metrics-bar">
              <motion.div
                className="metrics-bar-fill"
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 2, delay: 1 }}
              />
            </div>
          </div>

          <div className="hero-terminal">
            <div className="terminal-header">
              <span className="terminal-dot red" />
              <span className="terminal-dot yellow" />
              <span className="terminal-dot green" />
              <span className="terminal-title">~/aman-kumar</span>
            </div>
            <div className="terminal-body">
              <p><span className="t-prompt">$</span> cat profile.json</p>
              <p className="t-output">{'{'}</p>
              <p className="t-output">&nbsp;&nbsp;"name": "{personalInfo.name}",</p>
              {personalInfo.tagline && (
                <p className="t-output">&nbsp;&nbsp;"role": "{personalInfo.tagline}",</p>
              )}
              {personalInfo.location && (
                <p className="t-output">&nbsp;&nbsp;"location": "{personalInfo.location}",</p>
              )}
              {educationSummary && (
                <p className="t-output">&nbsp;&nbsp;"education": "{educationSummary}",</p>
              )}
              {personalInfo.status && (
                <p className="t-output">&nbsp;&nbsp;"status": "<span className="t-active">{personalInfo.status}</span>"</p>
              )}
              <p className="t-output">{'}'}</p>
              <p><span className="t-prompt">$</span> <span className="cursor-blink">_</span></p>
            </div>
            {validSocialLinks.length > 0 && (
              <div className="hero-social-links">
                {validSocialLinks.map((link) => {
                  const isExternal = isValidExternalUrl(link.url);
                  return (
                    <AccessibleLink
                      key={link.id || link.platform}
                      href={link.url}
                      external={isExternal}
                      icon={isExternal ? <ExternalLink size={12} /> : undefined}
                      iconPosition="end"
                      className="hero-social-pill"
                    >
                      <span>{link.platform}</span>
                    </AccessibleLink>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export { Header, Hero };
