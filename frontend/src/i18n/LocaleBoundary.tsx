import { useEffect } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import i18n from ".";
import { isLocale, preferredLocale } from "./locales";

export default function LocaleBoundary() {
  const { locale } = useParams<{ locale: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLocale(locale)) {
      const firstSegment = location.pathname.split("/")[1] || "";
      const looksLikeLocale = /^[a-z]{2}(?:-[A-Z]{2})?$/i.test(firstSegment);
      const rest = looksLikeLocale
        ? location.pathname.replace(/^\/[^/]+/, "") || "/"
        : location.pathname;
      navigate(`/${preferredLocale()}${rest}${location.search}${location.hash}`, { replace: true });
      return;
    }

    window.localStorage.setItem("app_locale", locale);
    document.documentElement.lang = locale;
    void i18n.changeLanguage(locale);
  }, [locale, location.hash, location.pathname, location.search, navigate]);

  return isLocale(locale) ? <Outlet /> : null;
}
