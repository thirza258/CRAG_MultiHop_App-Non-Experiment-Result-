import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, RefreshCw, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  LIMITS,
  usePipelineConfig,
} from "../../context/PipelineConfigContext";
import {
  ChunkStrategy,
  CorpusChoice,
  CorpusInfo,
  ModelCatalog,
  RetrieverChoice,
  StrictnessChoice,
} from "../../types/types";
import ModelPicker from "./ModelPicker";
import { NumberField, Section, Segmented, SegmentedOption, Toggle } from "./SettingsControls";
import service, { DOCUMENTS_CHANGED } from "../../services/service";
import {
  EMPTY_CATALOG,
  cachedCatalog,
  fetchModelCatalog,
} from "../../services/modelCatalog";

/**
 * Every stage, model and threshold the pipeline exposes, grouped so the sidebar
 * stays usable at roughly twenty-five controls.
 *
 * Two things are deliberately not free choices, and the panel says so rather
 * than accepting a setting the pipeline will override:
 *
 * - The **embedding model** is pinned to whatever the searched corpus was built
 *   with. A collection is one vector space; embedding a query with a different
 *   model compares across spaces.
 * - **Corrective strictness** is a preset, not three thresholds. The grader
 *   normalises similarity into [0, 1], so the band between "accept" and
 *   "escalate" is a few hundredths wide and its decision logic needs
 *   upper > lower — three sliders can express a pipeline that grades everything
 *   as wrong.
 */

/** Which corpus a query will actually search, given the corpus setting. */
const activeCorpus = (
  corpus: CorpusChoice,
  info: CorpusInfo | null
): "user" | "base" => {
  if (corpus === "base") return "base";
  if (corpus === "user") return "user";
  // "auto" searches the user's own documents when they have any.
  return (info?.user_corpus?.chunk_count ?? 0) > 0 ? "user" : "base";
};

const PipelineConfigPanel: React.FC = () => {
  const { config, setConfig, resetConfig, isDefault } = usePipelineConfig();
  const { t } = useTranslation("settings");
  const [open, setOpen] = useState(true);
  // Paint from the browser cache first so the pickers are usable on the very
  // first render, then replace with whatever the server returns.
  const [catalog, setCatalog] = useState<ModelCatalog>(
    () => cachedCatalog() ?? EMPTY_CATALOG
  );
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [corpusInfo, setCorpusInfo] = useState<CorpusInfo | null>(null);

  const corpusOptions: SegmentedOption<CorpusChoice>[] = [
    { value: "auto", label: t("corpusAuto"), hint: t("corpusAutoHint") },
    { value: "user", label: t("corpusUser"), hint: t("corpusUserHint") },
    { value: "base", label: t("corpusBase"), hint: t("corpusBaseHint") },
  ];
  const retrieverOptions: SegmentedOption<RetrieverChoice>[] = [
    { value: "both", label: t("retrieversBoth"), hint: t("retrieversBothHint") },
    { value: "dense", label: t("retrieverDense"), hint: t("retrieverDenseHint") },
    { value: "sparse", label: "BM25", hint: t("retrieverSparseHint") },
  ];
  const strictnessOptions: SegmentedOption<StrictnessChoice>[] = [
    { value: "", label: t("default"), hint: t("strictnessDefaultHint") },
    { value: "lenient", label: t("lenient"), hint: t("strictnessLenientHint") },
    { value: "balanced", label: t("balanced"), hint: t("strictnessBalancedHint") },
    { value: "strict", label: t("strict"), hint: t("strictnessStrictHint") },
  ];
  const chunkStrategyOptions: SegmentedOption<ChunkStrategy>[] = [
    { value: "", label: t("defaultChunking"), hint: t("chunkingDefaultHint") },
    { value: "recursive", label: t("recursive"), hint: t("chunkingRecursiveHint") },
    { value: "paragraph", label: t("paragraph"), hint: t("chunkingParagraphHint") },
    { value: "fixed", label: t("fixed"), hint: t("chunkingFixedHint") },
    { value: "semantic", label: t("semantic"), hint: t("chunkingSemanticHint") },
  ];
  const offBadge = (flags: boolean[]): string | undefined => {
    const off = flags.filter((flag) => !flag).length;
    if (!off) return undefined;
    return off === flags.length ? t("allOff") : t("offCount", { count: off });
  };

  const loadCatalog = useCallback(async (force = false) => {
    setCatalogLoading(true);
    try {
      setCatalog(await fetchModelCatalog({ force }));
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const username = localStorage.getItem("username");
    if (!username) return;
    let cancelled = false;
    const refresh = () => service.getCorpusInfo(username).then((info) => {
      if (!cancelled) setCorpusInfo(info);
    });
    void refresh();
    window.addEventListener(DOCUMENTS_CHANGED, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(DOCUMENTS_CHANGED, refresh);
    };
  }, []);

  const target = activeCorpus(config.corpus, corpusInfo);
  const pin = target === "base" ? corpusInfo?.base_corpus : corpusInfo?.user_corpus;
  const embeddingLocked = Boolean(pin?.locked && pin?.embedding_model);

  const lockedReason =
    target === "base"
      ? t("lockedBaseModel")
      : t("lockedUserModel", { count: pin?.chunk_count ?? 0 });

  // The catalog is only "unavailable" when there is genuinely nothing to show;
  // a stale cached list is fine and needs no warning.
  const catalogUnavailable = !catalogLoading && !catalog.chat.length;

  return (
    <section className="flex-shrink-0 rounded border border-[hsl(var(--border))] bg-[hsl(var(--background))]">
      <div className="flex items-center justify-between px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[hsl(var(--foreground))]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[hsl(var(--primary))]" aria-hidden="true" />
          {t("pipelineTitle")}
          <ChevronDown
            className={`h-3.5 w-3.5 text-[hsl(var(--muted-foreground))] transition-transform ${
              open ? "" : "-rotate-90"
            }`}
            aria-hidden="true"
          />
        </button>
        {!isDefault && (
          <button
            type="button"
            onClick={resetConfig}
            title={t("resetTitle")}
            className="flex items-center gap-1 text-[11px] text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--primary))]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t("reset")}
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-3 border-t border-[hsl(var(--border))] px-3 py-3">
          {/* ── Stages ─────────────────────────────────────────────────── */}
          <Section
            title={t("stages")}
            defaultOpen
            badge={offBadge([
              config.use_multi_hop,
              config.use_corrective,
              config.use_reranker,
              config.use_evaluation,
            ])}
          >
            <Toggle
              label={t("multiHop")}
              hint={t("multiHopHint")}
              checked={config.use_multi_hop}
              onChange={(use_multi_hop) => setConfig({ use_multi_hop })}
            />

            {config.use_multi_hop && (
              <div className="pl-6">
                <NumberField
                  label={t("maxHops")}
                  hint={t("maxHopsHint")}
                  value={config.max_hops}
                  fallback={3}
                  min={LIMITS.max_hops.min}
                  max={LIMITS.max_hops.max}
                  unit={t("hopsUnit")}
                  onChange={(max_hops) => setConfig({ max_hops })}
                />
              </div>
            )}

            <Toggle
              label={t("corrective")}
              hint={t("correctiveHint")}
              checked={config.use_corrective}
              onChange={(use_corrective) => setConfig({ use_corrective })}
            />

            <Toggle
              label={t("reranker")}
              hint={t("rerankerHint")}
              checked={config.use_reranker}
              onChange={(use_reranker) => setConfig({ use_reranker })}
            />

            <Toggle
              label={t("answerScoring")}
              hint={t("answerScoringHint")}
              checked={config.use_evaluation}
              onChange={(use_evaluation) => setConfig({ use_evaluation })}
            />
          </Section>

          {/* ── Models ─────────────────────────────────────────────────── */}
          <Section title={t("models")} defaultOpen>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => void loadCatalog(true)}
                disabled={catalogLoading}
                title={t("refreshCatalogTitle")}
                className="flex items-center gap-1 text-[10px] text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--primary))] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-2.5 w-2.5 ${catalogLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {catalogLoading ? t("loading") : t("refreshList")}
              </button>
            </div>

            <ModelPicker
              label={t("chatModel")}
              hint={t("chatModelHint")}
              value={config.llm_model}
              options={catalog.chat}
              onChange={(llm_model) => setConfig({ llm_model })}
              catalogNote={
                catalogUnavailable
                  ? t("catalogUnavailable")
                  : undefined
              }
            />

            <ModelPicker
              label={t("embeddingModel")}
              hint={t("embeddingModelHint")}
              // When locked, show the model that actually built the vectors —
              // showing the user's stored pick would be showing them a lie.
              value={
                embeddingLocked ? pin?.embedding_model ?? "" : config.embedding_model
              }
              options={catalog.embedding}
              onChange={(embedding_model) => setConfig({ embedding_model })}
              locked={embeddingLocked}
              lockedReason={embeddingLocked ? lockedReason : undefined}
              defaultLabel={
                embeddingLocked ? undefined : corpusInfo?.configured_default || undefined
              }
              conflictingChoice={
                embeddingLocked &&
                config.embedding_model &&
                config.embedding_model !== pin?.embedding_model
                  ? config.embedding_model
                  : undefined
              }
              onClearChoice={() => setConfig({ embedding_model: "" })}
            />

            <NumberField
              label={t("temperature")}
              hint={t("temperatureHint")}
              value={config.temperature}
              fallback={0}
              min={LIMITS.temperature.min}
              max={LIMITS.temperature.max}
              step={LIMITS.temperature.step}
              onChange={(temperature) => setConfig({ temperature })}
            />
          </Section>

          {/* ── Retrieval ──────────────────────────────────────────────── */}
          <Section title={t("retrieval")} badge={config.remove_stop_words ? undefined : t("offCount", { count: 1 })}>
            <Segmented
              label={t("corpus")}
              value={config.corpus}
              options={corpusOptions}
              onChange={(corpus) => setConfig({ corpus })}
            />

            <Segmented
              label={t("retrievers")}
              value={config.retrievers}
              options={retrieverOptions}
              onChange={(retrievers) => setConfig({ retrievers })}
            />

            <NumberField
              label={t("chunksRetrieved")}
              hint={t("chunksRetrievedHint")}
              value={config.top_k}
              fallback={4}
              min={LIMITS.top_k.min}
              max={LIMITS.top_k.max}
              unit={t("chunksUnit")}
              onChange={(top_k) => setConfig({ top_k })}
            />

            <NumberField
              label={t("chunksKept")}
              hint={t("chunksKeptHint")}
              value={config.rerank_top_k}
              fallback={4}
              min={LIMITS.rerank_top_k.min}
              max={LIMITS.rerank_top_k.max}
              unit={t("chunksUnit")}
              onChange={(rerank_top_k) => setConfig({ rerank_top_k })}
            />

            <Toggle
              label={t("dropStopWords")}
              hint={t("dropStopWordsHint")}
              checked={config.remove_stop_words}
              onChange={(remove_stop_words) => setConfig({ remove_stop_words })}
              disabled={config.retrievers === "dense"}
              disabledReason={t("onlyBm25")}
            />
          </Section>

          {/* ── Corrective detail ──────────────────────────────────────── */}
          <Section
            title={t("correctiveDetail")}
            badge={
              !config.use_corrective
                ? t("stageOff")
                : offBadge([
                    config.use_external_search,
                    config.use_wikipedia,
                    config.use_news,
                    config.use_query_expansion,
                    config.use_knowledge_refinement,
                  ])
            }
          >
            <Segmented
              label={t("strictness")}
              value={config.corrective_strictness}
              options={strictnessOptions}
              onChange={(corrective_strictness) => setConfig({ corrective_strictness })}
              disabled={!config.use_corrective}
            />

            <Toggle
              label={t("externalSearch")}
              hint={t("externalSearchHint")}
              checked={config.use_external_search}
              onChange={(use_external_search) => setConfig({ use_external_search })}
              disabled={!config.use_corrective}
              disabledReason={t("correctiveDisabled")}
            />

            <div className="space-y-3 pl-6">
              <Toggle
                label={t("wikipedia")}
                hint={t("wikipediaHint")}
                checked={config.use_wikipedia}
                onChange={(use_wikipedia) => setConfig({ use_wikipedia })}
                disabled={!config.use_corrective || !config.use_external_search}
                disabledReason={t("externalSearchDisabled")}
              />
              <Toggle
                label={t("news")}
                hint={t("newsHint")}
                checked={config.use_news}
                onChange={(use_news) => setConfig({ use_news })}
                disabled={!config.use_corrective || !config.use_external_search}
                disabledReason={t("externalSearchDisabled")}
              />

              <NumberField
                label={t("webPassagesKept")}
                hint={t("webPassagesHint")}
                value={config.external_top_k}
                fallback={5}
                min={LIMITS.external_top_k.min}
                max={LIMITS.external_top_k.max}
                unit={t("passagesUnit")}
                onChange={(external_top_k) => setConfig({ external_top_k })}
                disabled={!config.use_corrective || !config.use_external_search}
              />
            </div>

            <Toggle
              label={t("queryExpansion")}
              hint={t("queryExpansionHint")}
              checked={config.use_query_expansion}
              onChange={(use_query_expansion) => setConfig({ use_query_expansion })}
              disabled={!config.use_corrective}
              disabledReason={t("correctiveDisabled")}
            />

            {config.use_corrective && config.use_query_expansion && (
              <div className="pl-6">
                <NumberField
                  label={t("alternativePhrasings")}
                  hint={t("alternativePhrasingsHint")}
                  value={config.expansion_queries}
                  fallback={3}
                  min={LIMITS.expansion_queries.min}
                  max={LIMITS.expansion_queries.max}
                  onChange={(expansion_queries) => setConfig({ expansion_queries })}
                />
              </div>
            )}

            <Toggle
              label={t("knowledgeRefinement")}
              hint={t("knowledgeRefinementHint")}
              checked={config.use_knowledge_refinement}
              onChange={(use_knowledge_refinement) =>
                setConfig({ use_knowledge_refinement })
              }
              disabled={!config.use_corrective}
              disabledReason={t("correctiveDisabled")}
            />
          </Section>

          {/* ── Indexing ───────────────────────────────────────────────── */}
          <Section title={t("indexing")}>
            <p className="rounded border border-dashed border-[hsl(var(--border))] px-2 py-1.5 text-[11px] leading-snug text-[hsl(var(--muted-foreground))]">
              {t("indexingNote")}
            </p>

            <Segmented
              label={t("chunking")}
              value={config.chunk_strategy}
              options={chunkStrategyOptions}
              onChange={(chunk_strategy) => setConfig({ chunk_strategy })}
            />

            <NumberField
              label={t("chunkSize")}
              hint={t("chunkSizeHint")}
              value={config.chunk_size}
              fallback={500}
              min={LIMITS.chunk_size.min}
              max={LIMITS.chunk_size.max}
              step={LIMITS.chunk_size.step}
              unit={t("charactersUnit")}
              onChange={(chunk_size) => setConfig({ chunk_size })}
            />

            <NumberField
              label={t("chunkOverlap")}
              hint={t("chunkOverlapHint")}
              value={config.chunk_overlap}
              fallback={50}
              min={LIMITS.chunk_overlap.min}
              max={LIMITS.chunk_overlap.max}
              step={LIMITS.chunk_overlap.step}
              unit={t("charactersUnit")}
              onChange={(chunk_overlap) => setConfig({ chunk_overlap })}
            />
          </Section>

          {/* ── Scoring detail ─────────────────────────────────────────── */}
          <Section
            title={t("scoringDetail")}
            badge={
              !config.use_evaluation
                ? t("stageOff")
                : offBadge([config.eval_answer_relevancy, config.eval_faithfulness])
            }
          >
            <Toggle
              label={t("answerRelevancy")}
              hint={t("answerRelevancyHint")}
              checked={config.eval_answer_relevancy}
              onChange={(eval_answer_relevancy) => setConfig({ eval_answer_relevancy })}
              disabled={!config.use_evaluation}
              disabledReason={t("answerScoringDisabled")}
            />

            <Toggle
              label={t("faithfulness")}
              hint={t("faithfulnessHint")}
              checked={config.eval_faithfulness}
              onChange={(eval_faithfulness) => setConfig({ eval_faithfulness })}
              disabled={!config.use_evaluation}
              disabledReason={t("answerScoringDisabled")}
            />

            <ModelPicker
              label={t("judgeModel")}
              hint={t("judgeModelHint")}
              value={config.evaluation_llm_model}
              options={catalog.chat}
              onChange={(evaluation_llm_model) => setConfig({ evaluation_llm_model })}
              disabled={!config.use_evaluation}
            />

            <ModelPicker
              label={t("judgeEmbeddingModel")}
              hint={t("judgeEmbeddingModelHint")}
              value={config.evaluation_embedding_model}
              options={catalog.embedding}
              onChange={(evaluation_embedding_model) =>
                setConfig({ evaluation_embedding_model })
              }
              disabled={!config.use_evaluation}
            />
          </Section>

          {!isDefault && (
            <p className="rounded border border-dashed border-[hsl(var(--border))] px-2 py-1.5 text-[11px] leading-snug text-[hsl(var(--muted-foreground))]">
              {t("customPipelineWarning")}
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default PipelineConfigPanel;
