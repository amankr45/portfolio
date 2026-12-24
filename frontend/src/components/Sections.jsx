import React, { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Code2, Layers, GraduationCap, GitBranch, ExternalLink,
  GitFork as Github, ArrowRight, Send, Contact as Linkedin, Mail, MapPin,
  ChevronRight, Braces, Server, Wrench
} from "lucide-react";
import { createContact } from "../api";
import { getErrorMessage } from "../utils/portfolioAdapter";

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
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      className="section-header"
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6 }}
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
  return (
    <section id="about" aria-labelledby="about-heading" className="about-section">
      <SectionHeader headingId="about-heading" title="ABOUT_ME" />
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

const Projects = ({ projectsData }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <section id="projects" aria-labelledby="projects-heading" className="projects-section">
      <SectionHeader headingId="projects-heading" title="PROJECTS" subtitle="Selected works and side projects" />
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
            <div className="project-links">
              <a href={project.github} target="_blank" rel="noopener noreferrer" className="project-link">
                <Github size={15} /> SOURCE
              </a>
              {project.live && (
                <a href={project.live} target="_blank" rel="noopener noreferrer" className="project-link live">
                  <ExternalLink size={15} /> LIVE
                </a>
              )}
            </div>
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
    <section id="skills" aria-labelledby="skills-heading" className="skills-section">
      <SectionHeader headingId="skills-heading" title="TECH_STACK" subtitle="Languages, frameworks, and tools I work with" />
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
    <section id="achievements" aria-labelledby="achievements-heading" className="achievements-section">
      <SectionHeader headingId="achievements-heading" title="ACHIEVEMENTS" subtitle="Milestones and recognition" />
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
              <h3 className="ach-title">{a.title}</h3>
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
    <section id="contact" aria-labelledby="contact-heading" className="contact-section">
      <SectionHeader headingId="contact-heading" title="INITIATE_CONTACT" subtitle="Let's build something together" />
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
            <a href={personalInfo.linkedin} target="_blank" rel="noopener noreferrer" className="contact-link-item">
              <Linkedin size={18} />
              <span>LinkedIn</span>
            </a>
            <a href={personalInfo.github} target="_blank" rel="noopener noreferrer" className="contact-link-item">
              <Github size={18} />
              <span>GitHub</span>
            </a>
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
        <a href={personalInfo.github} target="_blank" rel="noopener noreferrer">
          <Github size={18} />
        </a>
        <a href={personalInfo.linkedin} target="_blank" rel="noopener noreferrer">
          <Linkedin size={18} />
        </a>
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

export { About, Projects, Skills, Achievements, Contact, Footer };
