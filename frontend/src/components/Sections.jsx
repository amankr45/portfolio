import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, Star, RotateCcw, Briefcase, Award, Calendar
} from "lucide-react";
import { createContact } from "../api";
import {
  getErrorMessage,
  getStatusClassName,
  isValidExternalUrl,
} from "../utils/portfolioAdapter";
import ProjectCover from "./ProjectCover";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatDateLabel = (dateStr) => {
  if (!dateStr || typeof dateStr !== "string") return "";
  const parts = dateStr.split("-");
  if (parts.length >= 2) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    if (!Number.isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12) {
      return `${MONTHS[monthIndex]} ${year}`;
    }
  }
  return dateStr;
};

const formatDateRange = (startDate, endDate, isCurrent) => {
  const start = formatDateLabel(startDate);
  const end = isCurrent ? "Present" : formatDateLabel(endDate);
  if (start && end) return `${start} — ${end}`;
  return start || end || "";
};

const iconMap = {
  code: Code2,
  layers: Layers,
  graduation: GraduationCap,
  git: GitBranch,
};

const categoryIconMap = {
  LANGUAGES: Braces,
  FRAMEWORKS: Server,
  TOOLS: Wrench,
};

const useIsPrintMedia = () => {
  const [isPrint, setIsPrint] = useState(() =>
    typeof window !== "undefined" && Boolean(window.matchMedia?.("print").matches)
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const mediaQuery = window.matchMedia?.("print");
    const handleMediaChange = (event) => setIsPrint(event.matches);
    const handleBeforePrint = () => setIsPrint(true);
    const handleAfterPrint = () => setIsPrint(false);

    mediaQuery?.addEventListener?.("change", handleMediaChange);
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("afterprint", handleAfterPrint);

    return () => {
      mediaQuery?.removeEventListener?.("change", handleMediaChange);
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  return isPrint;
};

const SectionHeader = ({ title, subtitle }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className="section-header"
      initial={prefersReducedMotion ? false : { y: 16 }}
      animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
      transition={{ duration: 0.45 }}
    >
      <div className="section-tag">
        <ChevronRight size={14} />
        <span>{title}</span>
      </div>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </motion.div>
  );
};

const About = ({ aboutData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  return (
    <section id="about" tabIndex={-1} className="about-section">
      <SectionHeader title="ABOUT_ME" />
      <motion.div
        ref={ref}
        className="about-content"
        initial={prefersReducedMotion ? false : { y: 16 }}
        animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
        transition={{ duration: 0.45, delay: 0.1 }}
      >
        <div className="about-text">
          <p>{aboutData.description}</p>
        </div>
        <div className="about-highlights">
          {aboutData.highlights.map((h, i) => (
            <motion.div
              key={i}
              className="highlight-card"
              initial={prefersReducedMotion ? false : { y: 12 }}
              animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 12 }}
              transition={{ duration: 0.35, delay: 0.15 + i * 0.06 }}
            >
              <span className="highlight-label">{h.label}</span>
              <span className="highlight-value">{h.value}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
};

const Background = ({ experiencesData = [], educationsData = [], certificatesData = [] }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  const experiences = [...(experiencesData || [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );
  const educations = [...(educationsData || [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );
  const certificates = [...(certificatesData || [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );

  if (experiences.length === 0 && educations.length === 0 && certificates.length === 0) {
    return null;
  }

  return (
    <section id="background" tabIndex={-1} className="background-section">
      <SectionHeader
        title="BACKGROUND"
        subtitle="Work experience, education history, and credentials"
      />
      <div ref={ref} className="background-content">
        {experiences.length > 0 && (
          <div className="background-subsection">
            <div className="background-sub-header">
              <Briefcase size={16} className="cat-icon" />
              <span>EXPERIENCE</span>
            </div>
            <div className="timeline-list">
              {experiences.map((exp, i) => (
                <motion.article
                  key={exp.id ?? `${exp.companyName}-${i}`}
                  className="timeline-card"
                  initial={{ opacity: 0, y: 24 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.45, delay: 0.1 * i }}
                >
                  <div className="timeline-header">
                    <div>
                      <h3 className="timeline-title">{exp.position}</h3>
                      <p className="timeline-org">{exp.companyName}</p>
                    </div>
                    {exp.employmentType && (
                      <span className="timeline-badge">{exp.employmentType}</span>
                    )}
                  </div>
                  <div className="timeline-meta">
                    <span className="timeline-meta-item">
                      <Calendar size={13} />
                      {formatDateRange(exp.startDate, exp.endDate, exp.currentlyWorking)}
                    </span>
                    {exp.location && (
                      <span className="timeline-meta-item">
                        <MapPin size={13} />
                        {exp.location}
                      </span>
                    )}
                  </div>
                  {exp.description && <p className="timeline-desc">{exp.description}</p>}
                </motion.article>
              ))}
            </div>
          </div>
        )}

        {educations.length > 0 && (
          <div className="background-subsection">
            <div className="background-sub-header">
              <GraduationCap size={16} className="cat-icon" />
              <span>EDUCATION</span>
            </div>
            <div className="timeline-list">
              {educations.map((edu, i) => (
                <motion.article
                  key={edu.id ?? `${edu.institutionName}-${i}`}
                  className="timeline-card"
                  initial={{ opacity: 0, y: 24 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.45, delay: 0.1 * i }}
                >
                  <div className="timeline-header">
                    <div>
                      <h3 className="timeline-title">
                        {edu.degree}
                        {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                      </h3>
                      <p className="timeline-org">{edu.institutionName}</p>
                    </div>
                    {edu.grade && <span className="timeline-badge">{edu.grade}</span>}
                  </div>
                  <div className="timeline-meta">
                    <span className="timeline-meta-item">
                      <Calendar size={13} />
                      {formatDateRange(edu.startDate, edu.endDate, edu.currentlyStudying)}
                    </span>
                    {edu.location && (
                      <span className="timeline-meta-item">
                        <MapPin size={13} />
                        {edu.location}
                      </span>
                    )}
                  </div>
                  {edu.description && <p className="timeline-desc">{edu.description}</p>}
                </motion.article>
              ))}
            </div>
          </div>
        )}

        {certificates.length > 0 && (
          <div className="background-subsection">
            <div className="background-sub-header">
              <Award size={16} className="cat-icon" />
              <span>CERTIFICATES</span>
            </div>
            <div className="certificates-grid">
              {certificates.map((cert, i) => {
                const hasCredentialUrl = isValidExternalUrl(cert.credentialUrl);
                return (
                  <motion.article
                    key={cert.id ?? `${cert.title}-${i}`}
                    className="certificate-card"
                    initial={{ opacity: 0, y: 24 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.45, delay: 0.1 * i }}
                  >
                    <div className="cert-header">
                      <Award size={18} className="cat-icon" />
                      {cert.issueDate && (
                        <span className="cert-date">{formatDateLabel(cert.issueDate)}</span>
                      )}
                    </div>
                    <h4 className="cert-title">{cert.title}</h4>
                    <p className="cert-issuer">{cert.issuer}</p>
                    {cert.credentialId && (
                      <p className="cert-id">ID: {cert.credentialId}</p>
                    )}
                    {hasCredentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cert-verify-link"
                      >
                        VERIFY_CREDENTIAL <ExternalLink size={13} />
                      </a>
                    )}
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const Projects = ({ projectsData = [] }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [selectedTech, setSelectedTech] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const technologies = useMemo(() => {
    const techSet = new Set();
    projectsData.forEach((project) => {
      (project.techStack || []).forEach((tech) => {
        if (tech) techSet.add(tech);
      });
    });
    return Array.from(techSet);
  }, [projectsData]);

  const statuses = useMemo(() => {
    const statusSet = new Set();
    projectsData.forEach((project) => {
      if (project.status) statusSet.add(project.status);
    });
    return Array.from(statusSet);
  }, [projectsData]);

  const filteredProjects = useMemo(() => {
    return projectsData.filter((project) => {
      const matchesTech =
        selectedTech === "ALL" ||
        (project.techStack || []).includes(selectedTech);
      const matchesStatus =
        selectedStatus === "ALL" || project.status === selectedStatus;
      const matchesFeatured = !featuredOnly || Boolean(project.featured);
      return matchesTech && matchesStatus && matchesFeatured;
    });
  }, [projectsData, selectedTech, selectedStatus, featuredOnly]);

  const hasActiveFilters =
    selectedTech !== "ALL" || selectedStatus !== "ALL" || featuredOnly;

  const resetFilters = () => {
    setSelectedTech("ALL");
    setSelectedStatus("ALL");
    setFeaturedOnly(false);
  };

  return (
    <section id="projects" tabIndex={-1} ref={ref} className="projects-section">
      <SectionHeader title="PROJECTS" subtitle="Selected works and side projects" />

      <div className="projects-filter-toolbar" aria-label="Project filters">
        <div className="filter-group">
          <span className="filter-label">TECH_STACK</span>
          <div className="filter-chips" role="group" aria-label="Filter by technology">
            <button
              type="button"
              className={`filter-chip ${selectedTech === "ALL" ? "active" : ""}`}
              onClick={() => setSelectedTech("ALL")}
              aria-pressed={selectedTech === "ALL"}
            >
              ALL
            </button>
            {technologies.map((tech) => (
              <button
                key={tech}
                type="button"
                className={`filter-chip ${selectedTech === tech ? "active" : ""}`}
                onClick={() =>
                  setSelectedTech((prev) => (prev === tech ? "ALL" : tech))
                }
                aria-pressed={selectedTech === tech}
              >
                {tech}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-controls-row">
          <div className="filter-group">
            <span className="filter-label">STATUS</span>
            <div className="filter-chips" role="group" aria-label="Filter by status">
              <button
                type="button"
                className={`filter-chip ${selectedStatus === "ALL" ? "active" : ""}`}
                onClick={() => setSelectedStatus("ALL")}
                aria-pressed={selectedStatus === "ALL"}
              >
                ALL
              </button>
              {statuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-chip ${selectedStatus === status ? "active" : ""}`}
                  onClick={() =>
                    setSelectedStatus((prev) => (prev === status ? "ALL" : status))
                  }
                  aria-pressed={selectedStatus === status}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-meta-actions">
            <button
              type="button"
              className={`featured-toggle-btn ${featuredOnly ? "active" : ""}`}
              onClick={() => setFeaturedOnly((prev) => !prev)}
              aria-pressed={featuredOnly}
            >
              <Star size={14} />
              <span>FEATURED</span>
            </button>

            <span className="filter-result-count" aria-live="polite">
              SHOWING {filteredProjects.length} OF {projectsData.length}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                className="filter-reset-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={13} />
                <span>RESET</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="projects-empty-state">
          <p className="projects-empty-title">NO_MATCHING_PROJECTS</p>
          <p className="projects-empty-desc">
            No projects match the current filter combination. Clear filters to view all projects.
          </p>
          <button
            type="button"
            className="filter-reset-cta"
            onClick={resetFilters}
          >
            <RotateCcw size={15} />
            <span>RESET FILTERS</span>
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project, i) => (
            <motion.article
              key={project.id}
              className="project-card"
              initial={{ opacity: 0, y: 24 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: Math.min(0.1 * i, 0.3) }}
            >
              <Link
                to={`/projects/${project.id}`}
                className="project-cover-link"
                aria-label={`View ${project.title} details`}
              >
                <ProjectCover
                  image={project.image}
                  title={project.title}
                  codeName={project.codeName}
                  variant="card"
                />
              </Link>

              <div className="project-card-body">
                <div className="project-card-header">
                  <span className="project-codename">{project.codeName}</span>
                  <div className="project-badges">
                    {project.featured && (
                      <span className="project-featured-badge">FEATURED</span>
                    )}
                    <span className={`project-status ${getStatusClassName(project.status)}`}>
                      <span className="status-indicator" />
                      {project.status}
                    </span>
                  </div>
                </div>
                <h3 className="project-title">
                  <Link to={`/projects/${project.id}`} className="project-title-link">
                    {project.title}
                  </Link>
                </h3>
                <p className="project-desc">{project.description}</p>
                <ul className="project-highlights">
                  {(project.highlights || []).map((h, j) => (
                    <li key={j}>
                      <ChevronRight size={12} className="hl-arrow" />
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="project-tech">
                  {(project.techStack || []).map((t, j) => (
                    <span key={j} className="tech-badge">{t}</span>
                  ))}
                </div>
                <div className="project-links">
                  <Link to={`/projects/${project.id}`} className="project-link details">
                    VIEW DETAILS <ArrowRight size={14} />
                  </Link>
                  {isValidExternalUrl(project.github) && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link"
                    >
                      <Github size={15} /> SOURCE
                    </a>
                  )}
                  {isValidExternalUrl(project.live) && (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link live"
                    >
                      <ExternalLink size={15} /> LIVE
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </section>
  );
};

const Skills = ({ skillsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  const isPrint = useIsPrintMedia();
  const showSkillBarsImmediately = prefersReducedMotion || isPrint;
  return (
    <section id="skills" tabIndex={-1} className="skills-section">
      <SectionHeader title="TECH_STACK" subtitle="Languages, frameworks, and tools I work with" />
      <div ref={ref} className="skills-grid">
        {skillsData.categories.map((cat, ci) => {
          const CatIcon = categoryIconMap[cat.name] || Code2;
          return (
            <motion.div
              key={cat.name}
              className="skill-category"
              initial={prefersReducedMotion ? false : { y: 16 }}
              animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
              transition={{ duration: 0.4, delay: 0.1 * ci }}
            >
              <div className="skill-cat-header">
                <CatIcon size={18} className="cat-icon" />
                <span>{cat.name}</span>
              </div>
              <div className="skill-list">
                {cat.skills.map((skill, si) => (
                  <div key={si} className="skill-item">
                    <div className="skill-info">
                      <span className="skill-name">{skill.name}</span>
                      <span className="skill-pct">{skill.level}%</span>
                    </div>
                    <div className="skill-bar">
                      <motion.div
                        className="skill-bar-fill"
                        style={{ "--skill-level": `${skill.level}%` }}
                        initial={showSkillBarsImmediately ? false : { width: 0 }}
                        animate={
                          showSkillBarsImmediately || isInView
                            ? { width: `${skill.level}%` }
                            : { width: 0 }
                        }
                        transition={
                          showSkillBarsImmediately
                            ? { duration: 0 }
                            : { duration: 1, delay: 0.3 + si * 0.08 }
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

const Achievements = ({ achievementsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  return (
    <section id="achievements" tabIndex={-1} className="achievements-section">
      <SectionHeader title="ACHIEVEMENTS" subtitle="Milestones and recognition" />
      <div ref={ref} className="achievements-grid">
        {achievementsData.map((a, i) => {
          const Icon = iconMap[a.icon] || Code2;
          return (
            <motion.div
              key={a.id}
              className="achievement-card"
              initial={prefersReducedMotion ? false : { y: 16 }}
              animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
              transition={{ duration: 0.4, delay: 0.08 * i }}
            >
              <div className="ach-icon-wrap">
                <Icon size={22} />
              </div>
              <div className="ach-metric">
                <span className="ach-number">{a.metric}</span>
                <span className="ach-label">{a.metricLabel}</span>
              </div>
              <h4 className="ach-title">{a.title}</h4>
              <p className="ach-desc">{a.description}</p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

const Contact = ({ personalInfo }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createContact(form);
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      setTimeout(() => setSubmitted(false), 4000);
    } catch (err) {
      console.error("Contact submit error:", err);
      const errorMessage = getErrorMessage(err);
      setError(errorMessage || "Failed to send. Please try again.");
      setTimeout(() => setError(null), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" tabIndex={-1} className="contact-section">
      <SectionHeader title="INITIATE_CONTACT" subtitle="Let's build something together" />
      <motion.div
        ref={ref}
        className="contact-content"
        initial={prefersReducedMotion ? false : { y: 16 }}
        animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
        transition={{ duration: 0.45, delay: 0.1 }}
      >
        <div className="contact-info">
          <p className="contact-desc">
            Have a project in mind or want to collaborate? Send me a message and I'll get back to you within 24 hours.
          </p>
          <div className="contact-links-list">
            <a href={`mailto:${personalInfo.email}`} className="contact-link-item">
              <Mail size={18} />
              <span>{personalInfo.email}</span>
            </a>
            {isValidExternalUrl(personalInfo.linkedin) && (
              <a href={personalInfo.linkedin} target="_blank" rel="noopener noreferrer" className="contact-link-item">
                <Linkedin size={18} />
                <span>LinkedIn</span>
              </a>
            )}
            {isValidExternalUrl(personalInfo.github) && (
              <a href={personalInfo.github} target="_blank" rel="noopener noreferrer" className="contact-link-item">
                <Github size={18} />
                <span>GitHub</span>
              </a>
            )}
            <div className="contact-link-item">
              <MapPin size={18} />
              <span>{personalInfo.location}</span>
            </div>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          {submitted && (
            <div className="form-success">
              <span>MESSAGE_SENT_SUCCESSFULLY</span>
            </div>
          )}
          {error && (
            <div className="form-error">
              <span>{error}</span>
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label>YOUR_NAME</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name..."
                required
              />
            </div>
            <div className="form-group">
              <label>YOUR_EMAIL</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter your email..."
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>SUBJECT</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="What's this about?"
              required
            />
          </div>
          <div className="form-group">
            <label>MESSAGE</label>
            <textarea
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell me about your project..."
              rows={5}
              required
            />
          </div>
          <button type="submit" className="submit-btn" disabled={submitting}>
            <Send size={16} />
            {submitting ? "SENDING..." : "SEND_MESSAGE"}
            <ArrowRight size={14} />
          </button>
        </form>
      </motion.div>
    </section>
  );
};

const Footer = ({ personalInfo }) => (
  <footer className="site-footer">
    <div className="footer-inner">
      <div className="footer-left">
        <span className="footer-brand">AMAN_KUMAR</span>
        <span className="footer-copy">&copy; {new Date().getFullYear()} All rights reserved.</span>
      </div>
      <div className="footer-links">
        {isValidExternalUrl(personalInfo.github) && (
          <a href={personalInfo.github} target="_blank" rel="noopener noreferrer">
            <Github size={18} />
          </a>
        )}
        {isValidExternalUrl(personalInfo.linkedin) && (
          <a href={personalInfo.linkedin} target="_blank" rel="noopener noreferrer">
            <Linkedin size={18} />
          </a>
        )}
        <a href={`mailto:${personalInfo.email}`}>
          <Mail size={18} />
        </a>
      </div>
    </div>
    <div className="footer-bar">
      <div className="footer-bar-fill" />
    </div>
  </footer>
);

export { About, Background, Projects, Skills, Achievements, Contact, Footer };
