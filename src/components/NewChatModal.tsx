import { useState } from 'react';
import { Bookmark, Check, Copy, Search, UserPlus, X } from 'lucide-react';
import { Avatar } from './Avatar';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { lookupUserByHandle, sanitizeHandle } from '../lib/firestoreService';
import {
  getEffectivePresenceStatus,
  getPresenceDisplayMeta,
  isUserTrulyOnline,
} from '../lib/presence';
import type { PublicProfile } from '../types/chat';

interface NewChatModalProps {
  open: boolean;
  onClose: () => void;
  myProfile: PublicProfile;
  discoverableUsers: PublicProfile[];
  presenceNowMs?: number;
  onStartChat: (partner: PublicProfile) => Promise<void>;
}

export function NewChatModal({
  open,
  onClose,
  myProfile,
  discoverableUsers,
  presenceNowMs = Date.now(),
  onStartChat,
}: NewChatModalProps) {
  const [handleInput, setHandleInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupResult, setLookupResult] = useState<PublicProfile | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [startingUid, setStartingUid] = useState<string | null>(null);
  const [copiedHandle, setCopiedHandle] = useState(false);

  if (!open) return null;

  const otherDirectoryUsers = discoverableUsers
    .filter((u) => u.uid !== myProfile.uid)
    .sort((a, b) => {
      const aOn = isUserTrulyOnline(a, presenceNowMs) ? 1 : 0;
      const bOn = isUserTrulyOnline(b, presenceNowMs) ? 1 : 0;
      if (aOn !== bOn) return bOn - aOn;
      return a.displayName.localeCompare(b.displayName);
    });

  const handleExactLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    const clean = sanitizeHandle(handleInput);
    if (clean.length < 3) {
      setLookupError('Enter at least 3 characters of a @handle.');
      return;
    }

    setSearching(true);
    try {
      const found = await lookupUserByHandle(clean);
      if (!found) {
        setLookupError(`No user found for @${clean}.`);
      } else {
        setLookupResult(found);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to look up handle.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectUser = async (user: PublicProfile) => {
    setStartingUid(user.uid);
    try {
      await onStartChat(user);
      onClose();
    } finally {
      setStartingUid(null);
    }
  };

  const handleCopyMyHandle = async () => {
    await navigator.clipboard.writeText(`@${myProfile.handle}`);
    setCopiedHandle(true);
    window.setTimeout(() => setCopiedHandle(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[85vh]"
        role="dialog"
        aria-label="Start a new encrypted chat"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            New Encrypted Chat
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

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Share Your Handle */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">Your handle</p>
              <p className="text-sm font-mono font-medium text-slate-900 dark:text-white truncate">
                @{myProfile.handle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyMyHandle()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedHandle ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy handle</span>
                </>
              )}
            </button>
          </div>

          {/* Exact @handle lookup */}
          <form onSubmit={handleExactLookup} className="space-y-2">
            <label
              htmlFor="lookup-handle-input"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Find by exact @handle
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="lookup-handle-input"
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="Enter @handle (works even for unlisted profiles)"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {searching ? 'Looking up...' : 'Find'}
              </button>
            </div>
            {lookupError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{lookupError}</p>
            )}
          </form>

          {lookupResult && (
            <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  displayName={lookupResult.displayName}
                  color={lookupResult.avatarColor}
                  avatarUrl={lookupResult.avatarDataUrl}
                  decorationId={lookupResult.profileDecoration}
                  frameId={lookupResult.profileFrame}
                  isSelf={lookupResult.uid === myProfile.uid}
                  status={getEffectivePresenceStatus(lookupResult, presenceNowMs)}
                  showStatus={lookupResult.uid !== myProfile.uid}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                    <StyledName
                      name={
                        lookupResult.uid === myProfile.uid
                          ? 'Note to Self'
                          : lookupResult.displayName
                      }
                      fontId={lookupResult.uid === myProfile.uid ? undefined : lookupResult.profileFont}
                      className="truncate"
                    />
                    {lookupResult.uid !== myProfile.uid && (
                      <ServerTagBadge tag={lookupResult.equippedServerTag} compact />
                    )}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                    @{lookupResult.handle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSelectUser(lookupResult)}
                disabled={startingUid === lookupResult.uid}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
              >
                {startingUid === lookupResult.uid ? 'Opening...' : 'Message'}
              </button>
            </div>
          )}

          {/* Note to Self Quick Action */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => void handleSelectUser(myProfile)}
              disabled={startingUid === myProfile.uid}
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-3 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar displayName="Note to Self" color="#047857" isSelf />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Note to Self
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Personal encrypted vault synced across your keyed devices
                  </p>
                </div>
              </div>
              <Bookmark className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            </button>
          </div>

          {/* Public Directory */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              People Directory
            </h4>

            {otherDirectoryUsers.length === 0 ? (
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-1">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  No other listed users online yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Share your handle @{myProfile.handle} with someone or sign in with a second
                  account in another browser window.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {otherDirectoryUsers.map((person) => {
                  const effective = getEffectivePresenceStatus(person, presenceNowMs);
                  const meta = getPresenceDisplayMeta(effective);
                  return (
                    <div
                      key={person.uid}
                      className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          displayName={person.displayName}
                          color={person.avatarColor}
                          avatarUrl={person.avatarDataUrl}
                          decorationId={person.profileDecoration}
                          frameId={person.profileFrame}
                          status={effective}
                          showStatus
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                            <StyledName name={person.displayName} fontId={person.profileFont} className="truncate" />
                            <ServerTagBadge tag={person.equippedServerTag} compact />
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                            @{person.handle}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSelectUser(person)}
                        disabled={startingUid === person.uid}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{startingUid === person.uid ? 'Opening...' : 'Chat'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
