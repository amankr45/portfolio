/* eslint-disable react-refresh/only-export-components */
import React, {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const RouterContext = createContext(null);
const ParamsContext = createContext({});

const getCurrentLocation = () => {
  if (typeof window === "undefined") {
    return { pathname: "/", search: "", hash: "", state: null };
  }
  return {
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
    hash: window.location.hash || "",
    state: window.history.state ?? null,
  };
};

const normalizePath = (path) => {
  if (!path || path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
};

const matchRoute = (pattern, pathname) => {
  if (!pattern) return null;
  if (pattern === "*") {
    return {};
  }

  const cleanPath = normalizePath(pathname);

  if (pattern.endsWith("/*")) {
    const prefix = normalizePath(pattern.slice(0, -2));
    if (cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)) {
      return { "*": cleanPath.slice(prefix.length).replace(/^\/+/, "") };
    }
    return null;
  }

  const cleanPattern = normalizePath(pattern);
  const patternSegments = cleanPattern.split("/");
  const pathSegments = cleanPath.split("/");

  if (patternSegments.length !== pathSegments.length) {
    return null;
  }

  const params = {};
  for (let i = 0; i < patternSegments.length; i += 1) {
    const pSeg = patternSegments[i];
    const uSeg = pathSegments[i];
    if (pSeg.startsWith(":")) {
      try {
        params[pSeg.slice(1)] = decodeURIComponent(uSeg);
      } catch {
        params[pSeg.slice(1)] = uSeg;
      }
    } else if (pSeg !== uSeg) {
      return null;
    }
  }

  return params;
};

export const BrowserRouter = ({ children }) => {
  const [location, setLocation] = useState(getCurrentLocation);

  useEffect(() => {
    const handlePopState = () => {
      setLocation(getCurrentLocation());
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    if (typeof window === "undefined") return;

    if (typeof to === "number") {
      window.history.go(to);
      return;
    }

    const { replace = false, state = null } = options;
    const url = new URL(to, window.location.origin);
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;

    if (replace) {
      window.history.replaceState(state, "", nextUrl);
    } else {
      window.history.pushState(state, "", nextUrl);
    }

    setLocation({
      pathname: url.pathname || "/",
      search: url.search || "",
      hash: url.hash || "",
      state,
    });
  }, []);

  const value = useMemo(() => ({ location, navigate }), [location, navigate]);

  return (
    <RouterContext.Provider value={value}>
      <RouteFocusManager />
      {children}
    </RouterContext.Provider>
  );
};

const focusElementSafely = (el) => {
  if (!el || typeof el.focus !== "function") return;
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
};

export const RouteFocusManager = ({ mainId = "main-content" }) => {
  const location = useLocation();
  const previousPathnameRef = useRef(location.pathname);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") {
      return undefined;
    }

    const prevPathname = previousPathnameRef.current;
    previousPathnameRef.current = location.pathname;

    // Skip focus transfer on initial full-page load
    if (prevPathname === location.pathname) {
      return undefined;
    }

    // Defer to hash or location.state.scrollTo targets when present
    if (location.state?.scrollTo || location.hash) {
      return undefined;
    }

    let cancelled = false;
    let observer = null;
    let timeoutId = null;

    const tryFocusMain = () => {
      if (cancelled) return false;
      const target = document.getElementById(mainId);
      if (!target || !target.isConnected) return false;
      if (window.getComputedStyle(target).display === "none") return false;
      focusElementSafely(target);
      return document.activeElement === target;
    };

    const rafId = window.requestAnimationFrame(() => {
      if (tryFocusMain()) return;

      // Lazy-loaded or loading routes may mount #main-content asynchronously
      if (typeof MutationObserver !== "undefined" && document.body) {
        observer = new MutationObserver(() => {
          if (tryFocusMain() && observer) {
            observer.disconnect();
            observer = null;
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });

        timeoutId = window.setTimeout(() => {
          if (observer) {
            observer.disconnect();
            observer = null;
          }
        }, 5000);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (observer) {
        observer.disconnect();
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [location.pathname, location.hash, location.state, mainId]);

  return null;
};

export const useLocation = () => {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    return getCurrentLocation();
  }
  return ctx.location;
};

export const useNavigate = () => {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    return (to) => {
      if (typeof window !== "undefined" && typeof to === "string") {
        window.location.assign(to);
      }
    };
  }
  return ctx.navigate;
};

export const useParams = () => useContext(ParamsContext);

export const Route = () => null;

export const Routes = ({ children }) => {
  const { pathname } = useLocation();
  const routes = Children.toArray(children).filter(isValidElement);

  for (const route of routes) {
    const { path, element } = route.props;
    const params = matchRoute(path, pathname);
    if (params !== null) {
      return (
        <ParamsContext.Provider value={params}>
          {element}
        </ParamsContext.Provider>
      );
    }
  }

  return null;
};

export const Link = ({ to, replace = false, state = null, onClick, ...rest }) => {
  const navigate = useNavigate();

  const handleClick = (event) => {
    if (onClick) {
      onClick(event);
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      rest.target === "_blank"
    ) {
      return;
    }

    event.preventDefault();
    navigate(to, { replace, state });
  };

  return <a href={to} onClick={handleClick} {...rest} />;
};

export const Navigate = ({ to, replace = false, state = null }) => {
  const navigate = useNavigate();

  useEffect(() => {
    navigate(to, { replace, state });
  }, [navigate, to, replace, state]);

  return null;
};
