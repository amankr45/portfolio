import React, { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, Briefcase, Award, Calendar, X
} from "lucide-react";
import { createContact, getContactConstraints } from "../api";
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
    <section id="career" className="career-section">
      <SectionHeader
        title="CAREER_TIMELINE"
        subtitle="Work history, academic background, and verified certifications"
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
                    <h4 className="cert-title">{cert.title}</h4>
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
    <section id="projects" ref={ref} className="projects-section">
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

const DEFAULT_CONTACT_CONSTRAINTS = {
  name: { min_length: 2, max_length: 100 },
  email: { min_length: null, max_length: null },
  subject: { min_length: 5, max_length: 255 },
  message: { min_length: 10, max_length: 2000 },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const mergeContactConstraints = (remote) => {
  if (!remote || typeof remote !== "object") {
    return DEFAULT_CONTACT_CONSTRAINTS;
  }

  const merged = {};
  for (const field of Object.keys(DEFAULT_CONTACT_CONSTRAINTS)) {
    const fallback = DEFAULT_CONTACT_CONSTRAINTS[field];
    const incoming = remote[field];
    merged[field] = {
      min_length:
        incoming && (typeof incoming.min_length === "number" || incoming.min_length === null)
          ? incoming.min_length
          : fallback.min_length,
      max_length:
        incoming && (typeof incoming.max_length === "number" || incoming.max_length === null)
          ? incoming.max_length
          : fallback.max_length,
    };
  }
  return merged;
};

const validateContactForm = (form, constraints) => {
  const errors = {};

  for (const field of ["name", "email", "subject", "message"]) {
    const value = form[field] ?? "";
    const trimmed = value.trim();
    const rules = constraints[field] || {};

    if (!trimmed) {
      errors[field] = "This field is required.";
      continue;
    }

    if (field === "email" && !EMAIL_PATTERN.test(trimmed)) {
      errors.email = "Please enter a valid email address.";
      continue;
    }

    if (typeof rules.min_length === "number" && value.length < rules.min_length) {
      const unit = rules.min_length === 1 ? "character" : "characters";
      errors[field] = `Must be at least ${rules.min_length} ${unit}.`;
      continue;
    }

    if (typeof rules.max_length === "number" && value.length > rules.max_length) {
      const unit = rules.max_length === 1 ? "character" : "characters";
      errors[field] = `Must be at most ${rules.max_length} ${unit}.`;
    }
  }

  return errors;
};

const formatConstraintHint = (value, rules) => {
  const length = (value ?? "").length;
  const parts = [];
  if (typeof rules?.min_length === "number") {
    parts.push(`min ${rules.min_length}`);
  }
  if (typeof rules?.max_length === "number") {
    parts.push(`${length}/${rules.max_length}`);
  } else if (parts.length > 0) {
    parts.push(`${length} chars`);
  }
  return parts.join(" · ");
};

const Contact = ({ personalInfo }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const prefersReducedMotion = useReducedMotion();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [constraints, setConstraints] = useState(DEFAULT_CONTACT_CONSTRAINTS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const successTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadConstraints = async () => {
      try {
        const response = await getContactConstraints();
        if (isMounted && response?.data) {
          setConstraints(mergeContactConstraints(response.data));
        }
      } catch (err) {
        console.warn("Contact constraints unavailable, using fallback defaults:", getErrorMessage(err));
      }
    };

    loadConstraints();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSubmitted(false);
    setError(null);
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }
    setError(null);
    setSubmitted(false);

    const validationErrors = validateContactForm(form, constraints);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("Please fix the highlighted fields and try again.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await createContact(form);
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      setFieldErrors({});
      successTimeoutRef.current = setTimeout(() => {
        setSubmitted(false);
        successTimeoutRef.current = null;
      }, 4000);
    } catch (err) {
      console.error("Contact submit error:", err);
      const serverFieldErrors = getFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
      }
      const errorMessage = getErrorMessage(err);
      setError(errorMessage || "Failed to send. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const getDescribedBy = (field, hasHint) => {
    const ids = [];
    if (fieldErrors[field]) ids.push(`contact-${field}-error`);
    if (hasHint) ids.push(`contact-${field}-hint`);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  const nameHint = formatConstraintHint(form.name, constraints.name);
  const subjectHint = formatConstraintHint(form.subject, constraints.subject);
  const messageHint = formatConstraintHint(form.message, constraints.message);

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
            <AccessibleLink
              href={`mailto:${personalInfo.email}`}
              icon={<Mail size={18} />}
              className="contact-link-item"
            >
              <span>{personalInfo.email}</span>
            </AccessibleLink>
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
                  <span>MESSAGE_SENT_SUCCESSFULLY</span>
                </div>
              )}
            </div>
            <div role="alert" aria-live="assertive" aria-atomic="true">
              {error && (
                <div className="form-error">
                  <span>{error}</span>
                  <button
                    type="button"
                    className="form-error-dismiss"
                    onClick={() => setError(null)}
                    aria-label="Dismiss error message"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="contact-name">YOUR_NAME</label>
                {nameHint && (
                  <span id="contact-name-hint" className="form-field-hint">
                    {nameHint}
                  </span>
                )}
              </div>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Enter your name..."
                minLength={constraints.name.min_length ?? undefined}
                maxLength={constraints.name.max_length ?? undefined}
                className={fieldErrors.name ? "input-invalid" : undefined}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={getDescribedBy("name", Boolean(nameHint))}
                required
              />
              {fieldErrors.name && (
                <span id="contact-name-error" className="form-field-error">
                  {fieldErrors.name}
                </span>
              )}
            </div>
            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="contact-email">YOUR_EMAIL</label>
              </div>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                placeholder="Enter your email..."
                minLength={constraints.email.min_length ?? undefined}
                maxLength={constraints.email.max_length ?? undefined}
                className={fieldErrors.email ? "input-invalid" : undefined}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={getDescribedBy("email", false)}
                required
              />
              {fieldErrors.email && (
                <span id="contact-email-error" className="form-field-error">
                  {fieldErrors.email}
                </span>
              )}
            </div>
          </div>
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="contact-subject">SUBJECT</label>
              {subjectHint && (
                <span id="contact-subject-hint" className="form-field-hint">
                  {subjectHint}
                </span>
              )}
            </div>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              value={form.subject}
              onChange={(e) => handleFieldChange("subject", e.target.value)}
              placeholder="What's this about?"
              minLength={constraints.subject.min_length ?? undefined}
              maxLength={constraints.subject.max_length ?? undefined}
              className={fieldErrors.subject ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={getDescribedBy("subject", Boolean(subjectHint))}
              required
            />
            {fieldErrors.subject && (
              <span id="contact-subject-error" className="form-field-error">
                {fieldErrors.subject}
              </span>
            )}
          </div>
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="contact-message">MESSAGE</label>
              {messageHint && (
                <span id="contact-message-hint" className="form-field-hint">
                  {messageHint}
                </span>
              )}
            </div>
            <textarea
              id="contact-message"
              name="message"
              value={form.message}
              onChange={(e) => handleFieldChange("message", e.target.value)}
              placeholder="Tell me about your project..."
              rows={5}
              minLength={constraints.message.min_length ?? undefined}
              maxLength={constraints.message.max_length ?? undefined}
              className={fieldErrors.message ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={getDescribedBy("message", Boolean(messageHint))}
              required
            />
            {fieldErrors.message && (
              <span id="contact-message-error" className="form-field-error">
                {fieldErrors.message}
              </span>
            )}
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
