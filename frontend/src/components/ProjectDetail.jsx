import React, { useEffect, useRef, useState } from "react";
import { useParams } from "../utils/router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Code2,
  ExternalLink,
  Link2,
} from "lucide-react";
import { Header } from "./Header";
import AccessibleLink from "./AccessibleLink";
import DecorativeIcon from "./DecorativeIcon";
import ProjectCover from "./ProjectCover";
import { usePortfolio } from "../context/portfolioContext";
import { getProjectById } from "../api";
import * as mockData from "../data/mock";
import {
  adaptProject,
  getStatusClassName,
  isValidExternalUrl,
} from "../utils/portfolioAdapter";

const ProjectDetail = () => {
  const { id } = useParams();
  const portfolio = usePortfolio();
  const projectsList = portfolio?.data?.projectsData?.length
    ? portfolio.data.projectsData
    : mockData.projectsData;

  const numericId = Number(id);
  const isValidNumericId = Number.isInteger(numericId) && numericId > 0;

  const contextProject =
    portfolio?.data?.projectsData?.find((p) => String(p.id) === String(id)) ||
    null;

  const [fetched, setFetched] = useState({
    id: null,
    project: null,
    notFound: false,
  });
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (contextProject || !isValidNumericId) return;

    let cancelled = false;

    const loadProject = async () => {
      try {
        const response = await getProjectById(numericId);
        if (!cancelled) {
          setFetched({
            id,
            project: adaptProject(response.data),
            notFound: false,
          });
        }
      } catch (err) {
        if (cancelled) return;
        if (err?.status === 404) {
          setFetched({ id, project: null, notFound: true });
        } else {
          const fallback =
            mockData.projectsData.find((p) => String(p.id) === String(id)) ||
            null;
          setFetched({
            id,
            project: fallback,
            notFound: !fallback,
          });
        }
      }
    };

    loadProject();
    return () => {
      cancelled = true;
    };
  }, [id, numericId, isValidNumericId, contextProject]);

  const project = contextProject || (fetched.id === id ? fetched.project : null);
  const isNotFound =
    !contextProject && (!isValidNumericId || (fetched.id === id && fetched.notFound));
  const isLoading = !project && !isNotFound;

  const currentIndex = project
    ? projectsList.findIndex((p) => String(p.id) === String(project.id))
    : -1;
  const prevProject = currentIndex > 0 ? projectsList[currentIndex - 1] : null;
  const nextProject =
    currentIndex >= 0 && currentIndex < projectsList.length - 1
      ? projectsList[currentIndex + 1]
      : null;

  const handleCopyLink = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
    } catch {
      // Clipboard may be blocked in restricted browser contexts; still show feedback
    }

    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="portfolio-app project-detail-page">
        <Header />
        <main className="project-detail-main project-detail-centered">
          <div className="loader">
            <span className="loader-text">LOADING_PROJECT_DATA</span>
            <div className="loader-bar">
              <div className="loader-bar-fill" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (isNotFound || !project) {
    return (
      <div className="portfolio-app project-detail-page">
        <Header />
        <main className="project-detail-main project-detail-centered">
          <div className="project-not-found-card">
            <span className="project-detail-codename">ERROR_404</span>
            <h1 className="project-not-found-title">Project Not Found</h1>
            <p className="project-not-found-desc">
              The project you requested ({id}) does not exist or may have been removed.
            </p>
            <AccessibleLink
              to="/#projects"
              state={{ scrollTo: "projects" }}
              icon={<ArrowLeft size={16} />}
              className="project-not-found-cta"
            >
              <span>BACK TO PROJECTS</span>
            </AccessibleLink>
          </div>
        </main>
        <footer className="project-detail-footer">
          <div className="project-detail-footer-inner">
            <span className="footer-brand">AMAN_KUMAR</span>
            <AccessibleLink
              to="/#projects"
              state={{ scrollTo: "projects" }}
              icon={<ArrowRight size={15} />}
              iconPosition="end"
              className="project-nav-link"
            >
              <span>VIEW ALL PROJECTS</span>
            </AccessibleLink>
          </div>
        </footer>
      </div>
    );
  }

  const hasValidGithub = isValidExternalUrl(project.github);
  const hasValidLive = isValidExternalUrl(project.live);
  const statusClass = getStatusClassName(project.status);

  return (
    <div className="portfolio-app project-detail-page">
      <Header />

      <main className="project-detail-main">
        {/* 1. Top Action Strip */}
        <div className="project-detail-action-strip">
          <AccessibleLink
            to="/#projects"
            state={{ scrollTo: "projects" }}
            icon={<ArrowLeft size={15} />}
            className="back-to-projects-link"
          >
            <span>BACK TO PROJECTS</span>
          </AccessibleLink>

          <div className="project-detail-controls">
            <button
              type="button"
              className={`copy-link-btn ${copied ? "copied" : ""}`}
              onClick={handleCopyLink}
            >
              {copied ? <DecorativeIcon icon={Check} size={15} /> : <DecorativeIcon icon={Link2} size={15} />}
              <span>{copied ? "COPIED!" : "COPY LINK"}</span>
            </button>

            <span className={`project-status project-detail-status ${statusClass}`}>
              <span className="status-indicator" />
              <span>{project.status}</span>
            </span>
          </div>
        </div>

        {/* 2. Case-Study Header */}
        <section className="project-detail-hero">
          <div className="project-detail-codename">{project.codeName}</div>
          <h1 className="project-detail-title">{project.title}</h1>
          <ProjectCover
            image={project.image}
            title={project.title}
            codeName={project.codeName}
            variant="hero"
          />
        </section>

        {/* 3. Two-Column Body */}
        <section className="project-detail-body">
          <div className="project-detail-content">
            <div className="project-detail-section">
              <h2 className="project-detail-label">OVERVIEW</h2>
              <p className="project-detail-overview">{project.description}</p>
            </div>

            {project.highlights && project.highlights.length > 0 && (
              <div className="project-detail-section project-detail-highlights-section">
                <h2 className="project-detail-label">KEY HIGHLIGHTS</h2>
                <ul className="project-detail-highlights">
                  {project.highlights.map((highlight, idx) => (
                    <li key={idx}>
                      <DecorativeIcon icon={ChevronRight} size={18} className="detail-hl-arrow" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="project-detail-sidebar">
            <div className="sidebar-block">
              <h3 className="sidebar-label">TECH STACK</h3>
              <div className="sidebar-tech-list">
                {(project.techStack || []).map((tech, idx) => (
                  <span key={idx} className="sidebar-tech-pill">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="sidebar-block sidebar-block-bordered">
              <h3 className="sidebar-label">PROJECT INFO</h3>
              <div className="sidebar-info-row">
                <span className="sidebar-info-key">Classification</span>
                <span
                  className={`sidebar-classification-badge ${
                    project.featured ? "is-featured" : ""
                  }`}
                >
                  {project.featured ? "FEATURED" : "STANDARD"}
                </span>
              </div>
              <div className="sidebar-info-row">
                <span className="sidebar-info-key">Status</span>
                <span className={`sidebar-status-value ${statusClass}`}>
                  <span className="status-indicator" />
                  <span>{project.status}</span>
                </span>
              </div>
            </div>

            {(hasValidGithub || hasValidLive) && (
              <div className="sidebar-actions">
                {hasValidGithub && (
                  <AccessibleLink
                    href={project.github}
                    external
                    icon={<Code2 size={17} />}
                    className="sidebar-cta-primary"
                  >
                    <span>SOURCE CODE</span>
                  </AccessibleLink>
                )}
                {hasValidLive && (
                  <AccessibleLink
                    href={project.live}
                    external
                    icon={<ExternalLink size={16} />}
                    className="sidebar-cta-secondary"
                  >
                    <span>LIVE DEMO</span>
                  </AccessibleLink>
                )}
              </div>
            )}
          </aside>
        </section>
      </main>

      {/* Footer with Previous / Next Project Navigation */}
      <footer className="project-detail-footer">
        <div className="project-detail-footer-inner">
          <div className="project-footer-left">
            <span className="footer-brand">AMAN_KUMAR</span>
            {prevProject && (
              <AccessibleLink
                to={`/projects/${prevProject.id}`}
                icon={<ArrowLeft size={14} />}
                className="project-nav-link project-nav-prev"
              >
                <span>PREVIOUS PROJECT: {prevProject.title}</span>
              </AccessibleLink>
            )}
          </div>

          <div className="project-footer-right">
            {nextProject ? (
              <AccessibleLink
                to={`/projects/${nextProject.id}`}
                icon={<ArrowRight size={14} />}
                iconPosition="end"
                className="project-nav-link project-nav-next"
              >
                <span>NEXT PROJECT: {nextProject.title}</span>
              </AccessibleLink>
            ) : (
              <AccessibleLink
                to="/#projects"
                state={{ scrollTo: "projects" }}
                icon={<ArrowRight size={14} />}
                iconPosition="end"
                className="project-nav-link project-nav-next"
              >
                <span>ALL PROJECTS</span>
              </AccessibleLink>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ProjectDetail;
