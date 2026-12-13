export type TranslationStatus = "draft" | "machine-translated" | "reviewed" | "published";
export type RouteContentKey = "home" | "features" | "howItWorks" | "benchmarks" | "models" | "selfHost" | "faq" | "about" | "privacy" | "terms" | "docs" | "other";
export const PAGE_CONTENT_STATUS: Record<string, Partial<Record<RouteContentKey, TranslationStatus>>>;
export function isPageIndexable(locale: string, key: RouteContentKey): boolean;
