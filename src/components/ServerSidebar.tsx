import { useEffect, useState } from 'react';
import {
  Check,
  Globe,
  Hash,
  Link2,
  Lock,
  LogOut,
  Plus,
  Rocket,
  Settings,
  Tag,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildServerInviteUrl,
  createServerChannel,
  updateServerSettings,
} from '../lib/firestoreService';
import type { ActiveCallSession } from '../lib/webrtc';
import type { EffectivePresenceStatus, PublicProfile, Server, ServerChannel } from '../types/chat';
import { getServerBoostLevel } from './ServerBoostModal';
import { ServerTagBadge } from './ServerTagBadge';
import { UserBar } from './UserBar';

interface ServerSidebarProps {
  server: Server;
  channels: ServerChannel[];
  selectedChannelId: string | null;
  myProfile: PublicProfile;
  myPresenceStatus?: EffectivePresenceStatus;
  activeCall: ActiveCallSession | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  onSelectChannel: (channel: ServerChannel) => void;
  onLeaveServer: () => Promise<void>;
  onOpenSettings: () => void;
  onOpenVip: () => void;
  onOpenShop: () => void;
  onOpenMyProfile: () => void;
  onOpenBoostModal: (initialTab: 'boost' | 'tag') => void;
  onSignOut: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onLeaveCall: () => void;
}

export function ServerSidebar({
  server,
  channels,
  selectedChannelId,
  myProfile,
  myPresenceStatus,
  activeCall,
  audioEnabled,
  videoEnabled,
  screenSharing,
  onSelectChannel,
  onLeaveServer,
  onOpenSettings,
  onOpenVip,
  onOpenShop,
  onOpenMyProfile,
  onOpenBoostModal,
  onSignOut,
  onToggleAudio,
  onToggleVideo,
  onToggleScreen,
  onLeaveCall,
}: ServerSidebarProps) {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [creatingChannel, setCreatingChannel] = useState<'text' | 'voice' | null>(null);
  const [newChannelName, setNewChannelName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [roomSettingsOpen, setRoomSettingsOpen] = useState(false);
  const [draftName, setDraftName] = useState(server.name);
  const [draftDesc, setDraftDesc] = useState(server.description || '');
  const [draftPublic, setDraftPublic] = useState(Boolean(server.isPublic));
  const [savingRoomSettings, setSavingRoomSettings] = useState(false);
  const [roomSettingsMsg, setRoomSettingsMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftName(server.name);
    setDraftDesc(server.description || '');
    setDraftPublic(Boolean(server.isPublic));
    setRoomSettingsMsg(null);
  }, [server.id, server.name, server.description, server.isPublic]);

  const isOwner = server.ownerId === myProfile.uid;
  const textChannels = channels.filter((c) => c.type === 'text');
  const voiceChannels = channels.filter((c) => c.type === 'voice');
  const boostCount = server.boostCount ?? 0;
  const freeBoosts = myProfile.freeBoosts ?? 0;
  const { level: boostLevel } = getServerBoostLevel(boostCount);

  const handleCopyInvite = async () => {
    await navigator.clipboard.writeText(buildServerInviteUrl(server.inviteCode));
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingChannel || !newChannelName.trim()) return;
    setSubmitting(true);
    try {
      const ch = await createServerChannel(
        server.id,
        myProfile.uid,
        newChannelName,
        creatingChannel === 'voice'
          ? 'Voice, video calls & live screen streams'
          : 'Encrypted channel',
        creatingChannel
      );
      setCreatingChannel(null);
      setNewChannelName('');
      onSelectChannel(ch);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="w-full md:w-64 lg:w-72 shrink-0 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {/* Server Header */}
      <div
        className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5"
        style={{
          background:
            'linear-gradient(180deg, rgba(148,163,184,0.06) 0%, transparent 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                {server.name}
              </h2>
              {server.serverTag && <ServerTagBadge tag={server.serverTag} compact />}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                  server.isPublic
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {server.isPublic ? (
                  <>
                    <Globe className="w-2.5 h-2.5" />
                    <span>عامة</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-2.5 h-2.5" />
                    <span>خاصة</span>
                  </>
                )}
              </span>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                ?invite={server.inviteCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setRoomSettingsMsg(null);
                  setRoomSettingsOpen(true);
                }}
                title="إعدادات الغرفة (تفعيل عامة / خاصة)"
                aria-label="Room settings"
                className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              title="Copy shareable server invite link"
              aria-label="Copy shareable server invite link"
              className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {copiedInvite ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
            </button>
            {!isOwner && (
              <button
                type="button"
                onClick={() => void onLeaveServer()}
                title="Leave server"
                aria-label="Leave server"
                className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Server Boost & Server Tag Quick Actions */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenBoostModal('boost')}
            className="px-2.5 py-2 rounded-xl border border-fuchsia-200 dark:border-fuchsia-900/60 bg-fuchsia-50/80 dark:bg-fuchsia-950/30 text-[11px] font-semibold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900/40 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Rocket className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {boostLevel > 0 ? `Lv${boostLevel} (${boostCount})` : `Boost (${boostCount})`}
              {freeBoosts > 0 ? ` · ${freeBoosts} Free` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBoostModal('tag')}
            className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {server.serverTag
                ? myProfile.equippedServerTag?.serverId === server.id
                  ? `Tag [${server.serverTag.label}]`
                  : `Wear [${server.serverTag.label}]`
                : isOwner
                ? 'Set Tag'
                : 'Server Tag'}
            </span>
          </button>
        </div>
      </div>

      {/* Channels List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Text Channels */}
        <div className="space-y-1">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Text Channels
            </span>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setCreatingChannel('text');
                  setNewChannelName('');
                }}
                title="Create text channel"
                aria-label="Create text channel"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {textChannels.map((ch) => {
            const active = selectedChannelId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`w-full px-3 py-2 rounded-xl flex items-center gap-2 text-sm transition-colors ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <Hash
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{ch.name}</span>
              </button>
            );
          })}
        </div>

        {/* Voice & Stream Rooms */}
        <div className="space-y-1">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Voice &amp; Stream Rooms
            </span>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setCreatingChannel('voice');
                  setNewChannelName('');
                }}
                title="Create voice/stream room"
                aria-label="Create voice and stream room"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {voiceChannels.map((ch) => {
            const roomId = `srv_${server.id}_${ch.id}`;
            const active = selectedChannelId === ch.id || activeCall?.roomId === roomId;
            const connectedHere = activeCall?.roomId === roomId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-200/70 dark:border-emerald-900/50'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Volume2
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{ch.name}</span>
                </span>
                {connectedHere && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-600 text-white shrink-0">
                    LIVE
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Inline New Channel Form */}
        {creatingChannel && (
          <form
            onSubmit={handleCreateChannel}
            className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                New {creatingChannel === 'text' ? 'text' : 'voice/stream'} channel
              </span>
              <button
                type="button"
                onClick={() => setCreatingChannel(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder={creatingChannel === 'text' ? 'announcements' : 'Watch Party'}
              maxLength={40}
              required
              autoFocus
              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={submitting || !newChannelName.trim()}
              className="w-full py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-emerald-600"
            >
              {submitting ? 'Creating...' : 'Create channel'}
            </button>
          </form>
        )}
      </div>

      {/* User Bar */}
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

      {/* Room / Server Visibility & Settings Modal */}
      {roomSettingsOpen && isOwner && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRoomSettingsOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            role="dialog"
            aria-label="إعدادات الغرفة"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  إعدادات الغرفة والخصوصية
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRoomSettingsOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingRoomSettings(true);
                setRoomSettingsMsg(null);
                try {
                  await updateServerSettings(server.id, {
                    name: draftName,
                    description: draftDesc,
                    isPublic: draftPublic,
                  });
                  setRoomSettingsMsg('تم حفظ إعدادات الغرفة بنجاح.');
                  window.setTimeout(() => setRoomSettingsOpen(false), 700);
                } catch (err) {
                  setRoomSettingsMsg(
                    err instanceof Error ? err.message : 'تعذر حفظ إعدادات الغرفة.'
                  );
                } finally {
                  setSavingRoomSettings(false);
                }
              }}
              className="p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  اسم الغرفة / السيرفر
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={48}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  وصف الغرفة
                </label>
                <input
                  type="text"
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  maxLength={200}
                  placeholder="وصف قصير يظهر في تصفح الغرف..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPublic}
                  onChange={(e) => setDraftPublic(e.target.checked)}
                  className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <strong className="block text-sm text-slate-900 dark:text-white font-bold">
                    تفعيل الغرفة كغرفة عامة (Public)
                  </strong>
                  عند التفعيل، تظهر غرفتك في قائمة «تصفح الغرف» ليتمكن أي شخص على الموقع من رؤيتها والدخول إليها مباشرة.
                </span>
              </label>

              {roomSettingsMsg && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {roomSettingsMsg}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRoomSettingsOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  disabled={savingRoomSettings}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
                >
                  {savingRoomSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
