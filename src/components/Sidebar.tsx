import { useMemo, useState } from 'react';
import {
  EyeOff,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { UserBar } from './UserBar';
import { VipBadge } from './VipBadge';
import type { ActiveCallSession } from '../lib/webrtc';
import { createDoubleTapDetector } from '../lib/passwordLock';
import { getEffectivePresenceStatus, isUserTrulyOnline } from '../lib/presence';
import type { Conversation, EffectivePresenceStatus, PublicProfile } from '../types/chat';

export interface SidebarConversationItem {
  conversation: Conversation;
  partner: PublicProfile | null;
  isSelf: boolean;
  decryptedPreview: string | null;
  isVerified: boolean;
}

interface SidebarProps {
  myProfile: PublicProfile;
  myPresenceStatus?: EffectivePresenceStatus;
  presenceNowMs?: number;
  onlineUsers?: PublicProfile[];
  items: SidebarConversationItem[];
  selectedConversationId: string | null;
  hidePreviews: boolean;
  loading: boolean;
  sidebarTitle?: string;
  activeCall: ActiveCallSession | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  onSelectConversation: (conversationId: string) => void;
  onQuickMessageUser?: (partner: PublicProfile) => void;
  onOpenNewChat: () => void;
  onOpenSettings: () => void;
  onOpenVip: () => void;
  onOpenShop: () => void;
  onOpenMyProfile: () => void;
  onHavenDoubleTap?: () => void;
  onLockScreen: () => void;
  onStartSelfChat: () => void;
  onSignOut: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onLeaveCall: () => void;
}

function formatRelativeTime(ms: number): string {
  if (!ms) return '';
  const now = new Date();
  const date = new Date(ms);
  const sameDay =
    now.getFullYear() === date.getFullYear() &&
    now.getMonth() === date.getMonth() &&
    now.getDate() === date.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function Sidebar({
  myProfile,
  myPresenceStatus,
  presenceNowMs = Date.now(),
  onlineUsers = [],
  items,
  selectedConversationId,
  hidePreviews,
  loading,
  sidebarTitle,
  activeCall,
  audioEnabled,
  videoEnabled,
  screenSharing,
  onSelectConversation,
  onQuickMessageUser,
  onOpenNewChat,
  onOpenSettings,
  onOpenVip,
  onOpenShop,
  onOpenMyProfile,
  onHavenDoubleTap,
  onLockScreen,
  onStartSelfChat,
  onSignOut,
  onToggleAudio,
  onToggleVideo,
  onToggleScreen,
  onLeaveCall,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const handleHavenWordTap = useMemo(
    () =>
      createDoubleTapDetector(() => {
        onHavenDoubleTap?.();
      }),
    [onHavenDoubleTap]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const name = item.isSelf
        ? 'note to self'
        : (item.partner?.displayName || '').toLowerCase();
      const handle = (item.partner?.handle || '').toLowerCase();
      return name.includes(q) || handle.includes(q);
    });
  }, [items, searchQuery]);

  const hasSelfThread = items.some((i) => i.isSelf);

  return (
    <aside className="w-full md:w-64 lg:w-72 shrink-0 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {/* Sidebar Header */}
      <div
        className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,185,129,0.05) 0%, transparent 100%)',
        }}
      >
        <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          <button
            type="button"
            onClick={handleHavenWordTap}
            className="inline cursor-default select-none font-inherit focus:outline-none"
          >
            {sidebarTitle?.trim() || 'Haven'}
          </button>{' '}
          · Direct Messages
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenNewChat}
            title="New encrypted chat"
            aria-label="New encrypted chat"
            className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onLockScreen}
            title="Privacy screen lock (Ctrl/Cmd + L)"
            aria-label="Lock screen"
            className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <EyeOff className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-3.5 py-3 border-b border-slate-100 dark:border-slate-800/80 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter DMs or @handles"
            aria-label="Filter direct messages or handles"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
          />
        </div>

        {/* Live Online Users Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>المتصلون الآن</span>
            </span>
            <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {onlineUsers.filter((u) => isUserTrulyOnline(u, presenceNowMs)).length}
            </span>
          </div>
          {onlineUsers.filter((u) => u.uid !== myProfile.uid && isUserTrulyOnline(u, presenceNowMs)).length > 0 ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {onlineUsers
                .filter((u) => u.uid !== myProfile.uid && isUserTrulyOnline(u, presenceNowMs))
                .slice(0, 12)
                .map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => onQuickMessageUser?.(u)}
                    title={`${u.displayName} (@${u.handle}) — متصل الآن`}
                    className="flex flex-col items-center gap-1 shrink-0 group"
                  >
                    <Avatar
                      displayName={u.displayName}
                      color={u.avatarColor}
                      avatarUrl={u.avatarDataUrl}
                      decorationId={u.profileDecoration}
                      frameId={u.profileFrame}
                      size="sm"
                      status={getEffectivePresenceStatus(u, presenceNowMs)}
                      showStatus
                    />
                    <span className="text-[10px] text-slate-600 dark:text-slate-300 max-w-[44px] truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                      {u.displayName.split(' ')[0]}
                    </span>
                  </button>
                ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              لا يوجد مستخدمون آخرون متصلون الآن
            </p>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {loading ? (
          <div className="p-3 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex items-center gap-3 py-1.5">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-28 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {searchQuery ? 'No matching threads' : 'No encrypted threads yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {searchQuery
                ? 'Try another name or start a new chat by @handle.'
                : 'Find someone by @handle or open your personal encrypted vault.'}
            </p>
            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={onOpenNewChat}
                className="w-full py-2 px-3 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
              >
                Find people by @handle
              </button>
              {!hasSelfThread && (
                <button
                  type="button"
                  onClick={onStartSelfChat}
                  className="w-full py-2 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Open Note to Self
                </button>
              )}
            </div>
          </div>
        ) : (
          filteredItems.map((item) => {
            const { conversation, partner, isSelf, decryptedPreview, isVerified } = item;
            const active = selectedConversationId === conversation.id;
            const title = isSelf ? 'Note to Self' : partner?.displayName || 'Encrypted Contact';
            const handleText = isSelf
              ? 'Encrypted vault'
              : partner?.customStatus || `@${partner?.handle || 'unknown'}`;
            const timestampMs = conversation.lastMessageAt?.toMillis?.() ?? 0;

            let previewText = 'No messages yet';
            if (conversation.lastMessage) {
              if (hidePreviews) {
                previewText = 'Encrypted message';
              } else if (decryptedPreview !== null) {
                previewText = decryptedPreview;
              } else {
                previewText = 'Encrypted with another key';
              }
            }

            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelectConversation(conversation.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-3 transition-colors ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800/90 shadow-xs'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/45'
                }`}
              >
                <Avatar
                  displayName={title}
                  color={partner?.avatarColor || '#334155'}
                  avatarUrl={partner?.avatarDataUrl}
                  decorationId={!isSelf ? partner?.profileDecoration : undefined}
                  frameId={!isSelf ? partner?.profileFrame : undefined}
                  isSelf={isSelf}
                  status={
                    isSelf
                      ? myPresenceStatus || 'online'
                      : getEffectivePresenceStatus(partner, presenceNowMs)
                  }
                  showStatus={!isSelf}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      <StyledName
                        name={title}
                        fontId={!isSelf ? partner?.profileFont : undefined}
                        className="truncate"
                      />
                      {!isSelf && <ServerTagBadge tag={partner?.equippedServerTag} compact />}
                      {!isSelf && <VipBadge profile={partner} />}
                      {isVerified && (
                        <ShieldCheck
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-label="Verified safety number"
                        />
                      )}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums shrink-0">
                      {formatRelativeTime(timestampMs)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {previewText}
                    </p>
                    {conversation.disappearingSeconds > 0 && (
                      <Timer
                        className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0"
                        aria-label="Disappearing messages active"
                      />
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {handleText}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Bottom Discord-Style User Bar */}
      <UserBar
        profile={myProfile}
        effectiveStatus={myPresenceStatus}
        onOpenSettings={onOpenSettings}
        onOpenVip={onOpenVip}
        onOpenShop={onOpenShop}
        onOpenMyProfile={onOpenMyProfile}
        onSignOut={onSignOut}
        activeCall={activeCall}
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        screenSharing={screenSharing}
        onToggleAudio={onToggleAudio}
        onToggleVideo={onToggleVideo}
        onToggleScreen={onToggleScreen}
        onLeaveCall={onLeaveCall}
      />
    </aside>
  );
}
