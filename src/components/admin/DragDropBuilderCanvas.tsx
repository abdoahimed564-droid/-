import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Grid,
  Hand,
  Loader2,
  Monitor,
  MousePointerClick,
  Move,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Smartphone,
  Trash2,
  Type,
} from 'lucide-react';
import {
  BUILDER_ACTION_CATEGORIES,
  BUILDER_ACTION_OPTIONS,
  BUILDER_ICON_OPTIONS,
  ELEMENT_PALETTE_TEMPLATES,
  SITE_PAGE_TARGETS,
  getActionOptionSpec,
  type DropdownItemConfig,
  type SiteBuilderData,
  type SiteBuilderElement,
  type SiteTitleOverrides,
} from '../../lib/siteBuilderTypes';
import { renderBuilderIcon } from '../CustomSiteElementsOverlay';
import { ButtonActionStudioModal } from './ButtonActionStudioModal';

interface DragDropBuilderCanvasProps {
  builderData: SiteBuilderData;
  onChangeBuilderData: (next: SiteBuilderData) => void;
  savingSiteConfig: boolean;
  onPublishSiteConfig: () => Promise<void>;
  customCssDraft: string;
  siteNameDraft?: string;
  announcementDraft?: string;
}

const VIRTUAL_VIEWPORTS = {
  desktop: { width: 1280, height: 760 },
  mobile: { width: 390, height: 780 },
} as const;

export function DragDropBuilderCanvas({
  builderData,
  onChangeBuilderData,
  savingSiteConfig,
  onPublishSiteConfig,
  customCssDraft,
  siteNameDraft = '',
  announcementDraft = '',
}: DragDropBuilderCanvasProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    builderData.elements[0]?.id || null
  );
  const [inspectorMode, setInspectorMode] = useState<'element' | 'titles'>(
    builderData.elements.length > 0 ? 'element' : 'titles'
  );
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewScreen, setPreviewScreen] = useState<'app' | 'auth'>('app');
  const [canvasInteractionMode, setCanvasInteractionMode] = useState<'design' | 'browse'>('design');
  const [zoomMode, setZoomMode] = useState<'fit' | '0.75' | '1'>('fit');
  const [showPalette, setShowPalette] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [mobileTab, setMobileTab] = useState<'palette' | 'stage' | 'inspector'>('stage');
  const [showGrid, setShowGrid] = useState(true);
  const [previewReloadKey, setPreviewReloadKey] = useState(1);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [actionStudioOpen, setActionStudioOpen] = useState(false);
  const [editingDropdownItemId, setEditingDropdownItemId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 520 });

  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const draggedTemplateIdxRef = useRef<number | null>(null);
  const draggingRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const virtualDim = VIRTUAL_VIEWPORTS[viewport];
  const fitScale = Math.min(
    Math.max(0.28, (stageSize.width - 24) / virtualDim.width),
    Math.max(0.28, (stageSize.height - 24) / virtualDim.height),
    1
  );
  const activeScale =
    zoomMode === 'fit' ? fitScale : zoomMode === '0.75' ? 0.75 : 1;

  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showPalette, showInspector, viewport]);

  const selectedElement =
    builderData.elements.find((el) => el.id === selectedId) || null;

  const updateTitle = (key: keyof SiteTitleOverrides, value: string) => {
    onChangeBuilderData({
      ...builderData,
      titles: {
        ...builderData.titles,
        [key]: value,
      },
    });
  };

  const updateElement = useCallback(
    (id: string, patch: Partial<SiteBuilderElement>) => {
      onChangeBuilderData({
        ...builderData,
        elements: builderData.elements.map((el) =>
          el.id === id ? { ...el, ...patch } : el
        ),
      });
    },
    [builderData, onChangeBuilderData]
  );

  const addElementAt = (
    templateIndex: number,
    xPercent = 42,
    yPercent = 45
  ) => {
    const tpl = ELEMENT_PALETTE_TEMPLATES[templateIndex];
    if (!tpl) return;
    const newId = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextEl: SiteBuilderElement = {
      id: newId,
      xPercent: Math.round(Math.max(2, Math.min(88, xPercent))),
      yPercent: Math.round(Math.max(2, Math.min(88, yPercent))),
      ...tpl.defaults,
    };
    onChangeBuilderData({
      ...builderData,
      elements: [...builderData.elements, nextEl],
    });
    setSelectedId(newId);
    setInspectorMode('element');
    setShowInspector(true);
    setMobileTab('stage');
    setCanvasInteractionMode('design');
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    const newId = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const copy: SiteBuilderElement = {
      ...selectedElement,
      id: newId,
      xPercent: Math.min(90, selectedElement.xPercent + 4),
      yPercent: Math.min(90, selectedElement.yPercent + 4),
    };
    onChangeBuilderData({
      ...builderData,
      elements: [...builderData.elements, copy],
    });
    setSelectedId(newId);
  };

  const deleteElement = (id: string) => {
    const next = builderData.elements.filter((el) => el.id !== id);
    onChangeBuilderData({
      ...builderData,
      elements: next,
    });
    if (selectedId === id) {
      setSelectedId(next[0]?.id || null);
    }
  };

  const syncPreviewIframe = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (doc && doc.head) {
        let styleEl = doc.getElementById('haven-live-preview-override') as HTMLStyleElement | null;
        if (!styleEl) {
          styleEl = doc.createElement('style');
          styleEl.id = 'haven-live-preview-override';
          doc.head.appendChild(styleEl);
        }
        styleEl.textContent = customCssDraft;
      }
      iframe.contentWindow?.postMessage(
        {
          type: 'haven:live-builder-preview',
          siteName: siteNameDraft,
          announcement: announcementDraft,
          customCss: customCssDraft,
          builderData,
        },
        window.location.origin
      );
    } catch {
      // ignore cross-origin restrictions if any
    }
  }, [builderData, customCssDraft, siteNameDraft, announcementDraft]);

  useEffect(() => {
    syncPreviewIframe();
  }, [syncPreviewIframe, previewScreen, previewReloadKey]);

  useEffect(() => {
    setIframeLoaded(false);
  }, [previewScreen, previewReloadKey]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string } | null;
      if (data?.type === 'haven:preview-ready') {
        setIframeLoaded(true);
        syncPreviewIframe();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [syncPreviewIframe]);

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement> | PointerEvent) => {
      const drag = draggingRef.current;
      const canvas = canvasRef.current;
      if (!drag || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const rawX = ((e.clientX - rect.left - drag.offsetX) / rect.width) * 100;
      const rawY = ((e.clientY - rect.top - drag.offsetY) / rect.height) * 100;
      const clampedX = Math.max(1, Math.min(94, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(1, Math.min(93, Math.round(rawY * 10) / 10));

      updateElement(drag.id, { xPercent: clampedX, yPercent: clampedY });
    },
    [updateElement]
  );

  const handleCanvasPointerUp = useCallback(() => {
    draggingRef.current = null;
  }, []);

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (draggingRef.current) handleCanvasPointerMove(e);
    };
    const onWinUp = () => {
      if (draggingRef.current) draggingRef.current = null;
    };
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
    };
  }, [handleCanvasPointerMove]);

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rawMime =
      e.dataTransfer.getData('application/x-haven-tpl-index') ||
      e.dataTransfer.getData('text/plain');
    const tplIdx =
      rawMime !== ''
        ? Number(rawMime)
        : draggedTemplateIdxRef.current !== null
          ? draggedTemplateIdxRef.current
          : NaN;
    draggedTemplateIdxRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas || !Number.isFinite(tplIdx)) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    addElementAt(tplIdx, xPct, yPct);
  };

  const selectedActionSpec = selectedElement
    ? getActionOptionSpec(selectedElement.actionType)
    : null;

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-slate-950 text-slate-100">
      {/* Mobile Pane Switcher */}
      <div className="lg:hidden px-2.5 py-2 border-b border-slate-800 bg-slate-900 grid grid-cols-3 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('palette')}
          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
            mobileTab === 'palette'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-950 text-slate-300 border border-slate-800'
          }`}
        >
          العناصر ({builderData.elements.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('stage')}
          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
            mobileTab === 'stage'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-950 text-slate-300 border border-slate-800'
          }`}
        >
          المعاينة
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('inspector')}
          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
            mobileTab === 'inspector'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-950 text-slate-300 border border-slate-800'
          }`}
        >
          الخصائص والعناوين
        </button>
      </div>

      {/* LEFT: Draggable Elements Palette */}
      {(showPalette || mobileTab === 'palette') && (
        <aside
          className={`${
            mobileTab === 'palette' ? 'flex flex-1 lg:flex-none' : 'hidden'
          } ${
            showPalette ? 'lg:flex' : 'lg:hidden'
          } w-full lg:w-56 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/80 flex-col shrink-0 min-h-0`}
        >
          <div className="p-3 border-b border-slate-800 space-y-1 shrink-0">
            <h4 className="text-xs font-semibold text-white">عناصر السحب والإفلات</h4>
            <p className="text-[11px] text-slate-400">
              اسحب أي عنصر وضعه في أي مكان على الشاشة أو اضغط إضافة
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {ELEMENT_PALETTE_TEMPLATES.map((tpl, idx) => (
              <div
                key={tpl.type}
                draggable
                onDragStart={(e) => {
                  draggedTemplateIdxRef.current = idx;
                  e.dataTransfer.setData('application/x-haven-tpl-index', String(idx));
                  e.dataTransfer.setData('text/plain', String(idx));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onDragEnd={() => {
                  draggedTemplateIdxRef.current = null;
                }}
                className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 hover:border-emerald-500/60 cursor-grab active:cursor-grabbing space-y-1.5 select-text"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    {renderBuilderIcon(tpl.defaults.icon, 'w-3.5 h-3.5 text-emerald-400')}
                    <span>{tpl.paletteTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addElementAt(idx, 38 + (idx % 4) * 6, 30 + (idx % 5) * 8)}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{tpl.paletteDesc}</p>
              </div>
            ))}

            {builderData.elements.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1">
                <p className="px-1 text-[11px] font-semibold text-slate-400">
                  العناصر الموضوعة ({builderData.elements.length})
                </p>
                {builderData.elements.map((el) => (
                  <button
                    key={el.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(el.id);
                      setInspectorMode('element');
                      setShowInspector(true);
                      setMobileTab('inspector');
                    }}
                    className={`w-full text-right px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 ${
                      selectedId === el.id
                        ? 'bg-emerald-600/20 border border-emerald-500/50 text-emerald-200'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{el.label || el.type}</span>
                    <span dir="ltr" className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0">
                      {Math.round(el.xPercent)}%,{Math.round(el.yPercent)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* CENTER: Live Interactive Drag-and-Drop Stage */}
      <div
        className={`${
          mobileTab === 'stage' ? 'flex' : 'hidden lg:flex'
        } flex-1 min-w-0 flex-col bg-slate-950 overflow-hidden`}
      >
        <div className="px-2.5 py-2 border-b border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPalette((v) => !v)}
              title={showPalette ? 'إخفاء قائمة العناصر' : 'إظهار قائمة العناصر'}
              className="hidden lg:inline-flex p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
            >
              {showPalette ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
            </button>

            <div className="flex items-center gap-0.5 p-0.5 rounded-md border border-slate-800 bg-slate-950">
              <button
                type="button"
                onClick={() => setPreviewScreen('app')}
                className={`px-2 py-1 text-[11px] rounded ${
                  previewScreen === 'app'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                داخل التطبيق
              </button>
              <button
                type="button"
                onClick={() => setPreviewScreen('auth')}
                className={`px-2 py-1 text-[11px] rounded ${
                  previewScreen === 'auth'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                صفحة الدخول
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-md border border-slate-800 bg-slate-950">
              <button
                type="button"
                onClick={() => setCanvasInteractionMode('design')}
                title="وضع السحب وتعديل أماكن العناصر"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded ${
                  canvasInteractionMode === 'design'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Move className="w-3 h-3" />
                <span>سحب وإفلات</span>
              </button>
              <button
                type="button"
                onClick={() => setCanvasInteractionMode('browse')}
                title="تصفح المعاينة والتمرير وفتح المحادثات"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded ${
                  canvasInteractionMode === 'browse'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Hand className="w-3 h-3" />
                <span>تصفح المعاينة</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border ${
                showGrid
                  ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>الشبكة</span>
            </button>

            <div className="flex items-center gap-0.5 p-0.5 rounded border border-slate-800 bg-slate-950">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                title="عرض سطح المكتب (1280×760)"
                className={`p-1 rounded ${
                  viewport === 'desktop'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                title="عرض الجوال (390×780)"
                className={`p-1 rounded ${
                  viewport === 'mobile'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>

            <select
              value={zoomMode}
              onChange={(e) => setZoomMode(e.target.value as 'fit' | '0.75' | '1')}
              title="حجم المعاينة"
              className="px-1.5 py-1 text-[11px] rounded border border-slate-800 bg-slate-950 text-slate-200 font-mono"
            >
              <option value="fit">ملاءمة ({Math.round(fitScale * 100)}%)</option>
              <option value="0.75">75%</option>
              <option value="1">100%</option>
            </select>

            <button
              type="button"
              onClick={() => setPreviewReloadKey((k) => k + 1)}
              className="p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
              title="إعادة تحميل المعاينة"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowInspector((v) => !v)}
              title={showInspector ? 'إخفاء لوحة الخصائص والعناوين' : 'إظهار لوحة الخصائص والعناوين'}
              className="p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
            >
              {showInspector ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={savingSiteConfig}
              onClick={() => void onPublishSiteConfig()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSiteConfig ? 'جاري النشر...' : 'نشر على الموقع فوراً'}</span>
            </button>
          </div>
        </div>

        {/* Info hint strip */}
        <div className="px-3 py-1 border-b border-slate-800/70 bg-slate-950/90 flex items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <span className="inline-flex items-center gap-1.5 truncate">
            {canvasInteractionMode === 'browse' ? (
              <>
                <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>أنت الآن تتصفح المعاينة مباشرة — يمكنك التمرير والضغط داخل الموقع، ثم الرجوع لوضع «سحب وإفلات» لإضافة أو تحريك الأزرار.</span>
              </>
            ) : (
              <>
                <Move className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>معاينة حية بمقاس حقيقي ({virtualDim.width}×{virtualDim.height}) — اسحب العناصر وأفلتها في أي مكان أو عدّل العناوين من اليسار/اليمين.</span>
              </>
            )}
          </span>
          <span dir="ltr" className="font-mono text-[10px] text-slate-500 shrink-0">
            {Math.round(activeScale * 100)}%
          </span>
        </div>

        {/* Scaled Virtual Viewport Container */}
        <div
          ref={stageViewportRef}
          className="flex-1 min-h-0 p-3 flex overflow-auto bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.45),rgba(2,6,23,0.98))]"
        >
          <div
            className="m-auto shrink-0 relative"
            style={{
              width: `${Math.round(virtualDim.width * activeScale)}px`,
              height: `${Math.round(virtualDim.height * activeScale)}px`,
            }}
          >
            <div
              ref={canvasRef}
              dir="ltr"
              onDragOver={(e) => {
                if (canvasInteractionMode !== 'design') return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
              }}
              onDrop={handleCanvasDrop}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              style={{
                width: `${virtualDim.width}px`,
                height: `${virtualDim.height}px`,
                transform: `scale(${activeScale})`,
                transformOrigin: 'top left',
              }}
              className={`relative border border-slate-700 overflow-hidden bg-slate-900 shadow-2xl ${
                viewport === 'mobile' ? 'rounded-[28px] ring-4 ring-slate-800' : 'rounded-xl'
              }`}
            >
              {/* Background Real App Preview */}
              <iframe
                key={`${previewScreen}-${previewReloadKey}`}
                ref={iframeRef}
                src={
                  previewScreen === 'auth'
                    ? '/?preview=1&builder=1&screen=auth'
                    : '/?preview=1&builder=1'
                }
                title="Interactive Drag Drop Canvas"
                onLoad={() => {
                  setIframeLoaded(true);
                  syncPreviewIframe();
                }}
                className={`w-full h-full border-0 select-none ${
                  canvasInteractionMode === 'browse' ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              />

              {!iframeLoaded && (
                <div className="pointer-events-none absolute inset-0 bg-slate-950/70 flex items-center justify-center z-30">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    <span>جاري تحميل معاينة الموقع...</span>
                  </div>
                </div>
              )}

              {/* Optional Alignment Grid */}
              {showGrid && canvasInteractionMode === 'design' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(16,185,129,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.12) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                  }}
                />
              )}

              {/* Draggable Live Elements */}
              {builderData.elements.map((el) => {
                const isSelected = el.id === selectedId;
                const visibleHere = el.visibleOn === 'all' || el.visibleOn === previewScreen;
                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => {
                      if (canvasInteractionMode !== 'design') return;
                      e.stopPropagation();
                      const box = e.currentTarget.getBoundingClientRect();
                      draggingRef.current = {
                        id: el.id,
                        offsetX: e.clientX - box.left,
                        offsetY: e.clientY - box.top,
                      };
                      setSelectedId(el.id);
                      setInspectorMode('element');
                      setShowInspector(true);
                    }}
                    style={{
                      left: `${el.xPercent}%`,
                      top: `${el.yPercent}%`,
                      backgroundColor: el.bgColor === 'transparent' ? 'transparent' : el.bgColor,
                      color: el.textColor,
                      borderColor: el.borderColor === 'transparent' ? 'transparent' : el.borderColor,
                      borderWidth: el.borderColor === 'transparent' ? 0 : 1,
                      borderStyle: visibleHere ? 'solid' : 'dashed',
                      fontSize: `${el.fontSizePx}px`,
                      borderRadius: `${el.borderRadiusPx}px`,
                      paddingLeft: `${el.type === 'divider' ? 0 : el.paddingX}px`,
                      paddingRight: `${el.type === 'divider' ? 0 : el.paddingX}px`,
                      paddingTop: `${el.type === 'divider' ? 0 : el.paddingY}px`,
                      paddingBottom: `${el.type === 'divider' ? 0 : el.paddingY}px`,
                      minWidth: el.type === 'divider' ? `${Math.max(40, el.paddingX * 2)}px` : undefined,
                      minHeight: el.type === 'divider' ? `${Math.max(6, el.paddingY * 2)}px` : undefined,
                      boxShadow: el.shadow ? '0 10px 25px -5px rgba(0, 0, 0, 0.35)' : 'none',
                    }}
                    className={`absolute select-none touch-none ${
                      canvasInteractionMode === 'browse'
                        ? 'pointer-events-none'
                        : 'cursor-move'
                    } ${visibleHere ? '' : 'opacity-40'} ${
                      isSelected && canvasInteractionMode === 'design'
                        ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950 z-20'
                        : 'z-10'
                    }`}
                  >
                    {isSelected && canvasInteractionMode === 'design' && (
                      <span
                        dir="ltr"
                        className="pointer-events-none absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold whitespace-nowrap shadow"
                      >
                        {Math.round(el.xPercent)}%, {Math.round(el.yPercent)}%
                        {!visibleHere
                          ? el.visibleOn === 'auth'
                            ? ' · دخول فقط'
                            : ' · تطبيق فقط'
                          : ''}
                      </span>
                    )}

                    {el.type === 'card' ? (
                      <div className="max-w-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                          <span>{el.label}</span>
                        </div>
                        {el.subtext && <p className="text-xs opacity-85">{el.subtext}</p>}
                      </div>
                    ) : el.type === 'image' ? (
                      <div className="flex flex-col items-center gap-1">
                        {el.imageUrl ? (
                          <img
                            src={el.imageUrl}
                            alt={el.label}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 object-cover rounded pointer-events-none"
                          />
                        ) : (
                          <div className="w-16 h-12 rounded bg-slate-800/80 flex items-center justify-center">
                            {renderBuilderIcon(el.icon, 'w-5 h-5')}
                          </div>
                        )}
                        {el.label && <span className="text-xs font-medium">{el.label}</span>}
                      </div>
                    ) : el.type === 'dropdown' ? (
                      <div className="relative">
                        <div className="inline-flex items-center gap-2 whitespace-nowrap font-semibold">
                          {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                          <span>{el.label}</span>
                          <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          <span className="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px] opacity-90">
                            {el.dropdownItems?.length || 0}
                          </span>
                        </div>
                        {isSelected && (el.dropdownItems?.length || 0) > 0 && (
                          <div
                            dir="rtl"
                            className="pointer-events-none absolute top-full left-0 mt-1.5 min-w-[190px] rounded-xl border border-slate-700 bg-slate-900/95 p-1.5 shadow-2xl space-y-1 z-30"
                          >
                            {el.dropdownItems!.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/70 text-[11px] font-medium text-slate-100 whitespace-nowrap"
                              >
                                {renderBuilderIcon(item.icon, 'w-3.5 h-3.5 text-emerald-400 shrink-0')}
                                <span className="truncate">{item.label}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : el.type === 'divider' ? null : (
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold">
                        {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                        <span>{el.label}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Element Properties & Titles Editor */}
      {(showInspector || mobileTab === 'inspector') && (
        <aside
          className={`${
            mobileTab === 'inspector' ? 'flex flex-1 lg:flex-none' : 'hidden'
          } ${
            showInspector ? 'lg:flex' : 'lg:hidden'
          } w-full lg:w-72 xl:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/80 flex-col shrink-0 min-h-0`}
        >
          <div className="p-1.5 border-b border-slate-800 grid grid-cols-2 gap-1 bg-slate-950/60 shrink-0">
            <button
              type="button"
              onClick={() => setInspectorMode('element')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium ${
                inspectorMode === 'element'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>خصائص الزر / العنصر</span>
            </button>
            <button
              type="button"
              onClick={() => setInspectorMode('titles')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium ${
                inspectorMode === 'titles'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>تغيير العناوين</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {inspectorMode === 'titles' ? (
            <div className="space-y-3.5">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                عدّل العناوين الرئيسية للموقع مباشرة، ثم اضغط نشر على الموقع لتطبيقها لجميع المستخدمين.
              </p>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">عنوان الترحيب داخل التطبيق (الشاشة الرئيسية)</label>
                <input
                  type="text"
                  value={builderData.titles.welcomeHeadline}
                  onChange={(e) => updateTitle('welcomeHeadline', e.target.value)}
                  placeholder="الافتراضي: أهلاً بك في الموقع..."
                  maxLength={100}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">الوصف الترحيبي داخل التطبيق</label>
                <input
                  type="text"
                  value={builderData.titles.welcomeSubtitle}
                  onChange={(e) => updateTitle('welcomeSubtitle', e.target.value)}
                  placeholder="End-to-end encrypted spaces, live streams..."
                  maxLength={180}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">اسم البراند في الشريط العلوي</label>
                <input
                  type="text"
                  value={builderData.titles.brandName}
                  onChange={(e) => updateTitle('brandName', e.target.value)}
                  placeholder="الافتراضي: Haven"
                  maxLength={60}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">عنوان قائمة المحادثات (Sidebar)</label>
                <input
                  type="text"
                  value={builderData.titles.sidebarHeader}
                  onChange={(e) => updateTitle('sidebarHeader', e.target.value)}
                  placeholder="الافتراضي: Haven"
                  maxLength={60}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">شارة صفحة الدخول</label>
                <input
                  type="text"
                  value={builderData.titles.landingBadge}
                  onChange={(e) => updateTitle('landingBadge', e.target.value)}
                  placeholder="Encrypted spaces, voice & video"
                  maxLength={80}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">العنوان الرئيسي الكبير (صفحة الدخول)</label>
                <input
                  type="text"
                  value={builderData.titles.landingHeadline}
                  onChange={(e) => updateTitle('landingHeadline', e.target.value)}
                  placeholder="Your private Discord, sealed end-to-end."
                  maxLength={120}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">الوصف الفرعي تحت العنوان</label>
                <textarea
                  rows={3}
                  value={builderData.titles.landingSubtitle}
                  onChange={(e) => updateTitle('landingSubtitle', e.target.value)}
                  placeholder="وصف الموقع في الصفحة الرئيسية..."
                  maxLength={300}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-slate-300">نص زر الدخول</label>
                <input
                  type="text"
                  value={builderData.titles.landingCta}
                  onChange={(e) => updateTitle('landingCta', e.target.value)}
                  placeholder="الافتراضي: Enter Haven"
                  maxLength={40}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                />
              </div>
            </div>
          ) : !selectedElement ? (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 text-center space-y-2">
              <p className="text-xs font-medium text-slate-300">لم يتم تحديد عنصر بعد</p>
              <p className="text-[11px] text-slate-500">
                اسحب أي زر أو نص من القائمة اليسرى وأفلته فوق الموقع، أو اضغط على أي عنصر لتعديل وظيفته ومظهره.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <span className="text-xs font-semibold text-white">تعديل العنصر المحدد</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    title="تكرار العنصر"
                    className="p-1.5 rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteElement(selectedElement.id)}
                    title="حذف العنصر"
                    className="p-1.5 rounded border border-rose-800 text-rose-400 hover:bg-rose-950/60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {selectedElement.type !== 'divider' && (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">النص / العنوان</label>
                  <input
                    type="text"
                    value={selectedElement.label}
                    onChange={(e) => updateElement(selectedElement.id, { label: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
              )}

              {selectedElement.type === 'card' && (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">النص الفرعي للبطاقة</label>
                  <textarea
                    rows={2}
                    value={selectedElement.subtext}
                    onChange={(e) => updateElement(selectedElement.id, { subtext: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
              )}

              {selectedElement.type === 'image' && (
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-300">رابط الصورة (URL)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={selectedElement.imageUrl || ''}
                    onChange={(e) => updateElement(selectedElement.id, { imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
              )}

              {selectedElement.type === 'dropdown' ? (
                <div className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-950/20 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-300">
                      أزرار القائمة المنسدلة ({selectedElement.dropdownItems?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const items = [...(selectedElement.dropdownItems || [])];
                        const nextItem: DropdownItemConfig = {
                          id: `dd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                          label: `زر جديد ${items.length + 1}`,
                          icon: 'sparkles',
                          actionType: 'show-toast',
                          actionValue: 'تم الضغط على الخيار!',
                        };
                        updateElement(selectedElement.id, { dropdownItems: [...items, nextItem] });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <Plus className="w-3 h-3" />
                      <span>إضافة زر</span>
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    عند ضغط الزائر على هذا العنصر ستفتح قائمة منسدلة تحتوي على الأزرار التالية:
                  </p>

                  <div className="space-y-2">
                    {(selectedElement.dropdownItems || []).map((item, idx) => {
                      const itemSpec = getActionOptionSpec(item.actionType);
                      const patchItem = (patch: Partial<DropdownItemConfig>) => {
                        const next = (selectedElement.dropdownItems || []).map((it) =>
                          it.id === item.id ? { ...it, ...patch } : it
                        );
                        updateElement(selectedElement.id, { dropdownItems: next });
                      };
                      const moveItem = (dir: -1 | 1) => {
                        const list = [...(selectedElement.dropdownItems || [])];
                        const target = idx + dir;
                        if (target < 0 || target >= list.length) return;
                        const [moved] = list.splice(idx, 1);
                        list.splice(target, 0, moved);
                        updateElement(selectedElement.id, { dropdownItems: list });
                      };
                      const removeItem = () => {
                        const next = (selectedElement.dropdownItems || []).filter(
                          (it) => it.id !== item.id
                        );
                        updateElement(selectedElement.id, { dropdownItems: next });
                      };

                      return (
                        <div
                          key={item.id}
                          className="p-2 rounded-lg border border-slate-800 bg-slate-950 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[10px] text-emerald-400">
                              زر #{idx + 1}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDropdownItemId(item.id);
                                  setActionStudioOpen(true);
                                }}
                                title="فتح صفحة الوظائف الكاملة لهذا الزر"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/35"
                              >
                                <Settings2 className="w-3 h-3" />
                                <span>الوظيفة</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => moveItem(-1)}
                                className="p-1 text-slate-400 hover:text-white"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveItem(1)}
                                className="p-1 text-slate-400 hover:text-white"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={removeItem}
                                className="p-1 text-rose-400 hover:text-rose-300"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => patchItem({ label: e.target.value })}
                              placeholder="اسم الزر..."
                              className="col-span-2 px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            />
                            <select
                              value={item.icon}
                              onChange={(e) =>
                                patchItem({ icon: e.target.value as SiteBuilderElement['icon'] })
                              }
                              className="px-1.5 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            >
                              {BUILDER_ICON_OPTIONS.map((ic) => (
                                <option key={ic.value} value={ic.value}>
                                  {ic.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <select
                            value={item.actionType}
                            onChange={(e) =>
                              patchItem({
                                actionType: e.target.value as SiteBuilderElement['actionType'],
                              })
                            }
                            className="w-full px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                          >
                            {BUILDER_ACTION_CATEGORIES.map((cat) => {
                              const opts = BUILDER_ACTION_OPTIONS.filter(
                                (a) =>
                                  a.category === cat.id &&
                                  (!String(a.value).startsWith('preset:') || a.value === item.actionType)
                              );
                              if (opts.length === 0) return null;
                              return (
                                <optgroup key={cat.id} label={`— ${cat.label} —`}>
                                  {opts.map((act) => (
                                    <option key={act.value} value={act.value}>
                                      {act.label}
                                    </option>
                                  ))}
                                </optgroup>
                              );
                            })}
                          </select>

                          {itemSpec.valueType === 'page-select' ? (
                            <select
                              value={item.actionValue}
                              onChange={(e) => patchItem({ actionValue: e.target.value })}
                              className="w-full px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            >
                              <option value="">— اختر الصفحة المستهدفة —</option>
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
                          ) : itemSpec.valueType === 'element-select' ? (
                            <select
                              value={item.actionValue}
                              onChange={(e) => patchItem({ actionValue: e.target.value })}
                              className="w-full px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            >
                              <option value="">— اختر العنصر المستهدف —</option>
                              {builderData.elements
                                .filter((oe) => oe.id !== selectedElement.id)
                                .map((oe) => (
                                  <option key={oe.id} value={oe.id}>
                                    {oe.label || oe.type}
                                  </option>
                                ))}
                            </select>
                          ) : itemSpec.needsValue ? (
                            <input
                              type={itemSpec.valueType === 'number' ? 'number' : 'text'}
                              value={item.actionValue}
                              onChange={(e) => patchItem({ actionValue: e.target.value })}
                              placeholder={itemSpec.valuePlaceholder}
                              className="w-full px-2 py-1 text-[11px] rounded border border-slate-800 bg-slate-900 text-white"
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
              /* Function / Action Assignment */
              <div className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-950/20 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-semibold text-emerald-300">
                    وظيفة العنصر عند الضغط
                  </label>
                  <span className="text-[10px] font-mono text-emerald-400/80">
                    {BUILDER_ACTION_OPTIONS.length} وظيفة
                  </span>
                </div>

                <select
                  value={selectedElement.actionType}
                  onChange={(e) =>
                    updateElement(selectedElement.id, {
                      actionType: e.target.value as SiteBuilderElement['actionType'],
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                >
                  {BUILDER_ACTION_CATEGORIES.map((cat) => {
                    const opts = BUILDER_ACTION_OPTIONS.filter(
                      (a) =>
                        a.category === cat.id &&
                        (!String(a.value).startsWith('preset:') ||
                          a.value === selectedElement.actionType)
                    );
                    if (opts.length === 0) return null;
                    return (
                      <optgroup key={cat.id} label={`— ${cat.label} —`}>
                        {opts.map((act) => (
                          <option key={act.value} value={act.value}>
                            {act.label}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>

                {selectedActionSpec && (
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    {selectedActionSpec.description}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingDropdownItemId(null);
                    setActionStudioOpen(true);
                  }}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm transition-colors"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>مكتبة الوظائف الكاملة ({BUILDER_ACTION_OPTIONS.length})</span>
                </button>

                {selectedActionSpec?.valueType === 'page-select' ? (
                  <select
                    value={selectedElement.actionValue}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { actionValue: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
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
                ) : selectedActionSpec?.valueType === 'element-select' ? (
                  <select
                    value={selectedElement.actionValue}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { actionValue: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  >
                    <option value="">— اختر العنصر المستهدف —</option>
                    {builderData.elements
                      .filter((oe) => oe.id !== selectedElement.id)
                      .map((oe) => (
                        <option key={oe.id} value={oe.id}>
                          {oe.label || oe.type}
                        </option>
                      ))}
                  </select>
                ) : selectedActionSpec?.needsValue ? (
                  <input
                    type={selectedActionSpec.valueType === 'number' ? 'number' : 'text'}
                    value={selectedElement.actionValue}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { actionValue: e.target.value })
                    }
                    placeholder={selectedActionSpec.valuePlaceholder}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  />
                ) : null}

                {selectedActionSpec?.needsExtra && (
                  <input
                    type="text"
                    value={selectedElement.actionExtra || ''}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { actionExtra: e.target.value })
                    }
                    placeholder={selectedActionSpec.extraPlaceholder}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  />
                )}

                {selectedElement.actionType === 'show-modal' && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={selectedElement.modalTitle || ''}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { modalTitle: e.target.value })
                      }
                      placeholder="عنوان النافذة المنبثقة"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                    />
                    <textarea
                      rows={3}
                      value={selectedElement.modalBody || ''}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { modalBody: e.target.value })
                      }
                      placeholder="نص ومحتوى النافذة..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                    />
                  </div>
                )}

                {selectedElement.actionType === 'custom-js' && (
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 block">
                      متاح: notify(&quot;رسالة&quot;) و element
                    </span>
                    <textarea
                      rows={4}
                      dir="ltr"
                      value={selectedElement.customJs || ''}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { customJs: e.target.value })
                      }
                      placeholder='notify("تم تنفيذ وظيفتك المخصصة!");'
                      className="w-full font-mono text-[11px] p-2 rounded-lg border border-slate-800 bg-slate-950 text-emerald-200"
                    />
                  </div>
                )}
              </div>
              )}

              {/* Icon & Visibility */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-400">الأيقونة</label>
                  <select
                    value={selectedElement.icon}
                    onChange={(e) =>
                      updateElement(selectedElement.id, {
                        icon: e.target.value as SiteBuilderElement['icon'],
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  >
                    {BUILDER_ICON_OPTIONS.map((ic) => (
                      <option key={ic.value} value={ic.value}>
                        {ic.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-400">الظهور في</label>
                  <select
                    value={selectedElement.visibleOn}
                    onChange={(e) =>
                      updateElement(selectedElement.id, {
                        visibleOn: e.target.value as SiteBuilderElement['visibleOn'],
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                  >
                    <option value="all">كل الموقع</option>
                    <option value="app">داخل التطبيق</option>
                    <option value="auth">صفحة الدخول</option>
                  </select>
                </div>
              </div>

              {/* Colors */}
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 block">
                  <span className="text-[10px] text-slate-400 block">الخلفية</span>
                  <div className="flex items-center gap-1 px-1.5 py-1 rounded border border-slate-800 bg-slate-950">
                    <input
                      type="color"
                      value={selectedElement.bgColor === 'transparent' ? '#0f172a' : selectedElement.bgColor}
                      onChange={(e) => updateElement(selectedElement.id, { bgColor: e.target.value })}
                      className="w-5 h-4 bg-transparent cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => updateElement(selectedElement.id, { bgColor: 'transparent' })}
                      className="text-[10px] text-slate-400 hover:text-white"
                    >
                      شفاف
                    </button>
                  </div>
                </label>

                <label className="space-y-1 block">
                  <span className="text-[10px] text-slate-400 block">النص</span>
                  <input
                    type="color"
                    value={selectedElement.textColor}
                    onChange={(e) => updateElement(selectedElement.id, { textColor: e.target.value })}
                    className="w-full h-7 rounded border border-slate-800 bg-slate-950 cursor-pointer px-1"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[10px] text-slate-400 block">الإطار</span>
                  <input
                    type="color"
                    value={
                      selectedElement.borderColor === 'transparent'
                        ? '#334155'
                        : selectedElement.borderColor
                    }
                    onChange={(e) =>
                      updateElement(selectedElement.id, { borderColor: e.target.value })
                    }
                    className="w-full h-7 rounded border border-slate-800 bg-slate-950 cursor-pointer px-1"
                  />
                </label>
              </div>

              {/* Coordinates & Sizing */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                <label className="space-y-1 block">
                  <span>الموقع أفقي ({Math.round(selectedElement.xPercent)}%)</span>
                  <input
                    type="range"
                    min={1}
                    max={94}
                    value={selectedElement.xPercent}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { xPercent: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1 block">
                  <span>الموقع عمودي ({Math.round(selectedElement.yPercent)}%)</span>
                  <input
                    type="range"
                    min={1}
                    max={93}
                    value={selectedElement.yPercent}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { yPercent: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1 block">
                  <span>حجم الخط ({selectedElement.fontSizePx}px)</span>
                  <input
                    type="range"
                    min={10}
                    max={36}
                    value={selectedElement.fontSizePx}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { fontSizePx: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1 block">
                  <span>استدارة الحواف ({selectedElement.borderRadiusPx}px)</span>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={selectedElement.borderRadiusPx}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { borderRadiusPx: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>

              <label className="flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-200 cursor-pointer">
                <span>إظهار ظل خلف العنصر</span>
                <input
                  type="checkbox"
                  checked={selectedElement.shadow}
                  onChange={(e) => updateElement(selectedElement.id, { shadow: e.target.checked })}
                  className="accent-emerald-500"
                />
              </label>
            </div>
          )}
          </div>
        </aside>
      )}

      {actionStudioOpen && selectedElement && (() => {
        const activeDdItem = editingDropdownItemId
          ? selectedElement.dropdownItems?.find((it) => it.id === editingDropdownItemId) || null
          : null;
        const studioTarget: SiteBuilderElement = activeDdItem
          ? {
              ...selectedElement,
              id: activeDdItem.id,
              type: 'button',
              label: activeDdItem.label,
              icon: activeDdItem.icon,
              actionType: activeDdItem.actionType,
              actionValue: activeDdItem.actionValue,
              actionExtra: activeDdItem.actionExtra,
              modalTitle: activeDdItem.modalTitle,
              modalBody: activeDdItem.modalBody,
              customJs: activeDdItem.customJs,
            }
          : selectedElement;

        return (
          <ButtonActionStudioModal
            element={studioTarget}
            allElements={builderData.elements}
            onSave={(patch) => {
              if (activeDdItem) {
                const nextItems = (selectedElement.dropdownItems || []).map((it) =>
                  it.id === activeDdItem.id
                    ? {
                        ...it,
                        actionType: patch.actionType ?? it.actionType,
                        actionValue: patch.actionValue ?? it.actionValue,
                        actionExtra: patch.actionExtra ?? it.actionExtra,
                        modalTitle: patch.modalTitle ?? it.modalTitle,
                        modalBody: patch.modalBody ?? it.modalBody,
                        customJs: patch.customJs ?? it.customJs,
                      }
                    : it
                );
                updateElement(selectedElement.id, { dropdownItems: nextItems });
              } else {
                updateElement(selectedElement.id, patch);
              }
            }}
            onClose={() => {
              setActionStudioOpen(false);
              setEditingDropdownItemId(null);
            }}
          />
        );
      })()}
    </div>
  );
}
