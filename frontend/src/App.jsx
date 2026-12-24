import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Header, Hero } from "./components/Header";
import { About, Achievements, Background, Contact, Footer, Projects, Skills } from "./components/Sections";
import ErrorBoundary from "./components/ErrorBoundary";
import * as mockData from "./data/mock";
import { getPortfolio } from "./api";
import { adaptPortfolioResponse, getErrorMessage } from "./utils/portfolioAdapter";

const PortfolioContext = createContext(null);

const usePortfolio = () => useContext(PortfolioContext);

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

  if (loading) {
    return (
      <div className="portfolio-app loading-screen">
        <div className="loader">
          <span className="loader-text">INITIALIZING_SYSTEM</span>
          <div className="loader-bar">
            <div className="loader-bar-fill" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="portfolio-app error-screen">
        <div className="error-container">
          <h2>Failed to Load Portfolio</h2>
          <p>{error || "An unexpected error occurred"}</p>
          <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    );
  }

  return (
    <div className="portfolio-app">
      <Header />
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
      <main>
        <Hero
          personalInfo={data.personalInfo}
          metrics={data.metrics}
          educationsData={data.educationsData}
          socialLinksData={data.socialLinksData}
        />
        <About aboutData={data.aboutData} />
        <Background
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

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <PortfolioProvider>
          <Routes>
            <Route path="/" element={<Portfolio />} />
            <Route path="*" element={<Portfolio />} />
          </Routes>
        </PortfolioProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
