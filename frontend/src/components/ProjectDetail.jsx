import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "../utils/router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Code2,
  ExternalLink,
  Link2,
  RotateCcw,
} from "lucide-react";
import { Header } from "./Header";
import ProjectCover from "./ProjectCover";
import { usePortfolio } from "../context/portfolioContext";
import { getProjectById } from "../api";
import * as mockData from "../data/mock";
import {
  adaptProject,
  getErrorMessage,
  getStatusClassName,
  isValidExternalUrl,
} from "../utils/portfolioAdapter";
import { scrollToSection } from "../utils/scrollToSection";

const DEFAULT_DOCUMENT_TITLE = "Aman Kumar | Software Engineer";

const SkipToMainLink = () => (
  <a
    href="#main-content"
    className="skip-link"
    onClick={(e) => {
      e.preventDefault();
      scrollToSection("#main-content");
    }}
  >
    Skip to main content
  </a>
);

const ProjectDetail = () => {
  const { id } = useParams();
  const portfolio = usePortfolio();
  const personalInfo = portfolio?.data?.personalInfo;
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
    error: null,
  });
  const [retryNonce, setRetryNonce] = useState(0);
  const [copyStatus, setCopyStatus] = useState("idle");
  const copyTimerRef = useRef(null);
  const defaultTitleRef = useRef(
    typeof document !== "undefined" && document.title
      ? document.title
      : DEFAULT_DOCUMENT_TITLE
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopyStatus("idle");
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const originalTitle = defaultTitleRef.current;
    return () => {
      if (typeof document !== "undefined") {
        document.title = originalTitle;
      }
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
            error: null,
          });
        }
      } catch (err) {
        if (cancelled) return;
        if (err?.status === 404) {
          setFetched({ id, project: null, notFound: true, error: null });
        } else {
          const fallback =
            mockData.projectsData.find((p) => String(p.id) === String(id)) ||
            null;
          if (fallback) {
            setFetched({
              id,
              project: fallback,
              notFound: false,
              error: null,
            });
          } else {
            setFetched({
              id,
              project: null,
              notFound: false,
              error: getErrorMessage(err),
            });
          }
        }
      }
    };

    loadProject();
    return () => {
      cancelled = true;
    };
  }, [id, numericId, isValidNumericId, contextProject, retryNonce]);

  const handleRetry = useCallback(() => {
    setFetched({ id: null, project: null, notFound: false, error: null });
    setRetryNonce((prev) => prev + 1);
  }, []);

  const project = contextProject || (fetched.id === id ? fetched.project : null);
  const isNotFound =
    !contextProject && (!isValidNumericId || (fetched.id === id && fetched.notFound));
  const fetchError =
    !contextProject && isValidNumericId && fetched.id === id ? fetched.error : null;
  const isLoading = !project && !isNotFound && !fetchError;

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (project?.title) {
      document.title = `${project.title} | Aman Kumar`;
    } else if (isNotFound) {
      document.title = "Project Not Found | Aman Kumar";
    } else if (fetchError) {
      document.title = "Unable to Load Project | Aman Kumar";
    } else {
      document.title = "Loading Project | Aman Kumar";
    }
  }, [project?.title, isNotFound, fetchError]);

  const currentIndex = project
    ? projectsList.findIndex((p) => String(p.id) === String(project.id))
    : -1;
  const prevProject = currentIndex > 0 ? projectsList[currentIndex - 1] : null;
  const nextProject =
    currentIndex >= 0 && currentIndex < projectsList.length - 1
      ? projectsList[currentIndex + 1]
      : null;

  const setTransientCopyStatus = useCallback((status, durationMs) => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopyStatus(status);
    copyTimerRef.current = setTimeout(() => {
      setCopyStatus("idle");
      copyTimerRef.current = null;
    }, durationMs);
  }, []);

  const handleCopyLink = async () => {
    const shareUrl = window.location.href;
    let succeeded = false;

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        succeeded = true;
      } catch {
        succeeded = false;
      }
    } else {
      let textarea = null;
      try {
        textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        succeeded = Boolean(document.execCommand?.("copy"));
      } catch {
        succeeded = false;
      } finally {
        if (textarea?.parentNode) {
          textarea.parentNode.removeChild(textarea);
        }
      }
    }

    if (succeeded) {
      setTransientCopyStatus("copied", 2000);
    } else {
      setTransientCopyStatus("unavailable", 4000);
    }
  };

  if (isLoading) {
    return (
      <div className="portfolio-app project-detail-page">
        <SkipToMainLink />
        <Header personalInfo={personalInfo} />
        <main
          id="main-content"
          tabIndex={-1}
          className="project-detail-main project-detail-centered"
        >
          <div className="loader" role="status" aria-live="polite" aria-busy="true">
            <span className="loader-text">LOADING_PROJECT_DATA</span>
            <div className="loader-bar" aria-hidden="true">
              <div className="loader-bar-fill" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="portfolio-app project-detail-page">
        <SkipToMainLink />
        <Header personalInfo={personalInfo} />
        <main
          id="main-content"
          tabIndex={-1}
          className="project-detail-main project-detail-centered"
        >
          <div className="project-not-found-card project-error-card" role="alert">
            <span className="project-detail-codename">LOAD_ERROR</span>
            <h1 className="project-not-found-title">Unable to Load Project</h1>
            <p className="project-not-found-desc">
              {fetchError || "A temporary error occurred while loading this project. Please try again."}
            </p>
            <div className="project-error-actions">
              <button
                type="button"
                className="project-not-found-cta project-retry-btn"
                onClick={handleRetry}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Retry</span>
              </button>
              <Link
                to="/#projects"
                state={{ scrollTo: "projects" }}
                className="project-error-back-link"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>BACK TO PROJECTS</span>
              </Link>
            </div>
          </div>
        </main>
        <footer className="project-detail-footer">
          <div className="project-detail-footer-inner">
            <span className="footer-brand">AMAN_KUMAR</span>
            <Link
              to="/#projects"
              state={{ scrollTo: "projects" }}
              className="project-nav-link"
            >
              VIEW ALL PROJECTS <ArrowRight size={15} />
            </Link>
          </div>
        </footer>
      </div>
    );
  }

  if (isNotFound || !project) {
    return (
      <div className="portfolio-app project-detail-page">
        <SkipToMainLink />
        <Header personalInfo={personalInfo} />
        <main
          id="main-content"
          tabIndex={-1}
          className="project-detail-main project-detail-centered"
        >
          <div className="project-not-found-card">
            <span className="project-detail-codename">ERROR_404</span>
            <h1 className="project-not-found-title">Project Not Found</h1>
            <p className="project-not-found-desc">
              The project you requested ({id}) does not exist or may have been removed.
            </p>
            <Link
              to="/#projects"
              state={{ scrollTo: "projects" }}
              className="project-not-found-cta"
            >
              <ArrowLeft size={16} />
              <span>BACK TO PROJECTS</span>
            </Link>
          </div>
        </main>
        <footer className="project-detail-footer">
          <div className="project-detail-footer-inner">
            <span className="footer-brand">AMAN_KUMAR</span>
            <Link
              to="/#projects"
              state={{ scrollTo: "projects" }}
              className="project-nav-link"
            >
              VIEW ALL PROJECTS <ArrowRight size={15} />
            </Link>
          </div>
        </footer>
      </div>
    );
  }

  const hasValidGithub = isValidExternalUrl(project.github);
  const hasValidLive = isValidExternalUrl(project.live);
  const statusClass = getStatusClassName(project.status);
  const copyLiveMessage =
    copyStatus === "copied"
      ? "Project link copied to clipboard."
      : copyStatus === "unavailable"
        ? "Clipboard unavailable. Copy the URL from your browser address bar."
        : "";

  return (
    <div className="portfolio-app project-detail-page">
      <SkipToMainLink />
      <Header personalInfo={personalInfo} />

      <main id="main-content" tabIndex={-1} className="project-detail-main">
        {/* 1. Top Action Strip */}
        <div className="project-detail-action-strip">
          <Link
            to="/#projects"
            state={{ scrollTo: "projects" }}
            className="back-to-projects-link"
          >
            <ArrowLeft size={15} />
            <span>BACK TO PROJECTS</span>
          </Link>

          <div className="project-detail-controls">
            <div className="project-detail-copy-wrap">
              <button
                type="button"
                className={`copy-link-btn ${copyStatus === "copied" ? "copied" : ""} ${
                  copyStatus === "unavailable" ? "unavailable" : ""
                }`.trim()}
                onClick={handleCopyLink}
              >
                {copyStatus === "copied" ? (
                  <Check size={15} aria-hidden="true" />
                ) : copyStatus === "unavailable" ? (
                  <AlertCircle size={15} aria-hidden="true" />
                ) : (
                  <Link2 size={15} aria-hidden="true" />
                )}
                <span>
                  {copyStatus === "copied"
                    ? "COPIED!"
                    : copyStatus === "unavailable"
                      ? "COPY UNAVAILABLE"
                      : "COPY LINK"}
                </span>
              </button>
              <span className="sr-only" role="status" aria-live="polite">
                {copyLiveMessage}
              </span>
            </div>

            <span className={`project-status project-detail-status ${statusClass}`}>
              <span className="status-indicator" />
              <span>{project.status}</span>
            </span>
          </div>
          {copyStatus === "unavailable" && (
            <p className="copy-fallback-hint project-copy-fallback-hint" role="status">
              Clipboard unavailable — copy the link directly from your browser address bar.
            </p>
          )}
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
                      <ChevronRight size={18} className="detail-hl-arrow" />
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
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sidebar-cta-primary"
                  >
                    <Code2 size={17} />
                    <span>SOURCE CODE</span>
                  </a>
                )}
                {hasValidLive && (
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sidebar-cta-secondary"
                  >
                    <ExternalLink size={16} />
                    <span>LIVE DEMO</span>
                  </a>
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
              <Link
                to={`/projects/${prevProject.id}`}
                className="project-nav-link project-nav-prev"
              >
                <ArrowLeft size={14} />
                <span>PREVIOUS PROJECT: {prevProject.title}</span>
              </Link>
            )}
          </div>

          <div className="project-footer-right">
            {nextProject ? (
              <Link
                to={`/projects/${nextProject.id}`}
                className="project-nav-link project-nav-next"
              >
                <span>NEXT PROJECT: {nextProject.title}</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                to="/#projects"
                state={{ scrollTo: "projects" }}
                className="project-nav-link project-nav-next"
              >
                <span>ALL PROJECTS</span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ProjectDetail;
