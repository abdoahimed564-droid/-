import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Code2,
  Coins,
  Crown,
  ExternalLink,
  KeyRound,
  Link2,
  Lock,
  Maximize2,
  Minimize2,
  Rocket,
  Search,
  Server as ServerIcon,
  Shield,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import { SiteCodeStudio } from './admin/SiteCodeStudio';
import {
  adminDeleteServer,
  adminGrantCoinsAndBoosts,
  adminSetUserVipStatus,
  buildServerInviteUrl,
  joinServerWithServerDoc,
  lockAdminSession,
  saveSiteConfig,
  subscribeAllServersAdmin,
  subscribeAllUsersAdmin,
  unlockAdminSession,
} from '../lib/firestoreService';
import type { LocalIdentity, PublicProfile, Server, SiteConfig, VipTier } from '../types/chat';
import { getEffectivePresenceStatus, getPresenceDisplayMeta } from '../lib/presence';
import { parseJsonResponse } from '../lib/api';
import {
  parseSiteBuilderData,
  serializeSiteBuilderData,
  type SiteBuilderData,
} from '../lib/siteBuilderTypes';

export interface AdminRequestedTarget {
  tab?: 'users' | 'servers' | 'code';
  studioMode?: 'code' | 'unified' | 'builder' | 'diff' | 'split';
  studioRightTab?: 'visual' | 'preview' | 'snippets' | 'backups';
  nonce: number;
}

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  identity: LocalIdentity;
  joinedServerIds: Set<string>;
  siteConfig: SiteConfig | null;
  onOpenServer: (serverId: string) => void;
  requestedTarget?: AdminRequestedTarget | null;
}

const PASSCODE_PBKDF2_SALT_HEX = '70f767f2e657ce573d8ef868592cc8e9';
const PASSCODE_PBKDF2_HASH_HEX =
  '7309fd6429fd32f2300ee13a62eee78ff05d894caf2c0722917786e0fe544e62';

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyLocalPermissionsPasscode(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  const saltBytes = hexToBytes(PASSCODE_PBKDF2_SALT_HEX);
  const expectedBytes = hexToBytes(PASSCODE_PBKDF2_HASH_HEX);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(candidate),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 150000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const derivedBytes = new Uint8Array(derivedBits);
  if (derivedBytes.length !== expectedBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < derivedBytes.length; i++) {
    diff |= derivedBytes[i] ^ expectedBytes[i];
  }
  return diff === 0;
}

let inMemoryAdminUnlocked = false;
let inMemoryAdminToken: string | null = null;
let inMemoryVerifiedPasscode: string | null = null;

export function clearAdminSessionToken() {
  inMemoryAdminUnlocked = false;
  inMemoryAdminToken = null;
  inMemoryVerifiedPasscode = null;
}

export function AdminPanelModal({
  open,
  onClose,
  user,
  identity,
  joinedServerIds,
  siteConfig,
  onOpenServer,
  requestedTarget,
}: AdminPanelModalProps) {
  const [unlocked, setUnlocked] = useState(inMemoryAdminUnlocked);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [codeEditorError, setCodeEditorError] = useState<string | null>(null);

  const [tab, setTab] = useState<'users' | 'servers' | 'code'>(requestedTarget?.tab || 'users');

  useEffect(() => {
    if (open && requestedTarget?.tab) {
      setTab(requestedTarget.tab);
    }
  }, [open, requestedTarget]);
  const [users, setUsers] = useState<PublicProfile[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedServerId, setCopiedServerId] = useState<string | null>(null);

  // Live Site Config state
  const [siteNameDraft, setSiteNameDraft] = useState(siteConfig?.siteName || 'Haven');
  const [announcementDraft, setAnnouncementDraft] = useState(siteConfig?.announcement || '');
  const [customCssDraft, setCustomCssDraft] = useState(siteConfig?.customCss || '');
  const [builderData, setBuilderData] = useState<SiteBuilderData>(() =>
    parseSiteBuilderData(siteConfig?.builderJson)
  );
  const [savingSiteConfig, setSavingSiteConfig] = useState(false);

  // Fullscreen state for the Site & Code Studio
  const [codeFullscreen, setCodeFullscreen] = useState(true);

  useEffect(() => {
    setSiteNameDraft(siteConfig?.siteName || 'Haven');
    setAnnouncementDraft(siteConfig?.announcement || '');
    setCustomCssDraft(siteConfig?.customCss || '');
    setBuilderData(parseSiteBuilderData(siteConfig?.builderJson));
  }, [siteConfig]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFeedback(null);
    setCodeEditorError(null);
    setPasscodeInput('');
    setUnlocked(inMemoryAdminUnlocked);
  }, [open]);

  // Escape key closes admin console when not actively editing code
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (!unlocked || tab !== 'code')) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, unlocked, tab]);

  // Subscribe to all users & servers while unlocked
  useEffect(() => {
    if (!open || !unlocked) {
      setUsers([]);
      setServers([]);
      return;
    }
    const unsubUsers = subscribeAllUsersAdmin(setUsers);
    const unsubServers = subscribeAllServersAdmin(setServers);
    return () => {
      unsubUsers();
      unsubServers();
    };
  }, [open, unlocked]);

  // Helper to obtain backend file-editor token using verified passcode
  const ensureServerAdminToken = async (idToken: string): Promise<string | null> => {
    if (inMemoryAdminToken) return inMemoryAdminToken;
    if (!inMemoryVerifiedPasscode) return null;
    const res = await fetch('/api/admin/unlock', {
      method: 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Auth': idToken,
      },
      body: JSON.stringify({ passcode: inMemoryVerifiedPasscode }),
    });
    const data = await parseJsonResponse<{ unlocked?: boolean; adminToken?: string; message?: string }>(res);
    if (!res.ok || !data.unlocked || !data.adminToken) {
      throw new Error(data.message || 'Unable to unlock workspace file editor.');
    }
    inMemoryAdminToken = data.adminToken;
    return inMemoryAdminToken;
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [users, search]);

  const filteredServers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return servers;
    return servers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.inviteCode.toLowerCase().includes(q)
    );
  }, [servers, search]);

  if (!open) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) {
      setError('Enter the permissions passcode.');
      return;
    }
    setError(null);
    setFeedback(null);
    setUnlocking(true);
    try {
      const valid = await verifyLocalPermissionsPasscode(passcodeInput);
      if (!valid) {
        throw new Error('Incorrect permissions passcode.');
      }
      await unlockAdminSession(user.uid, passcodeInput);
      inMemoryAdminUnlocked = true;
      inMemoryVerifiedPasscode = passcodeInput;
      setPasscodeInput('');
      setUnlocked(true);

      // Best-effort sync of backend source-editor session token (never blocks Firestore admin tools)
      void user
        .getIdToken()
        .then((idToken) => ensureServerAdminToken(idToken))
        .catch(() => {});
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Failed to unlock admin console.';
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed.error) msg = parsed.error;
      } catch {
        // Plain error
      }
      setError(msg);
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = () => {
    clearAdminSessionToken();
    setUnlocked(false);
    setPasscodeInput('');
    setError(null);
    setFeedback(null);
    setCodeEditorError(null);
    void lockAdminSession(user.uid).catch(() => {});
  };

  const handleSetVip = async (target: PublicProfile, isVip: boolean, tier: VipTier) => {
    setError(null);
    setFeedback(null);
    setBusyId(target.uid);
    try {
      const nextBoosts = await adminSetUserVipStatus(
        target.uid,
        isVip,
        tier,
        target.vipAccentColor || '#D97706'
      );
      setFeedback(
        isVip
          ? `Granted ${tier === 'lifetime' ? 'Lifetime' : 'Monthly'} VIP + 3 Free Server Boosts to @${target.handle} (${nextBoosts ?? 3} boosts total).`
          : `Removed VIP from @${target.handle}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update VIP status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGrantResources = async (target: PublicProfile) => {
    setError(null);
    setFeedback(null);
    setBusyId(target.uid);
    try {
      const res = await adminGrantCoinsAndBoosts(target.uid, 1000, 3);
      setFeedback(
        `Granted +1,000 coins & +3 boosts to @${target.handle} (${res.coins} coins, ${res.freeBoosts} boosts).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grant coins & boosts.');
    } finally {
      setBusyId(null);
    }
  };

  const handleJoinAndOpenServer = async (srv: Server) => {
    setError(null);
    setBusyId(srv.id);
    try {
      if (!joinedServerIds.has(srv.id)) {
        await joinServerWithServerDoc(identity, srv);
      }
      onOpenServer(srv.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join server.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteServer = async (srv: Server) => {
    setError(null);
    setFeedback(null);
    setBusyId(srv.id);
    try {
      await adminDeleteServer(srv.id, srv.inviteCode);
      setFeedback(`Deleted server "${srv.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete server.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyInvite = async (srv: Server) => {
    await navigator.clipboard.writeText(buildServerInviteUrl(srv.inviteCode));
    setCopiedServerId(srv.id);
    window.setTimeout(() => setCopiedServerId(null), 1800);
  };

  const handleSaveSiteConfig = async () => {
    setError(null);
    setFeedback(null);
    setSavingSiteConfig(true);
    try {
      await saveSiteConfig(user.uid, {
        siteName: siteNameDraft,
        announcement: announcementDraft,
        customCss: customCssDraft,
        builderJson: serializeSiteBuilderData(builderData),
      });
      setFeedback('تم نشر العناوين والأزرار المخصصة والألوان والـ CSS على الموقع مباشرة للجميع.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save site config.');
    } finally {
      setSavingSiteConfig(false);
    }
  };

  const vipCount = users.filter((u) => u.isVip).length;
  const isCodeStudioExpanded = unlocked && tab === 'code' && codeFullscreen;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs ${
        isCodeStudioExpanded ? 'p-0' : 'p-2 sm:p-4'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCodeStudioExpanded) onClose();
      }}
    >
      <div
        className={`w-full ${
          !unlocked
            ? 'max-w-sm rounded-2xl max-h-[92vh] border'
            : tab === 'code'
              ? codeFullscreen
                ? 'w-screen h-screen max-w-none max-h-none rounded-none border-0'
                : 'max-w-7xl h-[94vh] rounded-2xl border'
              : 'max-w-3xl max-h-[92vh] rounded-2xl border'
        } bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col`}
        role="dialog"
        aria-label="Haven Owner Admin Console"
      >
        <div
          className={`${
            isCodeStudioExpanded ? 'px-3 sm:px-4 py-2.5' : 'px-4 sm:px-6 py-3 sm:py-4'
          } border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                Admin Console
              </h3>
              {!isCodeStudioExpanded && (
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[200px] sm:max-w-none">
                  {user.email || user.uid}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {unlocked && tab === 'code' && (
              <button
                type="button"
                onClick={() => setCodeFullscreen((v) => !v)}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {codeFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تصغير النافذة</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ملء الشاشة</span>
                  </>
                )}
              </button>
            )}
            {unlocked && (
              <button
                type="button"
                onClick={handleLock}
                title="Lock permissions console"
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={`${
            tab === 'code' && unlocked
              ? 'flex-1 min-h-0 flex flex-col p-2 sm:p-3 gap-2 sm:gap-2.5 overflow-hidden'
              : 'p-4 sm:p-6 overflow-y-auto space-y-5'
          }`}
        >
          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2 text-xs text-rose-800 dark:text-rose-200 shrink-0 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="p-0.5 hover:opacity-70">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {feedback && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200 shrink-0 flex items-center justify-between gap-2">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback(null)} className="p-0.5 hover:opacity-70">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {codeEditorError && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200 shrink-0 flex items-center justify-between gap-2">
              <span>{codeEditorError}</span>
              <button type="button" onClick={() => setCodeEditorError(null)} className="p-0.5 hover:opacity-70">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!unlocked ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="flex items-center gap-2.5 text-slate-800 dark:text-slate-100">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold">Permissions Password Required</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Enter your permissions passcode to manage users, VIP, servers &amp; code.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Passcode
                </label>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Enter permissions passcode"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={unlocking}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{unlocking ? 'Verifying...' : 'Unlock Permissions'}</span>
              </button>
            </form>
          ) : (
            <div className={tab === 'code' ? 'flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden' : 'space-y-5'}>
              {/* Summary Metrics (hidden in full-screen code studio to maximize editor space) */}
              {tab !== 'code' && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Members</p>
                    <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {users.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">VIP Accounts</p>
                    <p className="font-display text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      {vipCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Servers</p>
                    <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {servers.length}
                    </p>
                  </div>
                </div>
              )}

              {/* Tabs & Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setTab('users')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                      tab === 'users'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Users ({users.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('servers')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                      tab === 'servers'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ServerIcon className="w-3.5 h-3.5" />
                    <span>Servers ({servers.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('code')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                      tab === 'code'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Site &amp; Code</span>
                  </button>
                </div>

                {tab !== 'code' && (
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={tab === 'users' ? 'Filter users...' : 'Filter servers...'}
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}
              </div>

              {/* Tab Body */}
              {tab === 'users' ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredUsers.map((u) => {
                    const effectiveStatus = getEffectivePresenceStatus(u, Date.now());
                    const statusMeta = getPresenceDisplayMeta(effectiveStatus);
                    return (
                    <div
                      key={u.uid}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          displayName={u.displayName}
                          color={u.avatarColor}
                          avatarUrl={u.avatarDataUrl}
                          decorationId={u.profileDecoration}
                          frameId={u.profileFrame}
                          size="sm"
                          status={effectiveStatus}
                          showStatus
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                            <StyledName name={u.displayName} fontId={u.profileFont} className="truncate" />
                            <ServerTagBadge tag={u.equippedServerTag} compact />
                            <VipBadge profile={u} showLabel />
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-md border font-medium ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate flex items-center gap-2.5">
                            <span>@{u.handle}</span>
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <Coins className="w-3 h-3" />
                              <span>{u.coins ?? 0}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-fuchsia-600 dark:text-fuchsia-400">
                              <Rocket className="w-3 h-3" />
                              <span>{u.freeBoosts ?? 0} boosts</span>
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={() => void handleGrantResources(u)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 whitespace-nowrap"
                        >
                          <Coins className="w-3 h-3" />
                          <span>+1k Coins</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={() => void handleSetVip(u, true, 'lifetime')}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
                        >
                          <Crown className="w-3 h-3" />
                          <span>{u.isVip ? '+3 Boosts' : 'Grant VIP'}</span>
                        </button>
                        {u.isVip && (
                          <button
                            type="button"
                            disabled={busyId === u.uid}
                            onClick={() => void handleSetVip(u, false, 'none')}
                            className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30 whitespace-nowrap"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <p className="p-6 text-center text-xs text-slate-500">No matching users.</p>
                  )}
                </div>
              ) : tab === 'servers' ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredServers.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          style={{ backgroundColor: srv.iconColor }}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-display text-xs font-bold shrink-0"
                        >
                          {srv.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {srv.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            ?invite={srv.inviteCode} · {srv.isPublic ? 'Public' : 'Invite-only'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => void handleCopyInvite(srv)}
                          title="Copy invite URL"
                          className="min-w-[36px] min-h-[36px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center"
                        >
                          {copiedServerId === srv.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Link2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === srv.id}
                          onClick={() => void handleJoinAndOpenServer(srv)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === srv.id}
                          onClick={() => void handleDeleteServer(srv)}
                          title="Delete server"
                          aria-label={`Delete ${srv.name}`}
                          className="min-w-[36px] min-h-[36px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredServers.length === 0 && (
                    <p className="p-6 text-center text-xs text-slate-500">No matching servers.</p>
                  )}
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col">
                  <SiteCodeStudio
                    user={user}
                    siteConfig={siteConfig}
                    siteNameDraft={siteNameDraft}
                    setSiteNameDraft={setSiteNameDraft}
                    announcementDraft={announcementDraft}
                    setAnnouncementDraft={setAnnouncementDraft}
                    customCssDraft={customCssDraft}
                    setCustomCssDraft={setCustomCssDraft}
                    builderData={builderData}
                    onChangeBuilderData={setBuilderData}
                    savingSiteConfig={savingSiteConfig}
                    onPublishSiteConfig={handleSaveSiteConfig}
                    ensureServerAdminToken={ensureServerAdminToken}
                    clearServerAdminToken={() => {
                      inMemoryAdminToken = null;
                    }}
                    isFullscreen={codeFullscreen}
                    onToggleFullscreen={() => setCodeFullscreen((v) => !v)}
                    requestedView={
                      requestedTarget &&
                      (requestedTarget.studioMode || requestedTarget.studioRightTab)
                        ? {
                            centerMode: requestedTarget.studioMode,
                            rightTab: requestedTarget.studioRightTab,
                            nonce: requestedTarget.nonce,
                          }
                        : null
                    }
                    onNotify={(msg) => {
                      setError(null);
                      setCodeEditorError(null);
                      setFeedback(msg);
                    }}
                    onError={(msg) => {
                      setFeedback(null);
                      setCodeEditorError(msg);
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
