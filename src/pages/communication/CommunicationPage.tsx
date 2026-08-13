import React, { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import CommunicationTab from "../../components/CommunicationTab";
import { getActiveUsers, type ActiveUser } from "../../services/userService";
import { useAuth } from "../../context/AuthContext";
import { User, MessageSquare, Search } from "lucide-react";

const CommunicationPage: React.FC = () => {
  const { user: currentUser } = useAuth(); // Get authenticated user context
  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<ActiveUser | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const activeUsers = await getActiveUsers();
        // Filter out current user from chat list
        const others = activeUsers.filter(
          (u) => u.id !== currentUser?.id && u.fullName
        );
        setUsers(others);
        if (others.length > 0) {
          setSelectedUser(others[0]); // auto-select first user
        }
      } catch (err) {
        console.error("Failed to load active users for chat list", err);
      } finally {
        setLoading(false);
      }
    };
    void loadUsers();
  }, [currentUser]);

  // Generate a deterministic UUID chat ID between current user and selected user
  const getDeterministicChatId = (uid1: string, uid2: string): string => {
    if (!uid1 || !uid2) return "00000000-0000-0000-0000-000000000000";
    const sorted = [uid1, uid2].sort();
    const str = sorted[0] + sorted[1];
    
    // FNV-1a hash to generate deterministic bytes
    let h1 = 0x811c9dc5;
    let h2 = 0xcbf29ce4;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 0x01000193);
      h2 = Math.imul(h2 ^ str.charCodeAt(i), 0x01000193);
    }
    
    const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
    const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
    const hex3 = (Math.imul(h1, h2) >>> 0).toString(16).padStart(8, "0");
    const hex4 = (Math.imul(h1 ^ h2, h2) >>> 0).toString(16).padStart(8, "0");
    
    const combined = (hex1 + hex2 + hex3 + hex4).slice(0, 32);
    
    // Format as a valid UUID: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    return [
      combined.slice(0, 8),
      combined.slice(8, 12),
      "4" + combined.slice(13, 16),
      "a" + combined.slice(17, 20),
      combined.slice(20, 32)
    ].join("-");
  };

  const filteredUsers = users.filter((u) =>
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout pageTitle="Communication">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 h-[calc(100vh-160px)]">
        {/* Users List Sidebar (3 md cols) */}
        <div className="md:col-span-4 bg-[#15171e] rounded-2xl border border-white/5 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-white/5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Direct Messages</h2>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search team members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0f1117] text-xs text-white pl-9 pr-4 py-2.5 rounded-xl border border-white/5 focus:outline-none focus:border-teal-500/40"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.02]">
            {loading ? (
              <div className="p-8 text-center text-xs text-gray-500">Loading directory...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">No active users found.</div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUser(u)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                      isSelected
                        ? "bg-teal-500/10 border-l-2 border-teal-500 text-white"
                        : "text-gray-400 hover:bg-white/[0.02] hover:text-white"
                    }`}
                  >
                    <div className="h-8 w-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center text-xs font-bold shrink-0">
                      {u.fullName
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-semibold leading-tight">{u.fullName}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">Click to chat</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Window Container (8 md cols) */}
        <div className="md:col-span-8 flex flex-col h-full">
          {selectedUser ? (
            <div className="h-full flex flex-col justify-between">
              {/* Header showing active chat user */}
              <div className="bg-[#15171e] px-5 py-3 border border-white/5 rounded-t-2xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-teal-500/15 text-teal-300 flex items-center justify-center text-xs font-bold">
                  {selectedUser.fullName
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{selectedUser.fullName}</h3>
                  <span className="inline-flex items-center gap-1.5 text-[10px] text-teal-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-500"></span> Active Chat Session
                  </span>
                </div>
              </div>

              {/* Chat Tab component rendering dynamically for the unique selected pair */}
              <div className="flex-1 overflow-hidden bg-[#15171e] border-x border-b border-white/5 rounded-b-2xl shadow-xl">
                <CommunicationTab
                  key={selectedUser.id} // Forces re-mount when user changes
                  entityType="USER_CHAT"
                  entityId={getDeterministicChatId(currentUser?.id || "", selectedUser.id)}
                  refreshIntervalMs={5000} // fast interval (5s) for private chat
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 bg-[#15171e] rounded-2xl border border-white/5 flex flex-col items-center justify-center gap-3 text-center">
              <MessageSquare size={32} className="text-gray-600" />
              <p className="text-sm text-gray-400">Select a team member to start communicating.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CommunicationPage;
