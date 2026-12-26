import { createContext, useContext } from "react";

export const PortfolioContext = createContext(null);

export const usePortfolio = () => useContext(PortfolioContext);

export const isPublicPortfolioRoute = (pathname) => {
  if (!pathname || pathname === "/") return true;
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  return cleanPath === "/" || /^\/projects\/[^/]+$/.test(cleanPath);
};

export const shouldFetchProjectFallback = ({
  contextProject,
  isValidNumericId,
  isPortfolioLoading,
  isPortfolioOffline,
}) =>
  !contextProject &&
  Boolean(isValidNumericId) &&
  !isPortfolioLoading &&
  !isPortfolioOffline;
