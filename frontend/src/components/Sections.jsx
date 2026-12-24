import React, { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, Briefcase, Award, Calendar, X
} from "lucide-react";
import { createContact, getContactConstraints } from "../api";
import { getErrorMessage, getFieldErrors, isValidExternalUrl } from "../utils/portfolioAdapter";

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

const SectionHeader = ({ title, subtitle }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      className="section-header"
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6 }}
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
  return (
    <section id="about" className="about-section">
      <SectionHeader title="ABOUT_ME" />
      <motion.div
        ref={ref}
        className="about-content"
        initial={{ opacity: 0, y: 30 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <div className="about-text">
          <p>{aboutData.description}</p>
        </div>
        <div className="about-highlights">
          {aboutData.highlights.map((h, i) => (
            <motion.div
              key={i}
              className="highlight-card"
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: 0.3 + i * 0.1 }}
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
    <section id="background" className="background-section">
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

const Projects = ({ projectsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <section id="projects" className="projects-section">
      <SectionHeader title="PROJECTS" subtitle="Selected works and side projects" />
      <div ref={ref} className="projects-grid">
        {projectsData.map((project, i) => (
          <motion.div
            key={project.id}
            className="project-card"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.15 * i }}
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
                  <a href={project.github} target="_blank" rel="noopener noreferrer" className="project-link">
                    <Github size={15} /> SOURCE
                  </a>
                )}
                {isValidExternalUrl(project.live) && (
                  <a href={project.live} target="_blank" rel="noopener noreferrer" className="project-link live">
                    <ExternalLink size={15} /> LIVE
                  </a>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
};

const Skills = ({ skillsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <section id="skills" className="skills-section">
      <SectionHeader title="TECH_STACK" subtitle="Languages, frameworks, and tools I work with" />
      <div ref={ref} className="skills-grid">
        {skillsData.categories.map((cat, ci) => {
          const CatIcon = categoryIconMap[cat.name] || Code2;
          return (
            <motion.div
              key={cat.name}
              className="skill-category"
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.15 * ci }}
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
                        initial={{ width: 0 }}
                        animate={isInView ? { width: `${skill.level}%` } : {}}
                        transition={{ duration: 1, delay: 0.5 + si * 0.1 }}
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
  return (
    <section id="achievements" className="achievements-section">
      <SectionHeader title="ACHIEVEMENTS" subtitle="Milestones and recognition" />
      <div ref={ref} className="achievements-grid">
        {achievementsData.map((a, i) => {
          const Icon = iconMap[a.icon] || Code2;
          return (
            <motion.div
              key={a.id}
              className="achievement-card"
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.12 * i }}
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
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [constraints, setConstraints] = useState(DEFAULT_CONTACT_CONSTRAINTS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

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
      setTimeout(() => setSubmitted(false), 4000);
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
    <section id="contact" className="contact-section">
      <SectionHeader title="INITIATE_CONTACT" subtitle="Let's build something together" />
      <motion.div
        ref={ref}
        className="contact-content"
        initial={{ opacity: 0, y: 30 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.2 }}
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

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          {submitted && (
            <div className="form-success" role="status">
              <span>MESSAGE_SENT_SUCCESSFULLY</span>
            </div>
          )}
          {error && (
            <div className="form-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="form-error-dismiss"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}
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
