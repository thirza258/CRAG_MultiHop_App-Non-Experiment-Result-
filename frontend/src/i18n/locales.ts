import { useParams } from "react-router-dom";

export const LOCALES = ["en", "zh-CN", "ja", "hi", "id", "es", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  "zh-CN": "简体中文",
  ja: "日本語",
  hi: "हिन्दी",
  id: "Bahasa Indonesia",
  es: "Español",
  ru: "Русский",
};

const LANGUAGE_MATCHERS: Array<[RegExp, Locale]> = [
  [/^zh(?:-|$)/i, "zh-CN"],
  [/^ja(?:-|$)/i, "ja"],
  [/^hi(?:-|$)/i, "hi"],
  [/^id(?:-|$)/i, "id"],
  [/^es(?:-|$)/i, "es"],
  [/^ru(?:-|$)/i, "ru"],
  [/^en(?:-|$)/i, "en"],
];

export function isLocale(value: string | undefined): value is Locale {
  return Boolean(value && (LOCALES as readonly string[]).includes(value));
}

export function matchLocale(value: string | undefined): Locale | undefined {
  if (!value) return undefined;
  if (isLocale(value)) return value;
  return LANGUAGE_MATCHERS.find(([pattern]) => pattern.test(value))?.[1];
}

/** A saved choice wins; otherwise follow the browser's language list, then English. */
export function preferredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const saved = window.localStorage.getItem("app_locale");
  if (saved && isLocale(saved)) return saved;
  for (const language of window.navigator.languages ?? [window.navigator.language]) {
    const match = matchLocale(language);
    if (match) return match;
  }
  return "en";
}

/** A locale in the current URL takes precedence while bootstrapping a direct route. */
export function initialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const routeLocale = window.location?.pathname.split("/")[1];
  return isLocale(routeLocale) ? routeLocale : preferredLocale();
}

export function stripLocale(pathname: string): string {
  const parts = pathname.split("/");
  if (isLocale(parts[1])) parts.splice(1, 1);
  const path = parts.join("/");
  return path || "/";
}

export function localizedPath(path: string, locale: Locale): string {
  if (/^(?:[a-z]+:|#|\/\/)/i.test(path)) return path;
  const [beforeHash, hash = ""] = path.split("#", 2);
  const [pathname, search = ""] = beforeHash.split("?", 2);
  const cleanPath = stripLocale(pathname || "/");
  return `/${locale}${cleanPath === "/" ? "/" : cleanPath}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

export function useLocale(): Locale {
  const { locale } = useParams<{ locale: string }>();
  return isLocale(locale) ? locale : "en";
}

export function getLocaleForIntl(locale: Locale): string {
  return locale === "zh-CN" ? "zh-CN" : locale;
}

export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(getLocaleForIntl(locale), options).format(value);
}

export function formatDate(value: Date | number, locale: Locale, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(getLocaleForIntl(locale), options).format(value);
}

export function formatCurrency(value: number, currency: string, locale: Locale): string {
  return formatNumber(value, locale, { style: "currency", currency });
}

export function formatPercent(value: number, locale: Locale, maximumFractionDigits = 1): string {
  return formatNumber(value, locale, { style: "percent", maximumFractionDigits });
}
