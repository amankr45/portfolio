import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, FileText,
  Copy, Check, X, AlertCircle, CheckCircle2
} from "lucide-react";
import { createContact } from "../api";
import { getErrorMessage, getFieldErrors, isValidExternalUrl } from "../utils/portfolioAdapter";
import AccessibleLink from "./AccessibleLink";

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

const SectionHeader = ({ title, subtitle, headingId }) => {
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
      <h2 id={headingId} className="section-tag">
        <ChevronRight size={14} aria-hidden="true" />
        <span>{title}</span>
      </h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </motion.div>
  );
};

const About = ({ aboutData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  return (
    <section id="about" aria-labelledby="about-heading" className="about-section">
      <SectionHeader headingId="about-heading" title="ABOUT_ME" />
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

const CAREER_TABS = [
  { id: "experience", label: "EXPERIENCE" },
  { id: "education", label: "EDUCATION" },
  { id: "certificates", label: "CERTIFICATES" },
];

const CareerTimeline = ({
  experiencesData = [],
  educationsData = [],
  certificatesData = [],
}) => {
  const [activeTab, setActiveTab] = useState("experience");
  const tabRefs = useRef([]);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  const handleTabKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % CAREER_TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + CAREER_TABS.length) % CAREER_TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = CAREER_TABS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(CAREER_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const primaryEducation = educationsData[0];
  const primaryEducationSummary = primaryEducation
    ? [primaryEducation.degree, primaryEducation.fieldOfStudy].filter(Boolean).join(", ")
    : "View Academic Background";
  const certificateCountLabel =
    certificatesData.length === 1
      ? "1 Verified Credential"
      : `${certificatesData.length} Verified Credentials`;

  return (
    <section id="background" aria-labelledby="background-heading" className="background-section">
      <SectionHeader
        headingId="background-heading"
        title="BACKGROUND"
        subtitle="Work experience, education history, and credentials"
      />

      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 24 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
      >
        <div
          className="career-tabs"
          role="tablist"
          aria-label="Career sections"
        >
          {CAREER_TABS.map((tab, index) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={`career-tab ${isSelected ? "career-tab-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "experience" && (
          <div
            id="panel-experience"
            role="tabpanel"
            aria-labelledby="tab-experience"
            className="career-panel"
          >
            {experiencesData.length > 0 ? (
              <div className="timeline-rail">
                {experiencesData.map((exp) => {
                  const meta = [exp.companyName, exp.employmentType, exp.location]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <div key={exp.id} className="timeline-item">
                      <span className="timeline-dot" aria-hidden="true" />
                      <article className="timeline-card">
                        <div className="timeline-card-header">
                          <div>
                            <h3 className="timeline-title">{exp.position}</h3>
                            {meta && <p className="timeline-meta">{meta}</p>}
                          </div>
                          {exp.dateRange && (
                            <span className="timeline-date">{exp.dateRange}</span>
                          )}
                        </div>
                        {exp.description && (
                          <p className="timeline-desc">{exp.description}</p>
                        )}
                      </article>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="career-empty">NO_EXPERIENCE_RECORDS_FOUND</div>
            )}

            <div className="career-preview-strip">
              <button
                type="button"
                className="career-preview-card"
                onClick={() => setActiveTab("education")}
              >
                <div>
                  <span className="career-preview-label">EDUCATION</span>
                  <span className="career-preview-value">
                    {primaryEducationSummary}
                  </span>
                </div>
                <ArrowRight size={18} className="career-preview-arrow" />
              </button>
              <button
                type="button"
                className="career-preview-card"
                onClick={() => setActiveTab("certificates")}
              >
                <div>
                  <span className="career-preview-label">CERTIFICATES</span>
                  <span className="career-preview-value">
                    {certificateCountLabel}
                  </span>
                </div>
                <ArrowRight size={18} className="career-preview-arrow" />
              </button>
            </div>
          </div>
        )}

        {activeTab === "education" && (
          <div
            id="panel-education"
            role="tabpanel"
            aria-labelledby="tab-education"
            className="career-panel"
          >
            {educationsData.length > 0 ? (
              <div className="timeline-rail">
                {educationsData.map((edu) => {
                  const heading = [edu.degree, edu.fieldOfStudy]
                    .filter(Boolean)
                    .join(", ");
                  const meta = [
                    edu.institutionName,
                    edu.location,
                    edu.grade ? `Grade: ${edu.grade}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <div key={edu.id} className="timeline-item">
                      <span className="timeline-dot" aria-hidden="true" />
                      <article className="timeline-card">
                        <div className="timeline-card-header">
                          <div>
                            <h3 className="timeline-title">{heading}</h3>
                            {meta && <p className="timeline-meta">{meta}</p>}
                          </div>
                          {edu.dateRange && (
                            <span className="timeline-date">{edu.dateRange}</span>
                          )}
                        </div>
                        {edu.description && (
                          <p className="timeline-desc">{edu.description}</p>
                        )}
                      </article>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="career-empty">NO_EDUCATION_RECORDS_FOUND</div>
            )}
          </div>
        )}

        {activeTab === "certificates" && (
          <div
            id="panel-certificates"
            role="tabpanel"
            aria-labelledby="tab-certificates"
            className="career-panel"
          >
            {certificatesData.length > 0 ? (
              <div className="certificates-grid">
                {certificatesData.map((cert, index) => (
                  <article key={cert.id} className="certificate-card">
                    <div className="certificate-card-top">
                      <span className="certificate-tag">
                        VERIFIED_CREDENTIAL // {String(index + 1).padStart(2, "0")}
                      </span>
                      {cert.dateRange && (
                        <span className="certificate-date">{cert.dateRange}</span>
                      )}
                    </div>
                    <h3 className="cert-title">{cert.title}</h3>
                    <p className="cert-issuer">{cert.issuer}</p>
                    {cert.credentialId && (
                      <p className="cert-id">ID: {cert.credentialId}</p>
                    )}
                    {hasCredentialUrl && (
                      <AccessibleLink
                        href={cert.credentialUrl}
                        external
                        icon={<ExternalLink size={13} />}
                        iconPosition="end"
                        srSuffix={cert.title ? `for ${cert.title}` : undefined}
                        className="cert-verify-link"
                      >
                        VERIFY_CREDENTIAL
                      </AccessibleLink>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="career-empty">NO_CERTIFICATES_FOUND</div>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
};

const Projects = ({ projectsData }) => {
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
    <section id="projects" aria-labelledby="projects-heading" className="projects-section">
      <SectionHeader headingId="projects-heading" title="PROJECTS" subtitle="Selected works and side projects" />
      <div ref={ref} className="projects-grid">
        {projectsData.map((project, i) => (
          <motion.div
            key={project.id}
            className="project-card"
            initial={prefersReducedMotion ? false : { y: 16 }}
            animate={prefersReducedMotion || isInView ? { y: 0 } : { y: 16 }}
            transition={{ duration: 0.4, delay: 0.1 * i }}
          >
            <div className="project-card-header">
              <span className="project-codename">{project.codeName}</span>
              <span className={`project-status status-${project.status.toLowerCase().replace("_", "-")}`}>
                <span className="status-indicator" />
                {project.status}
              </span>
            </div>
            <h3 className="project-title">{project.title}</h3>
            <p className="project-desc">{project.description}</p>
            <ul className="project-highlights">
              {project.highlights.map((h, j) => (
                <li key={j}>
                  <ChevronRight size={12} className="hl-arrow" />
                  {h}
                </li>
              ))}
            </ul>
            <div className="project-tech">
              {project.techStack.map((t, j) => (
                <span key={j} className="tech-badge">{t}</span>
              ))}
            </div>
            {(isValidExternalUrl(project.github) || isValidExternalUrl(project.live)) && (
              <div className="project-links">
                {isValidExternalUrl(project.github) && (
                  <AccessibleLink
                    href={project.github}
                    external
                    icon={<Github size={15} />}
                    srSuffix={project.title ? `for ${project.title}` : undefined}
                    className="project-link"
                  >
                    SOURCE
                  </AccessibleLink>
                )}
                {isValidExternalUrl(project.live) && (
                  <AccessibleLink
                    href={project.live}
                    external
                    icon={<ExternalLink size={15} />}
                    srSuffix={project.title ? `demo for ${project.title}` : undefined}
                    className="project-link live"
                  >
                    LIVE
                  </AccessibleLink>
                )}
              </div>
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
    <section id="skills" aria-labelledby="skills-heading" className="skills-section">
      <SectionHeader headingId="skills-heading" title="TECH_STACK" subtitle="Languages, frameworks, and tools I work with" />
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
              <h3 className="skill-cat-header">
                <CatIcon size={18} className="cat-icon" aria-hidden="true" />
                <span>{cat.name}</span>
              </h3>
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
    <section id="achievements" aria-labelledby="achievements-heading" className="achievements-section">
      <SectionHeader headingId="achievements-heading" title="ACHIEVEMENTS" subtitle="Milestones and recognition" />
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
              <h3 className="ach-title">{a.title}</h3>
              <p className="ach-desc">{a.description}</p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

const CONTACT_FIELDS = ["name", "email", "subject", "message"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateContactForm = (values) => {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (subject.length < 5) {
    errors.subject = "Subject must be at least 5 characters.";
  } else if (subject.length > 255) {
    errors.subject = "Subject must be at most 255 characters.";
  }

  if (message.length < 10) {
    errors.message = "Message must be at least 10 characters.";
  } else if (message.length > 2000) {
    errors.message = "Message must be at most 2000 characters.";
  }

  return errors;
};

const Contact = ({ personalInfo }) => {
  const ref = useRef(null);
  const copyTimersRef = useRef({});
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [copyStatus, setCopyStatus] = useState({ card: "idle", banner: "idle" });

  useEffect(() => {
    const timers = copyTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  const setTransientCopyStatus = (source, status, durationMs) => {
    if (copyTimersRef.current[source]) {
      clearTimeout(copyTimersRef.current[source]);
    }
    setCopyStatus((prev) => ({ ...prev, [source]: status }));
    copyTimersRef.current[source] = setTimeout(() => {
      setCopyStatus((prev) => ({ ...prev, [source]: "idle" }));
    }, durationMs);
  };

  const handleCopyEmail = async (source) => {
    const email = personalInfo?.email;
    if (!email || !navigator?.clipboard?.writeText) {
      setTransientCopyStatus(source, "unavailable", 4000);
      return;
    }

    try {
      await navigator.clipboard.writeText(email);
      setTransientCopyStatus(source, "copied", 2000);
    } catch {
      setTransientCopyStatus(source, "unavailable", 4000);
    }
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(false);

    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("Please fix the highlighted fields below.");
      return;
    }
    setSubmitting(true);
    setSubmitted(false);
    setError(null);
    setFieldErrors({});

    try {
      await createContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      console.error("Contact submit error:", err);
      const serverFieldErrors = getFieldErrors(err, CONTACT_FIELDS);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
        setError("Please fix the highlighted fields below.");
      } else {
        const errorMessage = getErrorMessage(err);
        setError(errorMessage || "Failed to send. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-heading" className="contact-section">
      <SectionHeader headingId="contact-heading" title="INITIATE_CONTACT" subtitle="Let's build something together" />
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
            <div className="contact-email-card-wrap">
              <div className="contact-link-item contact-email-card">
                <AccessibleLink
                  href={`mailto:${personalInfo.email}`}
                  icon={<Mail size={18} />}
                  className="contact-email-link"
                >
                  <span>{personalInfo.email}</span>
                </AccessibleLink>
                <button
                  type="button"
                  className="copy-email-btn"
                  onClick={() => handleCopyEmail("card")}
                  aria-label="Copy email address"
                >
                  {copyStatus.card === "copied" ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copyStatus.card === "copied" ? "COPIED" : "COPY_EMAIL"}</span>
                </button>
              </div>
              {copyStatus.card === "unavailable" && (
                <p className="copy-fallback-hint" role="status">
                  Clipboard unavailable — click the email link or copy {personalInfo.email} manually.
                </p>
              )}
            </div>
            {isValidExternalUrl(personalInfo.linkedin) && (
              <AccessibleLink
                href={personalInfo.linkedin}
                external
                icon={<Linkedin size={18} />}
                className="contact-link-item"
              >
                <span>LinkedIn</span>
              </AccessibleLink>
            )}
            {isValidExternalUrl(personalInfo.github) && (
              <AccessibleLink
                href={personalInfo.github}
                external
                icon={<Github size={18} />}
                className="contact-link-item"
              >
                <span>GitHub</span>
              </AccessibleLink>
            )}
            <div className="contact-link-item">
              <MapPin size={18} />
              <span>{personalInfo.location}</span>
            </div>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className={`form-live-regions${submitted || error ? "" : " form-live-regions--empty"}`}>
            <div role="status" aria-live="polite" aria-atomic="true">
              {submitted && (
                <div className="form-success">
                  <div className="form-banner-message">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>MESSAGE_SENT_SUCCESSFULLY</span>
                  </div>
                  <button
                    type="button"
                    className="banner-dismiss-btn"
                    onClick={() => setSubmitted(false)}
                    aria-label="Dismiss success banner"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
            <div role="alert" aria-live="assertive" aria-atomic="true">
              {error && (
                <div className="form-error">
                  <div className="form-error-top">
                    <div className="form-banner-message">
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                    <div className="form-banner-actions">
                      <button
                        type="button"
                        className="banner-copy-btn"
                        onClick={() => handleCopyEmail("banner")}
                      >
                        {copyStatus.banner === "copied" ? "Copied!" : "Copy email"}
                      </button>
                      <button
                        type="button"
                        className="banner-dismiss-btn"
                        onClick={() => setError(null)}
                        aria-label="Dismiss error banner"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {copyStatus.banner === "unavailable" && (
                    <p className="copy-fallback-hint">
                      Clipboard unavailable — email{" "}
                      <a href={`mailto:${personalInfo.email}`} className="fallback-mailto-link">
                        {personalInfo.email}
                      </a>{" "}
                      directly.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="contact-name">YOUR_NAME</label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Enter your name..."
                minLength={2}
                maxLength={100}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
                className={fieldErrors.name ? "input-error" : undefined}
                required
              />
              {fieldErrors.name && (
                <p id="contact-name-error" className="field-error" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="contact-email">YOUR_EMAIL</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                placeholder="Enter your email..."
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
                className={fieldErrors.email ? "input-error" : undefined}
                required
              />
              {fieldErrors.email && (
                <p id="contact-email-error" className="field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="contact-subject">SUBJECT</label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              value={form.subject}
              onChange={(e) => handleFieldChange("subject", e.target.value)}
              placeholder="What's this about?"
              minLength={5}
              maxLength={255}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={fieldErrors.subject ? "contact-subject-error" : undefined}
              className={fieldErrors.subject ? "input-error" : undefined}
              required
            />
            {fieldErrors.subject && (
              <p id="contact-subject-error" className="field-error" role="alert">
                {fieldErrors.subject}
              </p>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="contact-message">MESSAGE</label>
            <textarea
              id="contact-message"
              name="message"
              value={form.message}
              onChange={(e) => handleFieldChange("message", e.target.value)}
              placeholder="Tell me about your project..."
              rows={5}
              minLength={10}
              maxLength={2000}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={fieldErrors.message ? "contact-message-error" : undefined}
              className={fieldErrors.message ? "input-error" : undefined}
              required
            />
            <div className="field-footer">
              {fieldErrors.message ? (
                <p id="contact-message-error" className="field-error" role="alert">
                  {fieldErrors.message}
                </p>
              ) : (
                <span />
              )}
              <span className="char-counter">{form.message.length} / 2000</span>
            </div>
          </div>
          <button type="submit" className="submit-btn" disabled={submitting}>
            <Send size={16} aria-hidden="true" />
            {submitting ? "SENDING..." : "SEND_MESSAGE"}
            <ArrowRight size={14} aria-hidden="true" />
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
          <AccessibleLink
            href={personalInfo.github}
            external
            label="GitHub profile"
            icon={<Github size={18} />}
          />
        )}
        {isValidExternalUrl(personalInfo.linkedin) && (
          <AccessibleLink
            href={personalInfo.linkedin}
            external
            label="LinkedIn profile"
            icon={<Linkedin size={18} />}
          />
        )}
        <AccessibleLink
          href={`mailto:${personalInfo.email}`}
          label={personalInfo.name ? `Email ${personalInfo.name}` : "Send email"}
          icon={<Mail size={18} />}
        />
      </div>
    </div>
    <div className="footer-bar">
      <div className="footer-bar-fill" />
    </div>
  </footer>
);

export { About, CareerTimeline, Projects, Skills, Achievements, Contact, Footer };
