import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Github } from "lucide-react";
import { useSeo, REPO_URL } from "../lib/seo";
import Footer from "../components/Footer";
import { localizedPath, useLocale } from "../i18n/locales";

const About: React.FC = () => {
  const locale = useLocale();
  const { t } = useTranslation("about");
  const layers = [
    { n: "01", title: t("layers.core.title"), body: t("layers.core.body") },
    { n: "02", title: t("layers.corrective.title"), body: t("layers.corrective.body") },
    { n: "03", title: t("layers.multiHop.title"), body: t("layers.multiHop.body") },
  ];
  const metrics = [
    { group: t("metrics.retrieval"), items: [t("metrics.hitRate"), "Recall@k", "Precision@k", "MRR", "MAP"] },
    { group: t("metrics.generation"), items: ["BERTScore", t("metrics.faithfulness"), t("metrics.answerRelevancy"), t("metrics.answerCorrectness")] },
  ];
  const references = [
    { text: "Yan et al. — Corrective Retrieval-Augmented Generation", note: t("references.corrective") },
    { text: "Tang et al. — MultiHop-RAG: Benchmarking Retrieval-Augmented Generation for Multi-Hop Queries", note: t("references.benchmark") },
    { text: "RAGAs evaluation framework, and BERTScore", note: t("references.metrics") },
  ];
  useSeo({
    title: "About the project | CRAG MultiHop RAG",
    description:
      "The research behind this app: a three-layer RAG pipeline combining hybrid retrieval with reranking, Corrective RAG self-grading, and multi-hop query decomposition, evaluated on the MultiHop-RAG benchmark.",
    path: "/about",
  });

  return (
    <div className="pt-16 bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-20">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight leading-tight">
          {t("title")}
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          {t("introBeforeBrand")} {" "}
          <strong className="font-semibold text-foreground">MultiHop-RAG</strong>{" "}
          {t("introAfterBrand")}
        </p>

        <section aria-labelledby="layers-heading" className="mt-16">
          <h2 id="layers-heading" className="text-2xl font-bold tracking-tight">
            {t("layers.heading")}
          </h2>
          <div className="mt-8 space-y-4">
            {layers.map((l) => (
              <article
                key={l.n}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-sm font-bold text-primary">
                    {l.n}
                  </span>
                  <h3 className="text-lg font-semibold">{l.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {l.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="metrics-heading" className="mt-16">
          <h2 id="metrics-heading" className="text-2xl font-bold tracking-tight">
            {t("evaluation.heading")}
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {t("evaluation.body")}
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {metrics.map((m) => (
              <div
                key={m.group}
                className="rounded-xl border border-border bg-card p-6"
              >
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
                  {m.group}
                </h3>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  {m.items.map((item) => (
                    <li key={item} className="font-mono text-xs">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="honesty-heading" className="mt-16">
          <h2 id="honesty-heading" className="text-2xl font-bold tracking-tight">
            {t("scope.heading")}
          </h2>
          <ul className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
            <li>
              {t("scope.account")}
            </li>
            <li>
              {t("scope.providers")}
            </li>
            <li>
              {t("scope.experiments")}
            </li>
          </ul>
        </section>

        <section aria-labelledby="refs-heading" className="mt-16">
          <h2 id="refs-heading" className="text-2xl font-bold tracking-tight">
            {t("references.heading")}
          </h2>
          <ul className="mt-6 space-y-3">
            {references.map((r) => (
              <li key={r.text} className="text-sm text-muted-foreground">
                <span className="text-foreground">{r.text}</span>
                <span className="block text-xs text-muted-foreground/80">
                  {r.note}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-16 flex flex-wrap gap-3">
          <Link
            to={localizedPath("/docs", locale)}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            {t("walkthrough")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-5 py-3 font-semibold transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            {t("source")}
          </a>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default About;
