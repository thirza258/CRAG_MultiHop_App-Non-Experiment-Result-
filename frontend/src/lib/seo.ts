import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { localizedPath, stripLocale, useLocale, type Locale, LOCALES } from "../i18n/locales";
import { isPageIndexable, type RouteContentKey } from "../i18n/contentStatus.js";

export const SITE_URL = "https://crag.nevatal.id";
export const SITE_NAME = "CRAG MultiHop RAG";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;
export const REPO_URL = "https://github.com/thirza258/CRAG_MultiHop_App-Non-Experiment-Result-";

type SeoOptions = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

const setMeta = (attr: "name" | "property", key: string, content: string) => {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const setLink = (rel: string, href: string, hreflang?: string) => {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    if (hreflang) el.hreflang = hreflang;
    document.head.appendChild(el);
  }
  el.href = href;
};

function routeKey(path: string): RouteContentKey {
  const clean = stripLocale(path).replace(/\/$/, "") || "/";
  if (clean === "/") return "home";
  if (clean === "/features") return "features";
  if (clean === "/how-it-works") return "howItWorks";
  if (clean === "/benchmarks") return "benchmarks";
  if (clean === "/models") return "models";
  if (clean === "/self-host") return "selfHost";
  if (clean === "/faq") return "faq";
  if (clean === "/about") return "about";
  if (clean === "/privacy") return "privacy";
  if (clean === "/terms") return "terms";
  if (clean === "/docs" || clean.startsWith("/docs/")) return "docs";
  return "other";
}

/**
 * Indexability follows publication status or an explicit route override.
 * Content review status remains separate, so an indexability override never
 * implies that machine-translated copy has been reviewed.
 */
export function indexableLocalesFor(path: string): Locale[] {
  const key = routeKey(path);
  return LOCALES.filter((locale) => isPageIndexable(locale, key));
}

function localizedSeoPath(path: string, locale: Locale): string {
  const url = new URL(localizedPath(path, locale), `${SITE_URL}/`);
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

export function useSeo({ title, description, path, noindex = false, jsonLd }: SeoOptions) {
  const locale = useLocale();
  const { t } = useTranslation("seo");
  const localizedPathname = localizedSeoPath(path, locale);
  const pageKey = routeKey(path);
  const canonicalPath = stripLocale(path);
  const docSlug = canonicalPath.match(/^\/docs\/([^/]+)/)?.[1];
  const seoPageKey = docSlug ? `docs.${docSlug}` : pageKey;
  const translatedTitle = t(`pages.${seoPageKey}.title`, { defaultValue: title });
  const translatedDescription = t(`pages.${seoPageKey}.description`, { defaultValue: description });
  const indexable = indexableLocalesFor(path).includes(locale);

  useEffect(() => {
    const url = `${SITE_URL}${localizedPathname}`;
    const shouldIndex = !noindex && indexable;

    document.documentElement.lang = locale;
    document.title = translatedTitle;
    setMeta("name", "description", translatedDescription);
    setMeta("name", "robots", shouldIndex ? "index, follow, max-image-preview:large" : "noindex, nofollow");
    setMeta("name", "keywords", t(`pages.${seoPageKey}.keywords`, { defaultValue: t(`pages.${pageKey}.keywords`, { defaultValue: "Corrective RAG, multi-hop retrieval, document question answering" }) }));

    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:title", translatedTitle);
    setMeta("property", "og:description", translatedDescription);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", OG_IMAGE);
    setMeta("property", "og:image:alt", t("imageAlt", { defaultValue: "CRAG MultiHop RAG — corrective multi-hop retrieval with reranking" }));
    setMeta("property", "og:locale", t("openGraphLocale", { defaultValue: "en_US" }));

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", translatedTitle);
    setMeta("name", "twitter:description", translatedDescription);
    setMeta("name", "twitter:image", OG_IMAGE);

    setLink("canonical", url);
    for (const link of document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')) link.remove();
    for (const alternateLocale of indexableLocalesFor(path)) {
      setLink("alternate", `${SITE_URL}${localizedSeoPath(path, alternateLocale)}`, alternateLocale);
    }
    setLink("alternate", `${SITE_URL}${localizedSeoPath(path, "en")}`, "x-default");

    let scriptEl: HTMLScriptElement | null = null;
    const schema = jsonLd ?? {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: translatedTitle,
      description: translatedDescription,
      inLanguage: locale,
      isPartOf: { "@id": `${SITE_URL}/${locale}/#website` },
    };
    scriptEl = document.createElement("script");
    scriptEl.type = "application/ld+json";
    scriptEl.id = "localized-jsonld";
    scriptEl.text = JSON.stringify(schema);
    document.getElementById("localized-jsonld")?.remove();
    document.head.appendChild(scriptEl);

    return () => scriptEl?.remove();
  }, [locale, localizedPathname, translatedTitle, translatedDescription, noindex, indexable, jsonLd, pageKey, path, seoPageKey, t]);
}

export const SUPPORTED_SEO_LOCALES = LOCALES;
