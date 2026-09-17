import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { requestAiSummary, summaryErrorMessage } from "../services/knowledgeAiSummaryService";
import type { AiSummary, SummarySource } from "../services/knowledgeAiSummaryService";

export default function KnowledgeAiSummary({ source, revision = "" }: { source: SummarySource; revision?: string }) {
  // Remount request state when the selected record/version changes, so results cannot cross items.
  const key = JSON.stringify([source.kind, source.id, source.title, source.fileName, revision]);
  return <SummaryCard key={key} source={source} />;
}

function SummaryCard({ source }: { source: SummarySource }) {
  const { kind, id, title, fileUrl, fileName } = source;
  const [result, setResult] = useState<AiSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  const generation = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    requestAiSummary({ kind, id, title, fileUrl, fileName }, false, false, controller.signal)
      .then((value) => { if (!controller.signal.aborted) setResult(value); })
      .catch((err: unknown) => { if (!controller.signal.aborted) setError(summaryErrorMessage(err)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); generation.current?.abort(); };
  }, [kind, id, title, fileUrl, fileName]);

  async function generate() {
    if (running.current) return;
    running.current = true;
    const controller = new AbortController();
    generation.current = controller;
    setGenerating(true);
    setError("");
    try {
      const value = await requestAiSummary(source, true, !!result?.summary, controller.signal);
      if (!controller.signal.aborted) setResult(value);
    } catch (err) {
      if (!controller.signal.aborted) setError(summaryErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) { setGenerating(false); running.current = false; }
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#15171e] p-5 space-y-4 text-gray-300" aria-label="AI Summary" aria-busy={loading || generating}>
      <h2 className="flex items-center gap-2 text-base font-semibold text-white"><Sparkles size={18} className="text-blue-400" /> AI Summary</h2>
      <div aria-live="polite">
        {loading && <p className="text-sm text-gray-400">Loading saved summary...</p>}
        {!loading && !result?.summary && <p className="text-sm text-gray-400">Get a quick overview of this knowledge item. Generation sends its content to the configured AI provider.</p>}
        {result?.outdated && <p className="mb-3 text-sm text-amber-300">Knowledge content has changed since this summary was generated.</p>}
        {result?.summary && <div className="space-y-2 text-sm leading-relaxed break-words">{result.summary.split("\n").map((line, index) => {
          const heading = line.replace(/^#+\s*|\*\*/g, "").trim();
          return ["Overview", "Key Points", "Important Details"].includes(heading)
            ? <h3 key={index} className="pt-2 font-semibold text-white">{heading}</h3>
            : <p key={index} className="whitespace-pre-wrap">{line}</p>;
        })}</div>}
        {result?.generatedAt && <p className="mt-3 text-xs text-gray-500">Generated {new Date(result.generatedAt).toLocaleString()}{result.cached ? " · Saved summary" : ""}</p>}
        {result && !result.enabled && <p className="mt-3 text-sm text-gray-400">AI Summary generation is disabled.</p>}
        {generating && <p className="mt-3 flex items-center gap-2 text-sm text-blue-300"><Loader2 size={16} className="animate-spin" /> Generating summary... Large documents may take a few minutes.</p>}
      </div>
      {error && <p role="alert" className="flex items-start gap-2 text-sm text-rose-300"><AlertCircle size={16} className="shrink-0 mt-0.5" />{error}</p>}
      <button type="button" onClick={generate} disabled={loading || generating || result?.enabled === false}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed">
        {generating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        {generating ? "Generating..." : result?.summary ? "Regenerate Summary" : "Generate AI Summary"}
      </button>
    </section>
  );
}
