import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import type { ErrorState } from "../types/types";
import { useSeo } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { localizedPath, useLocale } from "../i18n/locales";


const ErrorPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locale = useLocale();
  const { t } = useTranslation("common");
  const state = location.state as ErrorState;
  const status = state?.status || 404;
  const pageTitle = t("pageNotFound");
  const pageDescription = t("pageNotFoundMessage");

  useSeo({
    title: `${pageTitle} | CRAG MultiHop RAG`,
    description: pageDescription,
    path: location.pathname,
    noindex: true,
  });

  const error = state?.error || (status === 404 ? pageTitle : t("requestFailed"));
  const message = state?.message || (status === 404 ? pageDescription : t("requestFailed"));

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="max-w-md rounded border border-[hsl(var(--border))] p-8 flex flex-col items-center">
        <div className="flex items-center space-x-3 mb-4">
          <span className="text-5xl font-semibold text-[hsl(var(--muted-foreground))]" data-numeric>
            {status}
          </span>
          <h1 className="text-2xl font-semibold">
            {error}
          </h1>
        </div>
        <p className="mb-2 text-center text-[hsl(var(--muted-foreground))]">
          {message}
        </p>
        <button
          className="mt-6 rounded bg-[hsl(var(--primary))] px-5 py-2 text-sm font-medium text-[hsl(var(--primary-foreground))] hover:opacity-90"
          onClick={() => navigate(localizedPath("/", locale))}
        >
          {t("backHome")}
        </button>
      </div>
    </div>
  );
};

export default ErrorPage;
