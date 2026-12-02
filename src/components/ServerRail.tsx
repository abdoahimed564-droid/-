import { Globe, MessageSquare, Plus, Rocket, Shield, Sparkles } from 'lucide-react';
import type { Server } from '../types/chat';

interface ServerRailProps {
  servers: Server[];
  selectedServerId: string | null;
  isAdminOwner?: boolean;
  coins?: number;
  onSelectHome: () => void;
  onSelectServer: (serverId: string) => void;
  onOpenServerModal: () => void;
  onBrowseRooms?: () => void;
  onOpenShop: () => void;
  onOpenAdmin?: () => void;
}

export function ServerRail({
  servers,
  selectedServerId,
  isAdminOwner,
  coins = 0,
  onSelectHome,
  onSelectServer,
  onOpenServerModal,
  onBrowseRooms,
  onOpenShop,
  onOpenAdmin,
}: ServerRailProps) {
  const isHome = selectedServerId === null;

  return (
    <nav
      aria-label="Servers"
      className="w-[60px] sm:w-[72px] shrink-0 h-full bg-slate-100/95 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/90 flex flex-col items-center py-3 sm:py-3.5 gap-2 sm:gap-2.5 overflow-y-auto"
    >
      {/* Home / Direct Messages */}
      <div className="relative w-full flex justify-center">
        {isHome && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-r-full bg-slate-900 dark:bg-emerald-400"
            aria-hidden="true"
          />
        )}
        <button
          type="button"
          onClick={onSelectHome}
          title="Direct Messages"
          aria-label="Direct Messages"
          className={`w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center transition-all shadow-xs ${
            isHome
              ? 'rounded-2xl bg-slate-900 text-white dark:bg-emerald-600 shadow-emerald-950/20'
              : 'rounded-[22px] hover:rounded-2xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
        </button>
      </div>

      <div className="w-8 h-px bg-slate-200 dark:bg-slate-800 my-0.5" />

      {/* Joined Servers */}
      {servers.map((srv) => {
        const active = selectedServerId === srv.id;
        const boosted = (srv.boostCount ?? 0) > 0;
        const initials =
          srv.name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('') || 'S';

        return (
          <div key={srv.id} className="relative w-full flex justify-center">
            {active && (
              <span
                className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-r-full bg-slate-900 dark:bg-emerald-400"
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={() => onSelectServer(srv.id)}
              title={`${srv.name}${boosted ? ` · ${srv.boostCount} boosts` : ''}`}
              aria-label={srv.name}
              style={{ backgroundColor: srv.iconColor }}
              className={`relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-display text-sm font-bold transition-all shadow-xs ${
                active
                  ? 'rounded-2xl ring-2 ring-slate-900 dark:ring-emerald-400 ring-offset-2 ring-offset-slate-100 dark:ring-offset-slate-950'
                  : 'rounded-[22px] hover:rounded-2xl opacity-90 hover:opacity-100'
              }`}
            >
              {initials}
              {boosted && (
                <span
                  title={`${srv.boostCount} boosts`}
                  className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-fuchsia-600 text-white border-2 border-slate-100 dark:border-slate-950 flex items-center justify-center"
                >
                  <Rocket className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          </div>
        );
      })}

      {/* Create or Join Server */}
      <button
        type="button"
        onClick={onOpenServerModal}
        title="إنشاء أو دخول غرفة"
        aria-label="Create or join a server"
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-[22px] hover:rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 flex items-center justify-center transition-all shrink-0"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Browse Public Rooms */}
      {onBrowseRooms && (
        <button
          type="button"
          onClick={onBrowseRooms}
          title="تصفح الغرف العامة"
          aria-label="تصفح الغرف العامة"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-[22px] hover:rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 flex items-center justify-center transition-all shrink-0"
        >
          <Globe className="w-5 h-5" />
        </button>
      )}

      <div className="mt-auto pt-3 w-full flex flex-col items-center gap-2">
        <div className="w-8 h-px bg-slate-200 dark:bg-slate-800" />
        <button
          type="button"
          onClick={onOpenShop}
          title={`Profile Style Shop (${coins} coins)`}
          aria-label="Profile Style Shop"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 flex flex-col items-center justify-center transition-all shrink-0 shadow-xs"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[10px] font-mono font-bold leading-none mt-0.5 tabular-nums">
            {coins}
          </span>
        </button>

        {isAdminOwner && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            title="Admin Entry"
            aria-label="Admin Entry"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-900 hover:text-white dark:hover:bg-emerald-600 flex items-center justify-center transition-all shrink-0 shadow-xs"
          >
            <Shield className="w-5 h-5" />
          </button>
        )}
      </div>
    </nav>
  );
}
