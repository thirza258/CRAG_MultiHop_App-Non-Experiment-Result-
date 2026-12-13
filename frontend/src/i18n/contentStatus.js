export const PAGE_CONTENT_STATUS = {
  en: {
    home: "published", features: "published", howItWorks: "published",
    benchmarks: "published", models: "published", selfHost: "published",
    faq: "published", about: "published", privacy: "published", terms: "published", docs: "published",
  },
  "zh-CN": { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
  ja: { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
  hi: { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
  id: { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
  es: { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
  ru: { home: "machine-translated", features: "machine-translated", howItWorks: "machine-translated", benchmarks: "machine-translated", models: "machine-translated", selfHost: "machine-translated", faq: "machine-translated", about: "machine-translated", privacy: "machine-translated", terms: "machine-translated", docs: "machine-translated" },
};

// Explicitly approved routes may be indexable before fluent review. This is
// separate from PAGE_CONTENT_STATUS so enabling SEO never implies that a
// machine translation has been reviewed. Keep this list limited to complete,
// localized public pages.
const PUBLIC_INDEXING_OVERRIDE = {
  "zh-CN": { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
  ja: { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
  hi: { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
  id: { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
  es: { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
  ru: { home: true, features: true, howItWorks: true, benchmarks: true, models: true, selfHost: true, faq: true, privacy: true, terms: true },
};

export function isPageIndexable(locale, key) {
  const override = PUBLIC_INDEXING_OVERRIDE[locale]?.[key];
  if (typeof override === "boolean") return override;
  return PAGE_CONTENT_STATUS[locale]?.[key] === "published";
}
