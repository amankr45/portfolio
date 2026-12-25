import React from "react";
import { useLocation } from "../utils/router";
import { ArrowLeft, Terminal } from "lucide-react";
import AccessibleLink from "./AccessibleLink";
import DecorativeIcon from "./DecorativeIcon";

const NotFound = () => {
  const location = useLocation();

  return (
    <div className="portfolio-app not-found-page">
      <main className="not-found-card" role="main" aria-labelledby="not-found-title">
        <div className="not-found-tag">
          <DecorativeIcon icon={Terminal} size={15} />
          <span>ERROR_404 // ROUTE_NOT_FOUND</span>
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
          <AccessibleLink to="/" icon={<ArrowLeft size={16} />} className="cta-primary">
            RETURN_HOME
          </AccessibleLink>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
