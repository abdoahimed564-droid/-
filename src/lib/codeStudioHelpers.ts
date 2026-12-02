export interface FileEntryMeta {
  path: string;
  size: number;
  updatedAt: number;
  protected: boolean;
}

export interface CodeDiagnostic {
  file: string;
  line: number;
  column: number;
  message: string;
  lineText?: string;
  severity: 'error' | 'warning';
}

export interface FileBackupRecord {
  id: string;
  path: string;
  action: 'save' | 'rename' | 'delete' | 'restore';
  createdAt: number;
  size: number;
  content: string;
}

export interface SearchMatch {
  path: string;
  line: number;
  column: number;
  preview: string;
}

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  oldLine: number | null;
  newLine: number | null;
  text: string;
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Computes a clean line-by-line diff between oldText and newText using LCS.
 * Falls back to fast prefix/suffix diffing on very large files (>2,000 lines).
 */
export function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText.split(/\r?\n/);
  const b = newText.split(/\r?\n/);

  if (a.length * b.length > 650_000) {
    // Fast bounded prefix/suffix diff for large files
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let endA = a.length - 1;
    let endB = b.length - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) {
      endA--;
      endB--;
    }
    const out: DiffLine[] = [];
    for (let i = 0; i < start; i++) {
      out.push({ type: 'same', oldLine: i + 1, newLine: i + 1, text: a[i] });
    }
    for (let i = start; i <= endA; i++) {
      out.push({ type: 'removed', oldLine: i + 1, newLine: null, text: a[i] });
    }
    for (let j = start; j <= endB; j++) {
      out.push({ type: 'added', oldLine: null, newLine: j + 1, text: b[j] });
    }
    for (let k = endA + 1; k < a.length; k++) {
      const bIdx = endB + 1 + (k - (endA + 1));
      out.push({ type: 'same', oldLine: k + 1, newLine: bIdx + 1, text: a[k] });
    }
    return out;
  }

  const m = a.length;
  const n = b.length;
  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'same', oldLine: i + 1, newLine: j + 1, text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', oldLine: i + 1, newLine: null, text: a[i] });
      i++;
    } else {
      result.push({ type: 'added', oldLine: null, newLine: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) {
    result.push({ type: 'removed', oldLine: i + 1, newLine: null, text: a[i] });
    i++;
  }
  while (j < n) {
    result.push({ type: 'added', oldLine: null, newLine: j + 1, text: b[j] });
    j++;
  }
  return result;
}

export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'type'
  | 'number'
  | 'tag'
  | 'prop';

export interface SyntaxToken {
  text: string;
  kind: TokenKind;
}

const TS_KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'const', 'let', 'var', 'function',
  'return', 'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue',
  'async', 'await', 'try', 'catch', 'finally', 'throw', 'new', 'typeof', 'keyof',
  'interface', 'type', 'enum', 'extends', 'implements', 'true', 'false', 'null',
  'undefined', 'void', 'as', 'in', 'of',
]);

export function tokenizeCodeLine(line: string, filePath: string): SyntaxToken[] {
  if (!line) return [{ text: '', kind: 'plain' }];
  const lower = filePath.toLowerCase();
  const isCss = lower.endsWith('.css');
  const isHtml = lower.endsWith('.html');

  const tokens: SyntaxToken[] = [];
  let i = 0;

  const pushToken = (text: string, kind: TokenKind) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind) {
      prev.text += text;
    } else {
      tokens.push({ text, kind });
    }
  };

  while (i < line.length) {
    // Line comments // or CSS/HTML comments
    if (!isHtml && line[i] === '/' && line[i + 1] === '/') {
      pushToken(line.slice(i), 'comment');
      break;
    }
    if (line[i] === '/' && line[i + 1] === '*') {
      const end = line.indexOf('*/', i + 2);
      if (end === -1) {
        pushToken(line.slice(i), 'comment');
        break;
      }
      pushToken(line.slice(i, end + 2), 'comment');
      i = end + 2;
      continue;
    }
    if (isHtml && line.startsWith('<!--', i)) {
      const end = line.indexOf('-->', i + 4);
      if (end === -1) {
        pushToken(line.slice(i), 'comment');
        break;
      }
      pushToken(line.slice(i, end + 3), 'comment');
      i = end + 3;
      continue;
    }

    // Strings
    const ch = line[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j++;
          break;
        }
        j++;
      }
      pushToken(line.slice(i, j), 'string');
      i = j;
      continue;
    }

    // JSX / HTML tags
    if (!isCss && ch === '<' && (line[i + 1] === '/' || /[A-Za-z]/.test(line[i + 1] || ''))) {
      const match = line.slice(i).match(/^<\/?[A-Za-z][A-Za-z0-9._-]*/);
      if (match) {
        pushToken(match[0], 'tag');
        i += match[0].length;
        continue;
      }
    }

    // CSS property name before colon
    if (isCss && /[a-zA-Z-]/.test(ch)) {
      const propMatch = line.slice(i).match(/^(--?[a-zA-Z0-9-]+)(?=\s*:)/);
      if (propMatch) {
        pushToken(propMatch[1], 'prop');
        i += propMatch[1].length;
        continue;
      }
    }

    // Hex colors in CSS / TSX strings
    if (isCss && ch === '#') {
      const hexMatch = line.slice(i).match(/^#[0-9a-fA-F]{3,8}\b/);
      if (hexMatch) {
        pushToken(hexMatch[0], 'number');
        i += hexMatch[0].length;
        continue;
      }
    }

    // Numbers
    if (/\d/.test(ch) && (i === 0 || !/[A-Za-z_$]/.test(line[i - 1]))) {
      const numMatch = line.slice(i).match(/^\d+(?:\.\d+)?(?:px|rem|em|%|ms|s|deg)?/);
      if (numMatch) {
        pushToken(numMatch[0], 'number');
        i += numMatch[0].length;
        continue;
      }
    }

    // Identifiers & keywords
    if (/[A-Za-z_$@]/.test(ch)) {
      const wordMatch = line.slice(i).match(/^[@A-Za-z_$][A-Za-z0-9_$-]*/);
      if (wordMatch) {
        const word = wordMatch[0];
        if (isCss && word.startsWith('@')) {
          pushToken(word, 'keyword');
        } else if (!isCss && !isHtml && TS_KEYWORDS.has(word)) {
          pushToken(word, 'keyword');
        } else if (!isCss && !isHtml && /^[A-Z][A-Za-z0-9]*$/.test(word)) {
          pushToken(word, 'type');
        } else {
          pushToken(word, 'plain');
        }
        i += word.length;
        continue;
      }
    }

    pushToken(ch, 'plain');
    i++;
  }

  return tokens;
}

export interface SnippetTemplate {
  id: string;
  title: string;
  category: 'React UI' | 'Tailwind Layout' | 'CSS & Theme' | 'State & Hooks';
  description: string;
  code: string;
}

export const CODE_SNIPPETS: SnippetTemplate[] = [
  {
    id: 'react-section-card',
    title: 'بطاقة قسم نظيفة (React Card)',
    category: 'React UI',
    description: 'مكون بطاقة جاهز مع عنوان ووصف وزر إجراء متوافق مع الوضع الليلي والنهاري.',
    code: `<section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
  <div className="flex items-center justify-between gap-4">
    <div>
      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
        عنوان القسم الجديد
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        وصف مختصر يوضح الفائدة أو المحتوى الرئيسي لهذا القسم.
      </p>
    </div>
    <button
      type="button"
      onClick={() => {}}
      className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
    >
      إجراء سريع
    </button>
  </div>
</section>\n`,
  },
  {
    id: 'react-modal-shell',
    title: 'نافذة منبثقة (Modal Shell)',
    category: 'React UI',
    description: 'هيكل نافذة حوار متجاوبة مع إغلاق بالخلفية وتنسيق قياسي.',
    code: `<div
  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
  onClick={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
>
  <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
    <div className="flex items-center justify-between">
      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
        عنوان النافذة
      </h3>
      <button
        type="button"
        onClick={onClose}
        className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
      >
        إغلاق
      </button>
    </div>
    <p className="text-sm text-slate-600 dark:text-slate-300">
      محتوى النافذة هنا...
    </p>
  </div>
</div>\n`,
  },
  {
    id: 'tailwind-hero-split',
    title: 'قسم هيرو بعمودين (Hero Split)',
    category: 'Tailwind Layout',
    description: 'تصميم صفحة هبوط متوازن بعنوان رئيسي وزر وبطاقة مميزات جانبية.',
    code: `<section className="max-w-6xl mx-auto px-6 py-16 grid lg:grid-cols-12 gap-10 items-center">
  <div className="lg:col-span-7 space-y-5">
    <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
      عنوان رئيسي جذاب يعبر عن فكرة الصفحة
    </h1>
    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
      فقرة تعريفية واضحة تشرح المزايا والخدمات التي يقدمها الموقع لزواره.
    </p>
    <div className="flex items-center gap-3">
      <button type="button" className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-500">
        ابدأ الآن
      </button>
      <button type="button" className="px-5 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700">
        اعرف المزيد
      </button>
    </div>
  </div>
  <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
    محتوى جانبي أو صورة
  </div>
</section>\n`,
  },
  {
    id: 'tailwind-feature-grid',
    title: 'شبكة مميزات من 3 أعمدة',
    category: 'Tailwind Layout',
    description: 'عرض ثلاث بطاقات متساوية للمميزات أو الباقات.',
    code: `<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
  {[
    { title: 'السرعة والأداء', desc: 'استجابة فورية وتجربة استخدام سلسة على جميع الأجهزة.' },
    { title: 'حماية وخصوصية', desc: 'تشفير متقدم وحفظ آمن لبيانات المستخدمين.' },
    { title: 'تخصيص مرن', desc: 'ألوان وخطوط قابلة للتعديل المباشر حسب هويتك.' },
  ].map((item) => (
    <div
      key={item.title}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
    >
      <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
        {item.title}
      </h4>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {item.desc}
      </p>
    </div>
  ))}
</div>\n`,
  },
  {
    id: 'css-glass-variables',
    title: 'متغيرات ألوان وخطوط مخصصة (CSS)',
    category: 'CSS & Theme',
    description: 'تعريف متغيرات CSS للألوان الرئيسية والاستدارة والظلال.',
    code: `:root {
  --haven-accent: #059669;
  --haven-surface: #ffffff;
  --haven-canvas: #f8fafc;
  --haven-radius: 0.75rem;
}

.dark {
  --haven-surface: #0f172a;
  --haven-canvas: #020617;
}\n`,
  },
  {
    id: 'css-smooth-fade',
    title: 'حركة ظهور ناعمة (CSS Keyframes)',
    category: 'CSS & Theme',
    description: 'أنيميشن احترافي هادئ للعناصر عند الظهور.',
    code: `@keyframes havenFadeSlide {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-haven-enter {
  animation: havenFadeSlide 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
}\n`,
  },
  {
    id: 'hook-local-storage',
    title: 'Hook لحفظ الإعدادات في المتصفح',
    category: 'State & Hooks',
    description: 'دالة useState متزامنة تلقائياً مع localStorage.',
    code: `const [savedValue, setSavedValue] = useState<string>(() => {
  try {
    return window.localStorage.getItem('haven_custom_key') || '';
  } catch {
    return '';
  }
});

useEffect(() => {
  try {
    window.localStorage.setItem('haven_custom_key', savedValue);
  } catch {
    // ignore storage errors
  }
}, [savedValue]);\n`,
  },
];

export interface VisualThemeSettings {
  presetId: string;
  accentColor: string;
  canvasBg: string;
  surfaceBg: string;
  textColor: string;
  bannerBg: string;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  fontScalePercent: number;
  borderRadiusPx: number;
  rtlDirection: boolean;
}

export const DEFAULT_VISUAL_THEME: VisualThemeSettings = {
  presetId: 'haven-emerald',
  accentColor: '#059669',
  canvasBg: '',
  surfaceBg: '',
  textColor: '',
  bannerBg: '#059669',
  displayFont: 'Plus Jakarta Sans',
  bodyFont: 'DM Sans',
  monoFont: 'JetBrains Mono',
  fontScalePercent: 100,
  borderRadiusPx: 12,
  rtlDirection: false,
};

export interface ThemePreset {
  id: string;
  label: string;
  swatch: [string, string, string];
  settings: Partial<VisualThemeSettings>;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'haven-emerald',
    label: 'زمردي افتراضي (Haven)',
    swatch: ['#059669', '#020617', '#0f172a'],
    settings: {
      accentColor: '#059669',
      canvasBg: '',
      surfaceBg: '',
      textColor: '',
      bannerBg: '#059669',
      borderRadiusPx: 12,
    },
  },
  {
    id: 'midnight-royal',
    label: 'ليلي أزرق ملكي',
    swatch: ['#2563eb', '#070b14', '#111827'],
    settings: {
      accentColor: '#2563eb',
      canvasBg: '#070b14',
      surfaceBg: '#111827',
      textColor: '#f1f5f9',
      bannerBg: '#1d4ed8',
      borderRadiusPx: 14,
    },
  },
  {
    id: 'warm-obsidian',
    label: 'فحمي ذهبي فاخر',
    swatch: ['#d97706', '#0c0a09', '#1c1917'],
    settings: {
      accentColor: '#d97706',
      canvasBg: '#0c0a09',
      surfaceBg: '#1c1917',
      textColor: '#fafaf9',
      bannerBg: '#b45309',
      borderRadiusPx: 10,
    },
  },
  {
    id: 'crisp-daylight',
    label: 'نهاري نقي وحديث',
    swatch: ['#0f766e', '#f8fafc', '#ffffff'],
    settings: {
      accentColor: '#0f766e',
      canvasBg: '#f8fafc',
      surfaceBg: '#ffffff',
      textColor: '#0f172a',
      bannerBg: '#0f766e',
      borderRadiusPx: 12,
    },
  },
  {
    id: 'crimson-studio',
    label: 'داكن قرمزي حاد',
    swatch: ['#e11d48', '#09090b', '#18181b'],
    settings: {
      accentColor: '#e11d48',
      canvasBg: '#09090b',
      surfaceBg: '#18181b',
      textColor: '#fafafa',
      bannerBg: '#be123c',
      borderRadiusPx: 8,
    },
  },
];

export const FONT_OPTIONS: Array<{ label: string; value: string; googleImport?: string }> = [
  { label: 'Plus Jakarta Sans (افتراضي)', value: 'Plus Jakarta Sans' },
  { label: 'DM Sans (واضح وحديث)', value: 'DM Sans' },
  { label: 'Cairo (عربي / إنجليزي هندسي)', value: 'Cairo', googleImport: 'Cairo:wght@400;600;700' },
  { label: 'Tajawal (عربي أنيق)', value: 'Tajawal', googleImport: 'Tajawal:wght@400;500;700' },
  { label: 'Outfit (عصري للعناوين)', value: 'Outfit', googleImport: 'Outfit:wght@500;600;700' },
  { label: 'Manrope (تقني متوازن)', value: 'Manrope', googleImport: 'Manrope:wght@400;600;700' },
  { label: 'Playfair Display (تحريري كلاسيكي)', value: 'Playfair Display', googleImport: 'Playfair+Display:wght@600;700' },
];

export const MONO_FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'JetBrains Mono (افتراضي)', value: 'JetBrains Mono' },
  { label: 'IBM Plex Mono', value: 'IBM Plex Mono' },
  { label: 'ui-monospace (النظام)', value: 'ui-monospace' },
];

export interface SitePageShortcut {
  id: string;
  name: string;
  description: string;
  filePath: string;
}

export const SITE_PAGE_SHORTCUTS: SitePageShortcut[] = [
  {
    id: 'auth-landing',
    name: 'صفحة الدخول والهبوط',
    description: 'واجهة الترحيب وتسجيل الدخول والشريط العلوي',
    filePath: 'src/components/AuthScreen.tsx',
  },
  {
    id: 'app-shell',
    name: 'هيكل الموقع الرئيسي',
    description: 'توزيع الأعمدة والإعلانات والستايل العام',
    filePath: 'src/App.tsx',
  },
  {
    id: 'dm-sidebar',
    name: 'قائمة المحادثات الجانبية',
    description: 'قائمة الأصدقاء والرسائل المباشرة',
    filePath: 'src/components/Sidebar.tsx',
  },
  {
    id: 'chat-thread',
    name: 'صفحة المحادثة والرسائل',
    description: 'عرض الرسائل وإرسال الوسائط والمكالمات',
    filePath: 'src/components/ChatThread.tsx',
  },
  {
    id: 'servers-view',
    name: 'صفحة السيرفرات والقنوات',
    description: 'قنوات السيرفر والغرف الصوتية والمرئية',
    filePath: 'src/components/ServerChannelChat.tsx',
  },
  {
    id: 'shop-vip',
    name: 'صفحة المتجر والـ VIP',
    description: 'شراء الإطارات والخطوط والعملات والترقيات',
    filePath: 'src/components/ShopModal.tsx',
  },
  {
    id: 'global-css',
    name: 'ملف التنسيقات العام (CSS)',
    description: 'المتغيرات والخطوط والأنيميشن على مستوى الموقع',
    filePath: 'src/index.css',
  },
  {
    id: 'html-head',
    name: 'رأس الصفحة (index.html)',
    description: 'العنوان، الميتا، وروابط الخطوط الخارجية',
    filePath: 'index.html',
  },
];

const VISUAL_START = '/* HAVEN_VISUAL_STUDIO_START */';
const VISUAL_END = '/* HAVEN_VISUAL_STUDIO_END */';

export function buildVisualThemeCss(settings: VisualThemeSettings): string {
  const imports: string[] = [];
  for (const fontName of [settings.displayFont, settings.bodyFont]) {
    const opt = FONT_OPTIONS.find((f) => f.value === fontName);
    if (opt?.googleImport) {
      imports.push(
        `@import url('https://fonts.googleapis.com/css2?family=${opt.googleImport}&display=swap');`
      );
    }
  }
  const uniqueImports = Array.from(new Set(imports));

  const lines: string[] = [
    VISUAL_START,
    `/* haven-preset:${settings.presetId} accent:${settings.accentColor} canvas:${settings.canvasBg || 'default'} surface:${settings.surfaceBg || 'default'} text:${settings.textColor || 'default'} banner:${settings.bannerBg} display:${settings.displayFont} body:${settings.bodyFont} mono:${settings.monoFont} scale:${settings.fontScalePercent} radius:${settings.borderRadiusPx} rtl:${settings.rtlDirection ? '1' : '0'} */`,
    ...uniqueImports,
    ':root {',
    `  --font-display: '${settings.displayFont}', -apple-system, BlinkMacSystemFont, sans-serif;`,
    `  --font-sans: '${settings.bodyFont}', -apple-system, BlinkMacSystemFont, sans-serif;`,
    `  --font-mono: '${settings.monoFont}', ui-monospace, SFMono-Regular, monospace;`,
    `  --haven-accent: ${settings.accentColor};`,
    `  --haven-radius: ${settings.borderRadiusPx}px;`,
    '}',
  ];

  if (settings.fontScalePercent !== 100) {
    lines.push(`html { font-size: ${settings.fontScalePercent}%; }`);
  }
  if (settings.rtlDirection) {
    lines.push('body { direction: rtl; }');
  }
  if (settings.canvasBg) {
    lines.push(
      `body, #root > div { background-color: ${settings.canvasBg} !important; }`
    );
  }
  if (settings.surfaceBg) {
    lines.push(
      `aside, header, [role="dialog"] { background-color: ${settings.surfaceBg}; }`
    );
  }
  if (settings.textColor) {
    lines.push(`body { color: ${settings.textColor}; }`);
  }
  if (settings.accentColor) {
    lines.push(
      `.bg-emerald-600 { background-color: ${settings.accentColor} !important; }`,
      `.text-emerald-600, .dark .dark\\:text-emerald-400 { color: ${settings.accentColor}; }`,
      `.border-emerald-600 { border-color: ${settings.accentColor} !important; }`
    );
  }
  if (settings.bannerBg) {
    lines.push(`#haven-announcement-bar { background-color: ${settings.bannerBg} !important; }`);
  }

  lines.push(VISUAL_END);
  return lines.join('\n');
}

export function mergeVisualThemeIntoCss(existingCss: string, settings: VisualThemeSettings): string {
  const block = buildVisualThemeCss(settings);
  const startIdx = existingCss.indexOf(VISUAL_START);
  const endIdx = existingCss.indexOf(VISUAL_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existingCss.slice(0, startIdx).trimEnd();
    const after = existingCss.slice(endIdx + VISUAL_END.length).trimStart();
    return [before, block, after].filter(Boolean).join('\n\n');
  }
  const trimmed = existingCss.trim();
  return trimmed ? `${block}\n\n${trimmed}` : block;
}

export function extractVisualThemeFromCss(css: string): VisualThemeSettings {
  const metaMatch = css.match(/\/\*\s*haven-preset:([^\s]+)\s+([^\n*]+)\*\//);
  if (!metaMatch) return DEFAULT_VISUAL_THEME;

  const settings: VisualThemeSettings = {
    ...DEFAULT_VISUAL_THEME,
    presetId: metaMatch[1] || DEFAULT_VISUAL_THEME.presetId,
  };
  const rest = metaMatch[2];
  const pairs = rest.match(/([a-z]+):([^\s]+)/g) || [];
  // Note: font names with spaces won't match [^\s]+ if encoded without quotes, parse cleanly below
  void pairs;

  const readField = (key: string): string | null => {
    const m = rest.match(new RegExp(`${key}:([^:]+?)(?=\\s+[a-z]+:|$)`));
    return m ? m[1].trim() : null;
  };

  const accent = readField('accent');
  const canvas = readField('canvas');
  const surface = readField('surface');
  const text = readField('text');
  const banner = readField('banner');
  const display = readField('display');
  const body = readField('body');
  const mono = readField('mono');
  const scale = readField('scale');
  const radius = readField('radius');
  const rtl = readField('rtl');

  if (accent) settings.accentColor = accent;
  if (canvas) settings.canvasBg = canvas === 'default' ? '' : canvas;
  if (surface) settings.surfaceBg = surface === 'default' ? '' : surface;
  if (text) settings.textColor = text === 'default' ? '' : text;
  if (banner) settings.bannerBg = banner;
  if (display) settings.displayFont = display;
  if (body) settings.bodyFont = body;
  if (mono) settings.monoFont = mono;
  if (scale && Number.isFinite(Number(scale))) settings.fontScalePercent = Number(scale);
  if (radius && Number.isFinite(Number(radius))) settings.borderRadiusPx = Number(radius);
  if (rtl) settings.rtlDirection = rtl === '1';

  return settings;
}
