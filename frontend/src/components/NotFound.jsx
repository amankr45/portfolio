import React from "react";
import { Link, useLocation } from "../utils/router";
import { ArrowLeft, Terminal } from "lucide-react";
import useDocumentMeta, { DEFAULT_DOCUMENT_META } from "../hooks/useDocumentMeta";

const NotFound = () => {
  const location = useLocation();

  useDocumentMeta({
    title: "Page Not Found | Aman Kumar",
    description:
      "The requested page does not exist on Aman Kumar's portfolio.",
    canonical: location.pathname || "/",
    image: DEFAULT_DOCUMENT_META.image,
    type: "website",
    robots: "noindex, nofollow",
  });

  return (
    <div className="portfolio-app not-found-page">
      <main className="not-found-card" role="main" aria-labelledby="not-found-title">
        <div className="not-found-tag">
          <Terminal size={15} />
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
          <Link to="/" className="cta-primary">
            <ArrowLeft size={16} />
            RETURN_HOME
          </Link>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
