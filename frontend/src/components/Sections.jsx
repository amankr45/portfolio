import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "../utils/router";
import useInView from "../hooks/useInView";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  ArrowRight, Send, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, Star, RotateCcw
} from "lucide-react";
import { createContact } from "../api";
import {
  getErrorMessage,
  isValidExternalUrl,
  parseValidationErrors,
} from "../utils/portfolioAdapter";
import AccessibleLink from "./AccessibleLink";
import ProjectCover from "./ProjectCover";
import { GitHubIcon, LinkedInIcon } from "./BrandIcons";

// Frontend validation limits mirror ContactCreate in backend/app/schemas/contact.py
const CONTACT_FIELD_LIMITS = {
  name: { min: 2, max: 100 },
  subject: { min: 5, max: 255 },
  message: { min: 10, max: 2000 },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateContactForm = (values) => {
  const errors = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();
  const trimmedSubject = values.subject.trim();
  const trimmedMessage = values.message.trim();

  if (!trimmedName) {
    errors.name = `Name is required (at least ${CONTACT_FIELD_LIMITS.name.min} characters).`;
  } else if (trimmedName.length < CONTACT_FIELD_LIMITS.name.min) {
    errors.name = `Name must be at least ${CONTACT_FIELD_LIMITS.name.min} characters.`;
  } else if (values.name.length > CONTACT_FIELD_LIMITS.name.max) {
    errors.name = `Name must be at most ${CONTACT_FIELD_LIMITS.name.max} characters.`;
  }

  if (!trimmedEmail) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!trimmedSubject) {
    errors.subject = `Subject is required (at least ${CONTACT_FIELD_LIMITS.subject.min} characters).`;
  } else if (trimmedSubject.length < CONTACT_FIELD_LIMITS.subject.min) {
    errors.subject = `Subject must be at least ${CONTACT_FIELD_LIMITS.subject.min} characters.`;
  } else if (values.subject.length > CONTACT_FIELD_LIMITS.subject.max) {
    errors.subject = `Subject must be at most ${CONTACT_FIELD_LIMITS.subject.max} characters.`;
  }

  if (!trimmedMessage) {
    errors.message = `Message is required (at least ${CONTACT_FIELD_LIMITS.message.min} characters).`;
  } else if (trimmedMessage.length < CONTACT_FIELD_LIMITS.message.min) {
    errors.message = `Message must be at least ${CONTACT_FIELD_LIMITS.message.min} characters.`;
  } else if (values.message.length > CONTACT_FIELD_LIMITS.message.max) {
    errors.message = `Message must be at most ${CONTACT_FIELD_LIMITS.message.max} characters.`;
  }

  return errors;
};

const getStatusSlug = (status = "") =>
  status.toLowerCase().trim().replace(/[\s_]+/g, "-");

const formatProjectStatus = (status = "") => {
  const normalized = getStatusSlug(status);
  const labels = {
    deployed: "Deployed",
    active: "Active",
    "in-dev": "In Dev",
  };
  return labels[normalized] || status.replace(/_/g, " ");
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

const SectionHeader = ({ title, subtitle, headingId }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <div
      ref={ref}
      className={`section-header reveal-up ${isInView ? "is-visible" : ""}`}
    >
      <h2 id={headingId} className="section-tag">
        <ChevronRight size={14} aria-hidden="true" />
        <span>{title}</span>
      </h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
};

const About = ({ aboutData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="about" tabIndex={-1} className="about-section">
      <SectionHeader title="ABOUT_ME" />
      <div
        ref={ref}
        className={`about-content reveal-up ${isInView ? "is-visible" : ""}`}
        style={{ "--reveal-duration": "0.6s", "--reveal-delay": "0.2s" }}
      >
        <div className="about-text">
          <p>{aboutData.description}</p>
        </div>
        <div className="about-highlights">
          {aboutData.highlights.map((h, i) => (
            <div
              key={i}
              className={`highlight-card reveal-up ${isInView ? "is-visible" : ""}`}
              style={{
                "--reveal-y": "20px",
                "--reveal-duration": "0.4s",
                "--reveal-delay": `${0.3 + i * 0.1}s`,
              }}
            >
              <span className="highlight-label">{h.label}</span>
              <span className="highlight-value">{h.value}</span>
            </div>
          ))}
        </div>
      </div>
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
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });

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
    <section id="career" tabIndex={-1} className="career-section">
      <SectionHeader
        title="Background"
        subtitle="Work experience, education history, and credentials"
      />
      <div
        ref={ref}
        className={`reveal-up ${isInView ? "is-visible" : ""}`}
        style={{ "--reveal-y": "24px", "--reveal-duration": "0.5s" }}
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
                        Verified Credential // {String(index + 1).padStart(2, "0")}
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
                    {isValidExternalUrl(cert.credentialUrl) && (
                      <AccessibleLink
                        href={cert.credentialUrl}
                        external
                        icon={<ExternalLink size={13} />}
                        iconPosition="end"
                        srSuffix={cert.title ? `for ${cert.title}` : undefined}
                        className="cert-verify-link"
                      >
                        Verify Credential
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
      </div>
    </section>
  );
};

const Projects = ({ projectsData = [] }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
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
          <span className="filter-label">Tech Stack</span>
          <div className="filter-chips" role="group" aria-label="Filter by technology">
            <button
              type="button"
              className={`filter-chip ${selectedTech === "ALL" ? "active" : ""}`}
              onClick={() => setSelectedTech("ALL")}
              aria-pressed={selectedTech === "ALL"}
            >
              All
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
            <span className="filter-label">Status</span>
            <div className="filter-chips" role="group" aria-label="Filter by status">
              <button
                type="button"
                className={`filter-chip ${selectedStatus === "ALL" ? "active" : ""}`}
                onClick={() => setSelectedStatus("ALL")}
                aria-pressed={selectedStatus === "ALL"}
              >
                All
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
                  {formatProjectStatus(status)}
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
          <p className="projects-empty-title">No Matching Projects</p>
          <p className="projects-empty-desc">
            No projects match the current filter combination. Clear filters to view all projects.
          </p>
          <button
            type="button"
            className="filter-reset-cta"
            onClick={resetFilters}
          >
            <RotateCcw size={15} />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project, i) => (
            <article
              key={project.id}
              className={`project-card reveal-up ${isInView ? "is-visible" : ""}`}
              style={{
                "--reveal-y": "24px",
                "--reveal-duration": "0.45s",
                "--reveal-delay": `${Math.min(0.1 * i, 0.3)}s`,
              }}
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
                      <span className="project-featured-badge">Featured</span>
                    )}
                    <span className={`project-status status-${getStatusSlug(project.status)}`}>
                      <span className="status-indicator" />
                      {formatProjectStatus(project.status)}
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
                    View Details <ArrowRight size={14} />
                  </Link>
                  {isValidExternalUrl(project.github) && (
                    <AccessibleLink
                      href={project.github}
                      external
                      icon={<GitHubIcon size={15} />}
                      srSuffix={project.title ? `for ${project.title}` : undefined}
                      className="project-link"
                    >
                      Source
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
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

const Skills = ({ skillsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="skills" tabIndex={-1} className="skills-section">
      <SectionHeader title="Tech Stack" subtitle="Languages, frameworks, and tools I work with" />
      <div ref={ref} className="skills-grid">
        {skillsData.categories.map((cat, ci) => {
          const CatIcon = categoryIconMap[cat.name] || Code2;
          return (
            <div
              key={cat.name}
              className={`skill-category reveal-up ${isInView ? "is-visible" : ""}`}
              style={{
                "--reveal-duration": "0.5s",
                "--reveal-delay": `${0.15 * ci}s`,
              }}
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
                      <div
                        className={`skill-bar-fill ${isInView ? "is-visible" : ""}`}
                        style={{
                          "--skill-level": `${skill.level}%`,
                          "--skill-delay": `${0.5 + si * 0.1}s`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const Achievements = ({ achievementsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="achievements" tabIndex={-1} className="achievements-section">
      <SectionHeader title="Achievements" subtitle="Milestones and recognition" />
      <div ref={ref} className="achievements-grid">
        {achievementsData.map((a, i) => {
          const Icon = iconMap[a.icon] || Code2;
          return (
            <div
              key={a.id}
              className={`achievement-card reveal-up ${isInView ? "is-visible" : ""}`}
              style={{
                "--reveal-duration": "0.5s",
                "--reveal-delay": `${0.12 * i}s`,
              }}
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
            </div>
          );
        })}
      </div>
    </section>
  );
};

const Contact = ({ personalInfo }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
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

  const submitContact = async () => {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }

    setSubmitting(true);
    setSubmitted(false);
    setError(null);
    setFieldErrors({});
    try {
      await createContact(form);
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      successTimeoutRef.current = setTimeout(() => {
        setSubmitted(false);
        successTimeoutRef.current = null;
      }, 4000);
    } catch (err) {
      console.error("Contact submit error:", err);
      const parsedFieldErrors = parseValidationErrors(err);
      if (Object.keys(parsedFieldErrors).length > 0) {
        setFieldErrors(parsedFieldErrors);
      }
      const errorMessage = getErrorMessage(err);
      setError(errorMessage || "Unable to send your message right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(false);

    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("Please fix the highlighted fields before sending.");
      return;
    }

    await submitContact();
  };

  const handleFieldChange = (field) => (e) => {
    if (error) setError(null);
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const getDescribedBy = (field, hasHint = false) => {
    const ids = [];
    if (hasHint) ids.push(`contact-${field}-hint`);
    if (fieldErrors[field]) ids.push(`contact-${field}-error`);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  const mailtoHref = `mailto:${personalInfo?.email || ""}?subject=${encodeURIComponent(
    form.subject || "Portfolio Inquiry"
  )}&body=${encodeURIComponent(form.message)}`;

  return (
    <section id="contact" tabIndex={-1} className="contact-section">
      <SectionHeader title="INITIATE_CONTACT" subtitle="Let's build something together" />
      <div
        ref={ref}
        className={`contact-content reveal-up ${isInView ? "is-visible" : ""}`}
        style={{ "--reveal-duration": "0.6s", "--reveal-delay": "0.2s" }}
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
                icon={<LinkedInIcon size={18} />}
                className="contact-link-item"
              >
                <span>LinkedIn</span>
              </AccessibleLink>
            )}
            {isValidExternalUrl(personalInfo.github) && (
              <AccessibleLink
                href={personalInfo.github}
                external
                icon={<GitHubIcon size={18} />}
                className="contact-link-item"
              >
                <span>GitHub</span>
              </AccessibleLink>
            )}
            <div className="contact-meta-item">
              <MapPin size={18} aria-hidden="true" />
              <span>{personalInfo.location}</span>
            </div>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className={`form-live-regions${submitted || error ? "" : " form-live-regions--empty"}`}>
            <div role="status" aria-live="polite" aria-atomic="true">
              {submitted && (
                <div className="form-success">
                  <span>Message sent successfully</span>
                </div>
              )}
            </div>
            <div role="alert" aria-live="assertive" aria-atomic="true">
              {error && (
                <div className="form-error">
                  <span className="form-error-message">{error}</span>
                  <div className="form-error-actions">
                    <button
                      type="button"
                      className="form-error-btn form-error-retry"
                      onClick={submitContact}
                      disabled={submitting}
                    >
                      {submitting ? "Retrying..." : "Retry"}
                    </button>
                    <a href={mailtoHref} className="form-error-btn form-error-mailto">
                      Email Directly
                    </a>
                    <button
                      type="button"
                      className="form-error-btn form-error-dismiss"
                      onClick={() => setError(null)}
                      aria-label="Dismiss error message"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="contact-name">Your Name</label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleFieldChange("name")}
                placeholder="Enter your name..."
                minLength={CONTACT_FIELD_LIMITS.name.min}
                maxLength={CONTACT_FIELD_LIMITS.name.max}
                className={fieldErrors.name ? "input-invalid" : undefined}
                aria-invalid={fieldErrors.name ? "true" : undefined}
                aria-describedby={getDescribedBy("name", true)}
                required
              />
              <span id="contact-name-hint" className="form-field-hint">
                <span>
                  {CONTACT_FIELD_LIMITS.name.min}–{CONTACT_FIELD_LIMITS.name.max} characters
                </span>
              </span>
              {fieldErrors.name && (
                <span id="contact-name-error" className="form-field-error" role="alert">
                  {fieldErrors.name}
                </span>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="contact-email">Your Email</label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleFieldChange("email")}
                placeholder="Enter your email..."
                className={fieldErrors.email ? "input-invalid" : undefined}
                aria-invalid={fieldErrors.email ? "true" : undefined}
                aria-describedby={getDescribedBy("email")}
                required
              />
              {fieldErrors.email && (
                <span id="contact-email-error" className="form-field-error" role="alert">
                  {fieldErrors.email}
                </span>
              )}
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="contact-subject">Subject</label>
            <input
              id="contact-subject"
              type="text"
              value={form.subject}
              onChange={handleFieldChange("subject")}
              placeholder="What's this about?"
              minLength={CONTACT_FIELD_LIMITS.subject.min}
              maxLength={CONTACT_FIELD_LIMITS.subject.max}
              className={fieldErrors.subject ? "input-invalid" : undefined}
              aria-invalid={fieldErrors.subject ? "true" : undefined}
              aria-describedby={getDescribedBy("subject", true)}
              required
            />
            <span id="contact-subject-hint" className="form-field-hint">
              <span>
                {CONTACT_FIELD_LIMITS.subject.min}–{CONTACT_FIELD_LIMITS.subject.max} characters
              </span>
              <span>
                {form.subject.length} / {CONTACT_FIELD_LIMITS.subject.max}
              </span>
            </span>
            {fieldErrors.subject && (
              <span id="contact-subject-error" className="form-field-error" role="alert">
                {fieldErrors.subject}
              </span>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="contact-message">Message</label>
            <textarea
              id="contact-message"
              value={form.message}
              onChange={handleFieldChange("message")}
              placeholder="Tell me about your project..."
              rows={5}
              minLength={CONTACT_FIELD_LIMITS.message.min}
              maxLength={CONTACT_FIELD_LIMITS.message.max}
              className={fieldErrors.message ? "input-invalid" : undefined}
              aria-invalid={fieldErrors.message ? "true" : undefined}
              aria-describedby={getDescribedBy("message", true)}
              required
            />
            <span id="contact-message-hint" className="form-field-hint">
              <span>
                {CONTACT_FIELD_LIMITS.message.min}–{CONTACT_FIELD_LIMITS.message.max} characters
              </span>
              <span>
                {form.message.length} / {CONTACT_FIELD_LIMITS.message.max}
              </span>
            </span>
            {fieldErrors.message && (
              <span id="contact-message-error" className="form-field-error" role="alert">
                {fieldErrors.message}
              </span>
            )}
          </div>
          <button type="submit" className="submit-btn" disabled={submitting}>
            <Send size={16} />
            {submitting ? "Sending..." : "Send Message"}
            <ArrowRight size={14} />
          </button>
        </form>
      </div>
    </section>
  );
};

const Footer = ({ personalInfo }) => (
  <footer className="site-footer">
    <div className="footer-inner">
      <div className="footer-left">
        <span className="footer-brand">Aman Kumar</span>
        <span className="footer-copy">&copy; {new Date().getFullYear()} All rights reserved.</span>
      </div>
      <div className="footer-links">
        {isValidExternalUrl(personalInfo.github) && (
          <AccessibleLink
            href={personalInfo.github}
            external
            label="Visit GitHub profile"
            icon={<GitHubIcon size={18} />}
          />
        )}
        {isValidExternalUrl(personalInfo.linkedin) && (
          <AccessibleLink
            href={personalInfo.linkedin}
            external
            label="Visit LinkedIn profile"
            icon={<LinkedInIcon size={18} />}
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
