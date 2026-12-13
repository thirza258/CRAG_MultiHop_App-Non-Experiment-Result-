import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Cpu, ExternalLink, FileText, Server, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSeo } from "../lib/seo";
import { localizedPath, useLocale } from "../i18n/locales";

export const Legal: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const { t } = useTranslation("legal");
  const activeTab = location.pathname.includes("terms") ? "terms" : "privacy";

  useSeo({
    title: activeTab === "privacy" ? "Privacy Policy | CRAG MultiHop RAG" : "Terms of Service | CRAG MultiHop RAG",
    description: activeTab === "privacy"
      ? "Read how CRAG MultiHop RAG handles uploaded documents, model requests and application data."
      : "Terms for using this research build of the CRAG MultiHop RAG application.",
    path: `/${activeTab}`,
  });

  const heading = (key: string) => <h2 className="text-lg font-semibold text-foreground mb-3">{t(key)}</h2>;

  return (
    <div className="min-h-screen bg-background text-foreground py-16 px-6 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate(localizedPath("/", locale))}
          className="inline-flex items-center gap-2 text-sm text-primary hover:underline mb-8"
        >
          <ArrowLeft className="h-4 w-4" /> {t("backHome")}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              {activeTab === "privacy" ? (
                <Shield className="h-8 w-8 text-primary" aria-hidden="true" />
              ) : (
                <FileText className="h-8 w-8 text-primary" aria-hidden="true" />
              )}
              {t(activeTab === "privacy" ? "privacyTitle" : "termsTitle")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{t("effectiveDate")}</p>
          </div>

          <div className="flex rounded-lg border border-border bg-muted p-1">
            <button
              type="button"
              aria-current={activeTab === "privacy" ? "page" : undefined}
              onClick={() => navigate(localizedPath("/privacy", locale))}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "privacy" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t("privacyTitle")}
            </button>
            <button
              type="button"
              aria-current={activeTab === "terms" ? "page" : undefined}
              onClick={() => navigate(localizedPath("/terms", locale))}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "terms" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t("termsTitle")}
            </button>
          </div>
        </div>

        {activeTab === "privacy" ? (
          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground mb-3">
                <Server className="h-5 w-5 text-primary" aria-hidden="true" />{t("privacy.hostingHeading")}
              </h2>
              <p className="mb-3">{t("privacy.hostingBody")}</p>
              <p>{t("privacy.telemetryBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground mb-3">
                <Cpu className="h-5 w-5 text-primary" aria-hidden="true" />{t("privacy.providerHeading")}
              </h2>
              <p className="mb-3">{t("privacy.providerBody")}</p>
              <p className="mb-3">{t("privacy.architectureLead")}</p>
              <ul className="list-disc list-inside space-y-1 pl-2 mb-4">
                <li>{t("privacy.promptTransfer")}</li>
                <li>{t("privacy.databaseTransfer")}</li>
              </ul>
              <div className="rounded-lg border border-border bg-muted/60 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">{t("privacy.providerPolicies")}</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  <a href="https://openrouter.ai/privacy" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                    {t("privacy.providerPrivacyLink")} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a href="https://openrouter.ai/terms" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                    {t("privacy.providerTermsLink")} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("privacy.storageHeading")}
              <p>{t("privacy.storageBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("privacy.contactHeading")}
              <p>{t("privacy.contactBody")} {" "}
                <a href="mailto:nevatalapp@gmail.com" className="text-primary hover:underline font-mono">nevatalapp@gmail.com</a>
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("terms.acceptanceHeading")}
              <p>{t("terms.acceptanceBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("terms.aiHeading")}
              <p className="mb-2">{t("terms.aiBody")}</p>
              <p>{t("terms.verificationBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("terms.useHeading")}
              <p>{t("terms.useBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("terms.warrantyHeading")}
              <p>{t("terms.warrantyBody")}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              {heading("terms.contactHeading")}
              <p>{t("terms.contactBody")} {" "}
                <a href="mailto:nevatalapp@gmail.com" className="text-primary hover:underline font-mono">nevatalapp@gmail.com</a>
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default Legal;
