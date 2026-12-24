import React, { useState, useRef } from "react";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench, Briefcase, Award, Calendar
} from "lucide-react";
import { createContact } from "../api";
import useInView from "../hooks/useInView";
import { getErrorMessage, isValidExternalUrl } from "../utils/portfolioAdapter";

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
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <div
      ref={ref}
      className={`section-header reveal-up ${isInView ? "is-visible" : ""}`}
    >
      <div className="section-tag">
        <ChevronRight size={14} />
        <span>{title}</span>
      </div>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
};

const About = ({ aboutData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="about" className="about-section">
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

const Background = ({ experiencesData = [], educationsData = [], certificatesData = [] }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });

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
                <article
                  key={exp.id ?? `${exp.companyName}-${i}`}
                  className={`timeline-card reveal-up ${isInView ? "is-visible" : ""}`}
                  style={{
                    "--reveal-y": "24px",
                    "--reveal-duration": "0.45s",
                    "--reveal-delay": `${0.1 * i}s`,
                  }}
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
                </article>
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
                <article
                  key={edu.id ?? `${edu.institutionName}-${i}`}
                  className={`timeline-card reveal-up ${isInView ? "is-visible" : ""}`}
                  style={{
                    "--reveal-y": "24px",
                    "--reveal-duration": "0.45s",
                    "--reveal-delay": `${0.1 * i}s`,
                  }}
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
                </article>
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
                  <article
                    key={cert.id ?? `${cert.title}-${i}`}
                    className={`certificate-card reveal-up ${isInView ? "is-visible" : ""}`}
                    style={{
                      "--reveal-y": "24px",
                      "--reveal-duration": "0.45s",
                      "--reveal-delay": `${0.1 * i}s`,
                    }}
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
                  </article>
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
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="projects" className="projects-section">
      <SectionHeader title="PROJECTS" subtitle="Selected works and side projects" />
      <div ref={ref} className="projects-grid">
        {projectsData.map((project, i) => (
          <div
            key={project.id}
            className={`project-card reveal-up ${isInView ? "is-visible" : ""}`}
            style={{
              "--reveal-duration": "0.5s",
              "--reveal-delay": `${0.15 * i}s`,
            }}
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
          </div>
        ))}
      </div>
    </section>
  );
};

const Skills = ({ skillsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, rootMargin: "-80px" });
  return (
    <section id="skills" className="skills-section">
      <SectionHeader title="TECH_STACK" subtitle="Languages, frameworks, and tools I work with" />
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
    <section id="achievements" className="achievements-section">
      <SectionHeader title="ACHIEVEMENTS" subtitle="Milestones and recognition" />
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
              <h4 className="ach-title">{a.title}</h4>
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
    <section id="contact" className="contact-section">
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
      </div>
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
