import { useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeProps,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  X,
  Phone,
  FileText,
  AlertTriangle,
  CheckCircle,
  Minus,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { customerHealthService } from "../../services/customerHealthService";
import type { StakeholderRelationship, Sentiment, InfluenceLevel } from "../../types/customerHealth";

// ── Sentiment Config ──────────────────────────────────────────────────────────

const SENTIMENT_CONFIG: Record<Sentiment, {
  label: string;
  bg: string;
  text: string;
  border: string;
  icon: ReactNode;
}> = {
  POSITIVE: {
    label: "Positive",
    bg: "bg-blue-500/15",
    text: "text-blue-400",
    border: "border-blue-500/30",
    icon: <CheckCircle size={10} />,
  },
  NEUTRAL: {
    label: "Neutral",
    bg: "bg-gray-500/15",
    text: "text-gray-400",
    border: "border-gray-500/30",
    icon: <Minus size={10} />,
  },
  FRUSTRATED_RISK: {
    label: "Frustrated/Risk",
    bg: "bg-rose-500/15",
    text: "text-rose-400",
    border: "border-rose-500/30",
    icon: <AlertTriangle size={10} />,
  },
};

const INFLUENCE_RING: Record<InfluenceLevel, string> = {
  CRITICAL: "ring-blue-500",
  MEDIUM: "ring-gray-500",
  LOW: "ring-gray-700",
};

// ── AI Risk Popover ───────────────────────────────────────────────────────────

function AiRiskPopover({
  node,
  onClose,
}: {
  node: StakeholderRelationship;
  onClose: () => void;
}) {
  const cfg = SENTIMENT_CONFIG[node.sentiment];
  const isCritical = node.sentiment === "FRUSTRATED_RISK";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1a1d27] border border-gray-200 dark:border-white/10 rounded-2xl w-80 p-5 shadow-2xl text-slate-900 dark:text-white"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className={isCritical ? "text-rose-600 dark:text-rose-400" : "text-amber-600 dark:text-amber-400"} />
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">AI Risk Analysis</span>
          </div>
          <div className="flex items-center gap-2">
            {isCritical && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400">CRITICAL</span>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Sentiment pill */}
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border mb-3 ${cfg.bg} ${cfg.text} ${cfg.border}`}>
          {cfg.icon} Sentiment: {cfg.label.toUpperCase()}
        </div>

        {/* Analysis text */}
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed mb-4 italic">
          "{node.aiRiskAnalysis ?? "No analysis available for this stakeholder."}"
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 text-center">
            <p className="text-xs text-gray-500 mb-1">Engagement</p>
            <p className={`text-base font-bold ${node.engagementScore >= 70 ? "text-blue-600 dark:text-blue-400" : node.engagementScore >= 40 ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400"}`}>
              {node.engagementScore >= 70 ? "High" : node.engagementScore >= 40 ? "Medium" : "Low"} ({node.engagementScore}%)
            </p>
          </div>
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 text-center">
            <p className="text-xs text-gray-500 mb-1">Influence</p>
            <p className={`text-base font-bold ${node.influenceLevel === "CRITICAL" ? "text-blue-600 dark:text-blue-400" : node.influenceLevel === "MEDIUM" ? "text-amber-600 dark:text-amber-400" : "text-gray-500"}`}>
              {node.influenceLevel}
            </p>
          </div>
        </div>

        {/* CTAs */}
        <div className="space-y-2">
          <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white text-sm font-semibold transition-all shadow-lg shadow-blue-500/20">
            <Phone size={14} /> Schedule Call with {node.contactName.split(" ")[0]}
          </button>
          <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 text-sm border border-gray-200 dark:border-white/10 transition-all">
            <FileText size={14} /> View Detailed Sentiment Log
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Custom Stakeholder Node ───────────────────────────────────────────────────

interface StakeholderNodeData extends Record<string, unknown> {
  stakeholder: StakeholderRelationship;
  onSelect: (s: StakeholderRelationship) => void;
}

function StakeholderNode({ data }: NodeProps) {
  const { stakeholder, onSelect } = data as StakeholderNodeData;
  const s = stakeholder;
  const cfg = SENTIMENT_CONFIG[s.sentiment];
  const ring = INFLUENCE_RING[s.influenceLevel];
  const initials = s.contactName.split(" ").map((w: string) => w[0]).join("").slice(0, 2);

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <div
        className={`bg-white dark:bg-[#1a1d27] border border-gray-200 dark:border-white/10 rounded-2xl p-4 w-52 cursor-pointer hover:border-blue-500/40 hover:shadow-xl hover:shadow-blue-500/5 transition-all group shadow-sm`}
        onClick={() => onSelect(s)}
      >
        {/* Avatar */}
        <div className="flex flex-col items-center gap-2 mb-3">
          <div className={`w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-base font-bold text-white ring-2 ${ring}`}>
            {initials}
          </div>
          {s.isDecisionMaker && (
            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 uppercase tracking-widest border border-blue-200 dark:border-transparent">
              Decision Maker
            </span>
          )}
        </div>

        {/* Info */}
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 text-center truncate">{s.contactName}</p>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 text-center truncate mt-0.5">{s.designation}</p>

        {/* Sentiment */}
        <div className={`mt-3 flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
          {cfg.icon} Sentiment: {cfg.label.toUpperCase()}
        </div>

        {/* Engagement bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400 mb-1">
            <span>Engagement</span>
            <span>{s.engagementScore}%</span>
          </div>
          <div className="h-1 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${s.engagementScore >= 70 ? "bg-blue-500" : s.engagementScore >= 40 ? "bg-amber-500" : "bg-rose-500"}`}
              style={{ width: `${s.engagementScore}%` }}
            />
          </div>
        </div>

        {/* Influence badge */}
        <div className="mt-2 flex justify-between text-[10px] text-gray-500 dark:text-gray-400">
          <span>Influence</span>
          <span className={`font-semibold ${s.influenceLevel === "CRITICAL" ? "text-blue-600 dark:text-blue-400" : s.influenceLevel === "MEDIUM" ? "text-amber-600 dark:text-amber-400" : "text-gray-500"}`}>
            {s.influenceLevel}
          </span>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </>
  );
}

const NODE_TYPES = { stakeholder: StakeholderNode };

// ── Layout helper ─────────────────────────────────────────────────────────────

function buildTreeNodes(stakeholders: StakeholderRelationship[], onSelect: (s: StakeholderRelationship) => void) {
  const roots = stakeholders.filter(s => !s.parentId);
  const childrenMap: Record<string, StakeholderRelationship[]> = {};
  stakeholders.forEach(s => {
    if (s.parentId) {
      if (!childrenMap[s.parentId]) childrenMap[s.parentId] = [];
      childrenMap[s.parentId].push(s);
    }
  });

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  let colIdx = 0;

  roots.forEach(root => {
    const children = childrenMap[root.id] ?? [];
    const totalWidth = Math.max(1, children.length) * 240;
    const rootX = colIdx + totalWidth / 2 - 100;

    nodes.push({
      id: root.id,
      type: "stakeholder",
      position: { x: rootX, y: 20 },
      data: { stakeholder: root, onSelect },
    });

    children.forEach((child, ci) => {
      const childX = colIdx + ci * 240;
      nodes.push({
        id: child.id,
        type: "stakeholder",
        position: { x: childX, y: 260 },
        data: { stakeholder: child, onSelect },
      });
      edges.push({
        id: `${root.id}-${child.id}`,
        source: root.id,
        target: child.id,
        style: { stroke: "rgba(59,130,246,0.3)", strokeWidth: 2 },
        animated: child.sentiment === "FRUSTRATED_RISK",
      });
    });

    colIdx += totalWidth;
  });

  return { nodes, edges };
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function StakeholderMapPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [stakeholders, setStakeholders] = useState<StakeholderRelationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStakeholder, setSelectedStakeholder] = useState<StakeholderRelationship | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const handleSelectStakeholder = useCallback((s: StakeholderRelationship) => {
    setSelectedStakeholder(s);
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    customerHealthService
      .getStakeholderMap(id)
      .then(data => {
        setStakeholders(data);
        const layout = buildTreeNodes(data, handleSelectStakeholder);
        setNodes(layout.nodes);
        setEdges(layout.edges);
      })
      .catch(() => setError("Failed to load stakeholder map data."))
      .finally(() => setLoading(false));
  }, [id, handleSelectStakeholder, setNodes, setEdges]);

  const sentimentCounts = {
    POSITIVE: stakeholders.filter(s => s.sentiment === "POSITIVE").length,
    NEUTRAL: stakeholders.filter(s => s.sentiment === "NEUTRAL").length,
    FRUSTRATED_RISK: stakeholders.filter(s => s.sentiment === "FRUSTRATED_RISK").length,
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0d0f16] text-slate-900 dark:text-white overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Custom slim top bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-200 dark:border-white/5 bg-white dark:bg-[#0d0f16] shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(`/accounts/${id}/health`)}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors"
            >
              <ArrowLeft size={14} /> Account 360
            </button>
            <div className="h-4 w-px bg-gray-200 dark:bg-white/10" />
            <div>
              <span className="text-xs text-gray-500">Project:</span>
              <span className="ml-2 text-xs font-semibold text-gray-900 dark:text-gray-200">Sampath Bank Core Integration</span>
            </div>
          </div>

          {/* Sentiment legend */}
          <div className="flex items-center gap-4 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="font-medium text-gray-500">SENTIMENT:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" /> Positive ({sentimentCounts.POSITIVE})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gray-400 shrink-0" /> Neutral ({sentimentCounts.NEUTRAL})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" /> Negative/Frustrated ({sentimentCounts.FRUSTRATED_RISK})
            </span>
          </div>

          <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white text-xs font-semibold transition-all">
            Log Activity
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 dark:bg-[#0d0f16]/80 backdrop-blur-xs z-10">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-blue-600 dark:border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading stakeholder map…</p>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <p className="text-rose-600 dark:text-rose-400 text-sm">{error}</p>
            </div>
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
            style={{ background: "transparent" }}
          >
            <Background color="rgba(100,116,139,0.15)" gap={24} />
            <Controls
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
              }}
            />
            <MiniMap
              style={{ background: "var(--bg-surface)", borderRadius: 12 }}
              nodeColor={() => "#3b82f6"}
              maskColor="rgba(0,0,0,0.3)"
            />
          </ReactFlow>
        </div>

        {/* AI Risk Popover */}
        {selectedStakeholder && (
          <AiRiskPopover node={selectedStakeholder} onClose={() => setSelectedStakeholder(null)} />
        )}
      </div>
    </div>
  );
}
