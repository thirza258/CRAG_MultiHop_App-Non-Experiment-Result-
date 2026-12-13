import React, { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Link2 } from "lucide-react";
import { steps } from "../components/data/DocsData";
import { useSeo, SITE_URL } from "../lib/seo";
import Footer from "../components/Footer";
import { localizedPath, useLocale } from "../i18n/locales";
import { useTranslation } from "react-i18next";

const Docs: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const locale = useLocale();
  const { t } = useTranslation("docs");
  const activeStep = slug ? steps.find((s) => s.slug === slug) : undefined;
  const stepTitle = (step: (typeof steps)[number]) =>
    t(`steps.${step.slug}.title`, { defaultValue: step.title });
  const stepDescription = (step: (typeof steps)[number]) =>
    t(`steps.${step.slug}.description`, { defaultValue: String(step.description) });
  const stepAlt = (step: (typeof steps)[number]) =>
    t(`steps.${step.slug}.imageAlt`, { defaultValue: step.imageAlt });

  const title = activeStep
    ? `${stepTitle(activeStep)} — ${t("stepLabel", { defaultValue: "Step" })} ${activeStep.id} | CRAG MultiHop RAG Docs`
    : t("seoTitle", { defaultValue: "How to use the app, step by step | CRAG MultiHop RAG" });

  const description = activeStep
    ? t("seoStepDescription", { number: activeStep.id, title: stepTitle(activeStep), defaultValue: `Step ${activeStep.id}: ${stepTitle(activeStep)}. Walkthrough and usage guide for the CRAG MultiHop RAG pipeline.` })
    : t("seoDescription", { defaultValue: "A walkthrough of the app: explore the platform, sign in, add a PDF, URL or pasted text, wait for indexing, chat with the corrective multi-hop pipeline, and read retrieved chunks and evaluation scores." });

  const path = activeStep ? `/docs/${activeStep.slug}` : "/docs";

  const breadcrumbsJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    inLanguage: locale,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("breadcrumbHome", { defaultValue: "Home" }),
        item: `${SITE_URL}${localizedPath("/", locale)}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("documentation", { defaultValue: "Documentation" }),
        item: `${SITE_URL}${localizedPath("/docs", locale)}`,
      },
      ...(activeStep
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: stepTitle(activeStep),
              item: `${SITE_URL}${localizedPath(`/docs/${activeStep.slug}`, locale)}`,
            },
          ]
        : []),
    ],
  };

  useSeo({
    title,
    description,
    path,
    jsonLd: breadcrumbsJsonLd,
  });

  useEffect(() => {
    if (slug) {
      const element = document.getElementById(slug);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [slug]);

  return (
    <div className="pt-16 min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground">
      <main className="container mx-auto px-4 py-12 max-w-5xl">
        <header className="mb-10 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            {t("documentation", { defaultValue: "Documentation" })}
          </p>
          <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            {activeStep ? stepTitle(activeStep) : t("pageTitle", { defaultValue: "Using the app, step by step" })}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            {t("intro", { defaultValue: "Explore the platform, sign in, give the app something to read, then ask your question. Each step below shows what happens on screen and what the pipeline is doing behind it." })}
          </p>
        </header>

        {/* Quick jump navigation pills for steps */}
        <nav aria-label={t("stepsNavigation", { defaultValue: "Documentation steps" })} className="mb-12 flex flex-wrap gap-2">
          <Link
            to={localizedPath("/docs", locale)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              !slug
                ? "bg-primary text-primary-foreground border-primary font-medium"
                : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
            }`}
          >
            {t("allSteps", { defaultValue: "All steps" })}
          </Link>
          {steps.map((step) => (
            <Link
              key={step.slug}
              to={localizedPath(`/docs/${step.slug}`, locale)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                slug === step.slug
                  ? "bg-primary text-primary-foreground border-primary font-medium"
                  : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {step.id}. {t(`steps.${step.slug}.shortTitle`, { defaultValue: step.title.split("&")[0].trim() })}
            </Link>
          ))}
        </nav>

        <div className="relative border-l border-border ml-4 md:ml-6 space-y-12">
          {steps.map((step) => {
            const isSelected = slug === step.slug;
            const imageSrc =
              step.imagePath ||
              `https://placehold.co/600x400/0f172a/06b6d4?text=${encodeURIComponent(step.imagePlaceholderText)}`;
            return (
              <div key={step.id} className="relative pl-8 md:pl-12">
                {/* Timeline Dot */}
                <div
                  className={`absolute -left-[20px] top-0 flex h-10 w-10 items-center justify-center rounded-full border bg-card shadow-sm ring-4 ring-background transition-colors ${
                    isSelected
                      ? "border-primary text-primary ring-primary/20 font-extrabold"
                      : "border-border text-primary font-bold"
                  }`}
                >
                  <span className="text-sm">{step.id}</span>
                </div>

                {/* Content Card */}
                <div
                  id={step.slug}
                  className={`grid gap-6 md:grid-cols-2 bg-[hsl(var(--muted))] border rounded p-6 transition-all duration-300 ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/20 shadow-md"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  {/* Text Content */}
                  <div className="flex flex-col justify-center space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-md bg-accent text-primary">
                          {step.icon}
                        </div>
                        <h2 className="text-2xl font-bold text-foreground">
                          {stepTitle(step)}
                        </h2>
                      </div>
                      <Link
                        to={localizedPath(`/docs/${step.slug}`, locale)}
                        aria-label={t("directLink", { title: stepTitle(step), defaultValue: `Direct link to ${step.title}` })}
                        className="text-muted-foreground hover:text-primary transition-colors p-1"
                        title={t("directLinkTitle", { defaultValue: "Direct link" })}
                      >
                        <Link2 className="w-4 h-4" />
                      </Link>
                    </div>
                    <div className="text-muted-foreground leading-relaxed">
                      {stepDescription(step)}
                    </div>
                  </div>

                  {/* Image Content */}
                  <div className="relative rounded overflow-hidden border border-border bg-muted/30 aspect-video group">
                    <a
                      href={imageSrc}
                      target="_blank"
                      rel="noreferrer"
                      className="block h-full w-full"
                      aria-label={t("openScreenshot", { alt: stepAlt(step), defaultValue: `Open full-size screenshot: ${step.imageAlt}` })}
                    >
                      <img
                        src={imageSrc}
                        alt={stepAlt(step)}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-end bg-gradient-to-t from-black/50 to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <span className="rounded bg-background/90 px-2 py-1 text-xs font-medium text-foreground">
                          {t("viewFullSize", { defaultValue: "View full size" })}
                        </span>
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Docs;
