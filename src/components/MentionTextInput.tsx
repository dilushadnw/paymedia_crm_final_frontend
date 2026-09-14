import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ActiveUser } from "../services/userService";
import { getActiveUsers } from "../services/userService";

interface MentionTextInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
}

type Segment = { type: "text"; text: string } | { type: "mention"; name: string; id: string };

function parseSegments(raw: string): Segment[] {
  const MENTION_RE = /@\[([^\]]+)]\(([0-9a-fA-F-]{36})\)/g;
  const segments: Segment[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = MENTION_RE.exec(raw)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: "text", text: raw.slice(cursor, match.index) });
    }
    segments.push({ type: "mention", name: match[1], id: match[2] });
    cursor = match.index + match[0].length;
  }
  if (cursor < raw.length) {
    segments.push({ type: "text", text: raw.slice(cursor) });
  }
  return segments;
}

const MentionTextInput: React.FC<MentionTextInputProps> = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
  placeholder = "Write a message… Type @ to mention someone",
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [allUsers, setAllUsers] = useState<ActiveUser[]>([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const filteredUsers = allUsers.filter((u) =>
    u.fullName.toLowerCase().includes(mentionQuery.toLowerCase())
  );

  const ensureUsersLoaded = useCallback(async () => {
    if (usersLoaded) return;
    try {
      const users = await getActiveUsers();
      setAllUsers(users);
      setUsersLoaded(true);
    } catch {}
  }, [usersLoaded]);

  const handleChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart ?? newValue.length;
    onChange(newValue);

    const textUpToCursor = newValue.slice(0, cursorPos);
    const atIndex = textUpToCursor.lastIndexOf("@");

    if (atIndex !== -1) {
      const fragment = textUpToCursor.slice(atIndex + 1);
      const hasSpace = fragment.includes(" ") && fragment.length > 20;
      if (!hasSpace) {
        await ensureUsersLoaded();
        setMentionStartIndex(atIndex);
        setMentionQuery(fragment);
        setDropdownOpen(true);
        setHighlightedIndex(0);
        return;
      }
    }
    setDropdownOpen(false);
    setMentionStartIndex(-1);
    setMentionQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (dropdownOpen && filteredUsers.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((i) => Math.min(i + 1, filteredUsers.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(filteredUsers[highlightedIndex]);
        return;
      }
      if (e.key === "Escape") {
        setDropdownOpen(false);
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onSubmit();
    }
  };

  const insertMention = (user: ActiveUser) => {
    const token = `@[${user.fullName}](${user.id})`;
    const before = value.slice(0, mentionStartIndex);
    const after = value.slice(mentionStartIndex + 1 + mentionQuery.length);
    const newValue = before + token + " " + after;
    onChange(newValue);
    setDropdownOpen(false);
    setMentionStartIndex(-1);
    setMentionQuery("");

    setTimeout(() => {
      if (textareaRef.current) {
        const pos = before.length + token.length + 1;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (textareaRef.current && !textareaRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const segments = parseSegments(value);
  const hasMentions = segments.some((s) => s.type === "mention");

  return (
    <div className="relative w-full">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={3}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500/40 focus:outline-none focus:ring-1 focus:ring-blue-500/20 resize-none transition disabled:opacity-50"
      />
      {dropdownOpen && filteredUsers.length > 0 && (
        <div className="absolute bottom-full left-0 z-50 mb-1 w-72 max-h-52 overflow-y-auto rounded-xl border border-white/10 bg-[#1a1d27] shadow-2xl">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 border-b border-white/5">
            Mention a team member
          </div>
          {filteredUsers.map((user, idx) => (
            <button
              key={user.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertMention(user);
              }}
              onMouseEnter={() => setHighlightedIndex(idx)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition ${
                idx === highlightedIndex ? "bg-blue-500/15 text-blue-200" : "text-gray-300 hover:bg-white/5"
              }`}
            >
              <span className="h-7 w-7 shrink-0 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center text-[10px] font-bold">
                {user.fullName.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
              </span>
              <span className="truncate font-medium">{user.fullName}</span>
            </button>
          ))}
        </div>
      )}
      {hasMentions && (
        <div className="mt-2 rounded-lg border border-blue-500/15 bg-blue-500/5 px-3 py-2 text-sm leading-6 text-gray-300">
          <span className="mr-2 text-[10px] font-bold uppercase tracking-widest text-blue-400/60">Preview</span>
          {segments.map((seg, i) =>
            seg.type === "text" ? (
              <span key={i}>{seg.text}</span>
            ) : (
              <span key={i} className="inline-flex items-center gap-1 rounded-md bg-blue-600/20 px-1.5 py-0.5 text-xs font-semibold text-blue-300 border border-blue-500/25 mx-0.5">
                @{seg.name}
              </span>
            )
          )}
        </div>
      )}
    </div>
  );
};

export default MentionTextInput;
