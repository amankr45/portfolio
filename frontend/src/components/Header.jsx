import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ExternalLink, ArrowRight, Terminal, FileText } from "lucide-react";
import { navLinks } from "../data/mock";
import { GitHubIcon } from "./BrandIcons";
import { isValidExternalUrl, isValidSocialUrl } from "../utils/portfolioAdapter";

const Header = ({ personalInfo }) => {
  const githubUrl = personalInfo?.github || "https://github.com/amankr45";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState("#home");

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
      const sections = navLinks.map((l) => l.href.replace("#", ""));
      for (const sec of [...sections].reverse()) {
        const el = document.getElementById(sec);
        if (el && el.getBoundingClientRect().top <= 120) {
          setActiveLink(`#${sec}`);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (href) => {
    setMobileOpen(false);
    const el = document.getElementById(href.replace("#", ""));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className={`header-nav ${scrolled ? "header-scrolled" : ""}`}>
      <div className="header-inner">
        <a href="#home" onClick={() => scrollTo("#home")} className="header-brand">
          <Terminal size={18} className="brand-icon" />
          <span>Aman Kumar</span>
        </a>

        <nav className="header-links-desktop">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(link.href);
              }}
              className={`nav-link ${activeLink === link.href ? "nav-link-active" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="header-github-btn"
          aria-label="Visit GitHub profile"
        >
          <GitHubIcon size={16} />
        </a>

        <button
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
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
                className={`mobile-link ${activeLink === link.href ? "nav-link-active" : ""}`}
              >
                {link.label}
              </a>
            ))}
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="mobile-link mobile-github-link"
            >
              <GitHubIcon size={16} />
              <span>GitHub</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

const Hero = ({ personalInfo, metrics, educationsData = [], socialLinksData = [] }) => {
  const [typedIndex, setTypedIndex] = useState(0);
  const statusText = "Available for work";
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
                document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Get in Touch <ArrowRight size={16} />
            </a>
            {hasValidResume && (
              <a
                href={personalInfo.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-resume"
              >
                <FileText size={15} /> View Resume <ExternalLink size={14} />
              </a>
            )}
            {hasValidGithub && (
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="cta-secondary"
              >
                View Source <ExternalLink size={14} />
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
