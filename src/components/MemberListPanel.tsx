import { Crown, X } from 'lucide-react';
import { Avatar } from './Avatar';
import { NameplateWrapper } from './NameplateWrapper';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import {
  getEffectivePresenceStatus,
  getPresenceDisplayMeta,
  isUserTrulyOnline,
} from '../lib/presence';
import type { PublicProfile, ServerMember } from '../types/chat';

interface MemberListPanelProps {
  members: ServerMember[];
  profilesByUid: Record<string, PublicProfile>;
  presenceNowMs?: number;
  onSelectMember: (profile: PublicProfile) => void;
  onClose?: () => void;
}

export function MemberListPanel({
  members,
  profilesByUid,
  presenceNowMs = Date.now(),
  onSelectMember,
  onClose,
}: MemberListPanelProps) {
  const onlineMembers = members.filter((m) =>
    isUserTrulyOnline(profilesByUid[m.uid], presenceNowMs)
  );
  const offlineMembers = members.filter(
    (m) => !isUserTrulyOnline(profilesByUid[m.uid], presenceNowMs)
  );

  const renderMember = (m: ServerMember) => {
    const profile = profilesByUid[m.uid];
    if (!profile) {
      return (
        <div key={m.uid} className="px-2 py-2 flex items-center gap-2.5 opacity-60">
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800" />
          <span className="text-xs text-slate-500">Loading...</span>
        </div>
      );
    }

    const effective = getEffectivePresenceStatus(profile, presenceNowMs);
    const meta = getPresenceDisplayMeta(effective);

    return (
      <NameplateWrapper
        key={m.uid}
        nameplateId={profile.profileNameplate}
        className={`rounded-xl ${meta.isOnline ? '' : 'opacity-70'}`}
      >
        <button
          type="button"
          onClick={() => onSelectMember(profile)}
          className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
        >
          <Avatar
            displayName={profile.displayName}
            color={profile.avatarColor}
            avatarUrl={profile.avatarDataUrl}
            decorationId={profile.profileDecoration}
            frameId={profile.profileFrame}
            size="sm"
            status={effective}
            showStatus
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1">
              <StyledName name={profile.displayName} fontId={profile.profileFont} className="truncate" />
              <ServerTagBadge tag={profile.equippedServerTag} compact />
              <VipBadge profile={profile} />
              {m.role === 'owner' && (
                <span title="Server Owner" className="inline-flex shrink-0">
                  <Crown
                    aria-label="Server Owner"
                    className="w-3 h-3 text-slate-500 dark:text-slate-400"
                  />
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {profile.customStatus || (meta.isOnline ? meta.label : `@${profile.handle} · ${meta.label}`)}
            </p>
          </div>
        </button>
      </NameplateWrapper>
    );
  };

  return (
    <aside className="flex w-72 sm:w-64 max-w-[85vw] shrink-0 h-full flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl lg:shadow-none">
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 tabular-nums">
          الأعضاء · {members.length}
        </h3>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 tabular-nums">
            {onlineMembers.length} متصل
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق قائمة الأعضاء"
              className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {onlineMembers.length > 0 && (
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              متصل الآن — {onlineMembers.length}
            </p>
            <div className="space-y-1">{onlineMembers.map(renderMember)}</div>
          </div>
        )}

        {offlineMembers.length > 0 && (
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              غير متصل — {offlineMembers.length}
            </p>
            <div className="space-y-1">{offlineMembers.map(renderMember)}</div>
          </div>
        )}
      </div>
    </aside>
  );
}
