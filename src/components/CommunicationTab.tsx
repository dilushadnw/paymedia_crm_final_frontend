import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { MessageSquareDot, RefreshCw, Send, User2 } from "lucide-react";
import MentionTextInput from "./MentionTextInput";
import {
  getCommunicationLogs,
  saveCommunicationLog,
  type CommunicationLogResponse,
} from "../services/communicationService";

interface CommunicationTabProps {
  entityType: string;
  entityId: string;
  refreshIntervalMs?: number;
}

function renderContent(content: string): React.ReactNode {
  const MENTION_RE = /@\[([^\]]+)]\(([0-9a-fA-F-]{36})\)/g;
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = MENTION_RE.exec(content)) !== null) {
    if (match.index > cursor) {
      parts.push(
        <span key={`text-${keyIdx++}`}>{content.slice(cursor, match.index)}</span>
      );
    }
    const [, name, userId] = match;
    parts.push(
      <span
        key={`mention-${userId}-${keyIdx++}`}
        className="inline-flex items-center gap-0.5 rounded-md bg-blue-600/20 px-1.5 py-0.5 text-xs font-bold text-blue-300 border border-blue-500/25 mx-0.5"
      >
        @{name}
      </span>
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < content.length) {
    parts.push(<span key={`text-${keyIdx++}`}>{content.slice(cursor)}</span>);
  }

  return parts.length > 0 ? parts : content;
}

const fmt = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

const CommunicationTab: React.FC<CommunicationTabProps> = ({
  entityType,
  entityId,
  refreshIntervalMs = 30000,
}) => {
  const [logs, setLogs] = useState<CommunicationLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchLogs = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!entityId || !entityType) return;
      if (!opts.silent) setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        const data = await getCommunicationLogs(entityType, entityId);
        setLogs(data);
      } catch {
        setError("Failed to load communication logs.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [entityType, entityId]
  );

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    const id = setInterval(() => void fetchLogs({ silent: true }), refreshIntervalMs);
    return () => clearInterval(id);
  }, [fetchLogs, refreshIntervalMs]);

  useEffect(() => {
    if (!loading) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, loading]);

  const handleSend = async () => {
    const trimmed = message.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);
    try {
      const saved = await saveCommunicationLog({
        entityType,
        entityId,
        content: trimmed,
      });
      setLogs((prev) => [...prev, saved]);
      setMessage("");
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-0 rounded-2xl border border-white/5 bg-[#15171e] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/5 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <MessageSquareDot size={18} className="text-teal-400" />
          <h3 className="text-sm font-bold text-white">Communication Log</h3>
          <span className="rounded-full bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300">
            {logs.length}
          </span>
        </div>
        <button
          onClick={() => void fetchLogs({ silent: true })}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-gray-300 hover:bg-white/10 transition disabled:opacity-50"
        >
          <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mx-5 mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-400">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 max-h-[350px] min-h-[180px]">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm text-gray-500">No messages yet.</p>
          </div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="flex gap-3 items-start">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-teal-500/15 text-teal-300 flex items-center justify-center text-[11px] font-bold border border-teal-500/15">
                {initials(entry.authorName)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 mb-1">
                  <span className="text-sm font-bold text-white">{entry.authorName}</span>
                  <span className="text-[10px] text-gray-500">{fmt(entry.createdAt)}</span>
                </div>
                <div className="rounded-xl rounded-tl-sm border border-white/5 bg-[#1e2028] px-4 py-3 text-sm text-gray-300 break-words">
                  {renderContent(entry.content)}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/5 px-5 py-4 bg-[#12141b]">
        <MentionTextInput
          value={message}
          onChange={setMessage}
          onSubmit={handleSend}
          disabled={sending}
        />
        <div className="mt-3 flex justify-end">
          <button
            onClick={handleSend}
            disabled={sending || !message.trim()}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 transition disabled:opacity-50"
          >
            <Send size={14} />
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommunicationTab;
