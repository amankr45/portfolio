import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "../utils/router";
import * as mockData from "../data/mock";
import { getPortfolio } from "../api";
import {
  PortfolioContext,
  isPublicPortfolioRoute,
} from "./portfolioContext";
import {
  adaptPortfolioResponse,
  getErrorMessage,
} from "../utils/portfolioAdapter";

const getFallbackPortfolioData = () => ({
  ...adaptPortfolioResponse(null),
  socialLinksData: mockData.socialLinksData,
});

const PortfolioProvider = ({ children }) => {
  const location = useLocation();
  const isPublicRoute = isPublicPortfolioRoute(location.pathname);

  const [data, setData] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const inFlightRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchPortfolio = useCallback(async () => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const requestPromise = (async () => {
      try {
        const response = await getPortfolio();
        const adaptedData = adaptPortfolioResponse(response.data);

        if (mountedRef.current) {
          setData(adaptedData);
          setError(null);
          setIsOffline(false);
        }

        console.log("✓ Portfolio loaded from API");
      } catch (err) {
        const errorMessage = getErrorMessage(err);
        console.warn("API unavailable, using mock data:", errorMessage);

        if (mountedRef.current) {
          setError(errorMessage);
          setIsOffline(true);
          setData(getFallbackPortfolioData());
        }
      } finally {
        inFlightRef.current = null;
        if (mountedRef.current) {
          setHasLoaded(true);
          setRetrying(false);
        }
      }
    })();

    inFlightRef.current = requestPromise;
    return requestPromise;
  }, []);

  const retryFetch = useCallback(() => {
    setRetrying(true);
    return fetchPortfolio();
  }, [fetchPortfolio]);

  const refreshPortfolio = useCallback(() => {
    return fetchPortfolio();
  }, [fetchPortfolio]);

  useEffect(() => {
    if (!isPublicRoute || hasLoaded) return;
    fetchPortfolio();
  }, [isPublicRoute, hasLoaded, fetchPortfolio]);

  const loading = isPublicRoute && !hasLoaded;

  const value = useMemo(
    () => ({
      data,
      loading,
      error,
      isOffline,
      retrying,
      retryFetch,
      refreshPortfolio,
    }),
    [data, loading, error, isOffline, retrying, retryFetch, refreshPortfolio]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
};

export default PortfolioProvider;
