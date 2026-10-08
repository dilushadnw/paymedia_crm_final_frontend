import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Calendar,
  Filter,
  MoreVertical,
  X,
  GripVertical,
  ChevronDown,
  Check,
  Building2,
  User,
  Layers,
  Search,
  RefreshCw,
  FolderKanban,
  FileText,
  Clock,
  Briefcase,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import PermissionGate from "../../components/PermissionGate";
import { MODULE_CREATE } from "../../config/routePermissions";
import {
  getProjects,
  updateProjectStatus,
  archiveProject,
  type ProjectSummaryResponse,
  type ProjectStatus,
} from "../../services/projectLifecycleService";
import { useAuth } from "../../context/AuthContext";

// ── Types ────────────────────────────────────────────────────────────────────

interface KanbanCol {
  id: string;
  label: string;
  color: string;
  headerBg: string;
  isBackend: boolean;
  backendStage?: ProjectStatus;
}

// ── Default Columns (Planning, In Progress, On Hold, Completed, Cancelled) ─────

const DEFAULT_COLUMNS: KanbanCol[] = [
  { id: "PLANNED",   label: "Planning",    color: "#3b82f6", headerBg: "rgba(59,130,246,0.10)",  isBackend: true, backendStage: "PLANNED" },
  { id: "ACTIVE",    label: "In Progress", color: "#8b5cf6", headerBg: "rgba(139,92,246,0.10)", isBackend: true, backendStage: "ACTIVE" },
  { id: "ON_HOLD",   label: "On Hold",     color: "#f59e0b", headerBg: "rgba(245,158,11,0.10)", isBackend: true, backendStage: "ON_HOLD" },
  { id: "COMPLETED", label: "Completed",   color: "#10b981", headerBg: "rgba(16,185,129,0.10)", isBackend: true, backendStage: "COMPLETED" },
  { id: "CANCELLED", label: "Cancelled",   color: "#f43f5e", headerBg: "rgba(244,63,94,0.10)",  isBackend: true, backendStage: "CANCELLED" },
];

const STAGE_PALETTE = ["#06b6d4", "#f59e0b", "#ec4899", "#14b8a6", "#a855f7", "#f97316", "#84cc16", "#6366f1"];
const TAG_PALETTE   = ["#3b82f6", "#8b5cf6", "#f43f5e", "#f59e0b", "#10b981", "#06b6d4", "#ec4899", "#a855f7"];

const LS_COLS    = "proj_lifecycle_cols_v1";
const LS_TAGMAP  = "proj_lifecycle_tagmap_v1";
const LS_COLMAP  = "proj_lifecycle_colmap_v1";
const LS_ALLTAGS = "proj_lifecycle_alltags_v1";

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : null;

const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const avatarGrad = (n: string) => {
  const g = [
    "from-blue-500 to-cyan-600",
    "from-violet-500 to-purple-600",
    "from-rose-500 to-pink-600",
    "from-amber-500 to-orange-600",
    "from-emerald-500 to-teal-600",
  ];
  return g[n.charCodeAt(0) % g.length];
};

// ── Tag Chip ──────────────────────────────────────────────────────────────────

const TagChip: React.FC<{ text: string; color: string; onRemove?: () => void }> = ({ text, color, onRemove }) => (
  <span
    style={{ background: `${color}18`, border: `1px solid ${color}45`, color }}
    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
  >
    {text}
    {onRemove && (
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="opacity-50 hover:opacity-100 transition"
      >
        <X size={9} />
      </button>
    )}
  </span>
);

// ── Tag Picker ────────────────────────────────────────────────────────────────

const TagPicker: React.FC<{
  currentTags: string[];
  allTags: string[];
  onUpdate: (t: string[]) => void;
  onAddGlobal: (t: string) => void;
}> = ({ currentTags, allTags, onUpdate, onAddGlobal }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const toggle = (tag: string) =>
    onUpdate(currentTags.includes(tag) ? currentTags.filter((t) => t !== tag) : [...currentTags, tag]);

  const addNew = () => {
    const t = input.trim().toUpperCase();
    if (!t) return;
    onAddGlobal(t);
    if (!currentTags.includes(t)) onUpdate([...currentTags, t]);
    setInput("");
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        style={{ border: "1px dashed rgba(255,255,255,0.25)" }}
        className="w-5 h-5 rounded flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition"
        title="Manage tags"
      >
        <Plus size={10} />
      </button>
      {open && (
        <div
          style={{ zIndex: 9999 }}
          className="absolute left-0 top-7 bg-[#1e2130] border border-white/10 rounded-xl shadow-2xl p-3 w-52"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-2">Tags</p>
          <div className="space-y-1 max-h-36 overflow-y-auto mb-2">
            {allTags.length === 0 && <p className="text-[10px] text-gray-600 px-1">No tags yet</p>}
            {allTags.map((tag, i) => (
              <button
                key={tag}
                onClick={() => toggle(tag)}
                className="flex items-center gap-2 w-full px-2 py-1 rounded-lg hover:bg-white/5 transition"
              >
                <span
                  style={{
                    background: TAG_PALETTE[i % TAG_PALETTE.length] + "28",
                    border: `1px solid ${TAG_PALETTE[i % TAG_PALETTE.length]}50`,
                    color: TAG_PALETTE[i % TAG_PALETTE.length],
                  }}
                  className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                >
                  {tag}
                </span>
                {currentTags.includes(tag) && <Check size={10} className="ml-auto text-emerald-400" />}
              </button>
            ))}
          </div>
          <div className="flex gap-1 border-t border-white/5 pt-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addNew()}
              placeholder="New tag…"
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/40"
            />
            <button
              onClick={addNew}
              className="px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg text-[11px] text-white font-bold transition"
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Project Card ─────────────────────────────────────────────────────────────

interface ProjectCardProps {
  project: ProjectSummaryResponse;
  tags: string[];
  allTags: string[];
  onView: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onTagsUpdate: (t: string[]) => void;
  onAddGlobal: (t: string) => void;
  onDragStart: (e: React.DragEvent) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  tags,
  allTags,
  onView,
  onEdit,
  onArchive,
  onTagsUpdate,
  onAddGlobal,
  onDragStart,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className="bg-[#13151f] border border-white/5 rounded-2xl p-4 hover:border-white/10 transition-all hover:shadow-xl hover:shadow-black/40 group relative cursor-grab active:cursor-grabbing select-none"
    >
      <div className="absolute top-3 left-2 opacity-0 group-hover:opacity-25 transition text-gray-500">
        <GripVertical size={14} />
      </div>

      {/* Tags row */}
      <div className="flex items-center gap-1.5 mb-2.5 flex-wrap pl-4">
        <span
          style={{ background: "#3b82f618", border: "1px solid #3b82f645", color: "#3b82f6" }}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
        >
          {project.projectNumber || "PRJ"}
        </span>
        {project.clientOnboardingNumber && (
          <TagChip text={`ONB: ${project.clientOnboardingNumber}`} color="#8b5cf6" />
        )}
        {project.purchaseOrderNumber && (
          <TagChip text={`PO: ${project.purchaseOrderNumber}`} color="#10b981" />
        )}
        {tags.map((tag, i) => (
          <TagChip
            key={tag}
            text={tag}
            color={TAG_PALETTE[(allTags.indexOf(tag) >= 0 ? allTags.indexOf(tag) : i) % TAG_PALETTE.length]}
            onRemove={() => onTagsUpdate(tags.filter((t) => t !== tag))}
          />
        ))}
        <TagPicker currentTags={tags} allTags={allTags} onUpdate={onTagsUpdate} onAddGlobal={onAddGlobal} />
      </div>

      {/* Project Name */}
      <button
        id={`proj-name-${project.id}`}
        onClick={onView}
        className="text-left w-full mb-1 pl-4 group-hover:text-blue-400 transition"
      >
        <h3 className="text-sm font-bold text-white hover:text-blue-400 transition leading-tight">
          {project.projectName}
        </h3>
      </button>

      {/* Organization Name */}
      {project.organizationName && (
        <div className="flex items-center gap-1.5 text-xs text-blue-400 mb-3 pl-4">
          <Building2 size={12} className="shrink-0 opacity-75" />
          <span className="truncate">{project.organizationName}</span>
        </div>
      )}

      {/* Footer Info: PM avatar & Dates */}
      <div className="flex items-center justify-between pl-4 pt-2 border-t border-white/5 mt-2">
        {project.projectManagerName ? (
          <div className="flex items-center gap-2">
            <div
              className={`h-6 w-6 rounded-full bg-gradient-to-br ${avatarGrad(project.projectManagerName)} flex items-center justify-center text-white font-bold text-[9px] shadow`}
              title={project.projectManagerName}
            >
              {initials(project.projectManagerName)}
            </div>
            <span className="text-[11px] text-gray-400 max-w-[90px] truncate">
              {project.projectManagerName}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
            <User size={12} />
            <span>Unassigned</span>
          </div>
        )}

        {(project.targetCompletionDate || project.startDate) && (
          <div className="flex items-center gap-1 text-[10px] text-gray-400" title="Target completion date">
            <Calendar size={11} className="text-gray-500" />
            <span>{fmtDate(project.targetCompletionDate || project.startDate)}</span>
          </div>
        )}
      </div>

      {/* Context menu */}
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition"
        >
          <MoreVertical size={14} />
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-8 z-20 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-36">
            <button
              onClick={() => {
                onView();
                setMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-white/5 hover:text-white transition"
            >
              View Details
            </button>
            <button
              onClick={() => {
                onEdit();
                setMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-white/5 hover:text-white transition"
            >
              Edit Project
            </button>
            <div className="border-t border-white/5 my-1" />
            <button
              onClick={() => {
                onArchive();
                setMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 transition"
            >
              Archive
            </button>
          </div>
        )}
      </div>
      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />}
    </div>
  );
};

// ── Add Stage Modal ───────────────────────────────────────────────────────────

const AddStageModal: React.FC<{
  onAdd: (label: string, color: string) => void;
  onClose: () => void;
}> = ({ onAdd, onClose }) => {
  const [label, setLabel] = useState("");
  const [color, setColor] = useState(STAGE_PALETTE[0]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#1a1d26] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <h3 className="text-white font-bold text-lg mb-1">Add New Stage</h3>
        <p className="text-gray-500 text-xs mb-5">Create a custom lifecycle stage</p>

        <label className="block text-xs text-gray-400 mb-1 font-semibold">Stage Name</label>
        <input
          autoFocus
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && label.trim() && onAdd(label.trim(), color)}
          placeholder="e.g. UAT Sign-off / QA Review"
          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 mb-4"
        />

        <label className="block text-xs text-gray-400 mb-2 font-semibold">Color</label>
        <div className="flex gap-2 mb-6 flex-wrap">
          {STAGE_PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              style={{ background: c, boxShadow: color === c ? `0 0 0 3px ${c}55` : "none" }}
              className="w-7 h-7 rounded-full transition-all"
            />
          ))}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => label.trim() && onAdd(label.trim(), color)}
            disabled={!label.trim()}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 transition"
          >
            Add Stage
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const ProjectListPage: React.FC = () => {
  const navigate = useNavigate();
  const { userEmail } = useAuth();

  const [projects, setProjects]       = useState<ProjectSummaryResponse[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<string | null>(null);
  const [search, setSearch]           = useState("");
  const [showFilter, setShowFilter]   = useState(false);
  const [stageFilter, setStageFilter] = useState("");
  const [showAddStage, setShowAddStage] = useState(false);

  // Columns — persist custom stages in localStorage
  const [columns, setColumns] = useState<KanbanCol[]>(() => {
    try {
      const s = localStorage.getItem(LS_COLS);
      if (s) return JSON.parse(s);
    } catch {}
    return DEFAULT_COLUMNS;
  });

  // Per-card tags { projectId: string[] }
  const [tagMap, setTagMap] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_TAGMAP) || "{}");
    } catch {
      return {};
    }
  });

  // Global tag pool
  const [allTags, setAllTags] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_ALLTAGS) || "[]");
    } catch {
      return ["CORE BANKING", "MOBILE APP", "WEB PORTAL", "INTEGRATION", "SAAS"];
    }
  });

  // cardId → columnId override (for custom stages + local overrides)
  const [cardColMap, setCardColMap] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_COLMAP) || "{}");
    } catch {
      return {};
    }
  });

  // Drag refs
  const dragType = useRef<"CARD" | "COLUMN" | null>(null);
  const dragId = useRef<string | null>(null);
  const dragCol = useRef<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(LS_COLS, JSON.stringify(columns));
  }, [columns]);
  useEffect(() => {
    localStorage.setItem(LS_TAGMAP, JSON.stringify(tagMap));
  }, [tagMap]);
  useEffect(() => {
    localStorage.setItem(LS_ALLTAGS, JSON.stringify(allTags));
  }, [allTags]);
  useEffect(() => {
    localStorage.setItem(LS_COLMAP, JSON.stringify(cardColMap));
  }, [cardColMap]);

  // Fetch projects
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProjects(0, 300, search || undefined, undefined, undefined, undefined, true);
      setProjects(data.content || []);
    } catch {
      setError("Failed to load project lifecycle records.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleArchive = async (id: string) => {
    try {
      await archiveProject(id);
      setArchiveConfirm(null);
      fetchProjects();
    } catch {
      setError("Failed to archive project.");
    }
  };

  // Cards per column
  const cardsIn = (col: KanbanCol): ProjectSummaryResponse[] =>
    projects.filter((p) => {
      const override = cardColMap[p.id];
      if (override) return override === col.id;
      return col.isBackend && col.backendStage === p.status;
    });

  const visibleCols = stageFilter ? columns.filter((c) => c.id === stageFilter) : columns;

  // Tag helpers
  const updateTags = (id: string, tags: string[]) => setTagMap((prev) => ({ ...prev, [id]: tags }));
  const addGlobalTag = (tag: string) => setAllTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));

  // Drag & Drop
  const onDragStart = (e: React.DragEvent, projId: string, colId: string) => {
    e.stopPropagation();
    dragType.current = "CARD";
    dragId.current = projId;
    dragCol.current = colId;
    e.dataTransfer.effectAllowed = "move";
  };

  const onColDragStart = (e: React.DragEvent, colId: string) => {
    e.stopPropagation();
    dragType.current = "COLUMN";
    dragId.current = colId;
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOverZone = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (dragType.current === "CARD") {
      setDragOver(colId);
    } else if (dragType.current === "COLUMN") {
      setDragOverCol(colId);
    }
  };

  const onDragLeaveZone = () => {
    if (dragType.current === "CARD") setDragOver(null);
    else if (dragType.current === "COLUMN") setDragOverCol(null);
  };

  const onDrop = async (e: React.DragEvent, targetColId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (dragType.current === "CARD") {
      setDragOver(null);
      const cardId = dragId.current;
      if (!cardId || dragCol.current === targetColId) return;

      const targetCol = columns.find((c) => c.id === targetColId);
      if (!targetCol) return;

      // Optimistic update
      setCardColMap((prev) => ({ ...prev, [cardId]: targetColId }));

      // Sync to backend if target is a real backend stage
      if (targetCol.isBackend && targetCol.backendStage) {
        try {
          await updateProjectStatus(cardId, targetCol.backendStage);
          fetchProjects();
        } catch {
          // Revert on failure
          setCardColMap((prev) => ({ ...prev, [cardId]: dragCol.current! }));
        }
      }
    } else if (dragType.current === "COLUMN") {
      setDragOverCol(null);
      const sourceId = dragId.current;
      if (!sourceId || sourceId === targetColId) return;

      setColumns((prev) => {
        const srcIdx = prev.findIndex((c) => c.id === sourceId);
        const tgtIdx = prev.findIndex((c) => c.id === targetColId);
        if (srcIdx === -1 || tgtIdx === -1) return prev;

        const next = [...prev];
        const [removed] = next.splice(srcIdx, 1);
        next.splice(tgtIdx, 0, removed);
        return next;
      });
    }

    dragId.current = null;
    dragCol.current = null;
    dragType.current = null;
  };

  // Stage management
  const addStage = (label: string, color: string) => {
    const id = `CUSTOM_${Date.now()}`;
    setColumns((prev) => [...prev, { id, label, color, headerBg: `${color}18`, isBackend: false }]);
    setShowAddStage(false);
  };

  const removeStage = (id: string) => {
    setColumns((prev) => prev.filter((c) => c.id !== id));
    setCardColMap((prev) => {
      const n = { ...prev };
      Object.keys(n).forEach((k) => {
        if (n[k] === id) delete n[k];
      });
      return n;
    });
  };

  return (
    <DashboardLayout pageTitle="Project Lifecycle Documentation">
      <div className="h-full flex flex-col">
        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-white">Projects</h1>
            <p className="text-gray-500 text-sm mt-1">
              Central workspace for project documentation and delivery artifacts.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              id="project-filter-btn"
              onClick={() => setShowFilter((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                ${
                  showFilter
                    ? "bg-blue-500/10 border-blue-500/40 text-blue-300"
                    : "bg-white/5 border-white/10 text-gray-300 hover:border-white/20 hover:text-white"
                }`}
            >
              <Filter size={15} /> Filter
            </button>

            <PermissionGate anyOf={MODULE_CREATE.projects}>
              <button
                id="project-new-btn"
                onClick={() => navigate("/projects/new")}
                className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-500 transition active:scale-[0.98] shadow-lg shadow-blue-600/20 font-semibold text-sm"
              >
                <Plus size={16} /> Create Project
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* ── Filter bar ── */}
        {showFilter && (
          <div className="mb-4 flex flex-wrap gap-3 shrink-0">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by project name or number…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-[#15171e] border border-white/5 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition w-72"
              />
              <Search size={14} className="absolute left-3 top-3 text-gray-500" />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-4 py-2 bg-[#15171e] border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 appearance-none cursor-pointer"
            >
              <option value="">All Stages</option>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {(search || stageFilter) && (
              <button
                onClick={() => {
                  setSearch("");
                  setStageFilter("");
                }}
                className="px-3 py-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl transition hover:text-rose-300 flex items-center gap-1"
              >
                <RefreshCw size={12} /> Clear
              </button>
            )}
          </div>
        )}

        {/* ── Error Notification ── */}
        {error && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold shrink-0 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-rose-400 hover:text-white">
              <X size={14} />
            </button>
          </div>
        )}

        {/* ── Kanban Board ── */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-4 h-full" style={{ minWidth: `${(visibleCols.length + 1) * 280}px` }}>
              {visibleCols.map((col) => {
                const cards = cardsIn(col);
                const isTarget = dragOver === col.id;

                return (
                  <div
                    key={col.id}
                    draggable
                    onDragStart={(e) => onColDragStart(e, col.id)}
                    style={{
                      minWidth: "268px",
                      flex: "0 0 268px",
                      opacity: dragId.current === col.id && dragType.current === "COLUMN" ? 0.5 : 1,
                      transform: dragOverCol === col.id ? "scale(1.02)" : "scale(1)",
                      transition: "transform 0.2s",
                    }}
                    className="flex flex-col h-full cursor-grab active:cursor-grabbing"
                    onDragOver={(e) => onDragOverZone(e, col.id)}
                    onDragLeave={onDragLeaveZone}
                    onDrop={(e) => onDrop(e, col.id)}
                  >
                    {/* Column Header */}
                    <div
                      style={{ background: col.headerBg, border: `1px solid ${col.color}35` }}
                      className="rounded-xl px-3.5 py-3 mb-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            style={{ color: col.color }}
                            className="text-xs font-bold uppercase tracking-widest truncate max-w-[150px]"
                          >
                            {col.label}
                          </span>
                          <span
                            style={{ background: `${col.color}28`, color: col.color }}
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                          >
                            {cards.length}
                          </span>
                        </div>
                        {!col.isBackend && (
                          <button
                            onClick={() => removeStage(col.id)}
                            className="p-1 rounded text-gray-600 hover:text-rose-400 transition"
                            title="Remove stage"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Drop zone / Cards column */}
                    <div
                      style={{
                        border: isTarget ? `2px dashed ${col.color}70` : "2px dashed transparent",
                        background: isTarget ? `${col.color}08` : "transparent",
                        borderRadius: "14px",
                        transition: "all .15s",
                      }}
                      className="space-y-3 flex-1 overflow-y-auto pr-1 pb-2 pt-0.5 px-0.5"
                    >
                      {cards.length === 0 ? (
                        <div
                          style={{ borderColor: `${col.color}22` }}
                          className="border-2 border-dashed rounded-2xl p-8 text-center"
                        >
                          <ChevronDown size={16} style={{ color: col.color }} className="mx-auto mb-2 opacity-30" />
                          <p className="text-xs text-gray-600 font-medium">No projects</p>
                          <p className="text-[10px] text-gray-700 mt-0.5">Drag cards here</p>
                        </div>
                      ) : (
                        cards.map((project) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            tags={tagMap[project.id] || []}
                            allTags={allTags}
                            onView={() => navigate(`/projects/${project.id}`)}
                            onEdit={() => navigate(`/projects/${project.id}/edit`)}
                            onArchive={() => setArchiveConfirm(project.id)}
                            onTagsUpdate={(t) => updateTags(project.id, t)}
                            onAddGlobal={addGlobalTag}
                            onDragStart={(e) => onDragStart(e, project.id, col.id)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}

              {/* ── Add Stage Button ── */}
              <div style={{ minWidth: "220px", flex: "0 0 220px" }} className="flex flex-col pt-1">
                <button
                  id="project-add-stage-btn"
                  onClick={() => setShowAddStage(true)}
                  style={{ border: "2px dashed rgba(255,255,255,0.1)" }}
                  className="w-full h-14 rounded-xl flex items-center justify-center gap-2 text-gray-500 hover:text-gray-200 hover:border-white/20 transition-all group"
                >
                  <div className="w-7 h-7 rounded-lg bg-white/5 group-hover:bg-white/10 flex items-center justify-center transition">
                    <Plus size={14} />
                  </div>
                  <span className="text-sm font-semibold">+ Add Stage</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {showAddStage && <AddStageModal onAdd={addStage} onClose={() => setShowAddStage(false)} />}

      {archiveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1d26] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-white font-bold text-lg mb-2">Archive Project?</h3>
            <p className="text-gray-400 text-sm mb-6">
              This project will be archived and removed from the active delivery board.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setArchiveConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleArchive(archiveConfirm)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 transition"
              >
                Archive
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ProjectListPage;
