import React, { Suspense, lazy, useEffect, useState } from "react";
import "./App.css";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "./utils/router";
import { Header, Hero } from "./components/Header";
import { About, Achievements, CareerTimeline, Contact, Footer, Projects, Skills } from "./components/Sections";
import ProjectDetail from "./components/ProjectDetail";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./components/NotFound";
import { PortfolioContext, usePortfolio } from "./context/portfolioContext";
import * as mockData from "./data/mock";
import { getPortfolio } from "./api";
import { PortfolioContext, usePortfolio } from "./context/portfolioContext";
import { adaptPortfolioResponse, getErrorMessage } from "./utils/portfolioAdapter";
import { scrollToSection } from "./utils/scrollToSection";
import { PortfolioContext, usePortfolio } from "./context/portfolioContext";

const LoginPage = lazy(() => import("./components/admin/LoginPage"));
const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard"));

const RouteFallback = () => (
  <div className="portfolio-app loading-screen">
    <div className="loader">
      <span className="loader-text">LOADING_MODULE</span>
      <div className="loader-bar">
        <div className="loader-bar-fill" />
      </div>
    </div>
  </div>
);

const PortfolioProvider = ({ children }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        setError(null);
        const response = await getPortfolio();
        
        // Transform backend response to frontend format
        const adaptedData = adaptPortfolioResponse(response.data);
        setData(adaptedData);
        
        console.log("✓ Portfolio loaded from API");
      } catch (err) {
        const errorMessage = getErrorMessage(err);
        console.warn("API unavailable, using mock data:", errorMessage);
        setError(errorMessage);
        
        // Fallback to mock data
        const mockDataFormatted = {
          personalInfo: mockData.personalInfo,
          metrics: mockData.metrics,
          aboutData: mockData.aboutData,
          projectsData: mockData.projectsData,
          skillsData: mockData.skillsData,
          achievementsData: mockData.achievementsData,
          experiencesData: mockData.experiencesData,
          educationsData: mockData.educationsData,
          certificatesData: mockData.certificatesData,
        };
        setData(mockDataFormatted);
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, []);

  return (
    <PortfolioContext.Provider value={{ data, loading, error }}>
      {children}
    </PortfolioContext.Provider>
  );
};

const Portfolio = () => {
  const { data, loading, error } = usePortfolio();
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
      <div className="portfolio-app loading-screen">
        <div className="loader">
          <span className="loader-text">Loading portfolio</span>
          <div className="loader-bar">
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

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const token = localStorage.getItem("auth_token");

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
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
