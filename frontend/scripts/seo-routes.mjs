export const siteUrl = "https://crag.nevatal.id";
export const locales = ["en", "zh-CN", "ja", "hi", "id", "es", "ru"];
export const docsSlugs = [
  "landing-page", "account-creation", "document-ingestion", "initialization",
  "chat-interaction", "deep-analysis", "ground-truth", "hybrid-processing",
  "scoring-results", "sidebar-configuration", "ground-truth-selection", "evaluation",
];
export const publicRoutes = [
  { path: "/", key: "home" },
  { path: "/features", key: "features" },
  { path: "/how-it-works", key: "howItWorks" },
  { path: "/benchmarks", key: "benchmarks" },
  { path: "/models", key: "models" },
  { path: "/self-host", key: "selfHost" },
  { path: "/faq", key: "faq" },
  { path: "/docs", key: "docs" },
  ...docsSlugs.map((slug) => ({ path: `/docs/${slug}`, key: "docs", slug })),
  { path: "/about", key: "about" },
  { path: "/privacy", key: "privacy" },
  { path: "/terms", key: "terms" },
];

export function absoluteUrl(locale, route) {
  const pathName = route.path === "/" ? `/${locale}/` : `/${locale}${route.path}/`;
  return `${siteUrl}${pathName}`;
}

export function routeFilePath(dist, locale, route) {
  const fileRoute = route.path === "/" ? "" : route.path.slice(1);
  return `${dist}/${locale}/${fileRoute ? `${fileRoute}/` : ""}index.html`;
}
