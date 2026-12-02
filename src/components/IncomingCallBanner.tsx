import { PhoneCall, PhoneOff, Radio, Users } from 'lucide-react';
import { Avatar } from './Avatar';
import type { LiveCall } from '../types/chat';

interface IncomingCallBannerProps {
  calls: LiveCall[];
  joiningCallId: string | null;
  onAccept: (call: LiveCall) => void;
  onDecline: (call: LiveCall) => void;
}

export function IncomingCallBanner({
  calls,
  joiningCallId,
  onAccept,
  onDecline,
}: IncomingCallBannerProps) {
  if (calls.length === 0) return null;

  return (
    <div
      dir="rtl"
      className="fixed top-3 left-3 right-3 sm:top-4 sm:left-auto sm:right-4 z-[70] flex flex-col gap-2.5 sm:w-[370px] pointer-events-none"
      aria-live="polite"
    >
      {calls.slice(0, 3).map((call) => {
        const isBusy = joiningCallId === call.callId;
        const isDm = call.kind === 'dm';
        return (
          <div
            key={call.callId}
            className="pointer-events-auto rounded-2xl border border-emerald-500/40 bg-slate-950/95 text-white shadow-2xl shadow-emerald-950/40 backdrop-blur-md p-3.5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <Avatar
                  displayName={call.hostName}
                  color={call.hostAvatarColor}
                  avatarUrl={call.hostAvatarUrl}
                  size="md"
                  status="online"
                  showStatus
                />
                <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow animate-pulse">
                  <Radio className="w-2.5 h-2.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {isDm ? 'مكالمة مباشرة واردة' : 'متصل في الصالة الآن'}
                  </span>
                </div>
                <p className="text-sm font-bold text-white truncate mt-1">
                  {call.hostName}
                </p>
                <p className="text-xs text-slate-300 truncate flex items-center gap-1">
                  <Users className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">{call.roomLabel}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onAccept(call)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold transition-colors shadow-sm"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{isBusy ? 'جاري الدخول...' : 'موافق · دخول'}</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDecline(call)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 text-xs font-semibold transition-colors"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>رفض</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
