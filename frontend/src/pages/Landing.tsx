import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleCheckBig,
  Copy,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Github,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Server,
  ShieldQuestionMark,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useSeo, REPO_URL, SITE_URL } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { localizedPath, stripLocale, useLocale } from "../i18n/locales";
import Footer from "../components/Footer";

/** Keep these two in sync with the static tags in index.html. */
const LANDING_TITLE =
  "Corrective Multi-Hop RAG with Reranking | CRAG MultiHop RAG";
const LANDING_DESCRIPTION =
  "Chat with your PDFs, URLs and notes. Dense + BM25 retrieval, self-grading Corrective RAG, up to 3 query hops, local reranking and faithfulness scores on every answer.";

const stats = [
  { value: "2", key: "stats.retrievers" },
  { value: "≤ 3", key: "stats.hops" },
  { value: "2", key: "stats.localModels" },
  { value: "2", key: "stats.scores" },
];

const sampleSimulations = [
  {
    id: "query-1",
    copyKey: "scenarios.supplierRisk",
    stages: [
      { name: "multi_hop_retrieval", detailKey: "stages.hop" },
      { name: "dense_retrieval · sparse_retrieval", detailKey: "stages.retrieval" },
      { name: "corrective_pipeline", detailKey: "stages.corrective" },
      { name: "reranking_pipeline", detailKey: "stages.reranking" },
      { name: "answer_generation", detailKey: "stages.generation" },
      { name: "evaluation_start", detailKey: "stages.evaluation" },
    ],
    answerKey: "answer",
    faithfulness: "0.94",
    relevancy: "0.91",
    chunks: ["chunks.first", "chunks.second"]
  },
  {
    id: "query-2",
    copyKey: "scenarios.financialComparison",
    stages: [
      { name: "multi_hop_retrieval", detailKey: "stages.hop" },
      { name: "dense_retrieval · sparse_retrieval", detailKey: "stages.retrieval" },
      { name: "corrective_pipeline", detailKey: "stages.corrective" },
      { name: "reranking_pipeline", detailKey: "stages.reranking" },
      { name: "answer_generation", detailKey: "stages.generation" },
      { name: "evaluation_start", detailKey: "stages.evaluation" },
    ],
    answerKey: "answer",
    faithfulness: "0.96",
    relevancy: "0.94",
    chunks: ["chunks.first", "chunks.second"]
  },
  {
    id: "query-3",
    copyKey: "scenarios.legalCompliance",
    stages: [
      { name: "multi_hop_retrieval", detailKey: "stages.hop" },
      { name: "dense_retrieval · sparse_retrieval", detailKey: "stages.retrieval" },
      { name: "corrective_pipeline", detailKey: "stages.corrective" },
      { name: "reranking_pipeline", detailKey: "stages.reranking" },
      { name: "answer_generation", detailKey: "stages.generation" },
      { name: "evaluation_start", detailKey: "stages.evaluation" },
    ],
    answerKey: "answer",
    faithfulness: "0.92",
    relevancy: "0.89",
    chunks: ["chunks.first", "chunks.second"]
  }
];

const features = [
  {
    icon: FileText,
    key: "features.documents",
  },
  {
    icon: GitBranch,
    key: "features.multiHop",
  },
  {
    icon: ShieldQuestionMark,
    key: "features.corrective",
  },
  {
    icon: Layers,
    key: "features.reranking",
  },
  {
    icon: Activity,
    key: "features.progress",
  },
  {
    icon: ListChecks,
    key: "features.audit",
  },
];

const pipeline = [
  {
    stage: "multi_hop_retrieval",
    copyKey: "pipeline.multiHop",
  },
  {
    stage: "dense_retrieval · sparse_retrieval",
    copyKey: "pipeline.hybrid",
  },
  {
    stage: "corrective_pipeline",
    copyKey: "pipeline.corrective",
  },
  {
    stage: "reranking_pipeline",
    copyKey: "pipeline.reranking",
  },
  {
    stage: "answer_generation",
    copyKey: "pipeline.answer",
  },
  {
    stage: "evaluation_start",
    copyKey: "pipeline.evaluation",
  },
];

const benchmarks = [
  { metricKey: "benchmarks.multiHopAccuracy", naive: "42.5%", hybrid: "68.1%", crag: "91.4%", diff: "+115%" },
  { metricKey: "benchmarks.hallucinationReduction", naive: "Baseline", hybrid: "-38%", crag: "-64%", diffKey: "benchmarks.safer" },
  { metricKey: "benchmarks.recall", naive: "58.0%", hybrid: "79.2%", crag: "94.2%", diff: "+62%" },
  { metricKey: "benchmarks.faithfulness", naive: "0.64", hybrid: "0.78", crag: "0.94", diff: "0.94 / 1.0" },
];

const models = [
  {
    roleKey: "models.query",
    model: "mistralai/mistral-nemo",
    whereKey: "models.openRouter",
  },
  {
    roleKey: "models.embeddings",
    model: "google/gemini-embedding-2-preview",
    whereKey: "models.openRouter",
  },
  {
    roleKey: "models.grading",
    model: "intfloat/multilingual-e5-small",
    whereKey: "models.local",
  },
  {
    roleKey: "models.reranking",
    model: "jinaai/jina-reranker-v3",
    whereKey: "models.local",
  },
  {
    roleKey: "models.answer",
    model: "qwen/qwen3-30b-a3b-instruct-2507",
    whereKey: "models.openRouter",
  },
  {
    roleKey: "models.judge",
    model: "google/gemma-4-26b-a4b-it",
    whereKey: "models.openRouter",
  },
];

const stack = [
  { icon: Server, label: "Django + Channels", subKey: "stack.api" },
  { icon: Cpu, label: "Celery + Redis", subKey: "stack.worker" },
  { icon: Database, label: "ChromaDB + PostgreSQL", subKey: "stack.database" },
  { icon: Sparkles, label: "React + Vite + Tailwind", subKey: "stack.ui" },
];

const faqs = [
  { id: "whatIsCrag", category: "crag", key: "faqs.whatIsCrag" },
  { id: "multiHop", category: "crag", key: "faqs.multiHop" },
  { id: "uploads", category: "setup", key: "faqs.uploads" },
  { id: "apiKey", category: "setup", key: "faqs.apiKey" },
  { id: "documentStorage", category: "privacy", key: "faqs.documentStorage" },
  { id: "evaluation", category: "evaluation", key: "faqs.evaluation" },
  { id: "selfHost", category: "setup", key: "faqs.selfHost" },
];

const sectionMetadata: Record<
  string,
  { title: string; description: string; elementId: string }
> = {
  "/features": {
    title: "Features & Architecture | CRAG MultiHop RAG",
    description:
      "Explore core features: hybrid BM25 + dense retrieval, cross-encoder reranking, multi-hop reasoning, and self-grading Corrective RAG.",
    elementId: "features",
  },
  "/how-it-works": {
    title: "Pipeline Architecture & How It Works | CRAG MultiHop RAG",
    description:
      "Learn how questions travel through dense/sparse retrieval, corrective grading, multi-hop orchestration, local reranking, and RAGAs evaluation.",
    elementId: "how-it-works",
  },
  "/benchmarks": {
    title: "MultiHop-RAG Benchmark Evaluation | CRAG MultiHop RAG",
    description:
      "Benchmark evaluation on MultiHop-RAG: comparing naive RAG, hybrid search, and corrective multi-hop pipelines across key metrics.",
    elementId: "benchmarks",
  },
  "/models": {
    title: "Supported LLMs & Local Models | CRAG MultiHop RAG",
    description:
      "OpenRouter chat and embedding models, alongside locally run Jina-reranker-v3 and Multilingual-E5-small graders.",
    elementId: "models",
  },
  "/self-host": {
    title: "Self-Hosting & Docker Setup Guide | CRAG MultiHop RAG",
    description:
      "Run CRAG MultiHop RAG on your own hardware with Docker Compose, local GPU/CPU inference, and persistent ChromaDB storage.",
    elementId: "self-host",
  },
  "/faq": {
    title: "Frequently Asked Questions | CRAG MultiHop RAG",
    description:
      "Common questions about Corrective Multi-Hop RAG, privacy, supported document formats, local models, and pricing.",
    elementId: "faq",
  },
};

const Landing: React.FC = () => {
  const location = useLocation();
  const locale = useLocale();
  const { t } = useTranslation("landing");
  const faqCategories = [
    { id: "all", key: "faq.categories.all" },
    { id: "crag", key: "faq.categories.crag" },
    { id: "setup", key: "faq.categories.setup" },
    { id: "privacy", key: "faq.categories.privacy" },
    { id: "evaluation", key: "faq.categories.evaluation" },
  ];
  const selfHostRequirements = [
    "selfHost.requirements.disk",
    "selfHost.requirements.apiKey",
    "selfHost.requirements.memory",
    "selfHost.requirements.models",
  ];
  const localizedFaqs = faqs.map((faq) => ({
    ...faq,
    q: t(`${faq.key}.question`),
    a: t(`${faq.key}.answer`),
  }));
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: localizedFaqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [{ "@type": "ListItem", position: 1, name: t("sections.home"), item: SITE_URL }],
      },
    ],
  };
  const currentSection = sectionMetadata[stripLocale(location.pathname)];

  useSeo({
    title: currentSection ? currentSection.title : LANDING_TITLE,
    description: currentSection ? currentSection.description : LANDING_DESCRIPTION,
    path: currentSection ? location.pathname : "/",
    jsonLd: faqJsonLd,
  });

  useEffect(() => {
    if (currentSection?.elementId) {
      const el = document.getElementById(currentSection.elementId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [location.pathname, currentSection]);

  const signedIn = Boolean(localStorage.getItem("username"));
  const primaryHref = localizedPath(signedIn ? "/chat" : "/login", locale);
  const primaryLabel = signedIn ? t("actions.openChat") : t("actions.startChat");

  // Interactive Live Tracer Simulation State
  const [activeSimIndex, setActiveSimIndex] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(5);
  const currentSim = sampleSimulations[activeSimIndex];

  // Interactive Architecture Active Step State
  const [activePipelineStep, setActivePipelineStep] = useState(0);

  // FAQ Filtering State
  const [selectedFaqCategory, setSelectedFaqCategory] = useState("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Terminal Copy Button State
  const [copiedCode, setCopiedCode] = useState(false);

  const runSimulation = (simIndex: number) => {
    setActiveSimIndex(simIndex);
    setIsSimulating(true);
    setActiveStepIndex(0);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < sampleSimulations[simIndex].stages.length) {
        setActiveStepIndex(step);
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 600);
  };

  const handleCopyCommand = () => {
    const textToCopy = `git clone ${REPO_URL}.git\ncp backend/.env.example backend/.env\n./deploy.sh`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const filteredFaqs = localizedFaqs.filter((f) => {
    const matchesCategory = selectedFaqCategory === "all" || f.category === selectedFaqCategory;
    const matchesSearch =
      faqQuery === "" ||
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="pt-16 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="relative mx-auto max-w-7xl px-6 py-14 md:py-20 grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              {t("hero.tagline")}
            </p>

            <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.15]">
              {t("hero.title")}
            </h1>

            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              {t("hero.description")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={primaryHref}
                className="inline-flex items-center gap-2 rounded bg-[hsl(var(--primary))] px-6 py-3.5 font-semibold text-[hsl(var(--primary-foreground))] transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded border border-border bg-[hsl(var(--muted))] px-5 py-3.5 font-semibold text-foreground transition-all hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]"
              >
                {t("hero.howItWorks")}
              </a>
              <Link
                to={localizedPath("/docs", locale)}
                className="inline-flex items-center gap-2 rounded px-4 py-3.5 font-medium text-muted-foreground transition-colors hover:text-[hsl(var(--primary))]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {t("hero.readDocs")}
              </Link>
            </div>

            <p className="mt-5 flex items-start gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
              <ShieldQuestionMark className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t("hero.accountNote")} {" "}
                <code className="font-mono text-[hsl(var(--foreground))]">crag.nevatal.id</code>.
              </span>
            </p>
          </div>

          {/* ---------------- Live Pipeline Interactive Simulator Sandbox */}
          <div className="min-w-0 rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))] overflow-hidden">
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-[hsl(var(--border))] px-4 py-3 bg-[hsl(var(--background))]">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
                  <Terminal className="h-3.5 w-3.5 text-[hsl(var(--primary))]" aria-hidden="true" />
                  {t("demo.title")}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[hsl(var(--primary))] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-2 py-0.5 rounded">
                {isSimulating ? t("demo.running") : t("demo.ready")}
              </span>
            </div>

            {/* Scenario Selector Tabs */}
            <div className="flex border-b border-[hsl(var(--border))] bg-[hsl(var(--background))] p-1.5 gap-1 overflow-x-auto text-xs">
              {sampleSimulations.map((sim, i) => (
                <button
                  key={sim.id}
                  onClick={() => runSimulation(i)}
                  disabled={isSimulating}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-all ${
 activeSimIndex === i
 ? "bg-[hsl(var(--muted))] text-[hsl(var(--primary))] border border-[hsl(var(--border))] font-semibold"
 : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
 }`}
                >
                  <Play className={`h-3 w-3 ${activeSimIndex === i ? "text-[hsl(var(--primary))] fill-cyan-400" : "text-[hsl(var(--muted-foreground))]"}`} />
                  {t(`${sim.copyKey}.label`)}
                </button>
              ))}
            </div>

            {/* Simulated Live Output Console */}
            <div className="p-4 sm:p-5 font-mono text-[13px] leading-relaxed space-y-4">
              {/* Active Query */}
              <div className="rounded bg-[hsl(var(--background))] border border-[hsl(var(--border))] p-3">
                <p className="text-[hsl(var(--muted-foreground))] font-sans text-xs sm:text-sm font-semibold flex items-start gap-2">
                  <span className="text-[hsl(var(--primary))] font-mono shrink-0">{t("demo.queryLabel")} ›</span>
                  <span>{t(`${currentSim.copyKey}.query`)}</span>
                </p>
              </div>

              {/* Pipeline Stage Execution List */}
              <div className="space-y-2">
                {currentSim.stages.map((stg, i) => {
                  const isFinished = i <= activeStepIndex;
                  const isCurrent = isSimulating && i === activeStepIndex;
                  return (
                    <div
                      key={stg.name}
                      className={`flex items-start gap-2.5 transition-all text-xs ${
 isFinished ? "opacity-100" : "opacity-30"
 }`}
                    >
                      <span className="mt-0.5">
                        {isCurrent ? (
                          <RotateCcw className="h-3.5 w-3.5 animate-spin text-[hsl(var(--muted-foreground))] shrink-0" />
                        ) : isFinished ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--primary))] shrink-0" />
                        ) : (
                          <span className="h-3.5 w-3.5 rounded-full border border-[hsl(var(--border))] block shrink-0" />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-[hsl(var(--primary))] font-semibold">{stg.name}</span>
                        <span className="text-[hsl(var(--muted-foreground))] block sm:inline sm:ml-2 text-[12px]">
                          — {t(`${currentSim.copyKey}.${stg.detailKey}`)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Generated Result & RAGAs Metrics */}
              {activeStepIndex >= 5 && (
                <div className="rounded border border-[hsl(var(--border))] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs border-b border-[hsl(var(--border))] pb-2">
                    <span className="text-[hsl(var(--muted-foreground))] font-sans font-semibold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--primary))]" /> {t("demo.groundedAnswer")}
                    </span>
                    <span className="text-[11px] text-[hsl(var(--primary))] bg-[hsl(var(--muted))] px-2 py-0.5 rounded font-mono border border-[hsl(var(--border))]">
                      {t("demo.evaluated")}
                    </span>
                  </div>

                  <p className="text-xs text-[hsl(var(--foreground))] font-sans leading-relaxed">
                    {t(`${currentSim.copyKey}.${currentSim.answerKey}`)}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1 border-t border-[hsl(var(--border))]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[hsl(var(--muted-foreground))] font-sans">{t("demo.faithfulness")}:</span>
                      <span className="font-bold text-[hsl(var(--primary))] font-mono">{currentSim.faithfulness}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[hsl(var(--muted-foreground))] font-sans">{t("demo.answerRelevancy")}:</span>
                      <span className="font-bold text-[hsl(var(--primary))] font-mono">{currentSim.relevancy}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[hsl(var(--muted-foreground))] space-y-0.5 pt-1">
                    <span className="font-semibold text-[hsl(var(--muted-foreground))] block font-sans">{t("demo.sourceChunks")}:</span>
                    {currentSim.chunks.map((chunkKey) => (
                      <p key={chunkKey} className="font-mono text-[hsl(var(--primary))] truncate">
                        • {t(`${currentSim.copyKey}.${chunkKey}`)}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- Stats */}
      <section aria-label={t("sections.atGlance")} className="border-b border-border bg-[hsl(var(--muted))]">
        <div className="mx-auto max-w-6xl px-6 py-10 grid grid-cols-2 gap-8 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.key} className="group">
              <p className="text-3xl sm:text-4xl font-semibold text-[hsl(var(--primary))] transition-transform">
                {s.value}
              </p>
              <p className="mt-1 font-semibold text-foreground">{t(`${s.key}.label`)}</p>
              <p className="text-sm text-muted-foreground">{t(`${s.key}.sub`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ Features */}
      <section id="features" aria-labelledby="features-heading" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <div className="text-center max-w-3xl mx-auto">
            <h2
              id="features-heading"
              className="text-3xl md:text-4xl font-semibold tracking-tight"
            >
              {t("features.heading")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {t("features.intro")}
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, key }) => (
              <article
                key={key}
                className="group rounded border border-border bg-[hsl(var(--muted))] p-6 transition-all hover:border-[hsl(var(--primary))] hover: hover:"
              >
                <div className="inline-flex rounded bg-[hsl(var(--muted))] p-3 text-[hsl(var(--primary))] border border-[hsl(var(--border))] group-hover:opacity-90 group-hover:text-[hsl(var(--foreground))] transition-colors">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-xl font-bold text-foreground">{t(`${key}.title`)}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {t(`${key}.body`)}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- How it works */}
      <section
        id="how-it-works"
        aria-labelledby="pipeline-heading"
        className="border-y border-border bg-[hsl(var(--muted))] scroll-mt-20"
      >
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--primary))]">
              {t("pipeline.kicker")}
            </p>
            <h2
              id="pipeline-heading"
              className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight"
            >
              {t("pipeline.heading")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {t("pipeline.intro")}
            </p>
          </div>

          {/* Interactive Step Selector Tabs */}
          <div className="mt-10 grid gap-4 lg:grid-cols-[1fr_2fr]">
            <div className="space-y-2">
              {pipeline.map((step, i) => (
                <button
                  key={step.stage}
                  onClick={() => setActivePipelineStep(i)}
                  className={`w-full text-left p-4 rounded border transition-all flex items-start gap-3.5 ${
 activePipelineStep === i
 ? "border-[hsl(var(--primary))] bg-[hsl(var(--muted))] "
 : "border-border bg-[hsl(var(--muted))] hover:border-[hsl(var(--muted-foreground))] hover:bg-card"
 }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
 activePipelineStep === i
 ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"
 : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"
 }`}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold text-sm text-foreground">{t(`${step.copyKey}.title`)}</h3>
                    <p className="font-mono text-[11px] text-[hsl(var(--primary))]">{step.stage}</p>
                  </div>
                </button>
              ))}
            </div>

            {/* Deep Step Detail Inspector */}
            <div className="rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-6 md:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[hsl(var(--border))] pb-4">
                  <span className="text-xs font-mono text-[hsl(var(--primary))] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-3 py-1 rounded-md">
                  {t("pipeline.stage", { current: activePipelineStep + 1, total: pipeline.length })}
                  </span>
                  <span className="font-mono text-xs text-[hsl(var(--muted-foreground))]">
                    {pipeline[activePipelineStep].stage}
                  </span>
                </div>

                <h3 className="mt-6 text-2xl font-bold text-[hsl(var(--foreground))]">
                  {t(`${pipeline[activePipelineStep].copyKey}.title`)}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-[hsl(var(--muted-foreground))]">
                  {t(`${pipeline[activePipelineStep].copyKey}.body`)}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[hsl(var(--border))] flex items-center justify-between">
                <button
                  onClick={() => setActivePipelineStep((prev) => Math.max(0, prev - 1))}
                  disabled={activePipelineStep === 0}
                  className="text-xs font-semibold px-4 py-2 rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[hsl(var(--muted))]"
                >
                  {t("pipeline.previous")}
                </button>
                <button
                  onClick={() => setActivePipelineStep((prev) => Math.min(pipeline.length - 1, prev + 1))}
                  disabled={activePipelineStep === pipeline.length - 1}
                  className="text-xs font-semibold px-4 py-2 rounded bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                >
                  {t("pipeline.next")}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-8 rounded border border-dashed border-border bg-[hsl(var(--muted))] p-4 text-sm text-muted-foreground flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-[hsl(var(--primary))] shrink-0" />
            <span>{t("pipeline.baseCorpusNote")}</span>
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------- Benchmarks */}
      <section id="benchmarks" aria-labelledby="benchmarks-heading" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--primary))]">
              {t("benchmarks.kicker")}
            </p>
            <h2
              id="benchmarks-heading"
              className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight"
            >
              {t("benchmarks.heading")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {t("benchmarks.intro")}
            </p>
          </div>

          <div className="mt-12 overflow-x-auto rounded border border-border bg-[hsl(var(--muted))]">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">
                {t("benchmarks.caption")}
              </caption>
              <thead className="bg-[hsl(var(--background))] text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th scope="col" className="px-6 py-4 font-bold text-foreground">{t("benchmarks.metric")}</th>
                  <th scope="col" className="px-6 py-4 font-semibold text-[hsl(var(--muted-foreground))]">{t("benchmarks.naive")}</th>
                  <th scope="col" className="px-6 py-4 font-semibold text-[hsl(var(--muted-foreground))]">{t("benchmarks.hybrid")}</th>
                  <th scope="col" className="px-6 py-4 font-bold text-[hsl(var(--primary))] bg-[hsl(var(--muted))]">{t("benchmarks.crag")}</th>
                  <th scope="col" className="px-6 py-4 font-semibold text-[hsl(var(--foreground))]">{t("benchmarks.improvement")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-sans">
            {benchmarks.map((b) => (
                  <tr key={b.metricKey} className="hover:bg-[hsl(var(--muted))] transition-colors">
                    <th scope="row" className="px-6 py-4 font-semibold text-foreground">{t(b.metricKey)}</th>
                    <td className="px-6 py-4 text-[hsl(var(--muted-foreground))] font-mono">{b.naive}</td>
                    <td className="px-6 py-4 text-[hsl(var(--muted-foreground))] font-mono">{b.hybrid}</td>
                    <td className="px-6 py-4 font-bold text-[hsl(var(--primary))] font-mono bg-[hsl(var(--muted))]">{b.crag}</td>
                    <td className="px-6 py-4 font-bold text-[hsl(var(--foreground))] font-mono">{b.diffKey ? t(b.diffKey) : b.diff}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- Models */}
      <section id="models" aria-labelledby="models-heading" className="scroll-mt-20 border-t border-border bg-[hsl(var(--muted))]">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <h2
            id="models-heading"
            className="text-3xl md:text-4xl font-semibold tracking-tight"
          >
            {t("models.heading")}
          </h2>
          <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
            {t("models.intro")}
          </p>

          <div className="mt-10 overflow-x-auto rounded border border-border">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="sr-only">
                {t("models.caption")}
              </caption>
              <thead className="bg-[hsl(var(--background))] text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th scope="col" className="px-6 py-4 font-bold">
                    {t("models.role")}
                  </th>
                  <th scope="col" className="px-6 py-4 font-bold">
                    {t("models.model")}
                  </th>
                  <th scope="col" className="px-6 py-4 font-bold">
                    {t("models.runs")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {models.map((m) => (
                  <tr key={m.model} className="bg-background/80 hover:bg-[hsl(var(--muted))] transition-colors">
                    <th scope="row" className="px-6 py-4 font-semibold text-foreground">
                      {t(m.roleKey)}
                    </th>
                    <td className="px-6 py-4 font-mono text-xs text-[hsl(var(--primary))] font-semibold">
                      {m.model}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {m.whereKey === "models.local" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[hsl(var(--primary))] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-2.5 py-1 rounded-md">
                          <Cpu className="h-3.5 w-3.5 text-[hsl(var(--primary))]" aria-hidden="true" />
                          {t("models.localServer")}
                        </span>
                      ) : (
                        <span className="text-[hsl(var(--muted-foreground))]">{t(m.whereKey)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {t("models.defaultsNote")} {" "}
            <code className="rounded bg-[hsl(var(--muted))] px-2 py-0.5 font-mono text-xs text-[hsl(var(--primary))]">
              backend/rag/rag_service.py
            </code>
            .
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ Self-host */}
      <section
        id="self-host"
        aria-labelledby="selfhost-heading"
        className="scroll-mt-20 border-y border-border bg-[hsl(var(--muted))]"
      >
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24 grid gap-12 lg:grid-cols-2 lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--primary))]">
              {t("selfHost.kicker")}
            </p>
            <h2
              id="selfhost-heading"
              className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight"
            >
              {t("selfHost.heading")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
              {t("selfHost.intro")}
            </p>

            <ul className="mt-8 space-y-3.5 text-sm">
              {selfHostRequirements.map((key) => (
                <li key={key} className="flex items-center gap-3">
                  <CircleCheckBig
                    className="h-4 w-4 shrink-0 text-[hsl(var(--primary))]"
                    aria-hidden="true"
                  />
                  <span className="text-[hsl(var(--muted-foreground))] font-medium">{t(key)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {stack.map(({ icon: Icon, label, subKey }) => (
                <div
                  key={label}
                  className="rounded border border-border bg-background/80 p-4"
                >
                  <Icon className="h-5 w-5 text-[hsl(var(--primary))]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{t(subKey)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div className="overflow-hidden rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))]">
              <div className="border-b border-[hsl(var(--border))] px-4 py-3 flex items-center justify-between bg-[hsl(var(--background))]">
                <span className="text-xs font-semibold font-mono text-[hsl(var(--muted-foreground))]">
                  {t("selfHost.terminalTitle")}
                </span>
                <button
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1.5 text-xs text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-2.5 py-1 rounded transition-colors"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[hsl(var(--foreground))]" /> {t("selfHost.copied")}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> {t("selfHost.copyCode")}
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-all p-5 font-mono text-[13px] leading-7 text-[hsl(var(--muted-foreground))]">
                <code>
                  <span className="text-[hsl(var(--primary))]">git</span> clone{" "}
                  {`${REPO_URL}.git`}
                  {"\n"}
                  <span className="text-[hsl(var(--primary))]">cp</span> backend/.env.example
                  backend/.env{"  "}
                  <span className="text-[hsl(var(--muted-foreground))]">
                    {t("selfHost.addApiKeyComment")}
                  </span>
                  {"\n"}
                  <span className="text-[hsl(var(--primary))]">./deploy.sh</span>
                </code>
              </pre>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {t("selfHost.localhostLead")} {" "}
              <code className="rounded bg-[hsl(var(--muted))] px-2 py-0.5 font-mono text-xs text-[hsl(var(--primary))]">
                localhost:5151
              </code>
              {t("selfHost.readmeNote")}
            </p>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-6 inline-flex items-center gap-2 rounded border border-border bg-card px-6 py-3.5 font-semibold text-foreground transition-all hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              {t("selfHost.githubLink")}
            </a>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Scope */}
      <section id="scope" aria-labelledby="scope-heading" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <h2
            id="scope-heading"
            className="text-3xl md:text-4xl font-semibold tracking-tight"
          >
            {t("scope.heading")}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-6 md:p-8">
              <h3 className="text-lg font-bold text-[hsl(var(--primary))] flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" /> {t("scope.isHeading")}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
                <li>
                  {t("scope.is.0")}
                </li>
                <li>
                  {t("scope.is.1")}
                </li>
                <li>
                  {t("scope.is.2")}
                </li>
              </ul>
            </div>
            <div className="rounded border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-6 md:p-8">
              <h3 className="text-lg font-bold text-[hsl(var(--muted-foreground))] flex items-center gap-2">
                <ShieldQuestionMark className="h-5 w-5" /> {t("scope.isntHeading")}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
                <li>
                  {t("scope.isnt.0")}
                </li>
                <li>
                  {t("scope.isnt.1")}
                </li>
                <li>
                  {t("scope.isnt.2")}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ FAQ */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="scroll-mt-20 border-y border-border bg-[hsl(var(--muted))]"
      >
        <div className="mx-auto max-w-4xl px-6 py-16 md:py-24">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--primary))]">
              {t("faq.kicker")}
            </p>
            <h2
              id="faq-heading"
              className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight"
            >
              {t("faq.heading")}
            </h2>
          </div>

          {/* Filter Bar & Search */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
              {faqCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedFaqCategory(cat.id)}
                  className={`text-xs px-3 py-1.5 rounded font-medium transition-all ${
 selectedFaqCategory === cat.id
 ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-bold"
 : "bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
 }`}
                >
                  {t(cat.key)}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
              <input
                type="text"
                placeholder={t("faq.search")}
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                className="w-full bg-[hsl(var(--background))] border border-[hsl(var(--border))] rounded pl-9 pr-3 py-1.5 text-xs text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:outline-none focus:border-[hsl(var(--primary))]"
              />
            </div>
          </div>

          {/* Accordion List */}
          <dl className="mt-8 space-y-3">
            {filteredFaqs.length === 0 ? (
              <p className="text-center py-8 text-sm text-[hsl(var(--muted-foreground))]">{t("faq.empty")}</p>
            ) : (
              filteredFaqs.map((f, i) => {
                const isOpen = openFaqIndex === i;
                return (
                  <div
                    key={f.id}
                    className="rounded border border-border bg-[hsl(var(--muted))] transition-colors overflow-hidden"
                  >
                    <dt>
                      <button
                        onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                        aria-expanded={isOpen}
                        className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 font-semibold text-base text-foreground hover:text-[hsl(var(--primary))] transition-colors"
                      >
                        <span>{f.q}</span>
                        <span className="text-[hsl(var(--primary))] font-mono font-bold text-lg">
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>
                    </dt>
                    {isOpen && (
                      <dd className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground">
                        {f.a}
                      </dd>
                    )}
                  </div>
                );
              })
            )}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------------ CTA */}
      <section aria-labelledby="cta-heading" className="relative overflow-hidden py-20">
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <h2
            id="cta-heading"
            className="text-3xl md:text-4xl font-semibold tracking-tight"
          >
            {t("cta.heading")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {t("cta.body")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={primaryHref}
              className="inline-flex items-center gap-2 rounded bg-[hsl(var(--primary))] px-7 py-3.5 font-semibold text-[hsl(var(--primary-foreground))] transition-all hover:opacity-90"
            >
              {primaryLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to={localizedPath("/docs", locale)}
              className="inline-flex items-center gap-2 rounded border border-border bg-card px-7 py-3.5 font-semibold text-foreground transition-all hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              {t("cta.docs")}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Landing;
