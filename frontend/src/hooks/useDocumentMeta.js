import { useEffect } from "react";

export const DEFAULT_DOCUMENT_META = {
  title: "Aman Kumar | Software Engineer",
  description:
    "Computer Science undergraduate and Full-Stack Developer building high-performance web applications, scalable backend systems, and algorithmic solutions.",
  canonical: "/",
  image: "/og-image.png",
  type: "website",
  siteName: "Aman Kumar",
  twitterCard: "summary_large_image",
  robots: null,
};

const resolveAbsoluteUrl = (value) => {
  if (!value || typeof value !== "string") {
    return typeof window !== "undefined" && window.location?.origin
      ? `${window.location.origin}/`
      : "/";
  }

  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${window.location.origin}${normalizedPath}`;
  }

  return trimmed;
};

const upsertMetaTag = (attribute, key, content) => {
  if (typeof document === "undefined" || !document.head) return;

  const selector = `meta[${attribute}="${key}"]`;
  let element = document.head.querySelector(selector);

  if (!content) {
    if (element) {
      element.remove();
    }
    return;
  }

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
};

const upsertCanonicalLink = (href) => {
  if (typeof document === "undefined" || !document.head) return;

  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
};

const applyDocumentMeta = (meta) => {
  if (typeof document === "undefined") return;

  const title = meta.title || DEFAULT_DOCUMENT_META.title;
  const description = meta.description || DEFAULT_DOCUMENT_META.description;
  const canonicalUrl = resolveAbsoluteUrl(
    meta.canonical ?? DEFAULT_DOCUMENT_META.canonical
  );
  const imageUrl = resolveAbsoluteUrl(
    meta.image || DEFAULT_DOCUMENT_META.image
  );
  const ogType = meta.type || DEFAULT_DOCUMENT_META.type;
  const siteName = meta.siteName || DEFAULT_DOCUMENT_META.siteName;
  const twitterCard = meta.twitterCard || DEFAULT_DOCUMENT_META.twitterCard;

  document.title = title;
  upsertCanonicalLink(canonicalUrl);

  upsertMetaTag("name", "description", description);
  upsertMetaTag("name", "robots", meta.robots || null);

  upsertMetaTag("property", "og:type", ogType);
  upsertMetaTag("property", "og:site_name", siteName);
  upsertMetaTag("property", "og:title", title);
  upsertMetaTag("property", "og:description", description);
  upsertMetaTag("property", "og:url", canonicalUrl);
  upsertMetaTag("property", "og:image", imageUrl);

  upsertMetaTag("name", "twitter:card", twitterCard);
  upsertMetaTag("name", "twitter:title", title);
  upsertMetaTag("name", "twitter:description", description);
  upsertMetaTag("name", "twitter:image", imageUrl);
};

export const useDocumentMeta = ({
  title,
  description,
  canonical,
  image,
  type,
  siteName,
  twitterCard,
  robots,
} = {}) => {
  useEffect(() => {
    applyDocumentMeta({
      title,
      description,
      canonical,
      image,
      type,
      siteName,
      twitterCard,
      robots,
    });

    return () => {
      applyDocumentMeta(DEFAULT_DOCUMENT_META);
    };
  }, [title, description, canonical, image, type, siteName, twitterCard, robots]);
};

export default useDocumentMeta;
