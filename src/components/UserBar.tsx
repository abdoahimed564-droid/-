import { useRef, useState } from 'react';
import {
  Camera,
  Coins,
  Crown,
  LogOut,
  Mic,
  MicOff,
  MonitorUp,
  Palette,
  PhoneOff,
  Rocket,
  Settings,
  Video,
  VideoOff,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { NameplateWrapper } from './NameplateWrapper';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import { updateProfileSettings } from '../lib/firestoreService';
import { compressImageFileToDataUrl } from '../lib/media';
import type { ActiveCallSession } from '../lib/webrtc';
import {
  STATUS_OPTIONS,
  type EffectivePresenceStatus,
  type PublicProfile,
  type UserPresenceStatus,
} from '../types/chat';

interface UserBarProps {
  profile: PublicProfile;
  effectiveStatus?: EffectivePresenceStatus;
  onOpenSettings: () => void;
  onOpenVip: () => void;
  onOpenShop: () => void;
  onOpenMyProfile?: () => void;
  onSignOut: () => void;
  activeCall: ActiveCallSession | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onLeaveCall: () => void;
}

export function UserBar({
  profile,
  effectiveStatus,
  onOpenSettings,
  onOpenVip,
  onOpenShop,
  onOpenMyProfile,
  onSignOut,
  activeCall,
  audioEnabled,
  videoEnabled,
  screenSharing,
  onToggleAudio,
  onToggleVideo,
  onToggleScreen,
  onLeaveCall,
}: UserBarProps) {
  const [popoutOpen, setPopoutOpen] = useState(false);
  const [customStatusDraft, setCustomStatusDraft] = useState(profile.customStatus || '');
  const [bioDraft, setBioDraft] = useState(profile.bio || '');
  const [savingQuick, setSavingQuick] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const currentStatus: UserPresenceStatus = profile.status || 'online';
  const avatarDotStatus: EffectivePresenceStatus =
    effectiveStatus ?? (currentStatus === 'invisible' ? 'offline' : currentStatus);

  const handleStatusSelect = async (status: UserPresenceStatus) => {
    await updateProfileSettings(profile.uid, { status });
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSavingQuick(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, {
        maxDimension: 192,
        quality: 0.82,
        maxDataUrlLength: 92000,
      });
      await updateProfileSettings(profile.uid, { avatarDataUrl: dataUrl });
    } finally {
      setSavingQuick(false);
    }
  };

  const handleSaveQuickBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuick(true);
    try {
      await updateProfileSettings(profile.uid, {
        customStatus: customStatusDraft,
        bio: bioDraft,
      });
      setPopoutOpen(false);
    } finally {
      setSavingQuick(false);
    }
  };

  return (
    <div className="relative border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90">
      {/* Live Call / Stream Mini-Dock */}
      {activeCall && (
        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/60 dark:bg-emerald-950/25 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                Voice &amp; Stream Connected
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {activeCall.label}
              </p>
            </div>
            <button
              type="button"
              onClick={onLeaveCall}
              title="Disconnect call"
              aria-label="Disconnect call"
              className="p-1.5 rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors shrink-0"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onToggleAudio}
              className={`py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                audioEnabled
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {audioEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{audioEnabled ? 'Mic' : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleVideo}
              className={`py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                videoEnabled
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {videoEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
              <span>Cam</span>
            </button>
            <button
              type="button"
              onClick={onToggleScreen}
              className={`py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                screenSharing
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <MonitorUp className="w-3.5 h-3.5" />
              <span>Stream</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Profile / Status / Exit Popover */}
      {popoutOpen && (
        <div
          className="absolute bottom-full left-2 right-2 mb-2 z-40 max-h-[75vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3.5 sm:p-4 space-y-4"
          role="dialog"
          aria-label="Quick profile and status"
        >
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleAvatarSelected(e)}
          />
          <NameplateWrapper
            nameplateId={profile.profileNameplate}
            className="rounded-xl p-2 border border-slate-100 dark:border-slate-800/80"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar
                  displayName={profile.displayName}
                  color={profile.avatarColor}
                  avatarUrl={profile.avatarDataUrl}
                  decorationId={profile.profileDecoration}
                  frameId={profile.profileFrame}
                  status={avatarDotStatus}
                  showStatus
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Change profile photo"
                  aria-label="Change profile photo"
                  className="absolute -top-1 -right-1 z-30 w-5 h-5 rounded-full bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center shadow"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5 flex-wrap">
                  <StyledName name={profile.displayName} fontId={profile.profileFont} className="truncate" />
                  <ServerTagBadge tag={profile.equippedServerTag} compact />
                  <VipBadge profile={profile} showLabel />
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate flex items-center gap-2">
                  <span>@{profile.handle}</span>
                  <span>·</span>
                  <span>{profile.coins ?? 0} coins</span>
                  {(profile.freeBoosts ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-fuchsia-600 dark:text-fuchsia-400 font-semibold">
                      <Rocket className="w-3 h-3" />
                      <span>{profile.freeBoosts}</span>
                    </span>
                  )}
                </p>
              </div>
            </div>
          </NameplateWrapper>

          <div className="grid grid-cols-2 gap-1.5">
            {onOpenMyProfile && (
              <button
                type="button"
                onClick={() => {
                  setPopoutOpen(false);
                  onOpenMyProfile();
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                View profile card
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPopoutOpen(false);
                onOpenShop();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Style Shop</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Presence Status
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void handleStatusSelect(opt.value)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors ${
                    currentStatus === opt.value
                      ? 'bg-slate-900 text-white dark:bg-emerald-600'
                      : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${opt.dotClass} shrink-0`} />
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveQuickBio} className="space-y-2.5">
            <div>
              <label
                htmlFor="quick-custom-status"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Custom status
              </label>
              <input
                id="quick-custom-status"
                type="text"
                value={customStatusDraft}
                onChange={(e) => setCustomStatusDraft(e.target.value)}
                placeholder="What are you up to?"
                maxLength={80}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="quick-bio"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Bio
              </label>
              <textarea
                id="quick-bio"
                rows={2}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                placeholder="Short bio visible on your profile"
                maxLength={240}
                className="w-full resize-none px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPopoutOpen(false)}
                className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={savingQuick}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {savingQuick ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPopoutOpen(false);
                  onOpenSettings();
                }}
                className="text-xs font-medium text-slate-700 dark:text-slate-300 hover:underline"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopoutOpen(false);
                  onOpenVip();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
              >
                <Crown className="w-3 h-3" />
                <span>{profile.isVip ? 'VIP Perks' : 'Get VIP'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit profile</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact User Bar */}
      <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 gap-y-1.5">
        <button
          type="button"
          onClick={() => {
            setCustomStatusDraft(profile.customStatus || '');
            setBioDraft(profile.bio || '');
            setPopoutOpen((v) => !v);
          }}
          className="flex items-center gap-2.5 min-w-0 flex-1 basis-[150px] text-left rounded-lg p-1 -m-1 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors"
          title="Set status, edit bio, or exit profile"
        >
          <Avatar
            displayName={profile.displayName}
            color={profile.avatarColor}
            avatarUrl={profile.avatarDataUrl}
            decorationId={profile.profileDecoration}
            frameId={profile.profileFrame}
            size="sm"
            status={avatarDotStatus}
            showStatus
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1">
              <StyledName name={profile.displayName} fontId={profile.profileFont} className="truncate" />
              <ServerTagBadge tag={profile.equippedServerTag} compact />
              <VipBadge profile={profile} />
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {profile.customStatus || `@${profile.handle}`}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenShop}
            title={`Style Shop (${profile.coins ?? 0} coins)`}
            aria-label="Open profile style shop"
            className="h-9 px-2 rounded-lg flex items-center gap-1 text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins ?? 0}</span>
          </button>
          <button
            type="button"
            onClick={onOpenVip}
            title={profile.isVip ? 'Haven VIP Perks' : 'Upgrade to Haven VIP'}
            aria-label={profile.isVip ? 'Haven VIP Perks' : 'Upgrade to Haven VIP'}
            style={profile.isVip ? { color: profile.vipAccentColor || '#D97706' } : undefined}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
          >
            <Crown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Profile & Privacy Settings"
            aria-label="Profile and Privacy Settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Exit profile (Sign out)"
            aria-label="Exit profile"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
