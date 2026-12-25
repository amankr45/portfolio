import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "./utils/router";
import { Header, Hero } from "./components/Header";
import { About, Achievements, CareerTimeline, Contact, Footer, Projects, Skills } from "./components/Sections";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./components/NotFound";
import * as mockData from "./data/mock";
import { getPortfolio } from "./api";
import { PortfolioContext, usePortfolio } from "./context/portfolioContext";
import { adaptPortfolioResponse, getErrorMessage } from "./utils/portfolioAdapter";
import { scrollToSection } from "./utils/scrollToSection";
import { clearAuthToken, getAuthStatus, subscribeSessionExpired } from "./utils/auth";

const LoginPage = lazy(() => import("./components/admin/LoginPage"));
const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard"));
const ProjectDetail = lazy(() => import("./components/ProjectDetail"));

const RouteFallback = () => (
  <main className="portfolio-app loading-screen">
    <div className="loader" role="status" aria-live="polite" aria-busy="true">
      <span className="loader-text">Loading module</span>
      <div className="loader-bar" aria-hidden="true">
        <div className="loader-bar-fill" />
      </div>
    </div>
  </main>
);

const getFallbackPortfolioData = () => ({
  personalInfo: mockData.personalInfo,
  metrics: mockData.metrics,
  aboutData: mockData.aboutData,
  projectsData: mockData.projectsData,
  skillsData: mockData.skillsData,
  achievementsData: mockData.achievementsData,
  experiencesData: mockData.experiencesData,
  educationsData: mockData.educationsData,
  certificatesData: mockData.certificatesData,
  socialLinksData: mockData.socialLinksData,
});

const PortfolioProvider = ({ children }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const fetchPortfolio = useCallback(async () => {
    try {
      const response = await getPortfolio();

      // Transform backend response to frontend format
      const adaptedData = adaptPortfolioResponse(response.data);
      setData(adaptedData);
      setError(null);
      setIsOffline(false);

      console.log("✓ Portfolio loaded from API");
    } catch (err) {
      const errorMessage = getErrorMessage(err);
      console.warn("API unavailable, using mock data:", errorMessage);
      setError(errorMessage);
      setIsOffline(true);

      // Fallback to mock data
      setData(getFallbackPortfolioData());
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }, []);

  const retryFetch = useCallback(() => {
    setRetrying(true);
    return fetchPortfolio();
  }, [fetchPortfolio]);

  useEffect(() => {
    fetchPortfolio();
  }, [fetchPortfolio]);

  return (
    <PortfolioContext.Provider value={{ data, loading, error, isOffline, retrying, retryFetch }}>
      {children}
    </PortfolioContext.Provider>
  );
};

const Portfolio = () => {
  const { data, loading, error, isOffline, retrying, retryFetch } = usePortfolio();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (loading || !data) return;
    const targetId =
      location.state?.scrollTo ||
      (location.hash ? location.hash.replace("#", "") : null);
    if (!targetId) return;

    const timer = setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        const prefersReducedMotion =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        el.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [loading, data, location.hash, location.state]);

  if (loading) {
    return (
      <main className="portfolio-app loading-screen">
        <div className="loader" role="status" aria-live="polite" aria-busy="true">
          <span className="loader-text">Loading portfolio</span>
          <div className="loader-bar" aria-hidden="true">
            <div className="loader-bar-fill" />
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="portfolio-app error-screen">
        <div className="error-container" role="alert">
          <h1>Failed to Load Portfolio</h1>
          <p>{error || "An unexpected error occurred"}</p>
          <button type="button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </main>
    );
  }

  return (
    <div className="portfolio-app">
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
      <Header personalInfo={data.personalInfo} />
      {isOffline && !bannerDismissed && (
        <div className="offline-banner" role="status" aria-live="polite">
          <div className="offline-banner-inner">
            <span className="offline-banner-text">
              Live data is currently unavailable — showing static preview data.
            </span>
            <div className="offline-banner-actions">
              <button
                type="button"
                className="offline-banner-retry"
                onClick={retryFetch}
                disabled={retrying}
              >
                {retrying ? "Retrying..." : "Retry"}
              </button>
              <button
                type="button"
                className="offline-banner-dismiss"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss offline notice"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      <main id="main-content" tabIndex={-1}>
        <Hero
          personalInfo={data.personalInfo}
          metrics={data.metrics}
          educationsData={data.educationsData}
          socialLinksData={data.socialLinksData}
        />
        <About aboutData={data.aboutData} />
        <CareerTimeline
          experiencesData={data.experiencesData}
          educationsData={data.educationsData}
          certificatesData={data.certificatesData}
        />
        <Projects projectsData={data.projectsData} />
        <Skills skillsData={data.skillsData} />
        <Achievements achievementsData={data.achievementsData} />
        <Contact personalInfo={data.personalInfo} />
      </main>
      <Footer personalInfo={data.personalInfo} />
    </div>
  );
};

const AuthEventListener = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  useEffect(() => {
    return subscribeSessionExpired(({ reason = "expired" } = {}) => {
      const current = locationRef.current;
      if (current.pathname === "/login") {
        return;
      }
      navigate("/login", {
        replace: true,
        state: {
          from: {
            pathname: current.pathname,
            search: current.search,
            hash: current.hash,
          },
          reason,
        },
      });
    });
  }, [navigate]);

  return null;
};

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const { authenticated, expired } = getAuthStatus();

  useEffect(() => {
    if (expired) {
      clearAuthToken();
    }
  }, [expired]);

  if (!authenticated) {
    const redirectState = {
      from: {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      ...(expired ? { reason: "expired" } : {}),
    };
    return <Navigate to="/login" state={redirectState} replace />;
  }

  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthEventListener />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/projects/:id"
              element={
                <PortfolioProvider>
                  <ProjectDetail />
                </PortfolioProvider>
              }
            />
            <Route
              path="/"
              element={
                <PortfolioProvider>
                  <Portfolio />
                </PortfolioProvider>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
