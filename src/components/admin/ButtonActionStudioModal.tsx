import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Cpu,
  Gamepad2,
  Globe,
  Layers,
  MessageCircle,
  Palette,
  Play,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUILDER_ACTION_CATEGORIES,
  BUILDER_ACTION_OPTIONS,
  SITE_PAGE_TARGETS,
  getActionOptionSpec,
  type BuilderActionCategory,
  type BuilderActionType,
  type ChainedBuilderAction,
  type SiteBuilderElement,
} from '../../lib/siteBuilderTypes';
import {
  applyAccentThemeCss,
  playChordFreqs,
  playCustomSfx,
  playExtendedSynthSound,
  playFrequencyHz,
  speakPhrase,
  type SynthSoundId,
} from '../../lib/builderActionRuntime';
import { renderBuilderIcon } from '../CustomSiteElementsOverlay';

interface ButtonActionStudioModalProps {
  element: SiteBuilderElement;
  allElements: SiteBuilderElement[];
  onSave: (patch: Partial<SiteBuilderElement>) => void;
  onClose: () => void;
}

function categoryIcon(cat: BuilderActionCategory, className = 'w-4 h-4 shrink-0') {
  switch (cat) {
    case 'site-pages':
      return <Globe className={className} />;
    case 'notifications':
      return <Bell className={className} />;
    case 'chat-calls':
      return <MessageCircle className={className} />;
    case 'navigation':
      return <Compass className={className} />;
    case 'audio':
      return <Volume2 className={className} />;
    case 'visual-fx':
      return <Wand2 className={className} />;
    case 'appearance':
      return <Palette className={className} />;
    case 'mini-games':
      return <Gamepad2 className={className} />;
    case 'productivity':
      return <Calculator className={className} />;
    case 'system':
      return <Cpu className={className} />;
    case 'automation':
      return <Wrench className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

const JS_QUICK_TEMPLATES: Array<{ label: string; code: string }> = [
  {
    label: 'إشعار ترحيبي',
    code: 'notify("مرحباً بك! تم تشغيل الزر بنجاح.");',
  },
  {
    label: 'تغيير لون خلفية الموقع مؤقتاً',
    code: 'document.body.classList.toggle("dark");\nnotify("تم تبديل نمط الصفحة!");',
  },
  {
    label: 'الانتقال لعنصر بالصفحة',
    code: 'window.scrollTo({ top: 0, behavior: "smooth" });\nnotify("تم الصعود لأعلى الصفحة.");',
  },
  {
    label: 'نسخ رسالة للمستخدم',
    code: 'navigator.clipboard?.writeText("HAVEN-2026");\nnotify("تم نسخ الكود: HAVEN-2026");',
  },
];

export function ButtonActionStudioModal({
  element,
  allElements,
  onSave,
  onClose,
}: ButtonActionStudioModalProps) {
  const [draft, setDraft] = useState<SiteBuilderElement>(() => ({
    ...element,
    multiActions: element.multiActions ? [...element.multiActions] : [],
  }));
  const [activeCategory, setActiveCategory] = useState<BuilderActionCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [mobilePane, setMobilePane] = useState<'browse' | 'settings'>('browse');
  const [testNotice, setTestNotice] = useState<string | null>(null);

  const selectedSpec = useMemo(() => getActionOptionSpec(draft.actionType), [draft.actionType]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const act of BUILDER_ACTION_OPTIONS) {
      map[act.category] = (map[act.category] || 0) + 1;
    }
    return map;
  }, []);

  const quickSelectByCat = useMemo(() => {
    const map: Record<string, typeof BUILDER_ACTION_OPTIONS> = {};
    for (const act of BUILDER_ACTION_OPTIONS) {
      const isCore = !String(act.value).startsWith('preset:');
      if (isCore || act.value === draft.actionType) {
        if (!map[act.category]) map[act.category] = [];
        map[act.category].push(act);
      }
    }
    return map;
  }, [draft.actionType]);

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BUILDER_ACTION_OPTIONS.filter((act) => {
      if (activeCategory !== 'all' && act.category !== activeCategory) return false;
      if (!q) return true;
      return (
        act.label.toLowerCase().includes(q) ||
        act.description.toLowerCase().includes(q) ||
        act.value.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const visibleActions = useMemo(
    () => filteredActions.slice(0, visibleLimit),
    [filteredActions, visibleLimit]
  );

  const otherElements = useMemo(
    () => allElements.filter((el) => el.id !== element.id),
    [allElements, element.id]
  );

  const updateDraft = (patch: Partial<SiteBuilderElement>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectAction = (actionType: BuilderActionType) => {
    const patch: Partial<SiteBuilderElement> = { actionType };
    if (actionType === 'multi-action' && (!draft.multiActions || draft.multiActions.length === 0)) {
      patch.multiActions = [
        { actionType: 'play-success-sound', actionValue: '' },
        { actionType: 'show-toast', actionValue: 'تم تنفيذ الإجراء المتسلسل بنجاح!' },
      ];
    }
    if (actionType === 'show-countdown' && !draft.actionExtra) {
      patch.actionExtra = '30';
    }
    if (actionType === 'open-site-page' && !SITE_PAGE_TARGETS.some((p) => p.key === draft.actionValue)) {
      patch.actionValue = 'admin:code:builder';
    }
    updateDraft(patch);
  };

  const handleTestAction = () => {
    const label = selectedSpec.label;
    const soundMap: Partial<Record<BuilderActionType, SynthSoundId>> = {
      'play-chime': 'chime',
      'play-success-sound': 'success',
      'play-alert-sound': 'alert',
      'play-bell-ding': 'bell',
      'play-laser-fx': 'laser',
      'play-coin-fx': 'coin',
      'play-levelup-fx': 'levelup',
      'play-error-buzz': 'error',
      'play-pop-fx': 'pop',
      'play-piano-c-major': 'piano-c',
      'play-piano-arpeggio': 'arpeggio',
      'play-doorbell': 'doorbell',
      'play-notification-ping': 'ping',
      'play-drum-kick': 'kick',
      'play-drum-snare': 'snare',
      'play-zen-bowl': 'zen',
      'play-8bit-jump': 'jump8bit',
      'play-8bit-powerup': 'powerup8bit',
    };
    const synth = soundMap[draft.actionType];
    if (synth) {
      playExtendedSynthSound(synth);
    } else if (draft.actionType === 'speak-text') {
      speakPhrase(draft.actionValue || draft.label || 'أهلاً بك');
    } else if (typeof draft.actionType === 'string' && draft.actionType.startsWith('preset:')) {
      if (draft.actionType.startsWith('preset:audio:note:')) {
        const hz = Number(draft.actionType.split(':')[4]) || 261.63;
        playFrequencyHz(hz, 'triangle', 0.6);
      } else if (draft.actionType.startsWith('preset:audio:chord:')) {
        const freqs = (draft.actionType.split(':')[4] || '261.63,329.63,392')
          .split(',')
          .map(Number)
          .filter(Boolean);
        playChordFreqs(freqs, 'triangle', 0.85);
      } else if (draft.actionType.startsWith('preset:audio:sfx:')) {
        playCustomSfx(draft.actionType.slice('preset:audio:sfx:'.length));
      } else if (draft.actionType.startsWith('preset:audio:speak:')) {
        const rest = draft.actionType.slice('preset:audio:speak:'.length);
        const idx = rest.indexOf(':');
        speakPhrase(decodeURIComponent(idx >= 0 ? rest.slice(idx + 1) : rest));
      } else if (draft.actionType.startsWith('preset:theme:')) {
        applyAccentThemeCss(draft.actionType.slice('preset:theme:'.length));
        playExtendedSynthSound('pop');
      } else {
        playExtendedSynthSound('click');
      }
    }
    setTestNotice(`معاينة تجريبية: سيتم تشغيل «${label}» عند ضغط المستخدم على الزر.`);
    window.setTimeout(() => setTestNotice(null), 3200);
  };

  const handleSaveAndClose = () => {
    onSave({
      actionType: draft.actionType,
      actionValue: draft.actionValue,
      actionExtra: draft.actionExtra,
      modalTitle: draft.modalTitle,
      modalBody: draft.modalBody,
      customJs: draft.customJs,
      openUrlMode: draft.openUrlMode,
      confirmBeforeRun: draft.confirmBeforeRun,
      confirmMessage: draft.confirmMessage,
      delayMs: draft.delayMs,
      cooldownSec: draft.cooldownSec,
      hideAfterClick: draft.hideAfterClick,
      playClickSound: draft.playClickSound,
      tooltip: draft.tooltip,
      toastDurationMs: draft.toastDurationMs,
      toastTone: draft.toastTone,
      multiActions: draft.multiActions,
    });
    onClose();
  };

  const addChainedStep = () => {
    const current = draft.multiActions || [];
    updateDraft({
      multiActions: [...current, { actionType: 'show-toast', actionValue: 'خطوة جديدة' }],
    });
  };

  const updateChainedStep = (index: number, patch: Partial<ChainedBuilderAction>) => {
    const current = [...(draft.multiActions || [])];
    current[index] = { ...current[index], ...patch };
    updateDraft({ multiActions: current });
  };

  const moveChainedStep = (index: number, dir: -1 | 1) => {
    const current = [...(draft.multiActions || [])];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    const [item] = current.splice(index, 1);
    current.splice(target, 0, item);
    updateDraft({ multiActions: current });
  };

  const removeChainedStep = (index: number) => {
    const current = [...(draft.multiActions || [])];
    current.splice(index, 1);
    updateDraft({ multiActions: current });
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[85] flex flex-col bg-slate-950 text-slate-100 overflow-hidden"
    >
      {/* Top Studio Header */}
      <header className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            <span className="hidden sm:inline">الرجوع للمعاينة</span>
            <span className="sm:hidden">رجوع</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                مكتبة وظائف الأزرار ({BUILDER_ACTION_OPTIONS.length})
              </h2>
              <span className="hidden md:inline px-2 py-0.5 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-medium truncate max-w-[160px]">
                {element.label || element.type}
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              اختر وظيفة من الأقسام أو البحث الفوري، ثم اضبط إعداداتها وسلوكها من اللوحة الجانبية.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          {/* Quick Grouped Dropdown in Header (core + selected) */}
          <div className="hidden md:flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">اختيار سريع:</span>
            <select
              value={draft.actionType}
              onChange={(e) => handleSelectAction(e.target.value as BuilderActionType)}
              className="max-w-[230px] px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
            >
              {BUILDER_ACTION_CATEGORIES.map((cat) => {
                const list = quickSelectByCat[cat.id] || [];
                if (list.length === 0) return null;
                return (
                  <optgroup key={cat.id} label={`— ${cat.label} —`}>
                    {list.map((act) => (
                      <option key={act.value} value={act.value}>
                        {act.label}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={handleTestAction}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-sky-500/50 bg-sky-950/50 text-sky-200 hover:bg-sky-900/60"
          >
            <Play className="w-3.5 h-3.5" />
            <span>تجربة</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleSaveAndClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 shadow flex-1 sm:flex-initial justify-center"
          >
            <Check className="w-3.5 h-3.5" />
            <span>حفظ وتطبيق</span>
          </button>
        </div>
      </header>

      {/* Mobile Pane Switcher (keeps 100% height usable on phones) */}
      <div className="lg:hidden grid grid-cols-2 gap-1 p-2 border-b border-slate-800 bg-slate-900 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('browse')}
          className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === 'browse'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-950 text-slate-300 border border-slate-800'
          }`}
        >
          تصفح الوظائف ({filteredActions.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('settings')}
          className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === 'settings'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-950 text-slate-300 border border-slate-800'
          }`}
        >
          إعدادات الزر المختار
        </button>
      </div>

      {testNotice && (
        <div className="px-4 py-2 bg-sky-900/60 border-b border-sky-500/40 text-sky-100 text-xs flex items-center justify-between gap-2 shrink-0">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
            <span>{testNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setTestNotice(null)}
            className="p-1 text-sky-200 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Pane Structured Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Pane 1: Categories Rail */}
        <aside
          className={`${
            mobilePane === 'browse' ? 'flex' : 'hidden lg:flex'
          } w-full lg:w-60 border-b lg:border-b-0 lg:border-l border-slate-800 bg-slate-900/60 p-2.5 sm:p-3 lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto shrink-0`}
        >
          <p className="hidden lg:block px-2 pb-1 text-[11px] font-semibold text-slate-400">
            أقسام الوظائف ({BUILDER_ACTION_OPTIONS.length})
          </p>

          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setVisibleLimit(60);
            }}
            className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeCategory === 'all'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>كل الوظائف</span>
            </span>
            <span className="font-mono text-[10px] opacity-80">
              {BUILDER_ACTION_OPTIONS.length}
            </span>
          </button>

          {BUILDER_ACTION_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.id] || 0;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setVisibleLimit(60);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {categoryIcon(cat.id)}
                  <span>{cat.label}</span>
                </span>
                <span className="font-mono text-[10px] opacity-80">{count}</span>
              </button>
            );
          })}
        </aside>

        {/* Pane 2: Action Selection Directory */}
        <section
          className={`${
            mobilePane === 'browse' ? 'flex' : 'hidden lg:flex'
          } flex-1 min-w-0 flex-col overflow-hidden bg-slate-950`}
        >
          <div className="p-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/30 shrink-0">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(60);
                }}
                placeholder={`ابحث في أكثر من ${BUILDER_ACTION_OPTIONS.length} وظيفة (إشعار، صوت، لعبة، لون، أداة، صفحة...)`}
                className="w-full pr-9 pl-3 py-2.5 text-xs rounded-xl border border-slate-800 bg-slate-900 text-white placeholder:text-slate-500 focus:border-emerald-500 outline-none"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              عرض {visibleActions.length} من {filteredActions.length} وظيفة
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-5">
            {BUILDER_ACTION_CATEGORIES.filter(
              (cat) => activeCategory === 'all' || cat.id === activeCategory
            ).map((cat) => {
              const items = visibleActions.filter((a) => a.category === cat.id);
              if (items.length === 0) return null;
              return (
                <div key={cat.id} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-emerald-600/15 text-emerald-400">
                        {categoryIcon(cat.id)}
                      </span>
                      <div>
                        <h3 className="text-xs font-bold text-white">{cat.label}</h3>
                        <p className="text-[11px] text-slate-400">{cat.desc}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {items.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {items.map((act) => {
                      const isSelected = draft.actionType === act.value;
                      return (
                        <button
                          key={act.value}
                          type="button"
                          onClick={() => {
                            handleSelectAction(act.value);
                          }}
                          className={`text-right p-3 min-h-[56px] rounded-xl border transition-all flex flex-col gap-1.5 ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-950/35 ring-1 ring-emerald-500/40 shadow-lg'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">
                              {act.label}
                            </span>
                            {isSelected && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                                <Check className="w-3 h-3" />
                                <span>مختارة</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {act.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredActions.length > visibleActions.length && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 80)}
                  className="px-5 py-2.5 min-h-[42px] rounded-xl border border-emerald-500/40 bg-emerald-950/40 text-emerald-200 text-xs font-semibold hover:bg-emerald-900/50 transition-colors"
                >
                  عرض 80 وظيفة إضافية (متبقي {filteredActions.length - visibleActions.length})
                </button>
              </div>
            )}

            {filteredActions.length === 0 && (
              <div className="p-10 text-center space-y-2 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-sm font-medium text-slate-300">لا توجد وظيفة مطابقة لبحثك</p>
                <p className="text-xs text-slate-500">جرّب مسح البحث أو اختيار قسم آخر.</p>
              </div>
            )}
          </div>
        </section>

        {/* Pane 3: Organized Action Settings & Behavior Panel */}
        <aside
          className={`${
            mobilePane === 'settings' ? 'flex flex-1' : 'hidden lg:flex'
          } w-full lg:w-[400px] xl:w-[440px] border-t lg:border-t-0 lg:border-r border-slate-800 bg-slate-900/80 flex-col shrink-0 min-h-0`}
        >
          <div className="p-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900 shrink-0">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-white">إعدادات الوظيفة وسلوك الزر</h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
              {draft.actionType}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Live Button Preview Box */}
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/90 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>معاينة شكل الزر</span>
                <span>اضغط لتجربة الوظيفة</span>
              </div>
              <div className="py-2 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleTestAction}
                  title={draft.tooltip || undefined}
                  style={{
                    backgroundColor: draft.bgColor === 'transparent' ? '#0f172a' : draft.bgColor,
                    color: draft.textColor,
                    borderColor: draft.borderColor === 'transparent' ? '#334155' : draft.borderColor,
                    borderWidth: 1,
                    borderStyle: 'solid',
                    borderRadius: `${draft.borderRadiusPx}px`,
                    fontSize: `${Math.min(18, Math.max(12, draft.fontSizePx))}px`,
                    padding: '8px 16px',
                  }}
                  className="inline-flex items-center gap-2 font-semibold shadow-md hover:brightness-110 active:scale-95 transition-all"
                >
                  {renderBuilderIcon(draft.icon, 'w-4 h-4 shrink-0')}
                  <span>{draft.label || 'زر بدون عنوان'}</span>
                </button>
              </div>
            </div>

            {/* Section 1: Selected Action Summary + Core Parameters */}
            <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-950/15 space-y-3">
              <div>
                <p className="text-xs font-bold text-emerald-300">{selectedSpec.label}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  {selectedSpec.description}
                </p>
              </div>

              {/* Dynamic Inputs based on selected action */}
              {selectedSpec.valueType === 'page-select' ? (
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-slate-300">
                    {selectedSpec.valueLabel || 'اختر الصفحة المستهدفة'}
                  </label>
                  <select
                    value={draft.actionValue}
                    onChange={(e) => updateDraft({ actionValue: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                  >
                    <option value="">— اختر صفحة من الموقع أو الأدمن —</option>
                    {(['التطبيق والمحادثات', 'السيرفرات', 'المتجر والملف', 'لوحة الأدمن ومحرر الموقع'] as const).map(
                      (grp) => (
                        <optgroup key={grp} label={`— ${grp} —`}>
                          {SITE_PAGE_TARGETS.filter((p) => p.group === grp).map((page) => (
                            <option key={page.key} value={page.key}>
                              {page.label}
                            </option>
                          ))}
                        </optgroup>
                      )
                    )}
                  </select>
                </div>
              ) : selectedSpec.valueType === 'element-select' ? (
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-slate-300">
                    {selectedSpec.valueLabel || 'اختر العنصر المستهدف'}
                  </label>
                  {otherElements.length > 0 ? (
                    <select
                      value={draft.actionValue}
                      onChange={(e) => updateDraft({ actionValue: e.target.value })}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                    >
                      <option value="">— اختر عنصراً —</option>
                      {otherElements.map((oe) => (
                        <option key={oe.id} value={oe.id}>
                          {oe.label || oe.type} ({Math.round(oe.xPercent)}%, {Math.round(oe.yPercent)}%)
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={draft.actionValue}
                      onChange={(e) => updateDraft({ actionValue: e.target.value })}
                      placeholder="أضف عنصراً آخر أولاً أو اكتب المعرّف (ID)"
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                    />
                  )}
                </div>
              ) : selectedSpec.needsValue ? (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">
                    {selectedSpec.valueLabel || 'القيمة / النص'}
                  </label>
                  <input
                    type={selectedSpec.valueType === 'number' ? 'number' : 'text'}
                    value={draft.actionValue}
                    onChange={(e) => updateDraft({ actionValue: e.target.value })}
                    placeholder={selectedSpec.valuePlaceholder}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                  />
                </div>
              ) : null}

              {selectedSpec.needsExtra && (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">
                    {selectedSpec.extraLabel || 'خيار إضافي'}
                  </label>
                  <input
                    type="text"
                    value={draft.actionExtra || ''}
                    onChange={(e) => updateDraft({ actionExtra: e.target.value })}
                    placeholder={selectedSpec.extraPlaceholder}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                  />
                </div>
              )}

              {/* URL mode picker */}
              {draft.actionType === 'open-url' && (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">طريقة فتح الرابط</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateDraft({ openUrlMode: 'navigate' })}
                      className={`py-1.5 px-2 text-[11px] rounded-lg border font-medium ${
                        (draft.openUrlMode || 'navigate') === 'navigate'
                          ? 'border-emerald-500 bg-emerald-600/20 text-emerald-200'
                          : 'border-slate-700 text-slate-400'
                      }`}
                    >
                      انتقال مباشر للرابط
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDraft({ openUrlMode: 'embed-modal' })}
                      className={`py-1.5 px-2 text-[11px] rounded-lg border font-medium ${
                        draft.openUrlMode === 'embed-modal'
                          ? 'border-emerald-500 bg-emerald-600/20 text-emerald-200'
                          : 'border-slate-700 text-slate-400'
                      }`}
                    >
                      عرض داخل نافذة بالموقع
                    </button>
                  </div>
                </div>
              )}

              {/* Toast / Banner Customization */}
              {(draft.actionType === 'show-toast' || draft.actionType === 'show-banner') && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-300 block">لون الرسالة</span>
                    <select
                      value={draft.toastTone || 'emerald'}
                      onChange={(e) =>
                        updateDraft({
                          toastTone: e.target.value as SiteBuilderElement['toastTone'],
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                    >
                      <option value="emerald">أخضر (نجاح)</option>
                      <option value="sky">أزرق (معلومة)</option>
                      <option value="amber">ذهبي (تنبيه)</option>
                      <option value="rose">أحمر (هام)</option>
                      <option value="slate">داكن (رسمي)</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-300 block">
                      مدة الظهور ({((draft.toastDurationMs || 3200) / 1000).toFixed(1)} ث)
                    </span>
                    <input
                      type="range"
                      min={1500}
                      max={9000}
                      step={500}
                      value={draft.toastDurationMs || 3200}
                      onChange={(e) => updateDraft({ toastDurationMs: Number(e.target.value) })}
                      className="w-full accent-emerald-500 mt-1.5"
                    />
                  </label>
                </div>
              )}

              {/* Modal / Countdown content */}
              {(draft.actionType === 'show-modal' || draft.actionType === 'show-countdown') && (
                <div className="space-y-2 pt-1">
                  {draft.actionType === 'show-modal' && (
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-300">عنوان النافذة المنبثقة</label>
                      <input
                        type="text"
                        value={draft.modalTitle || ''}
                        onChange={(e) => updateDraft({ modalTitle: e.target.value })}
                        placeholder="عنوان النافذة..."
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="block text-[11px] text-slate-300">
                      {draft.actionType === 'show-countdown'
                        ? 'ملاحظة تحت العداد التنازلي'
                        : 'محتوى النافذة التفصيلي'}
                    </label>
                    <textarea
                      rows={3}
                      value={draft.modalBody || ''}
                      onChange={(e) => updateDraft({ modalBody: e.target.value })}
                      placeholder="اكتب التفاصيل التي تظهر للمستخدم..."
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                    />
                  </div>
                </div>
              )}

              {/* Multi-Action Chain Builder */}
              {draft.actionType === 'multi-action' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-200">
                      خطوات التنفيذ المتتالية ({(draft.multiActions || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={addChainedStep}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <Plus className="w-3 h-3" />
                      <span>إضافة خطوة</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(draft.multiActions || []).map((step, idx) => {
                      const stepSpec = getActionOptionSpec(step.actionType);
                      return (
                        <div
                          key={idx}
                          className="p-2 rounded-lg border border-slate-800 bg-slate-950 space-y-1.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                              #{idx + 1}
                            </span>
                            <select
                              value={step.actionType}
                              onChange={(e) =>
                                updateChainedStep(idx, {
                                  actionType: e.target.value as BuilderActionType,
                                })
                              }
                              className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            >
                              {BUILDER_ACTION_CATEGORIES.map((cat) => {
                                const opts = (quickSelectByCat[cat.id] || []).filter(
                                  (a) => a.value !== 'multi-action' && a.value !== 'none'
                                );
                                if (opts.length === 0) return null;
                                return (
                                  <optgroup key={cat.id} label={cat.label}>
                                    {opts.map((act) => (
                                      <option key={act.value} value={act.value}>
                                        {act.label}
                                      </option>
                                    ))}
                                  </optgroup>
                                );
                              })}
                            </select>
                            <button
                              type="button"
                              onClick={() => moveChainedStep(idx, -1)}
                              className="p-1 text-slate-400 hover:text-white"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveChainedStep(idx, 1)}
                              className="p-1 text-slate-400 hover:text-white"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeChainedStep(idx)}
                              className="p-1 text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {stepSpec.needsValue && (
                            <input
                              type="text"
                              value={step.actionValue || ''}
                              onChange={(e) =>
                                updateChainedStep(idx, { actionValue: e.target.value })
                              }
                              placeholder={stepSpec.valuePlaceholder || 'قيمة الخطوة...'}
                              className="w-full px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Custom JS Editor + Quick Snippets */}
              {draft.actionType === 'custom-js' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <Code2 className="w-3.5 h-3.5" />
                    <span>قوالب سريعة جاهزة:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {JS_QUICK_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => updateDraft({ customJs: tpl.code })}
                        className="px-2 py-1 text-[10px] rounded-md border border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-500 hover:text-white"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    متاح داخل الكود: notify(&quot;رسالة&quot;) و element
                  </span>
                  <textarea
                    rows={5}
                    dir="ltr"
                    value={draft.customJs || ''}
                    onChange={(e) => updateDraft({ customJs: e.target.value })}
                    placeholder='notify("تم تشغيل كودك المخصص بنجاح!");'
                    className="w-full font-mono text-[11px] p-2.5 rounded-lg border border-slate-700 bg-slate-950 text-emerald-200"
                  />
                </div>
              )}
            </div>

            {/* Section 2: Advanced Behavior & Conditions */}
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/70 space-y-3">
              <h4 className="text-xs font-bold text-white">سلوك وشروط الزر المتقدمة</h4>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">
                  تلميح يظهر عند الوقوف بالماوس (Tooltip)
                </label>
                <input
                  type="text"
                  value={draft.tooltip || ''}
                  onChange={(e) => updateDraft({ tooltip: e.target.value })}
                  placeholder="مثال: اضغط هنا لفتح المتجر"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-900 text-white"
                />
              </div>

              <label className="flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-200 cursor-pointer">
                <span>طلب تأكيد من المستخدم قبل التنفيذ</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.confirmBeforeRun)}
                  onChange={(e) => updateDraft({ confirmBeforeRun: e.target.checked })}
                  className="accent-emerald-500"
                />
              </label>

              {draft.confirmBeforeRun && (
                <input
                  type="text"
                  value={draft.confirmMessage || ''}
                  onChange={(e) => updateDraft({ confirmMessage: e.target.value })}
                  placeholder="نص سؤال التأكيد: هل تريد المتابعة؟"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-900 text-white"
                />
              )}

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 block">
                  <span className="text-[11px] text-slate-300 block">
                    تأخير قبل التنفيذ ({((draft.delayMs || 0) / 1000).toFixed(1)} ث)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={5000}
                    step={250}
                    value={draft.delayMs || 0}
                    onChange={(e) => updateDraft({ delayMs: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] text-slate-300 block">
                    مهلة بين الضغطات ({draft.cooldownSec || 0} ث)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    value={draft.cooldownSec || 0}
                    onChange={(e) => updateDraft({ cooldownSec: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-200 cursor-pointer">
                  <span>إخفاء الزر تلقائياً بعد أول ضغطة</span>
                  <input
                    type="checkbox"
                    checked={Boolean(draft.hideAfterClick)}
                    onChange={(e) => updateDraft({ hideAfterClick: e.target.checked })}
                    className="accent-emerald-500"
                  />
                </label>

                <label className="flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-200 cursor-pointer">
                  <span>تشغيل صوت نقر خفيف مع الوظيفة</span>
                  <input
                    type="checkbox"
                    checked={Boolean(draft.playClickSound)}
                    onChange={(e) => updateDraft({ playClickSound: e.target.checked })}
                    className="accent-emerald-500"
                  />
                </label>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
