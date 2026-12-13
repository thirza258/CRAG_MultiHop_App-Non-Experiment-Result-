import { useLocation, useNavigate } from "react-router-dom";
import { LOCALE_NAMES, LOCALES, type Locale } from "../i18n/locales";
import { useLocale } from "../i18n/locales";
import { useTranslation } from "react-i18next";
import service from "../services/service";
import i18n from "../i18n";

export default function LanguageSelector() {
  const locale = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation("navigation");

  const changeLanguage = (next: Locale) => {
    window.localStorage.setItem("app_locale", next);
    document.documentElement.lang = next;
    void i18n.changeLanguage(next);
    const username = window.localStorage.getItem("username");
    if (username) void service.savePreferredLanguage(username, next).catch(() => undefined);
    const suffix = location.pathname.replace(/^\/[^/]+/, "");
    navigate(`/${next}${suffix || "/"}${location.search}${location.hash}`, { replace: false });
  };

  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="sr-only">{t("language", { defaultValue: "Language" })}</span>
      <select
        aria-label={t("language", { defaultValue: "Language" })}
        value={locale}
        onChange={(event) => changeLanguage(event.target.value as Locale)}
        className="max-w-[9rem] rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-xs text-[hsl(var(--foreground))]"
      >
        {LOCALES.map((option) => (
          <option key={option} value={option}>{LOCALE_NAMES[option]}</option>
        ))}
      </select>
    </label>
  );
}
