import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ExternalLink, ArrowRight, GitFork as Github, Terminal, FileText } from "lucide-react";
import { navLinks } from "../data/mock";
import { isValidExternalUrl, isValidSocialUrl } from "../utils/portfolioAdapter";

const VALID_HASHES = new Set(navLinks.map((link) => link.href));
const LAST_SECTION_HASH = navLinks[navLinks.length - 1]?.href || "#contact";

const resolveSectionHash = (hash) => (VALID_HASHES.has(hash) ? hash : "#home");

const getScrollBehavior = () => {
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return "auto";
  }
  return "smooth";
};

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState(() =>
    typeof window !== "undefined" ? resolveSectionHash(window.location.hash) : "#home"
  );
  const mobileMenuBtnRef = useRef(null);
  const suppressSpyUntilRef = useRef(0);

  const navigateToSection = useCallback((href, { updateHistory = true, smooth = true } = {}) => {
    const targetHash = resolveSectionHash(href);
    setMobileOpen(false);
    setActiveLink(targetHash);
    suppressSpyUntilRef.current = Date.now() + 600;

    if (updateHistory && window.location.hash !== targetHash) {
      window.history.pushState(null, "", targetHash);
    }

    const targetEl = document.getElementById(targetHash.slice(1));
    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: smooth ? getScrollBehavior() : "auto",
        block: "start",
      });
    }
  }, []);

  useEffect(() => {
    const sectionIds = navLinks.map((link) => link.href.slice(1));
    const ratios = new Map(sectionIds.map((id) => [id, 0]));

    const updateActiveFromRatios = () => {
      if (Date.now() < suppressSpyUntilRef.current) {
        return;
      }

      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight > window.innerHeight && scrollBottom >= docHeight - 24) {
        setActiveLink(LAST_SECTION_HASH);
        return;
      }

      if (window.scrollY <= 10) {
        setActiveLink("#home");
        return;
      }

      let bestId = null;
      let bestRatio = 0;
      for (const id of sectionIds) {
        const ratio = ratios.get(id) || 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      }

      if (bestId) {
        setActiveLink(`#${bestId}`);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        updateActiveFromRatios();
      },
      {
        rootMargin: "-72px 0px -30% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    const observedElements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    observedElements.forEach((el) => observer.observe(el));

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
      updateActiveFromRatios();
    };

    const syncFromLocationHash = () => {
      const targetHash = resolveSectionHash(window.location.hash);
      setActiveLink(targetHash);
      suppressSpyUntilRef.current = Date.now() + 600;
      const targetEl = document.getElementById(targetHash.slice(1));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      }
    };

    // Handle initial URL hash on mount
    if (window.location.hash) {
      const initialHash = resolveSectionHash(window.location.hash);
      if (initialHash !== "#home") {
        suppressSpyUntilRef.current = Date.now() + 600;
        const targetEl = document.getElementById(initialHash.slice(1));
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("hashchange", syncFromLocationHash);
    window.addEventListener("popstate", syncFromLocationHash);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("hashchange", syncFromLocationHash);
      window.removeEventListener("popstate", syncFromLocationHash);
    };
  }, []);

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

  const scrollTo = (href) => {
    navigateToSection(href, { updateHistory: true, smooth: true });
  };

  return (
    <header className={`header-nav ${scrolled ? "header-scrolled" : ""}`}>
      <div className="header-inner">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("#home");
          }}
          className="header-brand"
        >
          <Terminal size={18} className="brand-icon" aria-hidden="true" />
          <span>AMAN_KUMAR</span>
        </a>

        <nav className="header-links-desktop" aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(link.href);
              }}
              aria-current={activeLink === link.href ? "location" : undefined}
              className={`nav-link ${activeLink === link.href ? "nav-link-active" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href="https://github.com/amankr45"
          target="_blank"
          rel="noopener noreferrer"
          className="header-github-btn"
        >
          <Github size={16} aria-hidden="true" />
        </a>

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
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(link.href);
                }}
                aria-current={activeLink === link.href ? "location" : undefined}
                className={`mobile-link ${activeLink === link.href ? "nav-link-active" : ""}`}
              >
                {link.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

const Hero = ({ personalInfo, metrics, educationsData = [], socialLinksData = [] }) => {
  const [typedIndex, setTypedIndex] = useState(0);
  const statusText = "SYSTEM_STATUS: ACTIVE";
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
    if (typedIndex < statusText.length) {
      const timer = setTimeout(() => setTypedIndex((i) => i + 1), 50);
      return () => clearTimeout(timer);
    }
  }, [typedIndex, statusText.length]);

  return (
    <section id="home" className="hero-section">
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
              {statusText.slice(0, typedIndex)}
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
                if (window.location.hash !== "#contact") {
                  window.history.pushState(null, "", "#contact");
                }
                window.dispatchEvent(new Event("hashchange"));
              }}
            >
              EXECUTE_CONTACT <ArrowRight size={16} />
            </a>
            {hasValidResume && (
              <a
                href={personalInfo.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-resume"
              >
                <FileText size={15} /> VIEW_RESUME <ExternalLink size={14} />
              </a>
            )}
            {hasValidGithub && (
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-secondary"
              >
                VIEW_SOURCE <ExternalLink size={14} />
              </a>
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
              <span className="metrics-label">CORE_METRICS</span>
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
                    <a
                      key={link.id || link.platform}
                      href={link.url}
                      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="hero-social-pill"
                    >
                      <span>{link.platform}</span>
                      {isExternal && <ExternalLink size={12} />}
                    </a>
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
