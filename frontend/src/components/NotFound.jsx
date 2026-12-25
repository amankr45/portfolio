import React from "react";
import { Link, useLocation } from "../utils/router";
import { ArrowLeft, Terminal } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Sections";

const NotFound = () => {
  const location = useLocation();

  return (
    <div className="portfolio-app not-found-page">
      <Header />
      <main className="not-found-main" aria-labelledby="not-found-title">
        <div className="not-found-card">
          <div className="not-found-tag">
            <Terminal size={15} aria-hidden="true" />
            <span>Error 404</span>
          </div>

          <p className="not-found-code" aria-hidden="true">
            404
          </p>

          <h1 id="not-found-title" className="not-found-title">
            Page Not Found
          </h1>

          <p className="not-found-desc">
            The requested path{" "}
            <code className="not-found-path">{location.pathname}</code> does not
            exist on this portfolio. Return to the home page to explore projects,
            skills, and contact details.
          </p>

          <div className="not-found-actions">
            <Link to="/" className="cta-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Return Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
