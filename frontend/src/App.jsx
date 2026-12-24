import React, { createContext, useContext, useEffect, useState } from "react";
import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Header, Hero } from "./components/Header";
import { About, Achievements, Background, Contact, Footer, Projects, Skills } from "./components/Sections";
import ErrorBoundary from "./components/ErrorBoundary";
import * as mockData from "./data/mock";
import { getPortfolio } from "./api";
import { adaptPortfolioResponse, getErrorMessage } from "./utils/portfolioAdapter";

const PortfolioContext = createContext(null);

const usePortfolio = () => useContext(PortfolioContext);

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
          socialLinksData: mockData.socialLinksData,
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
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <PortfolioProvider>
            <Routes>
              <Route path="/" element={<Portfolio />} />
              <Route path="*" element={<Portfolio />} />
            </Routes>
          </PortfolioProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
