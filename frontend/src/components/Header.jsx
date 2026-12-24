import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ExternalLink, ArrowRight, GitFork as Github, Terminal } from "lucide-react";
import { navLinks } from "../data/mock";

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState("#home");
  const mobileMenuBtnRef = useRef(null);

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
    setMobileOpen(false);
    const el = document.getElementById(href.replace("#", ""));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className={`header-nav ${scrolled ? "header-scrolled" : ""}`}>
      <div className="header-inner">
        <a href="#home" onClick={() => scrollTo("#home")} className="header-brand">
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

const Hero = ({ personalInfo, metrics }) => {
  const [typedIndex, setTypedIndex] = useState(0);
  const statusText = "SYSTEM_STATUS: ACTIVE";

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
              EXECUTE_CONTACT <ArrowRight size={16} />
            </a>
            <a
              href={personalInfo.github}
              target="_blank"
              rel="noopener noreferrer"
              className="cta-secondary"
            >
              VIEW_SOURCE <ExternalLink size={14} />
            </a>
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
              <p className="t-output">&nbsp;&nbsp;"role": "Full-Stack Dev",</p>
              <p className="t-output">&nbsp;&nbsp;"status": "<span className="t-active">available</span>"</p>
              <p className="t-output">{'}'}</p>
              <p><span className="t-prompt">$</span> <span className="cursor-blink">_</span></p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export { Header, Hero };
