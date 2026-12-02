import { useEffect, useMemo, useState } from 'react';
import { DoorOpen, Globe, Lock, Plus, Search, Users, X } from 'lucide-react';
import {
  buildServerInviteUrl,
  createServer,
  joinServerByInviteCode,
  joinServerWithServerDoc,
  slugifyServerName,
} from '../lib/firestoreService';
import type { LocalIdentity, Server } from '../types/chat';

interface ServerModalProps {
  open: boolean;
  onClose: () => void;
  identity: LocalIdentity;
  publicServers: Server[];
  joinedServerIds: Set<string>;
  onServerReady: (serverId: string) => void;
  initialTab?: 'create' | 'join';
}

const SERVER_COLORS = [
  '#0F766E',
  '#0369A1',
  '#1D4ED8',
  '#4338CA',
  '#047857',
  '#B45309',
  '#BE123C',
  '#334155',
];

export function ServerModal({
  open,
  onClose,
  identity,
  publicServers,
  joinedServerIds,
  onServerReady,
  initialTab,
}: ServerModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialTab || 'join');

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconColor, setIconColor] = useState(SERVER_COLORS[0]);
  const [isPublic, setIsPublic] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visiblePublicServers = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    const filtered = q
      ? publicServers.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.description || '').toLowerCase().includes(q)
        )
      : publicServers;
    return [...filtered].sort((a, b) => {
      const aJoined = joinedServerIds.has(a.id) ? 1 : 0;
      const bJoined = joinedServerIds.has(b.id) ? 1 : 0;
      if (aJoined !== bJoined) return aJoined - bJoined;
      return (b.boostCount ?? 0) - (a.boostCount ?? 0);
    });
  }, [publicServers, roomSearch, joinedServerIds]);

  if (!open) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Enter a server name.');
      return;
    }
    setSubmitting(true);
    try {
      const { serverId } = await createServer(identity, name, description, isPublic, iconColor);
      onServerReady(serverId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const server = await joinServerByInviteCode(identity, inviteCode);
      onServerReady(server.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid invite code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinPublic = async (srv: Server) => {
    setError(null);
    setJoiningId(srv.id);
    try {
      await joinServerWithServerDoc(identity, srv);
      onServerReady(srv.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join server.');
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[88vh]"
        role="dialog"
        aria-label="Create or join a server"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            الغرف والسيرفرات · Encrypted Rooms
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('join');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                tab === 'join'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              تصفح الغرف ({publicServers.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                tab === 'create'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              إنشاء غرفة جديدة
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          {tab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="server-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Server name
                </label>
                <input
                  id="server-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Design Studio or Weekend Squad"
                  maxLength={48}
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
                {name.trim() && (
                  <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 truncate">
                    Invite link: {buildServerInviteUrl(slugifyServerName(name))}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="server-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Topic / description
                </label>
                <input
                  id="server-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional short description"
                  maxLength={200}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Badge color
                </span>
                <div className="flex items-center gap-2">
                  {SERVER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setIconColor(c)}
                      style={{ backgroundColor: c }}
                      aria-label={`Select color ${c}`}
                      className={`w-7 h-7 rounded-lg transition-transform ${
                        iconColor === c
                          ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 scale-105'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong className="block text-slate-900 dark:text-white font-medium">
                    List in public servers directory
                  </strong>
                  Uncheck to make this server strictly invite-only. All channels are encrypted with
                  an AES-256-GCM server key either way.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Creating server...' : 'Create server'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleJoinByCode} className="space-y-2">
                <label
                  htmlFor="invite-code-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Join by Server Name or Invite Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="invite-code-input"
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g. Design Studio, design-studio, or paste link"
                    className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !inviteCode.trim()}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {submitting ? 'Joining...' : 'Join'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Type the server&apos;s name, its readable slug, or paste a shared Haven invite URL.
                </p>
              </form>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تصفح الغرف العامة ({visiblePublicServers.length})</span>
                  </h4>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={roomSearch}
                    onChange={(e) => setRoomSearch(e.target.value)}
                    placeholder="ابحث عن غرفة عامة..."
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                  />
                </div>

                {visiblePublicServers.length === 0 ? (
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      لا توجد غرف عامة مطابقة حالياً
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      فعّل خيار «غرفة عامة» من إعدادات غرفتك أو أنشئ غرفة جديدة.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    {visiblePublicServers.map((srv) => {
                      const alreadyJoined = joinedServerIds.has(srv.id);
                      return (
                        <div
                          key={srv.id}
                          className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              style={{ backgroundColor: srv.iconColor }}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-display text-xs font-bold shrink-0"
                            >
                              {srv.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{srv.name}</span>
                                <Lock className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 shrink-0">
                                  {alreadyJoined ? 'منضم' : 'عامة'}
                                </span>
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {srv.description || 'غرفة مشفرة عامة مفتوحة للجميع'}
                              </p>
                            </div>
                          </div>
                          {alreadyJoined ? (
                            <button
                              type="button"
                              onClick={() => {
                                onServerReady(srv.id);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
                            >
                              <DoorOpen className="w-3.5 h-3.5" />
                              <span>دخول</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleJoinPublic(srv)}
                              disabled={joiningId === srv.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>{joiningId === srv.id ? 'جاري الدخول...' : 'انضمام ودخول'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
