import { useEffect } from "react";
import {
  CANONICAL_ORIGIN,
  getPublicRouteByPath,
  isAdminPath,
  normalizePathname,
} from "../../shared/seo";

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string): void {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonicalLink(href: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function setJsonLd(jsonLd: Record<string, unknown> | null): void {
  const existing = document.getElementById("sodfa-client-ld-json");
  if (!jsonLd) {
    existing?.remove();
    return;
  }

  // Remove SSR-injected ld+json duplicates before applying client state
  document
    .querySelectorAll('script[type="application/ld+json"]:not(#sodfa-client-ld-json)')
    .forEach((node) => node.remove());

  const script = existing || document.createElement("script");
  script.id = "sodfa-client-ld-json";
  script.setAttribute("type", "application/ld+json");
  script.textContent = JSON.stringify(jsonLd);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function useDocumentSeo(pathname: string): void {
  useEffect(() => {
    const normalized = normalizePathname(pathname);

    if (isAdminPath(normalized)) {
      document.title = "بوابة إدارة صُدفة";
      setMetaTag('meta[name="description"]', "name", "description", "بوابة إدارة منصة صُدفة.");
      setMetaTag('meta[name="robots"]', "name", "robots", "noindex, nofollow, noarchive");
      setCanonicalLink(`${CANONICAL_ORIGIN}/admin`);
      setJsonLd(null);
      return;
    }

    const route = getPublicRouteByPath(normalized);
    if (!route) {
      document.title = "الصفحة غير موجودة (404) — صُدفة";
      setMetaTag(
        'meta[name="description"]',
        "name",
        "description",
        "عذراً، الصفحة المطلوبة غير موجودة على منصة صُدفة."
      );
      setMetaTag('meta[name="robots"]', "name", "robots", "noindex, nofollow");
      setCanonicalLink(`${CANONICAL_ORIGIN}${normalized}`);
      setJsonLd(null);
      return;
    }

    const canonicalUrl = `${CANONICAL_ORIGIN}${route.path}`;
    document.title = route.title;
    setMetaTag('meta[name="description"]', "name", "description", route.description);
    setMetaTag(
      'meta[name="robots"]',
      "name",
      "robots",
      "index, follow, max-image-preview:large"
    );
    setCanonicalLink(canonicalUrl);
    setMetaTag('meta[property="og:title"]', "property", "og:title", route.title);
    setMetaTag('meta[property="og:description"]', "property", "og:description", route.description);
    setMetaTag('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    setMetaTag('meta[name="twitter:title"]', "name", "twitter:title", route.title);
    setMetaTag('meta[name="twitter:description"]', "name", "twitter:description", route.description);
    setJsonLd(route.jsonLd);
  }, [pathname]);
}
