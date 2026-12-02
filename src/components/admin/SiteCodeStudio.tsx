import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns2,
  Copy,
  Eye,
  FileCode2,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  GitCompare,
  History,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Wrench,
  X,
  Layers,
  MousePointerClick,
} from 'lucide-react';
import type { SiteConfig } from '../../types/chat';
import { parseJsonResponse } from '../../lib/api';
import type { SiteBuilderData } from '../../lib/siteBuilderTypes';
import { DragDropBuilderCanvas } from './DragDropBuilderCanvas';
import {
  CODE_SNIPPETS,
  computeLineDiff,
  DEFAULT_VISUAL_THEME,
  encodeUtf8Base64,
  extractVisualThemeFromCss,
  FONT_OPTIONS,
  mergeVisualThemeIntoCss,
  MONO_FONT_OPTIONS,
  SITE_PAGE_SHORTCUTS,
  THEME_PRESETS,
  tokenizeCodeLine,
  type CodeDiagnostic,
  type FileBackupRecord,
  type FileEntryMeta,
  type SearchMatch,
  type SnippetTemplate,
  type TokenKind,
  type VisualThemeSettings,
} from '../../lib/codeStudioHelpers';

interface SiteCodeStudioProps {
  user: User;
  siteConfig: SiteConfig | null;
  siteNameDraft: string;
  setSiteNameDraft: (v: string) => void;
  announcementDraft: string;
  setAnnouncementDraft: (v: string) => void;
  customCssDraft: string;
  setCustomCssDraft: (v: string) => void;
  builderData: SiteBuilderData;
  onChangeBuilderData: (next: SiteBuilderData) => void;
  savingSiteConfig: boolean;
  onPublishSiteConfig: () => Promise<void>;
  ensureServerAdminToken: (idToken: string) => Promise<string | null>;
  clearServerAdminToken: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  requestedView?: {
    centerMode?: 'code' | 'unified' | 'builder' | 'diff' | 'split';
    rightTab?: 'visual' | 'preview' | 'snippets' | 'backups';
    nonce: number;
  } | null;
}

interface OpenTabState {
  path: string;
  content: string;
  savedContent: string;
  protected: boolean;
  loading: boolean;
}

interface TreeNode {
  name: string;
  path: string;
  kind: 'folder' | 'file';
  children: TreeNode[];
  meta?: FileEntryMeta;
}

const FAVORITES_STORAGE_KEY = 'haven_admin_favorite_files_v1';
const DEFAULT_QUICK_FILES = [
  'src/App.tsx',
  'src/components/AuthScreen.tsx',
  'src/index.css',
  'index.html',
];

const TOKEN_COLOR_CLASS: Record<TokenKind, string> = {
  plain: 'text-slate-100',
  comment: 'text-slate-500 italic',
  string: 'text-emerald-300',
  keyword: 'text-sky-400 font-medium',
  type: 'text-amber-300',
  number: 'text-violet-300',
  tag: 'text-cyan-300',
  prop: 'text-teal-300',
};

function buildFileTree(files: string[], folders: string[], entriesMap: Map<string, FileEntryMeta>): TreeNode[] {
  const rootChildren: TreeNode[] = [];
  const folderMap = new Map<string, TreeNode>();

  const ensureFolder = (folderPath: string): TreeNode => {
    const existing = folderMap.get(folderPath);
    if (existing) return existing;
    const parts = folderPath.split('/');
    const name = parts[parts.length - 1];
    const node: TreeNode = {
      name,
      path: folderPath,
      kind: 'folder',
      children: [],
    };
    folderMap.set(folderPath, node);
    if (parts.length === 1) {
      rootChildren.push(node);
    } else {
      const parentPath = parts.slice(0, -1).join('/');
      const parent = ensureFolder(parentPath);
      parent.children.push(node);
    }
    return node;
  };

  for (const folder of folders) {
    ensureFolder(folder);
  }

  for (const filePath of files) {
    const parts = filePath.split('/');
    const fileNode: TreeNode = {
      name: parts[parts.length - 1],
      path: filePath,
      kind: 'file',
      children: [],
      meta: entriesMap.get(filePath),
    };
    if (parts.length === 1) {
      rootChildren.push(fileNode);
    } else {
      const parentPath = parts.slice(0, -1).join('/');
      const parent = ensureFolder(parentPath);
      parent.children.push(fileNode);
    }
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const n of nodes) {
      if (n.kind === 'folder') sortNodes(n.children);
    }
  };
  sortNodes(rootChildren);
  return rootChildren;
}

function decodeUtf8Base64(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface UnifiedSectionRef {
  path: string;
  startLine: number;
  endLine: number;
}

export function SiteCodeStudio({
  user,
  siteNameDraft,
  setSiteNameDraft,
  announcementDraft,
  setAnnouncementDraft,
  customCssDraft,
  setCustomCssDraft,
  builderData,
  onChangeBuilderData,
  savingSiteConfig,
  onPublishSiteConfig,
  ensureServerAdminToken,
  clearServerAdminToken,
  isFullscreen,
  onToggleFullscreen,
  onNotify,
  onError,
  requestedView,
}: SiteCodeStudioProps) {
  // Explorer & Layout state
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightTab, setRightTab] = useState<'visual' | 'preview' | 'snippets' | 'backups'>(
    requestedView?.rightTab || 'visual'
  );
  const [centerMode, setCenterMode] = useState<'code' | 'unified' | 'builder' | 'diff' | 'split'>(
    requestedView?.centerMode || 'code'
  );
  const [explorerMode, setExplorerMode] = useState<'tree' | 'search'>('tree');
  const [mobilePane, setMobilePane] = useState<'editor' | 'files' | 'tools'>('editor');

  useEffect(() => {
    if (!requestedView) return;
    if (requestedView.centerMode) {
      setCenterMode(requestedView.centerMode);
    }
    if (requestedView.rightTab) {
      setRightTab(requestedView.rightTab);
      setRightOpen(true);
    }
  }, [requestedView]);

  // Unified single-page code state
  const [unifiedScope, setUnifiedScope] = useState<'core' | 'all'>('core');
  const [unifiedContent, setUnifiedContent] = useState('');
  const [unifiedSavedContent, setUnifiedSavedContent] = useState('');
  const [unifiedSections, setUnifiedSections] = useState<UnifiedSectionRef[]>([]);
  const [loadingUnified, setLoadingUnified] = useState(false);
  const [savingUnified, setSavingUnified] = useState(false);

  // File system state
  const [files, setFiles] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[]>(['src', 'src/components', 'src/lib']);
  const [entries, setEntries] = useState<FileEntryMeta[]>([]);
  const [devMode, setDevMode] = useState(true);
  const [treeFilter, setTreeFilter] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    () => new Set(['src', 'src/components', 'src/lib'])
  );
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      return Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')
        ? parsed
        : DEFAULT_QUICK_FILES;
    } catch {
      return DEFAULT_QUICK_FILES;
    }
  });

  // Tabs & Editor state
  const [tabs, setTabs] = useState<OpenTabState[]>([]);
  const [activePath, setActivePath] = useState<string>('src/App.tsx');
  const [savingFile, setSavingFile] = useState(false);
  const [fontSize, setFontSize] = useState(13);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Find & Replace inside active file
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  // Project-wide search
  const [projectSearchQuery, setProjectSearchQuery] = useState('');
  const [projectSearchResults, setProjectSearchResults] = useState<SearchMatch[]>([]);
  const [searchingProject, setSearchingProject] = useState(false);

  // Inline File Operations (Create / Rename / Duplicate / Delete confirm)
  const [fileActionModal, setFileActionModal] = useState<
    | { type: 'create-file'; initialPath: string }
    | { type: 'create-folder'; initialPath: string }
    | { type: 'rename'; fromPath: string; initialPath: string }
    | { type: 'duplicate'; fromPath: string; initialPath: string }
    | { type: 'delete'; targetPath: string }
    | null
  >(null);
  const [fileActionInput, setFileActionInput] = useState('');
  const [runningFileOp, setRunningFileOp] = useState(false);

  // Pre-save Diagnostics & Build Checks
  const [checkingCode, setCheckingCode] = useState<'syntax' | 'typecheck' | 'build' | null>(null);
  const [diagnostics, setDiagnostics] = useState<CodeDiagnostic[]>([]);
  const [checkSummary, setCheckSummary] = useState<string | null>(null);
  const [checkPassed, setCheckPassed] = useState<boolean | null>(null);
  const [checkBeforeSave, setCheckBeforeSave] = useState(true);

  // Backups & Diff Compare Target
  const [backups, setBackups] = useState<FileBackupRecord[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [backupScope, setBackupScope] = useState<'file' | 'all'>('file');
  const [diffCompareSnapshot, setDiffCompareSnapshot] = useState<FileBackupRecord | null>(null);
  const [diffStyle, setDiffStyle] = useState<'unified' | 'split'>('unified');

  // Snippets state
  const [snippetCategory, setSnippetCategory] = useState<string>('all');

  // Visual Theme Studio state
  const [visualTheme, setVisualTheme] = useState<VisualThemeSettings>(() =>
    extractVisualThemeFromCss(customCssDraft || '')
  );

  // Preview iframe state
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState(1);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Editor DOM refs for scroll sync & cursor insertion
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightPreRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.path === activePath) || null,
    [tabs, activePath]
  );

  const isDirty = useCallback((tab: OpenTabState) => tab.content !== tab.savedContent, []);

  const authFetch = useCallback(
    async <T,>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> => {
      const idToken = await user.getIdToken();
      const adminToken = await ensureServerAdminToken(idToken);
      const headers = new Headers(init?.headers || {});
      headers.set('X-Firebase-Auth', idToken);
      if (adminToken) headers.set('x-admin-token', adminToken);
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, {
        ...init,
        cache: 'no-store',
        credentials: 'same-origin',
        headers,
      });
      const data = await parseJsonResponse<T & { error?: string; message?: string }>(res);
      if (res.status === 401 && data.error === 'ADMIN_LOCKED') {
        clearServerAdminToken();
      }
      return { ok: res.ok, status: res.status, data };
    },
    [user, ensureServerAdminToken, clearServerAdminToken]
  );

  // Open or focus a file tab
  const openFile = useCallback(
    async (filePath: string, jumpToLine?: number) => {
      setActivePath(filePath);
      setDiffCompareSnapshot(null);

      const existing = tabs.find((t) => t.path === filePath);
      if (existing && !existing.loading) {
        if (jumpToLine && textareaRef.current) {
          window.setTimeout(() => focusLineInEditor(existing.content, jumpToLine), 40);
        }
        return;
      }

      setTabs((prev) => {
        if (prev.some((t) => t.path === filePath)) return prev;
        return [
          ...prev,
          {
            path: filePath,
            content: '',
            savedContent: '',
            protected: false,
            loading: true,
          },
        ];
      });

      try {
        const { ok, data } = await authFetch<{
          content?: string;
          protected?: boolean;
          message?: string;
        }>('/api/admin/file/read', {
          method: 'POST',
          body: JSON.stringify({ path: filePath }),
        });

        if (!ok || typeof data.content !== 'string') {
          throw new Error(data.message || `Unable to read ${filePath}.`);
        }

        const loadedContent = data.content;
        setTabs((prev) =>
          prev.map((t) =>
            t.path === filePath
              ? {
                  ...t,
                  content: loadedContent,
                  savedContent: loadedContent,
                  protected: Boolean(data.protected),
                  loading: false,
                }
              : t
          )
        );
        if (jumpToLine) {
          window.setTimeout(() => focusLineInEditor(loadedContent, jumpToLine), 60);
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : `Failed to load ${filePath}`);
        setTabs((prev) => prev.filter((t) => t.path !== filePath));
      }
    },
    [tabs, authFetch, onError]
  );

  // Load file list on mount
  const loadWorkspaceFiles = useCallback(async () => {
    try {
      const { ok, data } = await authFetch<{
        files?: string[];
        folders?: string[];
        entries?: FileEntryMeta[];
        devMode?: boolean;
        message?: string;
      }>('/api/admin/files');
      if (!ok || !Array.isArray(data.files)) {
        throw new Error(data.message || 'Unable to load workspace files.');
      }
      setFiles(data.files);
      if (Array.isArray(data.folders)) setFolders(data.folders);
      if (Array.isArray(data.entries)) setEntries(data.entries);
      setDevMode(Boolean(data.devMode));

      if (data.files.length > 0 && tabs.length === 0) {
        const initial = data.files.includes('src/App.tsx') ? 'src/App.tsx' : data.files[0];
        void openFile(initial);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load workspace files.');
    }
  }, [authFetch, openFile, onError, tabs.length]);

  useEffect(() => {
    void loadWorkspaceFiles();
  }, []);

  // Load backups when Backups drawer opens or activePath changes
  const loadBackups = useCallback(async () => {
    setLoadingBackups(true);
    try {
      const query =
        backupScope === 'file' && activePath ? `?path=${encodeURIComponent(activePath)}` : '';
      const { ok, data } = await authFetch<{ backups?: FileBackupRecord[]; message?: string }>(
        `/api/admin/backups${query}`
      );
      if (ok && Array.isArray(data.backups)) {
        setBackups(data.backups);
      }
    } catch {
      // non-fatal
    } finally {
      setLoadingBackups(false);
    }
  }, [authFetch, backupScope, activePath]);

  useEffect(() => {
    if (rightOpen && rightTab === 'backups') {
      void loadBackups();
    }
  }, [rightOpen, rightTab, loadBackups]);

  const focusLineInEditor = (content: string, lineNumber: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const lines = content.split(/\r?\n/);
    const clampedLine = Math.max(1, Math.min(lineNumber, lines.length));
    let offset = 0;
    for (let i = 0; i < clampedLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    ta.focus();
    ta.setSelectionRange(offset, offset + (lines[clampedLine - 1]?.length || 0));
    const lineHeightPx = Math.round(fontSize * 1.6);
    const targetScroll = Math.max(0, (clampedLine - 5) * lineHeightPx);
    ta.scrollTop = targetScroll;
    if (highlightPreRef.current) highlightPreRef.current.scrollTop = targetScroll;
    if (gutterRef.current) gutterRef.current.scrollTop = targetScroll;
    setCursorPos({ line: clampedLine, col: 1 });
  };

  // Run Syntax / TypeScript / Build Check
  const runCodeCheck = useCallback(
    async (mode: 'syntax' | 'typecheck' | 'build', targetTab?: OpenTabState): Promise<boolean> => {
      const tabToUse = targetTab || activeTab;
      setCheckingCode(mode);
      setDiagnostics([]);
      setCheckSummary(null);
      setCheckPassed(null);
      try {
        const payload =
          tabToUse && !tabToUse.loading
            ? {
                mode,
                path: tabToUse.path,
                contentBase64: encodeUtf8Base64(tabToUse.content),
              }
            : { mode };

        const { ok, data } = await authFetch<{
          ok?: boolean;
          diagnostics?: CodeDiagnostic[];
          summary?: string;
          message?: string;
        }>('/api/admin/check', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        if (!ok && !Array.isArray(data.diagnostics)) {
          throw new Error(data.message || 'Check request failed.');
        }

        const diags = Array.isArray(data.diagnostics) ? data.diagnostics : [];
        setDiagnostics(diags);
        setCheckSummary(data.summary || null);
        const passed = Boolean(data.ok);
        setCheckPassed(passed);
        return passed;
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Unable to run code check.');
        return false;
      } finally {
        setCheckingCode(null);
      }
    },
    [activeTab, authFetch, onError]
  );

  // Load unified single-page code bundle
  const loadUnifiedBundle = useCallback(
    async (scope: 'core' | 'all' = unifiedScope) => {
      setLoadingUnified(true);
      try {
        const { ok, data } = await authFetch<{
          scope?: 'core' | 'all';
          fileCount?: number;
          sections?: UnifiedSectionRef[];
          contentBase64?: string;
          devMode?: boolean;
          message?: string;
        }>('/api/admin/bundle/read', {
          method: 'POST',
          body: JSON.stringify({ scope }),
        });

        if (!ok || typeof data.contentBase64 !== 'string') {
          throw new Error(data.message || 'تعذر تحميل الكود الموحد.');
        }

        const decoded = decodeUtf8Base64(data.contentBase64);
        setUnifiedScope(scope);
        setUnifiedContent(decoded);
        setUnifiedSavedContent(decoded);
        setUnifiedSections(Array.isArray(data.sections) ? data.sections : []);
        if (typeof data.devMode === 'boolean') setDevMode(data.devMode);
      } catch (err) {
        onError(err instanceof Error ? err.message : 'تعذر تحميل الكود الموحد.');
      } finally {
        setLoadingUnified(false);
      }
    },
    [authFetch, unifiedScope, onError]
  );

  // Save unified single-page code bundle back to all modified files
  const handleSaveUnifiedBundle = useCallback(async () => {
    if (loadingUnified || !unifiedContent) return;
    setSavingUnified(true);
    setDiagnostics([]);
    setCheckSummary(null);
    setCheckPassed(null);
    try {
      const { ok, data } = await authFetch<{
        saved?: boolean;
        updatedFiles?: string[];
        totalParsed?: number;
        diagnostics?: CodeDiagnostic[];
        message?: string;
      }>('/api/admin/bundle/save', {
        method: 'POST',
        body: JSON.stringify({
          contentBase64: encodeUtf8Base64(unifiedContent),
          checkSyntax: checkBeforeSave,
        }),
      });

      if (!ok || !data.saved) {
        if (Array.isArray(data.diagnostics) && data.diagnostics.length > 0) {
          setDiagnostics(data.diagnostics);
          setCheckSummary(data.message || 'تم العثور على أخطاء برمجية في الكود الموحد.');
          setCheckPassed(false);
        }
        throw new Error(data.message || 'فشل حفظ الكود الموحد.');
      }

      setUnifiedSavedContent(unifiedContent);
      const updated = Array.isArray(data.updatedFiles) ? data.updatedFiles : [];
      if (updated.length > 0) {
        setCheckPassed(true);
        setCheckSummary(`تم حفظ ${updated.length} ملف بنجاح: ${updated.join(', ')}`);
        onNotify(`تم حفظ الكود الموحد وتحديث (${updated.join(', ')}) مع نسخ احتياطية تلقائية.`);
        // Reload unified metadata & keep any open tabs synced
        void loadUnifiedBundle(unifiedScope);
        setTabs((prev) => prev.filter((t) => !updated.includes(t.path)));
        setPreviewKey((k) => k + 1);
      } else {
        onNotify('لا توجد تغييرات جديدة للحفظ في الكود الموحد.');
      }
      if (rightOpen && rightTab === 'backups') {
        void loadBackups();
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'فشل حفظ الكود الموحد.');
    } finally {
      setSavingUnified(false);
    }
  }, [
    loadingUnified,
    unifiedContent,
    authFetch,
    checkBeforeSave,
    onNotify,
    loadUnifiedBundle,
    unifiedScope,
    rightOpen,
    rightTab,
    loadBackups,
    onError,
  ]);

  // Save current tab (optionally checking syntax first)
  const handleSaveActiveTab = useCallback(
    async (reloadPreviewAfter = false) => {
      if (!activeTab || activeTab.loading) return;
      setSavingFile(true);
      try {
        if (checkBeforeSave) {
          const syntaxOk = await runCodeCheck('syntax', activeTab);
          if (!syntaxOk) {
            onError(`تم إيقاف الحفظ لوجود أخطاء في ${activeTab.path}. راجع لوحة الأخطاء بالأسفل.`);
            return;
          }
        }

        const { ok, data } = await authFetch<{
          saved?: boolean;
          devMode?: boolean;
          message?: string;
        }>('/api/admin/file/save', {
          method: 'POST',
          body: JSON.stringify({
            path: activeTab.path,
            contentBase64: encodeUtf8Base64(activeTab.content),
          }),
        });

        if (!ok || !data.saved) {
          throw new Error(data.message || 'Unable to save source file.');
        }

        setTabs((prev) =>
          prev.map((t) =>
            t.path === activeTab.path ? { ...t, savedContent: activeTab.content } : t
          )
        );
        onNotify(
          data.devMode
            ? `تم حفظ ${activeTab.path} وتخزين نسخة احتياطية تلقائية.`
            : `تم حفظ ${activeTab.path} في مساحة العمل.`
        );
        if (rightOpen && rightTab === 'backups') {
          void loadBackups();
        }
        if (reloadPreviewAfter || centerMode === 'split' || (rightOpen && rightTab === 'preview')) {
          setPreviewKey((k) => k + 1);
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Unable to save source file.');
      } finally {
        setSavingFile(false);
      }
    },
    [
      activeTab,
      checkBeforeSave,
      runCodeCheck,
      authFetch,
      onError,
      onNotify,
      rightOpen,
      rightTab,
      loadBackups,
      centerMode,
    ]
  );

  // Keyboard shortcuts: Ctrl/Cmd+S to save, Ctrl/Cmd+F to search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (centerMode === 'unified') {
          void handleSaveUnifiedBundle();
        } else {
          void handleSaveActiveTab(false);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [centerMode, handleSaveActiveTab, handleSaveUnifiedBundle]);

  // Live preview CSS injection into same-origin iframe
  const injectLiveCssIntoIframe = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.head) return;
      let styleEl = doc.getElementById('haven-live-preview-override') as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = 'haven-live-preview-override';
        doc.head.appendChild(styleEl);
      }
      styleEl.textContent = customCssDraft;
    } catch {
      // Ignore cross-origin frame access if ever restricted
    }
  }, [customCssDraft]);

  useEffect(() => {
    injectLiveCssIntoIframe();
  }, [injectLiveCssIntoIframe, previewKey, centerMode, rightTab, rightOpen]);

  // Visual theme update handler
  const applyVisualThemeUpdate = (patch: Partial<VisualThemeSettings>) => {
    const next: VisualThemeSettings = { ...visualTheme, ...patch };
    setVisualTheme(next);
    const merged = mergeVisualThemeIntoCss(customCssDraft, next);
    setCustomCssDraft(merged);
  };

  // Sync Visual Theme into src/index.css code tab
  const applyVisualThemeToIndexCss = async () => {
    await openFile('src/index.css');
    const generated = mergeVisualThemeIntoCss('', visualTheme);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.path !== 'src/index.css') return t;
        const marker = '/* HAVEN_VISUAL_STUDIO_START */';
        const endMarker = '/* HAVEN_VISUAL_STUDIO_END */';
        const sIdx = t.content.indexOf(marker);
        const eIdx = t.content.indexOf(endMarker);
        let nextContent: string;
        if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
          nextContent =
            t.content.slice(0, sIdx) + generated + t.content.slice(eIdx + endMarker.length);
        } else {
          nextContent = `${t.content.trimEnd()}\n\n${generated}\n`;
        }
        return { ...t, content: nextContent };
      })
    );
    setCenterMode('code');
    onNotify('تم إدراج متغيرات الألوان والخطوط في src/index.css — اضغط حفظ للاعتماد الدائم.');
  };

  // Insert snippet or update active code content
  const updateActiveContent = (nextContent: string) => {
    if (centerMode === 'unified') {
      setUnifiedContent(nextContent);
      return;
    }
    if (!activeTab) return;
    setTabs((prev) =>
      prev.map((t) => (t.path === activeTab.path ? { ...t, content: nextContent } : t))
    );
  };

  const insertSnippetAtCursor = (snippet: SnippetTemplate) => {
    const targetText = centerMode === 'unified' ? unifiedContent : activeTab?.content;
    if (targetText === undefined) return;
    const ta = textareaRef.current;
    if (!ta) {
      updateActiveContent(`${targetText}\n${snippet.code}`);
      onNotify(`تمت إضافة "${snippet.title}" في نهاية الكود.`);
      return;
    }
    const start = ta.selectionStart ?? targetText.length;
    const end = ta.selectionEnd ?? start;
    const updated =
      targetText.slice(0, start) + snippet.code + targetText.slice(end);
    updateActiveContent(updated);
    if (centerMode !== 'unified') {
      setCenterMode('code');
    }
    window.setTimeout(() => {
      ta.focus();
      const pos = start + snippet.code.length;
      ta.setSelectionRange(pos, pos);
    }, 30);
    onNotify(
      centerMode === 'unified'
        ? `تم إدراج "${snippet.title}" في الكود الموحد.`
        : `تم إدراج "${snippet.title}" داخل ${activeTab?.path}.`
    );
  };

  // File Tree actions
  const submitFileAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileActionModal) return;
    setRunningFileOp(true);
    try {
      const target = fileActionInput.trim();
      if (fileActionModal.type === 'create-file') {
        const { ok, data } = await authFetch<{
          created?: boolean;
          path?: string;
          content?: string;
          files?: string[];
          folders?: string[];
          entries?: FileEntryMeta[];
          message?: string;
        }>('/api/admin/file/create', {
          method: 'POST',
          body: JSON.stringify({ kind: 'file', path: target }),
        });
        if (!ok || !data.created || !data.path) {
          throw new Error(data.message || 'Unable to create file.');
        }
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.entries) setEntries(data.entries);
        setTabs((prev) => [
          ...prev.filter((t) => t.path !== data.path),
          {
            path: data.path!,
            content: data.content || '',
            savedContent: data.content || '',
            protected: false,
            loading: false,
          },
        ]);
        setActivePath(data.path);
        onNotify(`تم إنشاء الملف ${data.path}`);
      } else if (fileActionModal.type === 'create-folder') {
        const { ok, data } = await authFetch<{
          created?: boolean;
          path?: string;
          files?: string[];
          folders?: string[];
          entries?: FileEntryMeta[];
          message?: string;
        }>('/api/admin/file/create', {
          method: 'POST',
          body: JSON.stringify({ kind: 'folder', path: target }),
        });
        if (!ok || !data.created || !data.path) {
          throw new Error(data.message || 'Unable to create folder.');
        }
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.entries) setEntries(data.entries);
        setExpandedFolders((prev) => new Set([...prev, data.path!]));
        onNotify(`تم إنشاء المجلد ${data.path}`);
      } else if (fileActionModal.type === 'rename') {
        const { ok, data } = await authFetch<{
          renamed?: boolean;
          fromPath?: string;
          toPath?: string;
          files?: string[];
          folders?: string[];
          entries?: FileEntryMeta[];
          message?: string;
        }>('/api/admin/file/rename', {
          method: 'POST',
          body: JSON.stringify({ fromPath: fileActionModal.fromPath, toPath: target }),
        });
        if (!ok || !data.renamed || !data.toPath) {
          throw new Error(data.message || 'Unable to rename file.');
        }
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.entries) setEntries(data.entries);
        setTabs((prev) =>
          prev.map((t) => (t.path === fileActionModal.fromPath ? { ...t, path: data.toPath! } : t))
        );
        if (activePath === fileActionModal.fromPath) setActivePath(data.toPath);
        onNotify(`تمت إعادة تسمية الملف إلى ${data.toPath}`);
      } else if (fileActionModal.type === 'duplicate') {
        const { ok, data } = await authFetch<{
          duplicated?: boolean;
          path?: string;
          content?: string;
          files?: string[];
          folders?: string[];
          entries?: FileEntryMeta[];
          message?: string;
        }>('/api/admin/file/duplicate', {
          method: 'POST',
          body: JSON.stringify({ fromPath: fileActionModal.fromPath, toPath: target }),
        });
        if (!ok || !data.duplicated || !data.path) {
          throw new Error(data.message || 'Unable to duplicate file.');
        }
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.entries) setEntries(data.entries);
        setTabs((prev) => [
          ...prev,
          {
            path: data.path!,
            content: data.content || '',
            savedContent: data.content || '',
            protected: false,
            loading: false,
          },
        ]);
        setActivePath(data.path);
        onNotify(`تم نسخ الملف إلى ${data.path}`);
      } else if (fileActionModal.type === 'delete') {
        const { ok, data } = await authFetch<{
          deleted?: boolean;
          path?: string;
          files?: string[];
          folders?: string[];
          entries?: FileEntryMeta[];
          message?: string;
        }>('/api/admin/file/delete', {
          method: 'POST',
          body: JSON.stringify({ path: fileActionModal.targetPath }),
        });
        if (!ok || !data.deleted) {
          throw new Error(data.message || 'Unable to delete file.');
        }
        if (data.files) setFiles(data.files);
        if (data.folders) setFolders(data.folders);
        if (data.entries) setEntries(data.entries);
        setFavorites((prev) => prev.filter((p) => p !== fileActionModal.targetPath));
        const remainingTabs = tabs.filter((t) => t.path !== fileActionModal.targetPath);
        setTabs(remainingTabs);
        if (activePath === fileActionModal.targetPath) {
          setActivePath(remainingTabs[0]?.path || data.files?.[0] || '');
        }
        onNotify(`تم حذف ${fileActionModal.targetPath} مع حفظ نسخة احتياطية قبل الحذف.`);
      }
      setFileActionModal(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'File operation failed.');
    } finally {
      setRunningFileOp(false);
    }
  };

  // Restore backup snapshot
  const handleRestoreBackup = async (snap: FileBackupRecord) => {
    try {
      const { ok, data } = await authFetch<{
        restored?: boolean;
        path?: string;
        content?: string;
        files?: string[];
        folders?: string[];
        entries?: FileEntryMeta[];
        message?: string;
      }>('/api/admin/backups/restore', {
        method: 'POST',
        body: JSON.stringify({ id: snap.id }),
      });
      if (!ok || !data.restored || typeof data.content !== 'string' || !data.path) {
        throw new Error(data.message || 'Unable to restore snapshot.');
      }
      if (data.files) setFiles(data.files);
      if (data.folders) setFolders(data.folders);
      if (data.entries) setEntries(data.entries);
      setTabs((prev) => {
        const exists = prev.some((t) => t.path === data.path);
        if (exists) {
          return prev.map((t) =>
            t.path === data.path
              ? { ...t, content: data.content!, savedContent: data.content!, loading: false }
              : t
          );
        }
        return [
          ...prev,
          {
            path: data.path!,
            content: data.content!,
            savedContent: data.content!,
            protected: false,
            loading: false,
          },
        ];
      });
      setActivePath(data.path);
      setDiffCompareSnapshot(null);
      setCenterMode('code');
      onNotify(`تمت استعادة ${data.path} من النسخة الاحتياطية بنجاح.`);
      void loadBackups();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to restore backup snapshot.');
    }
  };

  // Project-wide search
  const handleProjectSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projectSearchQuery.trim().length < 2) return;
    setSearchingProject(true);
    try {
      const { ok, data } = await authFetch<{
        matches?: SearchMatch[];
        message?: string;
      }>('/api/admin/search', {
        method: 'POST',
        body: JSON.stringify({ query: projectSearchQuery.trim() }),
      });
      if (!ok) throw new Error(data.message || 'Search failed.');
      setProjectSearchResults(Array.isArray(data.matches) ? data.matches : []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Project search failed.');
    } finally {
      setSearchingProject(false);
    }
  };

  // In-file / unified find & replace
  const currentEditableText =
    centerMode === 'unified' ? unifiedContent : activeTab?.content || '';
  const isUnifiedDirty = unifiedContent !== unifiedSavedContent;

  const activeLines = useMemo(
    () => (currentEditableText ? currentEditableText.split(/\r?\n/) : []),
    [currentEditableText]
  );

  const findMatchCount = useMemo(() => {
    if (!currentEditableText || !findQuery) return 0;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (currentEditableText.match(new RegExp(escaped, 'gi')) || []).length;
  }, [currentEditableText, findQuery]);

  const handleFindNext = () => {
    if (!currentEditableText || !findQuery || !textareaRef.current) return;
    const ta = textareaRef.current;
    const lowerContent = currentEditableText.toLowerCase();
    const needle = findQuery.toLowerCase();
    const startAt = ta.selectionEnd ?? 0;
    let idx = lowerContent.indexOf(needle, startAt);
    if (idx === -1) idx = lowerContent.indexOf(needle, 0);
    if (idx !== -1) {
      ta.focus();
      ta.setSelectionRange(idx, idx + findQuery.length);
      const lineNum = currentEditableText.slice(0, idx).split(/\r?\n/).length;
      const lineHeightPx = Math.round(fontSize * 1.6);
      const scroll = Math.max(0, (lineNum - 5) * lineHeightPx);
      ta.scrollTop = scroll;
      if (highlightPreRef.current) highlightPreRef.current.scrollTop = scroll;
      if (gutterRef.current) gutterRef.current.scrollTop = scroll;
    }
  };

  const handleReplaceAll = () => {
    if (!currentEditableText || !findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = currentEditableText.replace(new RegExp(escaped, 'g'), replaceQuery);
    updateActiveContent(next);
    onNotify(
      centerMode === 'unified'
        ? `تم استبدال "${findQuery}" في الكود الموحد.`
        : `تم استبدال "${findQuery}" في ${activeTab?.path}.`
    );
  };

  // Computed Tree
  const entriesMap = useMemo(() => {
    const m = new Map<string, FileEntryMeta>();
    for (const item of entries) m.set(item.path, item);
    return m;
  }, [entries]);

  const filteredFiles = useMemo(() => {
    const q = treeFilter.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.toLowerCase().includes(q));
  }, [files, treeFilter]);

  const treeNodes = useMemo(
    () => buildFileTree(filteredFiles, treeFilter.trim() ? [] : folders, entriesMap),
    [filteredFiles, folders, entriesMap, treeFilter]
  );

  // Diff calculation
  const diffBaseText = diffCompareSnapshot
    ? diffCompareSnapshot.content
    : activeTab?.savedContent || '';
  const diffLines = useMemo(
    () => (activeTab ? computeLineDiff(diffBaseText, activeTab.content) : []),
    [activeTab, diffBaseText]
  );
  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const d of diffLines) {
      if (d.type === 'added') added++;
      if (d.type === 'removed') removed++;
    }
    return { added, removed };
  }, [diffLines]);

  const syncEditorScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightPreRef.current) {
      highlightPreRef.current.scrollTop = ta.scrollTop;
      highlightPreRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorStats = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    const before = currentEditableText.slice(0, pos);
    const linesBefore = before.split(/\r?\n/);
    setCursorPos({
      line: linesBefore.length,
      col: (linesBefore[linesBefore.length - 1]?.length || 0) + 1,
    });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && (centerMode === 'unified' || activeTab)) {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart ?? 0;
      const end = ta.selectionEnd ?? start;
      const next = currentEditableText.slice(0, start) + '  ' + currentEditableText.slice(end);
      updateActiveContent(next);
      window.setTimeout(() => {
        ta.setSelectionRange(start + 2, start + 2);
      }, 0);
    }
  };

  const toggleFavorite = (filePath: string) => {
    setFavorites((prev) =>
      prev.includes(filePath) ? prev.filter((p) => p !== filePath) : [filePath, ...prev]
    );
  };

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  };

  const closeTab = (pathToClose: string) => {
    const nextTabs = tabs.filter((t) => t.path !== pathToClose);
    setTabs(nextTabs);
    if (activePath === pathToClose) {
      setActivePath(nextTabs[nextTabs.length - 1]?.path || '');
    }
  };

  const renderTreeNodes = (nodes: TreeNode[], depth = 0) =>
    nodes.map((node) => {
      if (node.kind === 'folder') {
        const isOpen = treeFilter.trim().length > 0 || expandedFolders.has(node.path);
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              className="w-full flex items-center gap-1.5 py-1 pr-2 text-left text-xs text-slate-300 hover:bg-slate-800/80 rounded-md transition-colors"
            >
              {isOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              {isOpen ? (
                <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              )}
              <span className="truncate font-mono text-[11px]">{node.name}</span>
            </button>
            {isOpen && <div>{renderTreeNodes(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const isSelected = activePath === node.path;
      const isFav = favorites.includes(node.path);
      const isProtected = Boolean(node.meta?.protected);
      const openTab = tabs.find((t) => t.path === node.path);
      const dirty = openTab ? isDirty(openTab) : false;

      return (
        <div
          key={node.path}
          style={{ paddingLeft: `${depth * 12 + 10}px` }}
          className={`group flex items-center justify-between gap-1 py-1 pr-1.5 rounded-md transition-colors ${
            isSelected
              ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-500/40'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <button
            type="button"
            onClick={() => void openFile(node.path)}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
          >
            <FileCode2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate font-mono text-[11px]">{node.name}</span>
            {dirty && <span className="text-amber-400 font-bold text-xs shrink-0">*</span>}
          </button>

          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 shrink-0">
            <button
              type="button"
              title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
              onClick={() => toggleFavorite(node.path)}
              className={`p-1 rounded hover:bg-slate-700 ${
                isFav ? 'text-amber-400 opacity-100' : 'text-slate-400'
              }`}
            >
              <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400' : ''}`} />
            </button>
            {!isProtected && (
              <>
                <button
                  type="button"
                  title="إعادة تسمية"
                  onClick={() => {
                    setFileActionInput(node.path);
                    setFileActionModal({
                      type: 'rename',
                      fromPath: node.path,
                      initialPath: node.path,
                    });
                  }}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="نسخ الملف"
                  onClick={() => {
                    const extIdx = node.path.lastIndexOf('.');
                    const copyName =
                      extIdx !== -1
                        ? `${node.path.slice(0, extIdx)}Copy${node.path.slice(extIdx)}`
                        : `${node.path}Copy`;
                    setFileActionInput(copyName);
                    setFileActionModal({
                      type: 'duplicate',
                      fromPath: node.path,
                      initialPath: copyName,
                    });
                  }}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="حذف الملف"
                  onClick={() => {
                    setFileActionInput('');
                    setFileActionModal({ type: 'delete', targetPath: node.path });
                  }}
                  className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-950/60"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>
      );
    });

  const lineHeightPx = Math.round(fontSize * 1.6);

  return (
    <div className="flex flex-col h-full min-h-[540px] bg-slate-950 text-slate-100 border border-slate-800 rounded-xl overflow-hidden">
      {/* Top Studio Command Bar */}
      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            title={leftOpen ? 'إخفاء شجرة الملفات' : 'إظهار شجرة الملفات'}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setCenterMode('code')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                centerMode === 'code'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>ملفات منفصلة</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCenterMode('unified');
                if (!unifiedContent && !loadingUnified) {
                  void loadUnifiedBundle(unifiedScope);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                centerMode === 'unified'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>الكود الموحد (صفحة واحدة)</span>
              {isUnifiedDirty && (
                <span className="text-amber-300 font-bold">•</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCenterMode('builder')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                centerMode === 'builder'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>سحب وإفلات وعناوين</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDiffCompareSnapshot(null);
                setCenterMode('diff');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                centerMode === 'diff'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>مقارنة</span>
              {activeTab && isDirty(activeTab) && (
                <span className="text-[10px] font-mono text-amber-300 tabular-nums">
                  +{diffStats.added}/-{diffStats.removed}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCenterMode('split')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                centerMode === 'split'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>كود + معاينة</span>
            </button>
          </div>

          {centerMode !== 'builder' && (
            <button
              type="button"
              onClick={() => setFindOpen((v) => !v)}
              title="بحث واستبدال داخل الكود (Ctrl+F)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap ${
                findOpen
                  ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>بحث/استبدال</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {centerMode !== 'builder' && (
            <>
              <label className="hidden xl:inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-slate-300 border border-slate-800 rounded-lg bg-slate-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkBeforeSave}
                  onChange={(e) => setCheckBeforeSave(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>فحص تلقائي قبل الحفظ</span>
              </label>

              {centerMode !== 'unified' && (
                <button
                  type="button"
                  disabled={checkingCode !== null || !activeTab}
                  onClick={() => void runCodeCheck('syntax')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 text-sky-400" />
                  <span>{checkingCode === 'syntax' ? 'جاري الفحص...' : 'فحص الملف'}</span>
                </button>
              )}

              <button
                type="button"
                disabled={checkingCode !== null}
                onClick={() => void runCodeCheck('typecheck')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-amber-400" />
                <span>{checkingCode === 'typecheck' ? 'فحص TS...' : 'فحص المشروع'}</span>
              </button>

              <button
                type="button"
                disabled={checkingCode !== null}
                onClick={() => void runCodeCheck('build')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                <span>{checkingCode === 'build' ? 'جاري البناء...' : 'فحص البناء'}</span>
              </button>

              {centerMode === 'unified' ? (
                <button
                  type="button"
                  disabled={loadingUnified || !unifiedContent || savingUnified}
                  onClick={() => void handleSaveUnifiedBundle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingUnified ? 'جاري الحفظ...' : 'حفظ الكود الموحد'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!activeTab || activeTab.loading || savingFile}
                  onClick={() => void handleSaveActiveTab(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingFile ? 'جاري الحفظ...' : 'حفظ الكود'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setRightOpen((v) => !v)}
                title={rightOpen ? 'إخفاء اللوحة المساعدة' : 'إظهار اللوحة المساعدة'}
                className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'تصغير نافذة المحرر' : 'تكبير المحرر بملء الشاشة'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>تصغير</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>ملء الشاشة</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Workspace Body */}
      {centerMode === 'builder' ? (
        <DragDropBuilderCanvas
          builderData={builderData}
          onChangeBuilderData={onChangeBuilderData}
          savingSiteConfig={savingSiteConfig}
          onPublishSiteConfig={onPublishSiteConfig}
          customCssDraft={customCssDraft}
          siteNameDraft={siteNameDraft}
          announcementDraft={announcementDraft}
        />
      ) : (
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Mobile Pane Switcher */}
        <div className="lg:hidden px-2.5 py-2 border-b border-slate-800 bg-slate-900 grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('files')}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
              mobilePane === 'files'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            الملفات
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
              mobilePane === 'editor'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            المحرر
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('tools')}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold ${
              mobilePane === 'tools'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            الشكل والأدوات
          </button>
        </div>

        {/* LEFT SIDEBAR: Explorer & Project Search */}
        {(leftOpen || mobilePane === 'files') && (
          <aside
            className={`${
              mobilePane === 'files' ? 'flex flex-1 lg:flex-none' : 'hidden'
            } ${
              leftOpen ? 'lg:flex' : 'lg:hidden'
            } w-full lg:w-64 xl:w-72 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/70 flex-col shrink-0 min-h-0`}
          >
            {/* Explorer Mode Switch + Actions */}
            <div className="p-2 border-b border-slate-800 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setExplorerMode('tree')}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md ${
                      explorerMode === 'tree'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    الملفات
                  </button>
                  <button
                    type="button"
                    onClick={() => setExplorerMode('search')}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md ${
                      explorerMode === 'search'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    بحث شامل
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="إنشاء ملف جديد"
                    onClick={() => {
                      setFileActionInput('src/components/NewSection.tsx');
                      setFileActionModal({
                        type: 'create-file',
                        initialPath: 'src/components/NewSection.tsx',
                      });
                    }}
                    className="p-1.5 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="إنشاء مجلد جديد"
                    onClick={() => {
                      setFileActionInput('src/custom');
                      setFileActionModal({ type: 'create-folder', initialPath: 'src/custom' });
                    }}
                    className="p-1.5 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="تحديث الشجرة"
                    onClick={() => void loadWorkspaceFiles()}
                    className="p-1.5 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {explorerMode === 'tree' ? (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={treeFilter}
                    onChange={(e) => setTreeFilter(e.target.value)}
                    placeholder="تصفية اسم الملف..."
                    dir="auto"
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              ) : (
                <form onSubmit={handleProjectSearch} className="flex gap-1">
                  <input
                    type="text"
                    value={projectSearchQuery}
                    onChange={(e) => setProjectSearchQuery(e.target.value)}
                    placeholder="ابحث في كل أكواد المشروع..."
                    dir="auto"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={searchingProject}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {searchingProject ? '...' : 'بحث'}
                  </button>
                </form>
              )}
            </div>

            {/* Explorer Content */}
            <div className="flex-1 overflow-y-auto p-2 space-y-3" dir="ltr">
              {explorerMode === 'tree' ? (
                <>
                  {/* Quick Access & Favorites */}
                  {favorites.length > 0 && (
                    <div className="space-y-1">
                      <p
                        dir="rtl"
                        className="px-2 text-[11px] font-semibold text-amber-400/90 flex items-center gap-1"
                      >
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>الوصول السريع والمفضلة</span>
                      </p>
                      <div className="space-y-0.5">
                        {favorites
                          .filter((fav) => files.includes(fav))
                          .map((fav) => {
                            const name = fav.split('/').pop() || fav;
                            return (
                              <div
                                key={`fav-${fav}`}
                                className={`group flex items-center justify-between gap-1 px-2 py-1 rounded-md ${
                                  activePath === fav
                                    ? 'bg-emerald-600/20 text-emerald-200'
                                    : 'text-slate-300 hover:bg-slate-800/70'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => void openFile(fav)}
                                  className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
                                >
                                  <FileCode2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <span className="truncate font-mono text-[11px]">{name}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(fav)}
                                  title="إزالة من المفضلة"
                                  className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-amber-400"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Full Folder Tree */}
                  <div className="space-y-1">
                    <p dir="rtl" className="px-2 text-[11px] font-semibold text-slate-400">
                      شجرة ملفات الموقع ({files.length})
                    </p>
                    <div className="space-y-0.5">{renderTreeNodes(treeNodes)}</div>
                  </div>
                </>
              ) : (
                <div className="space-y-1.5" dir="ltr">
                  {projectSearchResults.length === 0 ? (
                    <p dir="rtl" className="p-3 text-center text-xs text-slate-500">
                      اكتب كلمة للبحث في جميع ملفات src و index.html.
                    </p>
                  ) : (
                    projectSearchResults.map((m, i) => (
                      <button
                        key={`${m.path}-${m.line}-${i}`}
                        type="button"
                        onClick={() => void openFile(m.path, m.line)}
                        className="w-full text-left p-2 rounded-lg border border-slate-800 bg-slate-950 hover:border-emerald-600/60 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-emerald-400 truncate">{m.path}</span>
                          <span className="text-slate-500 tabular-nums shrink-0">:{m.line}</span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-300 truncate">{m.preview}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTER WORKSPACE: Tabs / Unified Header + Editor / Diff / Split Preview + Diagnostics */}
        <div
          className={`${
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'
          } flex-1 min-w-0 flex-col bg-slate-950 overflow-hidden`}
        >
          {centerMode === 'unified' ? (
            <div className="px-3 py-2 bg-slate-900/90 border-b border-slate-800 space-y-2 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => void loadUnifiedBundle('core')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md ${
                        unifiedScope === 'core'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      الصفحات الأساسية ({unifiedScope === 'core' ? unifiedSections.length || 9 : 9})
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadUnifiedBundle('all')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md ${
                        unifiedScope === 'all'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      كل ملفات الموقع
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={loadingUnified}
                    onClick={() => void loadUnifiedBundle(unifiedScope)}
                    title="إعادة تحميل الكود الموحد"
                    className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingUnified ? 'animate-spin' : ''}`} />
                  </button>
                  <span className="text-[11px] text-slate-400">
                    كل الكود في صفحة واحدة — عدّل ما تريد بدون حذف الفواصل بين الملفات ثم اضغط حفظ.
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                    className="px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                  >
                    A-
                  </button>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">{fontSize}px</span>
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                    className="px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                  >
                    A+
                  </button>
                  {isUnifiedDirty && (
                    <button
                      type="button"
                      onClick={() => setUnifiedContent(unifiedSavedContent)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-amber-500/40 text-amber-300 hover:bg-amber-950/40"
                    >
                      <Undo2 className="w-3 h-3" />
                      <span>تراجع</span>
                    </button>
                  )}
                </div>
              </div>

              {unifiedSections.length > 0 && (
                <div dir="ltr" className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span dir="rtl" className="text-[10px] text-slate-500 shrink-0">
                    انتقال سريع:
                  </span>
                  {unifiedSections.map((sec) => (
                    <button
                      key={sec.path}
                      type="button"
                      onClick={() => focusLineInEditor(unifiedContent, sec.startLine)}
                      className="px-2 py-0.5 text-[10px] font-mono rounded border border-slate-800 bg-slate-950 text-emerald-300 hover:border-emerald-500/60 shrink-0"
                    >
                      {sec.path.split('/').pop()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              dir="ltr"
              className="flex items-center justify-between gap-2 px-2 py-1.5 bg-slate-900/90 border-b border-slate-800 overflow-x-auto shrink-0"
            >
              <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
                {tabs.map((tab) => {
                  const active = tab.path === activePath;
                  const dirty = isDirty(tab);
                  const shortName = tab.path.split('/').pop() || tab.path;
                  return (
                    <div
                      key={tab.path}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono shrink-0 ${
                        active
                          ? 'bg-slate-950 border-emerald-500/60 text-white'
                          : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePath(tab.path)}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span>{shortName}</span>
                        {dirty && (
                          <span className="text-amber-400 font-bold" title="تعديلات غير محفوظة">
                            •
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => closeTab(tab.path)}
                        aria-label={`Close ${tab.path}`}
                        className="p-0.5 rounded hover:bg-slate-800 text-slate-500 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {activeTab && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                    className="px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                  >
                    A-
                  </button>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">{fontSize}px</span>
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                    className="px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                  >
                    A+
                  </button>
                  {isDirty(activeTab) && (
                    <button
                      type="button"
                      onClick={() => updateActiveContent(activeTab.savedContent)}
                      title="التراجع عن تعديلات هذا الملف"
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-amber-500/40 text-amber-300 hover:bg-amber-950/40"
                    >
                      <Undo2 className="w-3 h-3" />
                      <span dir="rtl">تراجع</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Find & Replace Strip */}
          {findOpen && (centerMode === 'unified' || activeTab) && (
            <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder="بحث داخل الكود..."
                dir="auto"
                className="px-2.5 py-1 text-xs rounded-md border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="استبدال بـ..."
                dir="auto"
                className="px-2.5 py-1 text-xs rounded-md border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {findMatchCount} نتيجة
              </span>
              <button
                type="button"
                onClick={handleFindNext}
                className="px-2.5 py-1 text-xs rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                التالي
              </button>
              <button
                type="button"
                onClick={handleReplaceAll}
                className="px-2.5 py-1 text-xs rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
              >
                استبدال الكل
              </button>
              <button
                type="button"
                onClick={() => setFindOpen(false)}
                className="p-1 text-slate-400 hover:text-white ml-auto"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Main Editor / Diff / Split Canvas */}
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* Code or Diff View */}
            {centerMode === 'diff' ? (
              <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-slate-950" dir="ltr">
                <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div dir="rtl" className="flex items-center gap-2 text-slate-300">
                    <GitCompare className="w-4 h-4 text-emerald-400" />
                    <span>
                      {diffCompareSnapshot
                        ? `مقارنة مع نسخة احتياطية (${new Date(diffCompareSnapshot.createdAt).toLocaleString()})`
                        : 'مقارنة المسودة الحالية مع النسخة المحفوظة على الخادم'}
                    </span>
                    <span className="font-mono text-emerald-400 tabular-nums">+{diffStats.added}</span>
                    <span className="font-mono text-rose-400 tabular-nums">-{diffStats.removed}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {diffCompareSnapshot && (
                      <button
                        type="button"
                        onClick={() => setDiffCompareSnapshot(null)}
                        className="px-2 py-1 text-[11px] rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        مقارنة مع المحفوظ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDiffStyle((s) => (s === 'unified' ? 'split' : 'unified'))}
                      className="px-2 py-1 text-[11px] rounded border border-slate-700 text-slate-200 hover:bg-slate-800"
                    >
                      {diffStyle === 'unified' ? 'عرض جنباً إلى جنب' : 'عرض موحد'}
                    </button>
                  </div>
                </div>

                {!activeTab ? (
                  <p dir="rtl" className="p-8 text-center text-xs text-slate-500">
                    اختر ملفاً لعرض مقارنة التعديلات.
                  </p>
                ) : (
                  <div className="flex-1 overflow-auto font-mono text-xs leading-relaxed">
                    {diffStyle === 'unified' ? (
                      diffLines.map((line, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start px-3 py-0.5 whitespace-pre ${
                            line.type === 'added'
                              ? 'bg-emerald-950/60 text-emerald-200'
                              : line.type === 'removed'
                                ? 'bg-rose-950/60 text-rose-200'
                                : 'text-slate-300'
                          }`}
                        >
                          <span className="w-10 text-right pr-2 text-slate-500 select-none tabular-nums shrink-0">
                            {line.oldLine ?? ''}
                          </span>
                          <span className="w-10 text-right pr-2 text-slate-500 select-none tabular-nums shrink-0">
                            {line.newLine ?? ''}
                          </span>
                          <span className="w-4 select-none shrink-0 font-bold">
                            {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                          </span>
                          <span className="flex-1">{line.text}</span>
                        </div>
                      ))
                    ) : (
                      <div className="grid grid-cols-2 divide-x divide-slate-800 min-w-[720px]">
                        <div>
                          {diffLines
                            .filter((d) => d.type !== 'added')
                            .map((d, i) => (
                              <div
                                key={`l-${i}`}
                                className={`flex px-2 py-0.5 whitespace-pre ${
                                  d.type === 'removed'
                                    ? 'bg-rose-950/60 text-rose-200'
                                    : 'text-slate-400'
                                }`}
                              >
                                <span className="w-9 text-right pr-2 text-slate-600 select-none tabular-nums shrink-0">
                                  {d.oldLine ?? ''}
                                </span>
                                <span className="flex-1">{d.text}</span>
                              </div>
                            ))}
                        </div>
                        <div>
                          {diffLines
                            .filter((d) => d.type !== 'removed')
                            .map((d, i) => (
                              <div
                                key={`r-${i}`}
                                className={`flex px-2 py-0.5 whitespace-pre ${
                                  d.type === 'added'
                                    ? 'bg-emerald-950/60 text-emerald-200'
                                    : 'text-slate-200'
                                }`}
                              >
                                <span className="w-9 text-right pr-2 text-slate-600 select-none tabular-nums shrink-0">
                                  {d.newLine ?? ''}
                                </span>
                                <span className="flex-1">{d.text}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 min-w-0 flex flex-col md:flex-row overflow-hidden">
                {/* Syntax-Highlighted Code Editor (supports Single File OR Unified Page Mode) */}
                <div className="flex-1 min-w-0 flex relative bg-slate-950 overflow-hidden" dir="ltr">
                  {centerMode === 'unified' && loadingUnified ? (
                    <div dir="rtl" className="flex-1 flex items-center justify-center text-xs text-slate-400">
                      جاري تجميع كل أكواد الموقع في صفحة واحدة...
                    </div>
                  ) : centerMode !== 'unified' && !activeTab ? (
                    <div dir="rtl" className="flex-1 flex items-center justify-center text-xs text-slate-500">
                      اختر ملفاً من الشجرة لبدء التعديل.
                    </div>
                  ) : centerMode !== 'unified' && activeTab?.loading ? (
                    <div dir="rtl" className="flex-1 flex items-center justify-center text-xs text-slate-400">
                      جاري تحميل محتوى الملف...
                    </div>
                  ) : (
                    <>
                      {/* Line Numbers Gutter */}
                      <div
                        ref={gutterRef}
                        aria-hidden="true"
                        style={{ fontSize: `${fontSize}px`, lineHeight: `${lineHeightPx}px` }}
                        className="w-14 py-3 pr-2.5 text-right font-mono text-slate-500 bg-slate-900/50 border-r border-slate-800/80 select-none overflow-hidden shrink-0 tabular-nums"
                      >
                        {activeLines.map((_, idx) => (
                          <div
                            key={idx}
                            style={{ height: `${lineHeightPx}px` }}
                            className={
                              cursorPos.line === idx + 1 ? 'text-emerald-400 font-semibold' : ''
                            }
                          >
                            {idx + 1}
                          </div>
                        ))}
                      </div>

                      {/* Layered Syntax Overlay + Transparent Editable Textarea */}
                      <div className="flex-1 min-w-0 relative overflow-hidden">
                        <pre
                          ref={highlightPreRef}
                          aria-hidden="true"
                          style={{
                            fontSize: `${fontSize}px`,
                            lineHeight: `${lineHeightPx}px`,
                            tabSize: 2,
                          }}
                          className="absolute inset-0 m-0 p-3 font-mono whitespace-pre overflow-hidden pointer-events-none select-none"
                        >
                          {activeLines.map((lineText, idx) => {
                            const isUnifiedHeader =
                              centerMode === 'unified' &&
                              (lineText.startsWith('/* ==================== [FILE:') ||
                                lineText.startsWith('/* ==================== [END_FILE:'));
                            return (
                              <div
                                key={idx}
                                style={{ height: `${lineHeightPx}px` }}
                                className={
                                  isUnifiedHeader
                                    ? 'bg-emerald-950/60 text-emerald-300 font-semibold -mx-3 px-3'
                                    : cursorPos.line === idx + 1
                                      ? 'bg-slate-800/35 -mx-3 px-3'
                                      : ''
                                }
                              >
                                {isUnifiedHeader ? (
                                  <span>{lineText}</span>
                                ) : activeLines.length > 4800 ? (
                                  <span className="text-slate-100">{lineText || ' '}</span>
                                ) : (
                                  <>
                                    {tokenizeCodeLine(
                                      lineText,
                                      centerMode === 'unified' ? 'src/App.tsx' : activeTab?.path || 'src/App.tsx'
                                    ).map((tok, tIdx) => (
                                      <span key={tIdx} className={TOKEN_COLOR_CLASS[tok.kind]}>
                                        {tok.text}
                                      </span>
                                    ))}
                                    {lineText.length === 0 ? ' ' : null}
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </pre>

                        <textarea
                          ref={textareaRef}
                          value={currentEditableText}
                          onChange={(e) => {
                            updateActiveContent(e.target.value);
                            updateCursorStats();
                          }}
                          onScroll={syncEditorScroll}
                          onClick={updateCursorStats}
                          onKeyUp={updateCursorStats}
                          onKeyDown={handleEditorKeyDown}
                          spellCheck={false}
                          autoCapitalize="off"
                          autoComplete="off"
                          autoCorrect="off"
                          wrap="off"
                          style={{
                            fontSize: `${fontSize}px`,
                            lineHeight: `${lineHeightPx}px`,
                            tabSize: 2,
                          }}
                          className="absolute inset-0 w-full h-full m-0 p-3 font-mono whitespace-pre bg-transparent text-transparent caret-emerald-400 selection:bg-emerald-500/30 resize-none focus:outline-none overflow-auto"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Split Mode Embedded Live Preview */}
                {centerMode === 'split' && (
                  <div className="w-full md:w-[44%] h-[42vh] md:h-auto border-t md:border-t-0 md:border-l border-slate-800 bg-slate-900 flex flex-col shrink-0">
                    <div className="px-3 py-1.5 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-300">معاينة حية للموقع</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewViewport('desktop')}
                          className={`p-1 rounded ${
                            previewViewport === 'desktop'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Monitor className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewViewport('mobile')}
                          className={`p-1 rounded ${
                            previewViewport === 'mobile'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewKey((k) => k + 1)}
                          className="p-1 rounded text-slate-400 hover:text-white"
                          title="إعادة تحميل المعاينة"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-auto bg-slate-950 flex justify-center p-2">
                      <iframe
                        key={previewKey}
                        ref={iframeRef}
                        src="/?preview=1"
                        title="Live Site Preview"
                        onLoad={injectLiveCssIntoIframe}
                        className={`bg-white rounded-lg border border-slate-800 h-full ${
                          previewViewport === 'mobile' ? 'w-[390px]' : 'w-full'
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pre-Save Diagnostics & Build Results Panel */}
          {(diagnostics.length > 0 || checkSummary) && (
            <div className="border-t border-slate-800 bg-slate-900/90 max-h-44 overflow-y-auto shrink-0">
              <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-xs">
                  {checkPassed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  <span className={checkPassed ? 'text-emerald-300 font-medium' : 'text-amber-200 font-medium'}>
                    {checkSummary || 'نتائج فحص الكود'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDiagnostics([]);
                    setCheckSummary(null);
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {diagnostics.length > 0 && (
                <div className="divide-y divide-slate-800/60" dir="ltr">
                  {diagnostics.map((d, idx) => (
                    <button
                      key={`${d.file}-${d.line}-${idx}`}
                      type="button"
                      onClick={() => void openFile(d.file, d.line)}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-800/70 flex items-start gap-2.5 text-xs"
                    >
                      <span
                        className={`font-mono px-1.5 py-0.5 rounded text-[10px] shrink-0 ${
                          d.severity === 'error'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {d.file}:{d.line}:{d.column}
                      </span>
                      <span className="font-mono text-slate-200 break-words">{d.message}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT INSPECTOR DRAWER: Visual Studio, Preview, Snippets, Backups */}
        {(rightOpen || mobilePane === 'tools') && (
          <aside
            className={`${
              mobilePane === 'tools' ? 'flex flex-1 lg:flex-none' : 'hidden'
            } ${
              rightOpen ? 'lg:flex' : 'lg:hidden'
            } w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/70 flex-col shrink-0 min-h-0`}
          >
            <div className="p-1.5 border-b border-slate-800 grid grid-cols-4 gap-1 shrink-0 bg-slate-950/60">
              <button
                type="button"
                onClick={() => setRightTab('visual')}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-md text-[11px] font-medium ${
                  rightTab === 'visual'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>الشكل</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('preview')}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-md text-[11px] font-medium ${
                  rightTab === 'preview'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>المعاينة</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('snippets')}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-md text-[11px] font-medium ${
                  rightTab === 'snippets'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>قوالب</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('backups')}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-md text-[11px] font-medium ${
                  rightTab === 'backups'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>النسخ</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
              {/* TAB 1: VISUAL COLOR, FONT & PAGES STUDIO */}
              {rightTab === 'visual' && (
                <>
                  {/* Branding & Announcement */}
                  <div className="space-y-3 pb-4 border-b border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-white">الهوية والشريط العلوي</h4>
                      <button
                        type="button"
                        disabled={savingSiteConfig}
                        onClick={() => void onPublishSiteConfig()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <Save className="w-3 h-3" />
                        <span>{savingSiteConfig ? 'نشر...' : 'نشر مباشر للجميع'}</span>
                      </button>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-400">اسم الموقع</label>
                      <input
                        type="text"
                        value={siteNameDraft}
                        onChange={(e) => setSiteNameDraft(e.target.value)}
                        maxLength={60}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-400">شريط الإعلان العلوي</label>
                      <input
                        type="text"
                        value={announcementDraft}
                        onChange={(e) => setAnnouncementDraft(e.target.value)}
                        maxLength={200}
                        placeholder="اتركه فارغاً لإخفاء الشريط"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Theme Presets & Colors */}
                  <div className="space-y-3 pb-4 border-b border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-white">الألوان والثيمات الجاهزة</h4>
                      <button
                        type="button"
                        onClick={() => applyVisualThemeUpdate(DEFAULT_VISUAL_THEME)}
                        className="text-[11px] text-slate-400 hover:text-white"
                      >
                        إعادة ضبط
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5">
                      {THEME_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            applyVisualThemeUpdate({ presetId: preset.id, ...preset.settings })
                          }
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                            visualTheme.presetId === preset.id
                              ? 'border-emerald-500 bg-emerald-950/30 text-white'
                              : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span>{preset.label}</span>
                          <span className="flex items-center gap-1">
                            {preset.swatch.map((hex, i) => (
                              <span
                                key={i}
                                style={{ backgroundColor: hex }}
                                className="w-3.5 h-3.5 rounded border border-white/20"
                              />
                            ))}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <label className="space-y-1 block">
                        <span className="text-[11px] text-slate-400 block">اللون الرئيسي</span>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-800 bg-slate-950">
                          <input
                            type="color"
                            value={visualTheme.accentColor || '#059669'}
                            onChange={(e) => applyVisualThemeUpdate({ accentColor: e.target.value })}
                            className="w-6 h-5 bg-transparent cursor-pointer"
                          />
                          <span className="font-mono text-[11px] text-slate-300">
                            {visualTheme.accentColor}
                          </span>
                        </div>
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] text-slate-400 block">لون شريط الإعلان</span>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-800 bg-slate-950">
                          <input
                            type="color"
                            value={visualTheme.bannerBg || '#059669'}
                            onChange={(e) => applyVisualThemeUpdate({ bannerBg: e.target.value })}
                            className="w-6 h-5 bg-transparent cursor-pointer"
                          />
                          <span className="font-mono text-[11px] text-slate-300">
                            {visualTheme.bannerBg}
                          </span>
                        </div>
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] text-slate-400 block">خلفية الموقع</span>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-800 bg-slate-950">
                          <input
                            type="color"
                            value={visualTheme.canvasBg || '#020617'}
                            onChange={(e) => applyVisualThemeUpdate({ canvasBg: e.target.value })}
                            className="w-6 h-5 bg-transparent cursor-pointer"
                          />
                          <span className="font-mono text-[11px] text-slate-300 truncate">
                            {visualTheme.canvasBg || 'تلقائي'}
                          </span>
                        </div>
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] text-slate-400 block">لون البطاقات</span>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-800 bg-slate-950">
                          <input
                            type="color"
                            value={visualTheme.surfaceBg || '#0f172a'}
                            onChange={(e) => applyVisualThemeUpdate({ surfaceBg: e.target.value })}
                            className="w-6 h-5 bg-transparent cursor-pointer"
                          />
                          <span className="font-mono text-[11px] text-slate-300 truncate">
                            {visualTheme.surfaceBg || 'تلقائي'}
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Fonts & Layout Scale */}
                  <div className="space-y-3 pb-4 border-b border-slate-800">
                    <h4 className="text-xs font-semibold text-white">الخطوط والطباعة والاتجاه</h4>

                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-400">خط العناوين</label>
                      <select
                        value={visualTheme.displayFont}
                        onChange={(e) => applyVisualThemeUpdate({ displayFont: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-400">خط النصوص العام</label>
                      <select
                        value={visualTheme.bodyFont}
                        onChange={(e) => applyVisualThemeUpdate({ bodyFont: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-400">خط الأكواد والأرقام</label>
                      <select
                        value={visualTheme.monoFont}
                        onChange={(e) => applyVisualThemeUpdate({ monoFont: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950 text-white"
                      >
                        {MONO_FONT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>حجم الخط العام</span>
                        <span className="font-mono tabular-nums">{visualTheme.fontScalePercent}%</span>
                      </div>
                      <input
                        type="range"
                        min={85}
                        max={120}
                        value={visualTheme.fontScalePercent}
                        onChange={(e) =>
                          applyVisualThemeUpdate({ fontScalePercent: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-200 cursor-pointer">
                      <span>تفعيل اتجاه الصفحة من اليمين لليسار (RTL)</span>
                      <input
                        type="checkbox"
                        checked={visualTheme.rtlDirection}
                        onChange={(e) => applyVisualThemeUpdate({ rtlDirection: e.target.checked })}
                        className="accent-emerald-500"
                      />
                    </label>

                    <div className="flex flex-col gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void applyVisualThemeToIndexCss()}
                        className="w-full px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
                      >
                        إدراج الإعدادات في ملف src/index.css
                      </button>
                    </div>
                  </div>

                  {/* Direct CSS Draft */}
                  <div className="space-y-1.5 pb-4 border-b border-slate-800">
                    <label className="block text-[11px] font-medium text-slate-300">
                      كود CSS المباشر المتزامن
                    </label>
                    <textarea
                      rows={5}
                      dir="ltr"
                      value={customCssDraft}
                      onChange={(e) => setCustomCssDraft(e.target.value)}
                      spellCheck={false}
                      className="w-full font-mono text-[11px] p-2.5 rounded-lg border border-slate-800 bg-slate-950 text-emerald-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Pages Visual Switcher */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-white">صفحات الموقع (فتح للتعديل)</h4>
                    <div className="space-y-1.5">
                      {SITE_PAGE_SHORTCUTS.map((pg) => (
                        <button
                          key={pg.id}
                          type="button"
                          onClick={() => {
                            void openFile(pg.filePath);
                            setCenterMode('code');
                          }}
                          className={`w-full text-right p-2.5 rounded-lg border transition-colors ${
                            activePath === pg.filePath
                              ? 'border-emerald-500/70 bg-emerald-950/30'
                              : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{pg.name}</span>
                            <span dir="ltr" className="text-[10px] font-mono text-emerald-400">
                              {pg.filePath.split('/').pop()}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{pg.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: FULL LIVE PREVIEW PANEL */}
              {rightTab === 'preview' && (
                <div className="h-full flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">معاينة التعديلات مباشرة</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('desktop')}
                        className={`p-1.5 rounded border ${
                          previewViewport === 'desktop'
                            ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                            : 'border-slate-800 text-slate-400'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('mobile')}
                        className={`p-1.5 rounded border ${
                          previewViewport === 'mobile'
                            ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                            : 'border-slate-800 text-slate-400'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewKey((k) => k + 1)}
                        className="p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                        title="تحديث المعاينة"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-[420px] rounded-lg border border-slate-800 bg-slate-950 overflow-auto flex justify-center p-1.5">
                    <iframe
                      key={previewKey}
                      ref={iframeRef}
                      src="/?preview=1"
                      title="Site Live Preview"
                      onLoad={injectLiveCssIntoIframe}
                      className={`bg-white rounded h-full ${
                        previewViewport === 'mobile' ? 'w-[375px]' : 'w-full'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: QUICK CODE SNIPPETS & TEMPLATES */}
              {rightTab === 'snippets' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1">
                    {['all', 'React UI', 'Tailwind Layout', 'CSS & Theme', 'State & Hooks'].map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSnippetCategory(cat)}
                          className={`px-2 py-1 text-[11px] rounded-md border ${
                            snippetCategory === cat
                              ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                              : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          {cat === 'all' ? 'الكل' : cat}
                        </button>
                      )
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {CODE_SNIPPETS.filter(
                      (s) => snippetCategory === 'all' || s.category === snippetCategory
                    ).map((snippet) => (
                      <div
                        key={snippet.id}
                        className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h5 className="text-xs font-semibold text-white">{snippet.title}</h5>
                            <p className="text-[11px] text-slate-400 mt-0.5">{snippet.description}</p>
                          </div>
                        </div>
                        <pre
                          dir="ltr"
                          className="p-2 rounded bg-slate-900 border border-slate-800 font-mono text-[10px] text-emerald-200 overflow-x-auto max-h-28"
                        >
                          {snippet.code.trim()}
                        </pre>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!activeTab || activeTab.loading}
                            onClick={() => insertSnippetAtCursor(snippet)}
                            className="flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            إدراج عند المؤشر
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(snippet.code);
                              onNotify(`تم نسخ قالب "${snippet.title}".`);
                            }}
                            className="px-2.5 py-1.5 text-[11px] rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
                          >
                            نسخ
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: BACKUP SNAPSHOTS & RESTORE */}
              {rightTab === 'backups' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setBackupScope('file')}
                        className={`px-2 py-1 text-[11px] rounded ${
                          backupScope === 'file'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        الملف الحالي
                      </button>
                      <button
                        type="button"
                        onClick={() => setBackupScope('all')}
                        className={`px-2 py-1 text-[11px] rounded ${
                          backupScope === 'all'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        كل النسخ
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadBackups()}
                      className="p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-800"
                      title="تحديث السجل"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {loadingBackups ? (
                    <p className="text-xs text-slate-400 py-6 text-center">جاري تحميل النسخ...</p>
                  ) : backups.length === 0 ? (
                    <div className="p-4 rounded-lg border border-slate-800 bg-slate-950 text-center space-y-1">
                      <p className="text-xs font-medium text-slate-300">لا توجد نسخ احتياطية بعد</p>
                      <p className="text-[11px] text-slate-500">
                        يتم إنشاء نسخة احتياطية تلقائياً عند كل عملية حفظ أو تعديل اسم أو حذف.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {backups.map((snap) => (
                        <div
                          key={snap.id}
                          className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span dir="ltr" className="font-mono text-emerald-400 truncate">
                              {snap.path}
                            </span>
                            <span className="text-slate-400 tabular-nums shrink-0">
                              {(snap.size / 1024).toFixed(1)} KB
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                            <span>
                              {snap.action === 'delete'
                                ? 'قبل الحذف'
                                : snap.action === 'rename'
                                  ? 'قبل التسمية'
                                  : snap.action === 'restore'
                                    ? 'قبل الاسترجاع'
                                    : 'حفظ'}
                            </span>
                            <span className="tabular-nums">
                              {new Date(snap.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                void openFile(snap.path).then(() => {
                                  setDiffCompareSnapshot(snap);
                                  setCenterMode('diff');
                                });
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded border border-slate-700 text-slate-200 hover:bg-slate-800"
                            >
                              <GitCompare className="w-3 h-3" />
                              <span>مقارنة</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRestoreBackup(snap)}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-amber-600 text-white hover:bg-amber-500"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>استرجاع</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
      )}

      {/* Bottom IDE Status Bar */}
      <div
        dir="ltr"
        className="px-3 py-1 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3 text-[11px] font-mono text-slate-400 shrink-0"
      >
        <div className="flex items-center gap-3 truncate">
          <span className="text-slate-200 truncate">
            {centerMode === 'unified'
              ? `Unified Single-Page Bundle (${unifiedSections.length} files)`
              : centerMode === 'builder'
                ? `Drag & Drop Builder (${builderData.elements.length} custom elements)`
                : activeTab?.path || 'No file selected'}
          </span>
          {centerMode !== 'unified' && centerMode !== 'builder' && activeTab?.protected && (
            <span dir="rtl" className="text-sky-400 inline-flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              <span>ملف أساسي محمي من الحذف</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 tabular-nums shrink-0">
          {centerMode !== 'builder' && (
            <>
              <span>
                Ln {cursorPos.line}, Col {cursorPos.col}
              </span>
              <span>{activeLines.length} lines</span>
            </>
          )}
          <span>{devMode ? 'Live HMR / Reload' : 'Production Workspace'}</span>
        </div>
      </div>

      {/* Inline File / Folder Create / Rename / Duplicate / Delete Dialog */}
      {fileActionModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFileActionModal(null);
          }}
        >
          <form
            onSubmit={submitFileAction}
            className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4 shadow-2xl"
          >
            <h4 className="text-sm font-semibold text-white">
              {fileActionModal.type === 'create-file' && 'إنشاء ملف كود جديد'}
              {fileActionModal.type === 'create-folder' && 'إنشاء مجلد جديد داخل src/'}
              {fileActionModal.type === 'rename' && 'إعادة تسمية / نقل الملف'}
              {fileActionModal.type === 'duplicate' && 'نسخ الملف إلى مسار جديد'}
              {fileActionModal.type === 'delete' && 'تأكيد حذف الملف'}
            </h4>

            {fileActionModal.type === 'delete' ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                هل أنت متأكد من حذف{' '}
                <span dir="ltr" className="font-mono text-rose-300">
                  {fileActionModal.targetPath}
                </span>
                ؟ سيتم حفظ نسخة احتياطية تلقائية قبل الحذف في سجل النسخ.
              </p>
            ) : (
              <div className="space-y-1.5">
                <label className="block text-[11px] text-slate-400">
                  المسار داخل المشروع (يدعم .ts, .tsx, .css داخل src/)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={fileActionInput}
                  onChange={(e) => setFileActionInput(e.target.value)}
                  autoFocus
                  required
                  className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFileActionModal(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={runningFileOp}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg text-white disabled:opacity-50 ${
                  fileActionModal.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {runningFileOp
                  ? 'جاري التنفيذ...'
                  : fileActionModal.type === 'delete'
                    ? 'حذف الملف'
                    : 'تأكيد'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
