import i18n from "i18next";
import HttpBackend from "i18next-http-backend";
import { initReactI18next } from "react-i18next";
import { initialLocale, LOCALES } from "./locales";

export const NAMESPACES = [
  "common",
  "navigation",
  "chat",
  "settings",
  "about",
  "legal",
  "landing",
  "authentication",
  "sidebar",
  "docs",
  "seo",
] as const;

void i18n
  .use(HttpBackend)
  .use(initReactI18next)
  .init({
    lng: initialLocale(),
    supportedLngs: [...LOCALES],
    fallbackLng: "en",
    load: "currentOnly",
    // Load the shared shell first. Feature namespaces load when their
    // components call useTranslation(namespace).
    ns: ["common"],
    defaultNS: "common",
    backend: {
      loadPath: "/locales/{{lng}}/{{ns}}.json",
    },
    interpolation: { escapeValue: false },
    returnNull: false,
    react: { useSuspense: true },
  });

export default i18n;
