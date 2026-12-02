export type BuilderActionCategory =
  | 'site-pages'
  | 'notifications'
  | 'chat-calls'
  | 'navigation'
  | 'audio'
  | 'visual-fx'
  | 'appearance'
  | 'mini-games'
  | 'productivity'
  | 'system'
  | 'automation';

export type CoreBuilderActionType =
  | 'none'
  // 1. Site Pages & Admin Subpages (38)
  | 'open-site-page'
  | 'go-home'
  | 'open-new-chat'
  | 'open-self-chat'
  | 'open-first-dm'
  | 'open-server-modal'
  | 'open-server-create'
  | 'open-server-join'
  | 'open-browse-rooms'
  | 'open-call-lounge'
  | 'open-first-server'
  | 'open-server-boost'
  | 'open-server-tag'
  | 'open-shop'
  | 'open-shop-decorations'
  | 'open-shop-fonts'
  | 'open-shop-frames'
  | 'open-shop-nameplates'
  | 'open-shop-themes'
  | 'open-shop-layouts'
  | 'open-vip'
  | 'open-profile'
  | 'open-privacy'
  | 'open-verification'
  | 'open-admin'
  | 'open-admin-users'
  | 'open-admin-servers'
  | 'open-admin-code'
  | 'open-admin-unified'
  | 'open-admin-builder'
  | 'open-admin-diff'
  | 'open-admin-split'
  | 'open-admin-visual'
  | 'open-admin-backups'
  | 'open-admin-snippets'
  | 'toggle-member-panel'
  | 'lock-screen'
  | 'sign-out'
  // 2. Notifications, Modals & Timers (22)
  | 'show-toast'
  | 'show-alert-toast'
  | 'show-info-toast'
  | 'show-amber-toast'
  | 'show-modal'
  | 'show-banner'
  | 'show-countdown'
  | 'show-announcement-modal'
  | 'show-clock-toast'
  | 'show-hijri-date'
  | 'show-day-progress'
  | 'show-year-progress'
  | 'show-stopwatch'
  | 'pomodoro-25'
  | 'break-5'
  | 'hydration-reminder'
  | 'show-quote-toast'
  | 'show-tip-toast'
  | 'random-fortune'
  | 'magic-8ball'
  | 'trigger-spark'
  | 'confetti-celebration'
  // 3. Chat, Calls & Privacy (16)
  | 'copy-my-handle'
  | 'copy-my-uid'
  | 'copy-my-fingerprint'
  | 'open-call-audio'
  | 'open-call-video'
  | 'focus-chat-input'
  | 'insert-chat-template'
  | 'insert-emoji-heart'
  | 'insert-emoji-fire'
  | 'insert-emoji-spark'
  | 'insert-timestamp-chat'
  | 'scroll-chat-latest'
  | 'toggle-privacy-blur'
  | 'boss-key-veil'
  | 'clear-chat-draft'
  | 'open-privacy-shortcut'
  // 4. Links, Navigation & Social (18)
  | 'open-url'
  | 'scroll-top'
  | 'scroll-bottom'
  | 'scroll-up-half'
  | 'scroll-down-half'
  | 'history-back'
  | 'history-forward'
  | 'reload-page'
  | 'copy-invite-link'
  | 'copy-page-title'
  | 'copy-origin-url'
  | 'share-site'
  | 'open-mailto'
  | 'open-tel'
  | 'open-whatsapp'
  | 'open-telegram'
  | 'open-youtube'
  | 'open-discord-invite'
  // 5. Audio, Synth & Speech (22)
  | 'play-chime'
  | 'play-success-sound'
  | 'play-alert-sound'
  | 'play-bell-ding'
  | 'play-laser-fx'
  | 'play-coin-fx'
  | 'play-levelup-fx'
  | 'play-error-buzz'
  | 'play-pop-fx'
  | 'play-piano-c-major'
  | 'play-piano-arpeggio'
  | 'play-doorbell'
  | 'play-notification-ping'
  | 'play-drum-kick'
  | 'play-drum-snare'
  | 'play-zen-bowl'
  | 'play-8bit-jump'
  | 'play-8bit-powerup'
  | 'speak-text'
  | 'speak-time-now'
  | 'speak-greeting'
  | 'stop-speech'
  // 6. Visual FX & Screen Filters (26)
  | 'fx-fireworks'
  | 'fx-hearts-rain'
  | 'fx-stars-rain'
  | 'fx-snowfall'
  | 'fx-sakura'
  | 'fx-money-rain'
  | 'fx-matrix-flash'
  | 'fx-screen-shake'
  | 'fx-pulse-glow'
  | 'fx-rainbow-flash'
  | 'fx-spotlight'
  | 'fx-neon-border'
  | 'fx-dim-lights'
  | 'fx-restore-lights'
  | 'fx-warm-night-filter'
  | 'fx-cool-blue-filter'
  | 'fx-grayscale'
  | 'fx-sepia-retro'
  | 'fx-high-contrast'
  | 'fx-invert-colors'
  | 'fx-blur-backdrop'
  | 'fx-reset-filters'
  | 'fx-mirror-flip'
  | 'fx-tilt-fun'
  | 'fx-zoom-in-page'
  | 'fx-zoom-reset'
  // 7. Theme & Appearance (20)
  | 'toggle-theme'
  | 'set-dark-theme'
  | 'set-light-theme'
  | 'toggle-large-text'
  | 'set-font-small'
  | 'set-font-normal'
  | 'set-font-xl'
  | 'toggle-custom-css'
  | 'highlight-selector'
  | 'hide-self'
  | 'toggle-rtl-ltr'
  | 'accent-emerald'
  | 'accent-violet'
  | 'accent-rose'
  | 'accent-amber'
  | 'accent-cyan'
  | 'accent-reset'
  | 'toggle-rounded-ui'
  | 'toggle-compact-ui'
  | 'toggle-hide-scrollbars'
  // 8. Mini Games & Fun (20)
  | 'game-roll-dice'
  | 'game-roll-d20'
  | 'game-flip-coin'
  | 'game-rps'
  | 'game-spin-wheel'
  | 'game-random-number'
  | 'game-random-emoji'
  | 'game-random-color'
  | 'game-would-you-rather'
  | 'game-truth-prompt'
  | 'game-dare-prompt'
  | 'game-riddle'
  | 'game-fun-fact'
  | 'game-joke'
  | 'game-compliment'
  | 'game-reaction-test'
  | 'game-clicker-turbo'
  | 'game-guess-number'
  | 'game-love-meter'
  | 'game-lucky-lotto'
  // 9. Productivity & Utilities (22)
  | 'save-note'
  | 'tool-calculator'
  | 'tool-password-gen'
  | 'tool-uuid-gen'
  | 'tool-word-counter'
  | 'tool-qr-link'
  | 'tool-percent-calc'
  | 'tool-discount-calc'
  | 'tool-age-calc'
  | 'tool-temp-c-to-f'
  | 'tool-km-to-miles'
  | 'tool-kg-to-lbs'
  | 'tool-currency-note'
  | 'tool-todo-list'
  | 'tool-breathing-478'
  | 'tool-white-noise'
  | 'tool-base64-encode'
  | 'tool-base64-decode'
  | 'tool-text-reverse'
  | 'tool-uppercase'
  | 'tool-lowercase'
  | 'tool-json-pretty'
  // 10. System & Browser Diagnostics (16)
  | 'sys-fullscreen-toggle'
  | 'sys-fullscreen-enter'
  | 'sys-fullscreen-exit'
  | 'sys-print-page'
  | 'sys-battery-status'
  | 'sys-network-status'
  | 'sys-screen-resolution'
  | 'sys-device-info'
  | 'sys-timezone-info'
  | 'sys-latency-ping'
  | 'sys-clear-local-prefs'
  | 'sys-copy-useragent'
  | 'sys-online-duration'
  | 'sys-memory-check'
  | 'sys-vibrate-short'
  | 'sys-vibrate-sos'
  // 11. Automation, Counters & Custom Code (17)
  | 'copy-text'
  | 'counter-click'
  | 'counter-decrement'
  | 'counter-reset'
  | 'counter-like'
  | 'counter-upvote'
  | 'toggle-element-visibility'
  | 'show-element-by-id'
  | 'hide-element-by-id'
  | 'show-all-hidden'
  | 'hide-all-custom'
  | 'click-another-element'
  | 'scroll-to-element'
  | 'delayed-toast'
  | 'run-webhook'
  | 'multi-action'
  | 'custom-js';

export type BuilderActionType = CoreBuilderActionType | (string & {});

export type SitePageKey =
  | 'home'
  | 'new-chat'
  | 'self-chat'
  | 'first-dm'
  | 'server:create'
  | 'server:join'
  | 'browse-rooms'
  | 'call-lounge'
  | 'first-server'
  | 'server:boost'
  | 'server:tag'
  | 'shop:decorations'
  | 'shop:fonts'
  | 'shop:frames'
  | 'shop:nameplates'
  | 'shop:themes'
  | 'shop:layouts'
  | 'vip'
  | 'profile'
  | 'privacy'
  | 'verification'
  | 'admin:users'
  | 'admin:servers'
  | 'admin:code:code'
  | 'admin:code:unified'
  | 'admin:code:builder'
  | 'admin:code:diff'
  | 'admin:code:split'
  | 'admin:code:visual'
  | 'admin:code:backups'
  | 'admin:code:snippets';

export interface SitePageTargetMeta {
  key: SitePageKey;
  group: 'التطبيق والمحادثات' | 'السيرفرات' | 'المتجر والملف' | 'لوحة الأدمن ومحرر الموقع';
  label: string;
}

export const SITE_PAGE_TARGETS: SitePageTargetMeta[] = [
  { key: 'home', group: 'التطبيق والمحادثات', label: 'الصفحة الرئيسية (شاشة الترحيب)' },
  { key: 'new-chat', group: 'التطبيق والمحادثات', label: 'بدء محادثة جديدة (New DM)' },
  { key: 'self-chat', group: 'التطبيق والمحادثات', label: 'محادثة ملاحظاتي (Note to Self)' },
  { key: 'first-dm', group: 'التطبيق والمحادثات', label: 'فتح أحدث محادثة خاصة' },
  { key: 'call-lounge', group: 'التطبيق والمحادثات', label: 'دخول صالة المكالمات العامة (Live Lounge)' },
  { key: 'verification', group: 'التطبيق والمحادثات', label: 'درج التحقق من التشفير' },
  { key: 'server:create', group: 'السيرفرات', label: 'صفحة إنشاء سيرفر جديد' },
  { key: 'server:join', group: 'السيرفرات', label: 'تصفح الغرف العامة والانضمام' },
  { key: 'browse-rooms', group: 'السيرفرات', label: 'تصفح الغرف العامة المفتوحة مباشرة' },
  { key: 'first-server', group: 'السيرفرات', label: 'الدخول لأول سيرفر مشترك' },
  { key: 'server:boost', group: 'السيرفرات', label: 'نافذة تعزيز السيرفر (Boost)' },
  { key: 'server:tag', group: 'السيرفرات', label: 'صفحة وسام السيرفر (Server Tag)' },
  { key: 'shop:decorations', group: 'المتجر والملف', label: 'المتجر: الديكورات والملصقات' },
  { key: 'shop:fonts', group: 'المتجر والملف', label: 'المتجر: الخطوط المميزة' },
  { key: 'shop:frames', group: 'المتجر والملف', label: 'المتجر: إطارات الصور' },
  { key: 'shop:nameplates', group: 'المتجر والملف', label: 'المتجر: لوحات الاسم' },
  { key: 'shop:themes', group: 'المتجر والملف', label: 'المتجر: ثيمات الملف الشخصي' },
  { key: 'shop:layouts', group: 'المتجر والملف', label: 'المتجر: تنسيقات البطاقة' },
  { key: 'vip', group: 'المتجر والملف', label: 'صفحة اشتراك Haven VIP' },
  { key: 'profile', group: 'المتجر والملف', label: 'صفحة ملفي الشخصي' },
  { key: 'privacy', group: 'المتجر والملف', label: 'صفحة إعدادات الخصوصية والأمان' },
  { key: 'admin:users', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: إدارة الأعضاء والعملات' },
  { key: 'admin:servers', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: إدارة السيرفرات' },
  { key: 'admin:code:code', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: محرر الملفات المنفصلة (IDE)' },
  { key: 'admin:code:unified', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: الكود الموحد (صفحة واحدة)' },
  { key: 'admin:code:builder', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: سحب وإفلات الأزرار والعناوين' },
  { key: 'admin:code:diff', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: مقارنة التعديلات (Diff)' },
  { key: 'admin:code:split', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: الكود + المعاينة المباشرة' },
  { key: 'admin:code:visual', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: تعديل الألوان والخطوط مرئياً' },
  { key: 'admin:code:backups', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: النسخ الاحتياطية والاسترجاع' },
  { key: 'admin:code:snippets', group: 'لوحة الأدمن ومحرر الموقع', label: 'الأدمن: مكتبة قوالب الكود السريعة' },
];

export interface BuilderActionCategoryMeta {
  id: BuilderActionCategory;
  label: string;
  desc: string;
}

export const BUILDER_ACTION_CATEGORIES: BuilderActionCategoryMeta[] = [
  {
    id: 'site-pages',
    label: 'صفحات الموقع والإدارة',
    desc: 'فتح أي صفحة أو تبويب داخل الموقع أو داخل لوحة الأدمن ومتجر الزينة.',
  },
  {
    id: 'notifications',
    label: 'إشعارات ونوافذ ومؤقتات',
    desc: 'رسائل عائمة، نوافذ، عداد تنازلي، بومودورو، ساعة، تواريخ، وحكم.',
  },
  {
    id: 'chat-calls',
    label: 'الدردشة والمكالمات والخصوصية',
    desc: 'نسخ المعرف والبصمة، بدء مكالمات، اختصارات الكتابة والإيموجي، وتمويه الشاشة.',
  },
  {
    id: 'navigation',
    label: 'روابط وتنقل ومشاركة',
    desc: 'فتح روابط خارجية، واتساب، تليجرام، التمرير، أزرار المتصفح، والمشاركة.',
  },
  {
    id: 'audio',
    label: 'نغمات وموسيقى ونطق آلي',
    desc: '18+ مؤثراً صوتياً ونغمة بيانو وألعاب، بالإضافة لقراءة النصوص بالصوت.',
  },
  {
    id: 'visual-fx',
    label: 'مؤثرات بصرية وأنيميشن',
    desc: 'ألعاب نارية، ثلوج، قلوب، أموال، فلاتر ألوان، اهتزاز، ووضع سينما.',
  },
  {
    id: 'appearance',
    label: 'المظهر والألوان والخطوط',
    desc: 'تبديل الثيم، أحجام الخط، اتجاه RTL/LTR، ألوان الواجهة، وتمييز العناصر.',
  },
  {
    id: 'mini-games',
    label: 'ألعاب صغيرة وتسلية',
    desc: 'نرد، عملة، عجلة حظ، اختبار سرعة رد الفعل، خمن الرقم، ألغاز، ونكت.',
  },
  {
    id: 'productivity',
    label: 'أدوات وحاسبات وإنتاجية',
    desc: 'آلة حاسبة، مولد كلمات مرور، مهام، محولات وحدات، تنفس، وصوت مطر.',
  },
  {
    id: 'system',
    label: 'نظام المتصفح والجهاز',
    desc: 'ملء الشاشة، طباعة PDF، بطارية، إنترنت، سرعة الاستجابة، واهتزاز الهاتف.',
  },
  {
    id: 'automation',
    label: 'أتمتة وعدادات وأكواد',
    desc: 'عدادات نقر وإعجاب، إخفاء وإظهار العناصر، ربط الأزرار، Webhook، وJS.',
  },
];

export interface BuilderActionOptionSpec {
  value: BuilderActionType;
  category: BuilderActionCategory;
  label: string;
  description: string;
  needsValue?: boolean;
  valueType?: 'text' | 'page-select' | 'element-select' | 'number';
  valueLabel?: string;
  valuePlaceholder?: string;
  needsExtra?: boolean;
  extraLabel?: string;
  extraPlaceholder?: string;
}

export const BUILDER_ACTION_OPTIONS: BuilderActionOptionSpec[] = [
  // ================= 1. SITE PAGES & ADMIN SUBPAGES (36) =================
  {
    value: 'open-site-page',
    category: 'site-pages',
    label: 'فتح أي صفحة محددة من الموقع أو الأدمن',
    description: 'اختر أي صفحة في التطبيق أو المتجر أو داخل لوحة تحكم الأدمن ليفتحها الزر فوراً.',
    needsValue: true,
    valueType: 'page-select',
    valueLabel: 'اختر الصفحة المستهدفة',
    valuePlaceholder: 'admin:code:builder',
  },
  {
    value: 'go-home',
    category: 'site-pages',
    label: 'العودة للصفحة الرئيسية (شاشة الترحيب)',
    description: 'يرجع المستخدم فوراً إلى شاشة البداية الرئيسية.',
  },
  {
    value: 'open-new-chat',
    category: 'site-pages',
    label: 'فتح نافذة محادثة مشفرة جديدة',
    description: 'يفتح نافذة اختيار عضو لبدء محادثة جديدة معه.',
  },
  {
    value: 'open-self-chat',
    category: 'site-pages',
    label: 'فتح محادثة ملاحظاتي (Note to Self)',
    description: 'ينقل المستخدم إلى خزنته الشخصية السريعة.',
  },
  {
    value: 'open-first-dm',
    category: 'site-pages',
    label: 'فتح أحدث محادثة خاصة',
    description: 'يدخل مباشرة إلى أول محادثة متاحة في قائمة المحادثات.',
  },
  {
    value: 'open-server-modal',
    category: 'site-pages',
    label: 'فتح نافذة إنشاء / انضمام لسيرفر',
    description: 'يفتح نافذة السيرفرات الرئيسية.',
  },
  {
    value: 'open-server-create',
    category: 'site-pages',
    label: 'فتح صفحة إنشاء سيرفر جديد',
    description: 'يفتح نافذة السيرفرات مباشرة على تبويب إنشاء سيرفر.',
  },
  {
    value: 'open-server-join',
    category: 'site-pages',
    label: 'فتح صفحة الانضمام لسيرفر بكود',
    description: 'يفتح نافذة السيرفرات مباشرة على تبويب إدخال كود الدعوة.',
  },
  {
    value: 'open-first-server',
    category: 'site-pages',
    label: 'الدخول لأول سيرفر مشترك به',
    description: 'ينقل المستخدم فوراً لأول سيرفر منضم إليه.',
  },
  {
    value: 'open-server-boost',
    category: 'site-pages',
    label: 'فتح نافذة تعزيز السيرفر (Boost)',
    description: 'يفتح نافذة تعزيز السيرفر الحالي أو السيرفر النشط.',
  },
  {
    value: 'open-server-tag',
    category: 'site-pages',
    label: 'فتح صفحة وسام السيرفر (Server Tag)',
    description: 'يفتح تبويب تعديل واختيار وسام السيرفر.',
  },
  {
    value: 'open-shop',
    category: 'site-pages',
    label: 'فتح متجر الزينة والخطوط',
    description: 'يفتح متجر Haven لتخصيص المظهر.',
  },
  {
    value: 'open-shop-decorations',
    category: 'site-pages',
    label: 'المتجر: تبويب الديكورات والملصقات',
    description: 'يفتح المتجر مباشرة على قسم الديكورات.',
  },
  {
    value: 'open-shop-fonts',
    category: 'site-pages',
    label: 'المتجر: تبويب الخطوط المميزة',
    description: 'يفتح المتجر مباشرة على قسم خطوط الأسماء.',
  },
  {
    value: 'open-shop-frames',
    category: 'site-pages',
    label: 'المتجر: تبويب إطارات الصور',
    description: 'يفتح المتجر مباشرة على قسم إطارات الأفاتار.',
  },
  {
    value: 'open-shop-nameplates',
    category: 'site-pages',
    label: 'المتجر: تبويب لوحات الاسم (Nameplates)',
    description: 'يفتح المتجر مباشرة على قسم لوحات الأسماء.',
  },
  {
    value: 'open-shop-themes',
    category: 'site-pages',
    label: 'المتجر: تبويب ثيمات الملف الشخصي',
    description: 'يفتح المتجر مباشرة على قسم الثيمات.',
  },
  {
    value: 'open-shop-layouts',
    category: 'site-pages',
    label: 'المتجر: تبويب تنسيقات البطاقة',
    description: 'يفتح المتجر مباشرة على قسم تخطيط البطاقة.',
  },
  {
    value: 'open-vip',
    category: 'site-pages',
    label: 'فتح صفحة عضوية Haven VIP',
    description: 'يفتح نافذة الترقية ومزايا VIP.',
  },
  {
    value: 'open-profile',
    category: 'site-pages',
    label: 'فتح صفحة ملفي الشخصي',
    description: 'يعرض بطاقة ملف المستخدم الحالي.',
  },
  {
    value: 'open-privacy',
    category: 'site-pages',
    label: 'فتح صفحة إعدادات الخصوصية والأمان',
    description: 'يفتح نافذة المفاتيح وإعدادات الأمان.',
  },
  {
    value: 'open-verification',
    category: 'site-pages',
    label: 'فتح درج التحقق من التشفير',
    description: 'يفتح درج التحقق من بصمة التشفير للمحادثة النشطة.',
  },
  {
    value: 'open-admin',
    category: 'site-pages',
    label: 'فتح لوحة تحكم الأدمن (Admin Console)',
    description: 'يفتح نافذة الإدارة (تعمل للمشرف المصرح له).',
  },
  {
    value: 'open-admin-users',
    category: 'site-pages',
    label: 'الأدمن: صفحة إدارة الأعضاء والعملات',
    description: 'يفتح لوحة الأدمن مباشرة على قائمة المستخدمين.',
  },
  {
    value: 'open-admin-servers',
    category: 'site-pages',
    label: 'الأدمن: صفحة إدارة السيرفرات',
    description: 'يفتح لوحة الأدمن مباشرة على تبويب السيرفرات.',
  },
  {
    value: 'open-admin-code',
    category: 'site-pages',
    label: 'الأدمن: محرر الملفات المنفصلة (IDE)',
    description: 'يفتح تبويب Site & Code داخل لوحة الأدمن على شجرة الملفات.',
  },
  {
    value: 'open-admin-unified',
    category: 'site-pages',
    label: 'الأدمن: صفحة الكود الموحد (صفحة واحدة)',
    description: 'يفتح محرر الموقع الموحد مباشرة داخل لوحة الأدمن.',
  },
  {
    value: 'open-admin-builder',
    category: 'site-pages',
    label: 'الأدمن: صفحة سحب وإفلات الأزرار والعناوين',
    description: 'يفتح أداة تصميم الموقع المرئية مباشرة داخل لوحة الأدمن.',
  },
  {
    value: 'open-admin-diff',
    category: 'site-pages',
    label: 'الأدمن: صفحة مقارنة التعديلات (Diff)',
    description: 'يفتح صفحة مقارنة الأكواد داخل استوديو الأدمن.',
  },
  {
    value: 'open-admin-split',
    category: 'site-pages',
    label: 'الأدمن: الكود + المعاينة المباشرة',
    description: 'يفتح وضع تقسيم الكود والمعاينة داخل استوديو الأدمن.',
  },
  {
    value: 'open-admin-visual',
    category: 'site-pages',
    label: 'الأدمن: تعديل الألوان والخطوط مرئياً',
    description: 'يفتح لوحة الألوان والخطوط الجانبية في محرر الموقع.',
  },
  {
    value: 'open-admin-backups',
    category: 'site-pages',
    label: 'الأدمن: صفحة النسخ الاحتياطية والاسترجاع',
    description: 'يفتح سجل النسخ الاحتياطية لاستعادة التعديلات.',
  },
  {
    value: 'open-admin-snippets',
    category: 'site-pages',
    label: 'الأدمن: مكتبة قوالب الكود الجاهزة',
    description: 'يفتح مكتبة القوالب البرمجية الجاهزة داخل المحرر.',
  },
  {
    value: 'toggle-member-panel',
    category: 'site-pages',
    label: 'إظهار / إخفاء قائمة أعضاء السيرفر',
    description: 'يبدل عرض شريط الأعضاء الجانبي داخل السيرفر.',
  },
  {
    value: 'lock-screen',
    category: 'site-pages',
    label: 'قفل الشاشة بستار الخصوصية',
    description: 'يخفي الشاشة فوراً خلف ستار الخصوصية.',
  },
  {
    value: 'sign-out',
    category: 'site-pages',
    label: 'تسجيل الخروج من الحساب',
    description: 'يسجل خروج المستخدم بأمان.',
  },

  // ================= 2. NOTIFICATIONS, MODALS & TIMERS (22) =================
  {
    value: 'show-toast',
    category: 'notifications',
    label: 'عرض إشعار سريع أخضر (Toast)',
    description: 'رسالة عائمة أنيقة أسفل الشاشة.',
    needsValue: true,
    valueLabel: 'نص الإشعار',
    valuePlaceholder: 'مرحباً بك في موقعنا!',
  },
  {
    value: 'show-alert-toast',
    category: 'notifications',
    label: 'عرض إشعار تحذير أحمر',
    description: 'إشعار عاجل باللون الأحمر.',
    needsValue: true,
    valueLabel: 'نص التحذير',
    valuePlaceholder: 'تنبيه هام للزوار!',
  },
  {
    value: 'show-info-toast',
    category: 'notifications',
    label: 'عرض إشعار معلومة أزرق',
    description: 'إشعار معلوماتي لطيف باللون السماوي.',
    needsValue: true,
    valueLabel: 'نص المعلومة',
    valuePlaceholder: 'هل تعلم أن جميع الرسائل مشفرة؟',
  },
  {
    value: 'show-amber-toast',
    category: 'notifications',
    label: 'عرض إشعار تنبيه ذهبي',
    description: 'إشعار لافت للانتباه باللون الذهبي.',
    needsValue: true,
    valueLabel: 'نص التنبيه',
    valuePlaceholder: 'عرض حصري لفترة محدودة!',
  },
  {
    value: 'show-modal',
    category: 'notifications',
    label: 'فتح نافذة منبثقة مخصصة (Popup)',
    description: 'نافذة تحتوي على عنوان ووصف طويل وزر رابط اختياري.',
    needsValue: true,
    valueLabel: 'النص أو الوصف السريع',
    valuePlaceholder: 'اكتب التفاصيل...',
  },
  {
    value: 'show-banner',
    category: 'notifications',
    label: 'شريط تنبيه أعلى الشاشة (Banner)',
    description: 'يعرض إعلاناً مؤقتاً أعلى الموقع.',
    needsValue: true,
    valueLabel: 'نص الشريط العلوي',
    valuePlaceholder: 'تحديث جديد متاح الآن!',
  },
  {
    value: 'show-countdown',
    category: 'notifications',
    label: 'نافذة عداد تنازلي (Countdown)',
    description: 'عداد تنازلي حي بالدقائق والثواني لعرض أو فعالية.',
    needsValue: true,
    valueLabel: 'عنوان العداد',
    valuePlaceholder: 'ينتهي العرض خلال:',
    needsExtra: true,
    extraLabel: 'المدة بالدقائق',
    extraPlaceholder: '30',
  },
  {
    value: 'show-announcement-modal',
    category: 'notifications',
    label: 'عرض نافذة الإعلان العام للموقع',
    description: 'يعرض نص الإعلان الرسمي المنشور في إعدادات الموقع.',
  },
  {
    value: 'show-clock-toast',
    category: 'notifications',
    label: 'عرض الساعة والتاريخ الدقيق الآن',
    description: 'يعرض الوقت والتاريخ الحالي بالثواني.',
  },
  {
    value: 'show-hijri-date',
    category: 'notifications',
    label: 'عرض التاريخ الهجري والميلادي اليوم',
    description: 'يعرض تاريخ اليوم بالتقويمين الهجري والميلادي.',
  },
  {
    value: 'show-day-progress',
    category: 'notifications',
    label: 'كم مضى من اليوم (%)',
    description: 'يحسب النسبة المئوية المنقضية من يومك الحالي.',
  },
  {
    value: 'show-year-progress',
    category: 'notifications',
    label: 'كم مضى من السنة (%)',
    description: 'يحسب النسبة المئوية المنقضية من العام الحالي.',
  },
  {
    value: 'show-stopwatch',
    category: 'notifications',
    label: 'ساعة إيقاف سريعة (Stopwatch)',
    description: 'نافذة ساعة إيقاف مع أزرار بدء وإيقاف وتصفير.',
  },
  {
    value: 'pomodoro-25',
    category: 'notifications',
    label: 'بدء مؤقت تركيز بومودورو (25 دقيقة)',
    description: 'يفتح مؤقت جلسة عمل عميقة لمدة 25 دقيقة.',
  },
  {
    value: 'break-5',
    category: 'notifications',
    label: 'بدء مؤقت استراحة سريعة (5 دقائق)',
    description: 'يفتح مؤقت راحة قصيرة 5 دقائق.',
  },
  {
    value: 'hydration-reminder',
    category: 'notifications',
    label: 'تذكير بشرب الماء بعد 30 دقيقة',
    description: 'يضبط منبه تذكير داخل الصفحة بشرب الماء.',
  },
  {
    value: 'show-quote-toast',
    category: 'notifications',
    label: 'عرض حكمة أو مقولة ملهمة عشوائية',
    description: 'يعرض مقولة تحفيزية مختلفة مع كل ضغطة.',
  },
  {
    value: 'show-tip-toast',
    category: 'notifications',
    label: 'عرض نصيحة تقنية / أمنية عشوائية',
    description: 'يعرض معلومة مفيدة حول الأمان والخصوصية.',
  },
  {
    value: 'random-fortune',
    category: 'notifications',
    label: 'رسالة حظك اليوم (عشوائية)',
    description: 'يخرج رسالة تفاؤل مرحة للمستخدم.',
  },
  {
    value: 'magic-8ball',
    category: 'notifications',
    label: 'كرة التوقعات السحرية (Magic 8-Ball)',
    description: 'تعطي إجابة حاسمة عشوائية لسؤال يدور ببالك!',
  },
  {
    value: 'trigger-spark',
    category: 'notifications',
    label: 'تأثير بصري احتفالي وصوت خفيف',
    description: 'وميض تفاعلي في منتصف الشاشة مع نغمة.',
    needsValue: true,
    valueLabel: 'رسالة الاحتفال',
    valuePlaceholder: 'أحسنت!',
  },
  {
    value: 'confetti-celebration',
    category: 'notifications',
    label: 'احتفال وقصاصات ملونة (Confetti)',
    description: 'عرض احتفالي رائع مع صوت نجاح.',
    needsValue: true,
    valueLabel: 'رسالة التهنئة',
    valuePlaceholder: 'مبروك!',
  },

  // ================= 3. CHAT, CALLS & PRIVACY (16) =================
  {
    value: 'copy-my-handle',
    category: 'chat-calls',
    label: 'نسخ اسم المستخدم @handle الخاص بي',
    description: 'ينسخ معرف الحساب للارسال للأصدقاء.',
  },
  {
    value: 'copy-my-uid',
    category: 'chat-calls',
    label: 'نسخ معرف الحساب الفريد (UID)',
    description: 'ينسخ رقم التعريف التقني لحسابك.',
  },
  {
    value: 'copy-my-fingerprint',
    category: 'chat-calls',
    label: 'نسخ بصمة التشفير الخاصة بي',
    description: 'ينسخ بصمة الأمان الخاصة بمفتاحك العام.',
  },
  {
    value: 'open-call-audio',
    category: 'chat-calls',
    label: 'بدء مكالمة صوتية بالمحادثة المفتوحة',
    description: 'ينقر زر الاتصال الصوتي في الغرفة الحالية إن وُجد.',
  },
  {
    value: 'open-call-video',
    category: 'chat-calls',
    label: 'بدء مكالمة فيديو بالمحادثة المفتوحة',
    description: 'ينقر زر مكالمة الفيديو في المحادثة الحالية.',
  },
  {
    value: 'focus-chat-input',
    category: 'chat-calls',
    label: 'التركيز على مربع كتابة الرسالة',
    description: 'ينقل المؤشر مباشرة لخانة كتابة الدردشة.',
  },
  {
    value: 'insert-chat-template',
    category: 'chat-calls',
    label: 'إدراج رسالة جاهزة في مربع الدردشة',
    description: 'يكتب عبارة مخصصة داخل مربع الإدخال تلقائياً.',
    needsValue: true,
    valueLabel: 'النص الجاهز',
    valuePlaceholder: 'السلام عليكم، كيف الحال؟',
  },
  {
    value: 'insert-emoji-heart',
    category: 'chat-calls',
    label: 'إدراج قلب ❤️ في الدردشة',
    description: 'يضيف رمز ❤️ لمربع الرسالة الحالي.',
  },
  {
    value: 'insert-emoji-fire',
    category: 'chat-calls',
    label: 'إدراج شعلة 🔥 في الدردشة',
    description: 'يضيف رمز 🔥 لمربع الرسالة الحالي.',
  },
  {
    value: 'insert-emoji-spark',
    category: 'chat-calls',
    label: 'إدراج نجوم ✨ في الدردشة',
    description: 'يضيف رمز ✨ لمربع الرسالة الحالي.',
  },
  {
    value: 'insert-timestamp-chat',
    category: 'chat-calls',
    label: 'إدراج الوقت الحالي داخل الدردشة',
    description: 'يكتب الساعة الدقيقة في مربع الكتابة.',
  },
  {
    value: 'scroll-chat-latest',
    category: 'chat-calls',
    label: 'النزول لآخر رسالة في المحادثة',
    description: 'يمرر قائمة الرسائل إلى أحدث رسالة في الأسفل.',
  },
  {
    value: 'toggle-privacy-blur',
    category: 'chat-calls',
    label: 'تعتيم / إزالة تعتيم نصوص الشاشة',
    description: 'يطبق ضبابية خفيفة لحماية الشاشة من المتطفلين.',
  },
  {
    value: 'boss-key-veil',
    category: 'chat-calls',
    label: 'زر الطوارئ (قفل فوري + كتم النطق)',
    description: 'يقفل الشاشة بستار الخصوصية ويوقف أي صوت جاري.',
  },
  {
    value: 'clear-chat-draft',
    category: 'chat-calls',
    label: 'مسح نص مسودة الرسالة الحالية',
    description: 'يفرغ مربع كتابة الرسالة فوراً.',
  },
  {
    value: 'open-privacy-shortcut',
    category: 'chat-calls',
    label: 'إشعار سريع بحالة تشفير الجلسة',
    description: 'يؤكد للمستخدم تفعيل التشفير التام E2EE.',
  },

  // ================= 4. LINKS, NAVIGATION & SOCIAL (18) =================
  {
    value: 'open-url',
    category: 'navigation',
    label: 'فتح رابط موقع أو صفحة مخصصة',
    description: 'ينتقل لرابط URL أو يفتحه في نافذة داخلية.',
    needsValue: true,
    valueLabel: 'الرابط (https://...)',
    valuePlaceholder: 'https://example.com',
  },
  {
    value: 'scroll-top',
    category: 'navigation',
    label: 'الصعود لأعلى الصفحة بسلاسة',
    description: 'يمرر الصفحة والقوائم إلى الأعلى.',
  },
  {
    value: 'scroll-bottom',
    category: 'navigation',
    label: 'النزول لأسفل الصفحة بسلاسة',
    description: 'يمرر الصفحة إلى آخرها.',
  },
  {
    value: 'scroll-up-half',
    category: 'navigation',
    label: 'تمرير للأعلى بمقدار نصف شاشة',
    description: 'يحرك الشاشة للأعلى خطوة متوسطة.',
  },
  {
    value: 'scroll-down-half',
    category: 'navigation',
    label: 'تمرير للأسفل بمقدار نصف شاشة',
    description: 'يحرك الشاشة للأسفل خطوة متوسطة.',
  },
  {
    value: 'history-back',
    category: 'navigation',
    label: 'الرجوع للخلف في المتصفح (Back)',
    description: 'ينفذ أمر الرجوع للصفحة السابقة.',
  },
  {
    value: 'history-forward',
    category: 'navigation',
    label: 'التقدم للأمام في المتصفح (Forward)',
    description: 'ينفذ أمر التقدم للصفحة التالية.',
  },
  {
    value: 'reload-page',
    category: 'navigation',
    label: 'تحديث الصفحة (Reload)',
    description: 'يعيد تحميل الصفحة بالكامل.',
  },
  {
    value: 'copy-invite-link',
    category: 'navigation',
    label: 'نسخ رابط الموقع الحالي',
    description: 'ينسخ رابط الموقع للحافظة فوراً.',
    needsValue: true,
    valueLabel: 'رسالة بعد النسخ',
    valuePlaceholder: 'تم نسخ رابط الموقع بنجاح!',
  },
  {
    value: 'copy-page-title',
    category: 'navigation',
    label: 'نسخ عنوان الصفحة الحالي',
    description: 'ينسخ عنوان الموقع Document Title.',
  },
  {
    value: 'copy-origin-url',
    category: 'navigation',
    label: 'نسخ رابط الدومين الرئيسي',
    description: 'ينسخ عنوان الدومين الأساسي فقط.',
  },
  {
    value: 'share-site',
    category: 'navigation',
    label: 'مشاركة الموقع مع الأصدقاء',
    description: 'يفتح قائمة المشاركة أو ينسخ الرابط.',
    needsValue: true,
    valueLabel: 'رسالة المشاركة',
    valuePlaceholder: 'جرب هذا الموقع الرائع!',
  },
  {
    value: 'open-mailto',
    category: 'navigation',
    label: 'فتح البريد الإلكتروني للمراسلة (Mailto)',
    description: 'يفتح تطبيق البريد لإرسال رسالة لبريد تحدده.',
    needsValue: true,
    valueLabel: 'البريد الإلكتروني',
    valuePlaceholder: 'support@example.com',
  },
  {
    value: 'open-tel',
    category: 'navigation',
    label: 'اتصال هاتفي سريع (Tel)',
    description: 'يفتح تطبيق الهاتف للاتصال برقم تحدده.',
    needsValue: true,
    valueLabel: 'رقم الهاتف',
    valuePlaceholder: '+201000000000',
  },
  {
    value: 'open-whatsapp',
    category: 'navigation',
    label: 'فتح محادثة واتساب مباشرة',
    description: 'يوجه الزائر لمحادثة واتساب برقم محدد.',
    needsValue: true,
    valueLabel: 'الرقم بالصيغة الدولية (بدون +)',
    valuePlaceholder: '201000000000',
  },
  {
    value: 'open-telegram',
    category: 'navigation',
    label: 'فتح قناة أو حساب تليجرام',
    description: 'يفتح حساب تليجرام المحدد.',
    needsValue: true,
    valueLabel: 'اسم المستخدم (بدون @)',
    valuePlaceholder: 'telegram',
  },
  {
    value: 'open-youtube',
    category: 'navigation',
    label: 'فتح قناة أو رابط يوتيوب',
    description: 'ينتقل لقناة أو فيديو يوتيوب.',
    needsValue: true,
    valueLabel: 'رابط اليوتيوب',
    valuePlaceholder: 'https://youtube.com',
  },
  {
    value: 'open-discord-invite',
    category: 'navigation',
    label: 'فتح رابط سيرفر أو مجتمع خارجي',
    description: 'ينتقل لرابط الدعوة الخارجي.',
    needsValue: true,
    valueLabel: 'رابط الدعوة',
    valuePlaceholder: 'https://discord.gg/...',
  },

  // ================= 5. AUDIO, SYNTH & SPEECH (22) =================
  {
    value: 'play-chime',
    category: 'audio',
    label: 'تشغيل نغمة تنبيه لطيفة (Chime)',
    description: 'يصدر صوتاً موسيقياً ناعماً.',
  },
  {
    value: 'play-success-sound',
    category: 'audio',
    label: 'تشغيل نغمة نجاح سريعة',
    description: 'يصدر رنة تأكيد إيجابية.',
  },
  {
    value: 'play-alert-sound',
    category: 'audio',
    label: 'تشغيل نغمة تحذير قوية',
    description: 'يصدر نغمة تنبيه ثلاثية.',
  },
  {
    value: 'play-bell-ding',
    category: 'audio',
    label: 'رنة جرس لطيفة (Ding)',
    description: 'رنة جرس واضحة قصيرة.',
  },
  {
    value: 'play-laser-fx',
    category: 'audio',
    label: 'صوت ليزر خيال علمي (Laser)',
    description: 'مؤثر صوتي فضائي ممتع.',
  },
  {
    value: 'play-coin-fx',
    category: 'audio',
    label: 'صوت جمع عملة ذهبية (Coin)',
    description: 'نغمة ألعاب كلاسيكية لجمع العملات.',
  },
  {
    value: 'play-levelup-fx',
    category: 'audio',
    label: 'نغمة ترقية مستوى (Level Up)',
    description: 'تتابع نغمات احتفالية سريعة.',
  },
  {
    value: 'play-error-buzz',
    category: 'audio',
    label: 'نغمة رفض / خطأ قصيرة',
    description: 'نغمة منخفضة تدل على تنبيه أو خطأ.',
  },
  {
    value: 'play-pop-fx',
    category: 'audio',
    label: 'صوت فقاعة خفيفة (Pop)',
    description: 'صوت نقرة فقاعة مائية لطيفة.',
  },
  {
    value: 'play-piano-c-major',
    category: 'audio',
    label: 'عزف كورد بيانو ناعم (C Major)',
    description: 'يعزف تآلف بيانو دافئ.',
  },
  {
    value: 'play-piano-arpeggio',
    category: 'audio',
    label: 'عزف سلم موسيقي متصاعد (Arpeggio)',
    description: 'نوتات موسيقية متتابعة.',
  },
  {
    value: 'play-doorbell',
    category: 'audio',
    label: 'صوت جرس باب (Ding-Dong)',
    description: 'نغمة جرس استقبال تقليدية.',
  },
  {
    value: 'play-notification-ping',
    category: 'audio',
    label: 'صوت إشعار ناعم حديث (Ping)',
    description: 'رنة إشعار تطبيقات حديثة.',
  },
  {
    value: 'play-drum-kick',
    category: 'audio',
    label: 'ضربة إيقاع عميقة (Drum Kick)',
    description: 'تأثير طبلة إلكترونية عميقة.',
  },
  {
    value: 'play-drum-snare',
    category: 'audio',
    label: 'ضربة إيقاع حادة (Snare)',
    description: 'ضربة إيقاع سريعة.',
  },
  {
    value: 'play-zen-bowl',
    category: 'audio',
    label: 'صوت وعاء استرخاء وتأمل (Zen Bowl)',
    description: 'نغمة هادئة عميقة للاسترخاء.',
  },
  {
    value: 'play-8bit-jump',
    category: 'audio',
    label: 'صوت قفزة ألعاب ريترو (8-Bit Jump)',
    description: 'صوت قفزة من ألعاب الفيديو الكلاسيكية.',
  },
  {
    value: 'play-8bit-powerup',
    category: 'audio',
    label: 'صوت طاقة ألعاب ريترو (Power-Up)',
    description: 'نغمة شحن قوة كلاسيكية.',
  },
  {
    value: 'speak-text',
    category: 'audio',
    label: 'نطق نص مكتوب بالصوت (TTS)',
    description: 'يقرأ المتصفح العبارة المكتوبة صوتياً.',
    needsValue: true,
    valueLabel: 'الجملة المراد نطقها',
    valuePlaceholder: 'أهلاً وسهلاً بكم في موقعنا',
  },
  {
    value: 'speak-time-now',
    category: 'audio',
    label: 'نطق الساعة الآن بالصوت',
    description: 'يقرأ الوقت الحالي صوتياً للمستخدم.',
  },
  {
    value: 'speak-greeting',
    category: 'audio',
    label: 'نطق تحية ترحيبية حسب الوقت',
    description: 'ينطق صباح الخير أو مساء الخير تلقائياً.',
  },
  {
    value: 'stop-speech',
    category: 'audio',
    label: 'إيقاف أي نطق صوتي جاري',
    description: 'يكتم قراءة النصوص الصوتية فوراً.',
  },

  // ================= 6. VISUAL FX & SCREEN FILTERS (26) =================
  {
    value: 'fx-fireworks',
    category: 'visual-fx',
    label: 'ألعاب نارية ملونة على الشاشة',
    description: 'عرض انفجارات ضوئية ملونة وممتعة.',
  },
  {
    value: 'fx-hearts-rain',
    category: 'visual-fx',
    label: 'مطر قلوب متساقطة ❤️',
    description: 'تمطر الشاشة قلوباً جميلة لثوانٍ.',
  },
  {
    value: 'fx-stars-rain',
    category: 'visual-fx',
    label: 'مطر نجوم متلألئة ✨',
    description: 'نجوم ذهبية تتساقط عبر الشاشة.',
  },
  {
    value: 'fx-snowfall',
    category: 'visual-fx',
    label: 'تساقط ثلوج شتوية ❄️',
    description: 'رقائق ثلج بيضاء ناعمة.',
  },
  {
    value: 'fx-sakura',
    category: 'visual-fx',
    label: 'تساقط بتلات زهور وردية 🌸',
    description: 'تأثير ربيعي لطيف عبر الشاشة.',
  },
  {
    value: 'fx-money-rain',
    category: 'visual-fx',
    label: 'مطر عملات وأموال 💸',
    description: 'عرض طريف لتساقط العملات.',
  },
  {
    value: 'fx-matrix-flash',
    category: 'visual-fx',
    label: 'وميض مصفوفة رقمية خضراء (Matrix)',
    description: 'تأثير رقمي أخضر سريع على الشاشة.',
  },
  {
    value: 'fx-screen-shake',
    category: 'visual-fx',
    label: 'اهتزاز خفيف مرح للشاشة',
    description: 'يهتز محتوى الصفحة بنبضة قصيرة.',
  },
  {
    value: 'fx-pulse-glow',
    category: 'visual-fx',
    label: 'نبض ضوئي وإشعاع تفاعلي',
    description: 'تأثير وميض وإشعاع في الشاشة.',
  },
  {
    value: 'fx-rainbow-flash',
    category: 'visual-fx',
    label: 'إطار قوس قزح متوهج حول الموقع',
    description: 'يرسم إطاراً ملوناً متدرجاً للحظات.',
  },
  {
    value: 'fx-spotlight',
    category: 'visual-fx',
    label: 'بقعة ضوء مسرحية (Spotlight)',
    description: 'يبرز منتصف الشاشة مع تعتيم الأطراف.',
  },
  {
    value: 'fx-neon-border',
    category: 'visual-fx',
    label: 'تفعيل إطار نيون متوهج للموقع',
    description: 'يضيف هالة نيون سايبر حول حواف الشاشة.',
  },
  {
    value: 'fx-dim-lights',
    category: 'visual-fx',
    label: 'وضع السينما (خفض إضاءة الموقع)',
    description: 'يخفف سطوع الشاشة لتجربة مريحة.',
  },
  {
    value: 'fx-restore-lights',
    category: 'visual-fx',
    label: 'إعادة الإضاءة الكاملة للموقع',
    description: 'يلغي وضع السينما ويعيد السطوع الكامل.',
  },
  {
    value: 'fx-warm-night-filter',
    category: 'visual-fx',
    label: 'فلتر القراءة الدافئ لحماية العين',
    description: 'يضيف دفئاً مريحاً لألوان الشاشة.',
  },
  {
    value: 'fx-cool-blue-filter',
    category: 'visual-fx',
    label: 'فلتر أزرق بارد وهادئ',
    description: 'يميل ألوان الصفحة للأزرق الهادئ.',
  },
  {
    value: 'fx-grayscale',
    category: 'visual-fx',
    label: 'تحويل الموقع لأبيض وأسود كلاسيكي',
    description: 'فلتر رمادي أنيق لكامل الصفحة.',
  },
  {
    value: 'fx-sepia-retro',
    category: 'visual-fx',
    label: 'فلتر سينمائي قديم (Sepia Retro)',
    description: 'طابع صور قديم دافئ.',
  },
  {
    value: 'fx-high-contrast',
    category: 'visual-fx',
    label: 'فلتر تباين ألوان عالي',
    description: 'يزيد حدة الألوان والتباين.',
  },
  {
    value: 'fx-invert-colors',
    category: 'visual-fx',
    label: 'عكس ألوان الصفحة (Invert)',
    description: 'تأثير بصري لعكس ألوان الواجهة.',
  },
  {
    value: 'fx-blur-backdrop',
    category: 'visual-fx',
    label: 'تمويه ضبابي خفيف مؤقت',
    description: 'يضبب الشاشة لثوانٍ ثم يعود.',
  },
  {
    value: 'fx-reset-filters',
    category: 'visual-fx',
    label: 'إزالة كل الفلاتر والمؤثرات البصرية',
    description: 'يعيد الصفحة لمظهرها الصافي الافتراضي.',
  },
  {
    value: 'fx-mirror-flip',
    category: 'visual-fx',
    label: 'قلب الشاشة أفقياً بشكل طريف',
    description: 'يعكس الصفحة كالمرآة لـ 3 ثوانٍ.',
  },
  {
    value: 'fx-tilt-fun',
    category: 'visual-fx',
    label: 'إمالة مرحة للصفحة للحظات',
    description: 'يميل الواجهة بزاوية لطيفة ثم يعيدها.',
  },
  {
    value: 'fx-zoom-in-page',
    category: 'visual-fx',
    label: 'تكبير عرض الواجهة 110%',
    description: 'يكبر عناصر الصفحة قليلاً.',
  },
  {
    value: 'fx-zoom-reset',
    category: 'visual-fx',
    label: 'إرجاع نسبة التكبير 100%',
    description: 'يعيد الحجم القياسي للصفحة.',
  },

  // ================= 7. THEME & APPEARANCE (20) =================
  {
    value: 'toggle-theme',
    category: 'appearance',
    label: 'تبديل الوضع الليلي / النهاري',
    description: 'يبدل مظهر الموقع بين الفاتح والداكن.',
  },
  {
    value: 'set-dark-theme',
    category: 'appearance',
    label: 'تفعيل الوضع الليلي (Dark Mode)',
    description: 'يحول الموقع إلى الثيم الداكن.',
  },
  {
    value: 'set-light-theme',
    category: 'appearance',
    label: 'تفعيل الوضع النهاري (Light Mode)',
    description: 'يحول الموقع إلى الثيم الفاتح.',
  },
  {
    value: 'toggle-large-text',
    category: 'appearance',
    label: 'تكبير / تصغير خط الموقع',
    description: 'يبدل حجم الخط لقراءة مريحة.',
  },
  {
    value: 'set-font-small',
    category: 'appearance',
    label: 'تصغير خط الموقع (90%)',
    description: 'يجعل النصوص أكثر تكثيفاً.',
  },
  {
    value: 'set-font-normal',
    category: 'appearance',
    label: 'إعادة خط الموقع للحجم الطبيعي (100%)',
    description: 'يعيد مقياس الخط الافتراضي.',
  },
  {
    value: 'set-font-xl',
    category: 'appearance',
    label: 'تكبير خط الموقع للقراءة الكبيرة (120%)',
    description: 'خط كبير وواضح جداً.',
  },
  {
    value: 'toggle-custom-css',
    category: 'appearance',
    label: 'تفعيل / إيقاف الـ CSS المخصص',
    description: 'يشغل أو يوقف التنسيقات المخصصة مؤقتاً.',
  },
  {
    value: 'highlight-selector',
    category: 'appearance',
    label: 'إبراز عنصر محدد بوميض مضيء',
    description: 'يمرر الشاشة ويضيء أي عنصر عبر CSS Selector.',
    needsValue: true,
    valueLabel: 'اسم العنصر (CSS Selector)',
    valuePlaceholder: 'main',
  },
  {
    value: 'hide-self',
    category: 'appearance',
    label: 'إخفاء هذا الزر بعد الضغط',
    description: 'يخفي الزر نفسه في هذه الجلسة.',
    needsValue: true,
    valueLabel: 'رسالة بعد الإخفاء (اختياري)',
    valuePlaceholder: 'تم الإخفاء',
  },
  {
    value: 'toggle-rtl-ltr',
    category: 'appearance',
    label: 'تبديل اتجاه الصفحة (يمين ↔ يسار)',
    description: 'يبدل اتجاه المستند بين RTL و LTR.',
  },
  {
    value: 'accent-emerald',
    category: 'appearance',
    label: 'تلوين التركيز باللون الزمردي',
    description: 'يمرر لوناً زمردياً حياً لعناصر الموقع.',
  },
  {
    value: 'accent-violet',
    category: 'appearance',
    label: 'تلوين التركيز بالبنفسجي الملكي',
    description: 'يمرر طابعاً بنفسجياً للواجهة.',
  },
  {
    value: 'accent-rose',
    category: 'appearance',
    label: 'تلوين التركيز بالوردي / القرمزي',
    description: 'يمرر طابعاً وردياً حياً للواجهة.',
  },
  {
    value: 'accent-amber',
    category: 'appearance',
    label: 'تلوين التركيز بالذهبي الكهرماني',
    description: 'يمرر لمسة ذهبية دافئة للواجهة.',
  },
  {
    value: 'accent-cyan',
    category: 'appearance',
    label: 'تلوين التركيز بالسماوي السيبراني',
    description: 'يمرر لمسة سماوية تقنية.',
  },
  {
    value: 'accent-reset',
    category: 'appearance',
    label: 'إعادة ألوان الموقع الأصلية',
    description: 'يزيل أي سمة لونية مؤقتة.',
  },
  {
    value: 'toggle-rounded-ui',
    category: 'appearance',
    label: 'تبديل استدارة الحواف الكبيرة',
    description: 'يجعل البطاقات والأزرار أكثر استدارة.',
  },
  {
    value: 'toggle-compact-ui',
    category: 'appearance',
    label: 'تبديل العرض المضغوط (Compact)',
    description: 'يضيق المسافات لعرض محتوى أكثر.',
  },
  {
    value: 'toggle-hide-scrollbars',
    category: 'appearance',
    label: 'إخفاء / إظهار أشرطة التمرير',
    description: 'يجعل الصفحة أنظف بإخفاء شريط التمرير.',
  },

  // ================= 8. MINI GAMES & FUN (20) =================
  {
    value: 'game-roll-dice',
    category: 'mini-games',
    label: 'رمي نرد (1 إلى 6)',
    description: 'يرمي نرداً ويعرض الرقم الناتج مع صوت.',
  },
  {
    value: 'game-roll-d20',
    category: 'mini-games',
    label: 'رمي نرد الـ 20 وجهاً (D20)',
    description: 'نرد ألعاب المغامرات من 1 إلى 20.',
  },
  {
    value: 'game-flip-coin',
    category: 'mini-games',
    label: 'قرعة العملة (ملك أم كتابة)',
    description: 'يحسم أي قرار بعملة عشوائية.',
  },
  {
    value: 'game-rps',
    category: 'mini-games',
    label: 'لعبة حجر - ورقة - مقص فورية',
    description: 'يختار لك حركة عشوائية أو ينافسك في جولة.',
  },
  {
    value: 'game-spin-wheel',
    category: 'mini-games',
    label: 'تدوير عجلة الحظ والمكافآت',
    description: 'يدور عجلة مرحة ويعرض النتيجة.',
  },
  {
    value: 'game-random-number',
    category: 'mini-games',
    label: 'توليد رقم عشوائي (1 - 100)',
    description: 'يمكنك تحديد الحد الأقصى في الخانة الاختيارية.',
    needsValue: true,
    valueType: 'number',
    valueLabel: 'الحد الأقصى (الافتراضي 100)',
    valuePlaceholder: '100',
  },
  {
    value: 'game-random-emoji',
    category: 'mini-games',
    label: 'إيموجي الحظ العشوائي',
    description: 'يعرض إيموجي مرح مع تفسير طريف.',
  },
  {
    value: 'game-random-color',
    category: 'mini-games',
    label: 'توليد لون عشوائي HEX ونسخه',
    description: 'يختار كود لون فريد وينسخه تلقائياً.',
  },
  {
    value: 'game-would-you-rather',
    category: 'mini-games',
    label: 'سؤال "لو خيروك" عشوائي',
    description: 'يعرض خيارين مثيرين للنقاش مع الأصدقاء.',
  },
  {
    value: 'game-truth-prompt',
    category: 'mini-games',
    label: 'سؤال صراحة عشوائي',
    description: 'سؤال ممتع لألعاب الجلسات والدردشة.',
  },
  {
    value: 'game-dare-prompt',
    category: 'mini-games',
    label: 'تحدي خفيف وممتع عشوائي',
    description: 'يقترح تحدياً لطيفاً في الدردشة.',
  },
  {
    value: 'game-riddle',
    category: 'mini-games',
    label: 'لغز ذكي مع الحل',
    description: 'يفتح نافذة لغز مع زر إظهار الإجابة.',
  },
  {
    value: 'game-fun-fact',
    category: 'mini-games',
    label: 'معلومة غريبة ومدهشة',
    description: 'هل تعلم؟ معلومة جديدة مع كل ضغطة.',
  },
  {
    value: 'game-joke',
    category: 'mini-games',
    label: 'نكتة خفيفة للترفيه',
    description: 'ترسم البسمة على وجه الزائر.',
  },
  {
    value: 'game-compliment',
    category: 'mini-games',
    label: 'عبارة تشجيع وإطراء لطيفة',
    description: 'رسالة إيجابية ترفع المعنويات.',
  },
  {
    value: 'game-reaction-test',
    category: 'mini-games',
    label: 'لعبة اختبار سرعة رد الفعل (ms)',
    description: 'نافذة تفاعلية تقيس سرعة استجابتك بالمللي ثانية!',
  },
  {
    value: 'game-clicker-turbo',
    category: 'mini-games',
    label: 'تحدي النقر السريع (5 ثوانٍ)',
    description: 'كم ضغطة تستطيع تحقيقها في 5 ثوانٍ؟',
  },
  {
    value: 'game-guess-number',
    category: 'mini-games',
    label: 'لعبة خمن الرقم السري (1 - 50)',
    description: 'لعبة مصغرة للتخمين مع تلميحات أعلى/أقل.',
  },
  {
    value: 'game-love-meter',
    category: 'mini-games',
    label: 'مقياس التوافق والطاقة اليومي',
    description: 'يعطي نسبة مئوية مرحة عشوائية.',
  },
  {
    value: 'game-lucky-lotto',
    category: 'mini-games',
    label: 'توليد 6 أرقام حظ عشوائية',
    description: 'يسحب 6 أرقام مميزة وينسخها.',
  },

  // ================= 9. PRODUCTIVITY & UTILITIES (22) =================
  {
    value: 'save-note',
    category: 'productivity',
    label: 'فتح مفكرة الملاحظات السريعة',
    description: 'مفكرة تكتب وتُحفظ محلياً في جهاز الزائر.',
    needsValue: true,
    valueLabel: 'عنوان المفكرة',
    valuePlaceholder: 'ملاحظاتي السريعة',
  },
  {
    value: 'tool-calculator',
    category: 'productivity',
    label: 'فتح آلة حاسبة سريعة منبثقة',
    description: 'آلة حاسبة تفاعلية جاهزة للحسابات الفورية.',
  },
  {
    value: 'tool-password-gen',
    category: 'productivity',
    label: 'توليد كلمة مرور قوية ونسخها',
    description: 'ينشئ كلمة سر من 16 خانة وينسخها بأمان.',
  },
  {
    value: 'tool-uuid-gen',
    category: 'productivity',
    label: 'توليد معرف UUID فريد ونسخه',
    description: 'ينشئ معرفاً تقنياً فريداً في الحافظة.',
  },
  {
    value: 'tool-word-counter',
    category: 'productivity',
    label: 'عداد الكلمات والأحرف الفوري',
    description: 'نافذة لحساب كلمات وأحرف أي نص تلصقه.',
  },
  {
    value: 'tool-qr-link',
    category: 'productivity',
    label: 'بطاقة الرابط السريع للمشاركة',
    description: 'تعرض رابط الصفحة بصيغة واضحة مع زر نسخ.',
  },
  {
    value: 'tool-percent-calc',
    category: 'productivity',
    label: 'حاسبة النسبة المئوية السريعة',
    description: 'تحسب X% من Y فوراً.',
  },
  {
    value: 'tool-discount-calc',
    category: 'productivity',
    label: 'حاسبة السعر بعد الخصم',
    description: 'تعرف على قيمة التوفير والسعر النهائي.',
  },
  {
    value: 'tool-age-calc',
    category: 'productivity',
    label: 'حاسبة العمر بالتفصيل',
    description: 'احسب عمرك بالسنوات والأشهر والأيام.',
  },
  {
    value: 'tool-temp-c-to-f',
    category: 'productivity',
    label: 'محول درجات الحرارة (°C ↔ °F)',
    description: 'تحويل سريع بين المئوي والفهرنهايت.',
  },
  {
    value: 'tool-km-to-miles',
    category: 'productivity',
    label: 'محول المسافات (كيلومتر ↔ ميل)',
    description: 'تحويل فوري للمسافات.',
  },
  {
    value: 'tool-kg-to-lbs',
    category: 'productivity',
    label: 'محول الأوزان (كيلوجرام ↔ باوند)',
    description: 'تحويل فوري للأوزان.',
  },
  {
    value: 'tool-currency-note',
    category: 'productivity',
    label: 'مذكرة مصاريف يومية سريعة',
    description: 'سجل مصروفاتك محلياً واحسب مجموعها.',
  },
  {
    value: 'tool-todo-list',
    category: 'productivity',
    label: 'قائمة مهام يومية محفوظة (To-Do)',
    description: 'أضف مهامك وحدد المنجز منها في أي وقت.',
  },
  {
    value: 'tool-breathing-478',
    category: 'productivity',
    label: 'تمرين تنفس للاسترخاء (4-7-8)',
    description: 'دليل بصري إيقاعي للشهيق والزفير.',
  },
  {
    value: 'tool-white-noise',
    category: 'productivity',
    label: 'تشغيل / إيقاف صوت مطر هادئ للتركيز',
    description: 'ضوضاء بيضاء ناعمة مولدة صوتياً للاسترخاء.',
  },
  {
    value: 'tool-base64-encode',
    category: 'productivity',
    label: 'تشفير نص إلى Base64 ونسخه',
    description: 'محول نصوص فوري إلى صيغة Base64.',
  },
  {
    value: 'tool-base64-decode',
    category: 'productivity',
    label: 'فك تشفير نص Base64',
    description: 'يعيد نص Base64 إلى نص مقروء.',
  },
  {
    value: 'tool-text-reverse',
    category: 'productivity',
    label: 'عكس حروف أي نص ونسخه',
    description: 'أداة طريفة وسريعة لعكس النصوص.',
  },
  {
    value: 'tool-uppercase',
    category: 'productivity',
    label: 'تحويل النص الإنجليزي لحروف كبيرة',
    description: 'UPPERCASE فوري في نافذة النص.',
  },
  {
    value: 'tool-lowercase',
    category: 'productivity',
    label: 'تحويل النص الإنجليزي لحروف صغيرة',
    description: 'lowercase فوري في نافذة النص.',
  },
  {
    value: 'tool-json-pretty',
    category: 'productivity',
    label: 'منسق أكواد JSON التلقائي',
    description: 'يرتب وينسق أي نص JSON غير مرتب.',
  },

  // ================= 10. SYSTEM & BROWSER DIAGNOSTICS (16) =================
  {
    value: 'sys-fullscreen-toggle',
    category: 'system',
    label: 'تبديل وضع ملء الشاشة (Fullscreen)',
    description: 'يدخل أو يخرج من وضع ملء الشاشة.',
  },
  {
    value: 'sys-fullscreen-enter',
    category: 'system',
    label: 'تفعيل وضع ملء الشاشة',
    description: 'يكبر النافذة لملء الشاشة.',
  },
  {
    value: 'sys-fullscreen-exit',
    category: 'system',
    label: 'الخروج من وضع ملء الشاشة',
    description: 'يعيد حجم نافذة المتصفح الطبيعي.',
  },
  {
    value: 'sys-print-page',
    category: 'system',
    label: 'طباعة الصفحة أو حفظها PDF',
    description: 'يفتح نافذة الطباعة الخاصة بالمتصفح.',
  },
  {
    value: 'sys-battery-status',
    category: 'system',
    label: 'فحص نسبة البطارية وحالة الشحن',
    description: 'يعرض نسبة شحن البطارية الحالية إن كانت مدعومة.',
  },
  {
    value: 'sys-network-status',
    category: 'system',
    label: 'فحص حالة الاتصال بالإنترنت',
    description: 'يتحقق من الاتصال ونوع الشبكة.',
  },
  {
    value: 'sys-screen-resolution',
    category: 'system',
    label: 'عرض أبعاد ودقة الشاشة الحالية',
    description: 'يعرض مقاس الشاشة والنافذة بالبكسل.',
  },
  {
    value: 'sys-device-info',
    category: 'system',
    label: 'عرض معلومات المتصفح واللغة والمنصة',
    description: 'يلخص تفاصيل الجهاز واللغة الحالية.',
  },
  {
    value: 'sys-timezone-info',
    category: 'system',
    label: 'عرض المنطقة الزمنية المحلية',
    description: 'يظهر توقيت المنطقة الزمنية للمستخدم.',
  },
  {
    value: 'sys-latency-ping',
    category: 'system',
    label: 'قياس سرعة استجابة الخادم (Ping)',
    description: 'يقيس زمن الاستجابة بالمللي ثانية.',
  },
  {
    value: 'sys-clear-local-prefs',
    category: 'system',
    label: 'تصفير عدادات النقرات المحلية',
    description: 'يمسح عدادات الأزرار المحفوظة في هذا المتصفح.',
  },
  {
    value: 'sys-copy-useragent',
    category: 'system',
    label: 'نسخ بصمة المتصفح (User-Agent)',
    description: 'ينسخ بيانات المتصفح للدعم الفني.',
  },
  {
    value: 'sys-online-duration',
    category: 'system',
    label: 'حساب مدة بقائك في الصفحة الحالية',
    description: 'يعرض عدد الدقائق والثواني منذ فتح الصفحة.',
  },
  {
    value: 'sys-memory-check',
    category: 'system',
    label: 'فحص حالة الذاكرة والمعالج',
    description: 'يعرض أنوية المعالج وحالة الذاكرة التقريبية.',
  },
  {
    value: 'sys-vibrate-short',
    category: 'system',
    label: 'اهتزاز خفيف للهاتف (Haptic)',
    description: 'يهز الجهاز نبضة قصيرة على الهواتف الداعمة.',
  },
  {
    value: 'sys-vibrate-sos',
    category: 'system',
    label: 'اهتزاز تنبيهي متقطع للهاتف',
    description: 'نمط اهتزاز ثلاثي للتنبيه على الجوال.',
  },

  // ================= 11. AUTOMATION, COUNTERS & CUSTOM CODE (17) =================
  {
    value: 'copy-text',
    category: 'automation',
    label: 'نسخ نص أو كود خصم للحافظة',
    description: 'ينسخ أي نص تحدده ويؤكد النسخ.',
    needsValue: true,
    valueLabel: 'النص المراد نسخه',
    valuePlaceholder: 'HAVEN2026',
  },
  {
    value: 'counter-click',
    category: 'automation',
    label: 'عداد نقرات تفاعلي محفوظ (+1)',
    description: 'يزيد العداد مع كل ضغطة ويحفظ الرقم.',
    needsValue: true,
    valueLabel: 'وحدة العداد',
    valuePlaceholder: 'نقطة',
    needsExtra: true,
    extraLabel: 'رسالة كل 5 ضغطات',
    extraPlaceholder: 'مبارك وصلت لرقم مميز!',
  },
  {
    value: 'counter-decrement',
    category: 'automation',
    label: 'عداد تنازلي بنقرة (-1)',
    description: 'ينقص قيمة العداد المحفوظ درجة واحدة.',
  },
  {
    value: 'counter-reset',
    category: 'automation',
    label: 'تصفير عداد النقرات',
    description: 'يعيد عداد هذا العنصر أو عنصر آخر إلى 0.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'العنصر المراد تصفيره (اختياري)',
    valuePlaceholder: 'اتركه فارغاً لهذا الزر',
  },
  {
    value: 'counter-like',
    category: 'automation',
    label: 'زر إعجاب ❤️ مع عداد محفوظ',
    description: 'يسجل إعجاباً مع رنة لطيفة وزيادة العداد.',
  },
  {
    value: 'counter-upvote',
    category: 'automation',
    label: 'زر تصويت إيجابي 👍 مع عداد',
    description: 'يزيد رصيد التصويت المحفوظ.',
  },
  {
    value: 'toggle-element-visibility',
    category: 'automation',
    label: 'إخفاء أو إظهار عنصر مخصص آخر',
    description: 'يبدل ظهور زر أو بطاقة أخرى أضفتها.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'اختر العنصر المستهدف',
    valuePlaceholder: 'el_...',
  },
  {
    value: 'show-element-by-id',
    category: 'automation',
    label: 'إظهار عنصر مخفي محدد',
    description: 'يظهر عنصراً مخصصاً كان مخفياً.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'اختر العنصر المراد إظهاره',
    valuePlaceholder: 'el_...',
  },
  {
    value: 'hide-element-by-id',
    category: 'automation',
    label: 'إخفاء عنصر مخصص محدد',
    description: 'يخفي عنصراً مخصصاً معيناً من الصفحة.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'اختر العنصر المراد إخفاؤه',
    valuePlaceholder: 'el_...',
  },
  {
    value: 'show-all-hidden',
    category: 'automation',
    label: 'إظهار كل الأزرار والعناصر المخفية',
    description: 'يعيد عرض جميع العناصر المخفية فوراً.',
  },
  {
    value: 'hide-all-custom',
    category: 'automation',
    label: 'إخفاء كل العناصر الإضافية مؤقتاً',
    description: 'ينظف الشاشة بإخفاء العناصر المخصصة.',
  },
  {
    value: 'click-another-element',
    category: 'automation',
    label: 'تشغيل وظيفة زر مخصص آخر',
    description: 'ينفذ وظيفة أي زر آخر من أزرارك عن بُعد.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'اختر الزر المراد تشغيله',
    valuePlaceholder: 'el_...',
  },
  {
    value: 'scroll-to-element',
    category: 'automation',
    label: 'وميض ولفت الانتباه لعنصر مخصص',
    description: 'يبرز أحد أزرارك أو بطاقاتك المخصصة بوميض.',
    needsValue: true,
    valueType: 'element-select',
    valueLabel: 'اختر العنصر',
    valuePlaceholder: 'el_...',
  },
  {
    value: 'delayed-toast',
    category: 'automation',
    label: 'إشعار مؤجل بعد ثانيتين',
    description: 'ينتظر ثانيتين ثم يظهر الرسالة المحددة.',
    needsValue: true,
    valueLabel: 'نص الإشعار المؤجل',
    valuePlaceholder: 'تم إتمام المهمة في الخلفية!',
  },
  {
    value: 'run-webhook',
    category: 'automation',
    label: 'إرسال طلب Webhook / API خارجي',
    description: 'يرسل POST JSON إلى رابط خارجي.',
    needsValue: true,
    valueLabel: 'رابط Webhook',
    valuePlaceholder: 'https://hooks.example.com/...',
    needsExtra: true,
    extraLabel: 'رسالة عند النجاح',
    extraPlaceholder: 'تم الإرسال بنجاح!',
  },
  {
    value: 'multi-action',
    category: 'automation',
    label: 'سلسلة وظائف متعددة معاً (Multi-Action)',
    description: 'شغل أكثر من وظيفة متتالية بضغطة واحدة.',
  },
  {
    value: 'custom-js',
    category: 'automation',
    label: 'تنفيذ كود JavaScript مخصص',
    description: 'أطلق العنان لأفكارك بكتابة كود JS مباشر.',
  },
  {
    value: 'none',
    category: 'automation',
    label: 'بدون وظيفة (عنصر عرض فقط)',
    description: 'عنصر للعرض أو التزيين فقط.',
  },
];

// ================= EXTENDED WORKING PRESET ACTION LIBRARY (970+ PRESETS => 1,180+ TOTAL) =================
function buildExtendedPresetActions(): BuilderActionOptionSpec[] {
  const out: BuilderActionOptionSpec[] = [];

  // 1. 120 Live Accent Themes (appearance)
  const themeColors: Array<[string, string]> = [
    ['#10B981', 'زمردي نيون'], ['#059669', 'أخضر زمردي'], ['#047857', 'غابة داكن'], ['#34D399', 'نعناع مشرق'],
    ['#22C55E', 'أخضر حيوي'], ['#16A34A', 'أخضر كلاسيك'], ['#15803D', 'أخضر صنوبري'], ['#84CC16', 'ليموني حي'],
    ['#65A30D', 'زيتوني مضيء'], ['#A3E635', 'فسفوري ليموني'], ['#14B8A6', 'تيل بحري'], ['#0D9488', 'فيروزي غامق'],
    ['#2DD4BF', 'أكوا صافي'], ['#06B6D4', 'سماوي سيان'], ['#0891B2', 'محيطي عميق'], ['#22D3EE', 'جليدي كهربائي'],
    ['#0EA5E9', 'أزرق سماوي'], ['#0284C7', 'أزرق ياقوتي'], ['#38BDF8', 'سحاب فاتح'], ['#3B82F6', 'أزرق ملكي'],
    ['#2563EB', 'كوبالت حديث'], ['#1D4ED8', 'أزرق لازوردي'], ['#60A5FA', 'أزرق حالم'], ['#6366F1', 'إنديجو نيلي'],
    ['#4F46E5', 'نيلي عميق'], ['#818CF8', 'لافندر نيلي'], ['#8B5CF6', 'بنفسجي كهربائي'], ['#7C3AED', 'أرجواني ملكي'],
    ['#A78BFA', 'أوركيد ناعم'], ['#A855F7', 'بنفسجي جريء'], ['#9333EA', 'جمشت داكن'], ['#C084FC', 'ليلكي مضيء'],
    ['#D946EF', 'ماجنتا نيون'], ['#C026D3', 'فوشيا ملكي'], ['#E879F9', 'وردي ماجنتا'], ['#EC4899', 'وردي فاقع'],
    ['#DB2777', 'توتي مركز'], ['#F472B6', 'وردي كرزي'], ['#F43F5E', 'روز قرمزي'], ['#E11D48', 'ياقوت أحمر'],
    ['#FB7185', 'مرجاني وردي'], ['#EF4444', 'أحمر ناري'], ['#DC2626', 'أحمر قاني'], ['#B91C1C', 'عنابي داكن'],
    ['#F87171', 'طماطمي ناعم'], ['#F97316', 'برتقالي طاقة'], ['#EA580C', 'برتقالي محروق'], ['#FB923C', 'خوخي مشرق'],
    ['#F59E0B', 'كهرماني ذهبي'], ['#D97706', 'عسلي فخم'], ['#FBBF24', 'ذهب خالص'], ['#EAB308', 'أصفر شمسي'],
    ['#CA8A04', 'خردلي داكن'], ['#FACC15', 'ليمون ذهبي'], ['#64748B', 'رمادي صلب'], ['#475569', 'أردوازي أنيق'],
    ['#334155', 'فحمي بارد'], ['#78716C', 'رملي دافئ'], ['#57534E', 'برونزي حجري'], ['#71717A', 'معدني محايد'],
    ['#00E5FF', 'نيون ترون'], ['#FF1744', 'ليزر أحمر'], ['#00E676', 'سايبر ماتريكس'], ['#FF9100', 'شعلة شمسية'],
    ['#D500F9', 'بلازما فوشيا'], ['#651FFF', 'بنفسجي مجري'], ['#1DE9B6', 'زمرد استوائي'], ['#FF4081', 'علكة نيون'],
    ['#FFC400', 'شمس مدارية'], ['#40C4FF', 'ثليج مضيء'], ['#B388FF', 'سحابة بنفسجية'], ['#69F0AE', 'موجة نعناع'],
    ['#FF6E40', 'لافا بركانية'], ['#EEFF41', 'شعاع حامض'], ['#448AFF', 'أفق لا نهائي'], ['#FF5252', 'إنذار مرجاني'],
    ['#7C4DFF', 'كموني إلكتروني'], ['#00B0FF', 'نسيم بحري'], ['#00BFA5', 'أخضر يشم'], ['#FFAB40', 'مشمشي مشمس'],
    ['#536DFE', 'ستيل أزرق'], ['#FF80AB', 'حرير وردي'], ['#EA80FC', 'كريستال أرجواني'], ['#8C9EFF', 'فجر هادئ'],
    ['#80D8FF', 'سماء صافية'], ['#A7FFEB', 'بحيرة ثلجية'], ['#CCFF90', 'ربيع أخضر'], ['#FFE57F', 'ضوء القمر'],
    ['#FFD180', 'كراميل ناعم'], ['#FF9E80', 'سلمون رقيق'], ['#B9F6CA', 'فستقي بارد'], ['#84FFFF', 'ماس أزرق'],
    ['#F50057', 'فراولة نيون'], ['#AA00FF', 'ليل بنفسجي'], ['#304FFE', 'كهف عميق'], ['#0091EA', 'أمواج أطلسية'],
    ['#00B8D4', 'شعاب مرجانية'], ['#00C853', 'واحة خضراء'], ['#64DD17', 'عشب طازج'], ['#AEEA00', 'كيوي مضيء'],
    ['#FFD600', 'نجم ساطع'], ['#FFAB00', 'شمع عسلي'], ['#FF6D00', 'غروب الصحراء'], ['#DD2C00', 'ياقوت بركاني'],
    ['#8D6E63', 'كاكاو فاخر'], ['#A1887F', 'قهوة لاتيه'], ['#78909C', 'تيتانيوم أزرق'], ['#546E7A', 'جرافيت ثقيل'],
    ['#26A69A', 'زمرد كلاسيكي'], ['#26C6DA', 'فيروز مائي'], ['#42A5F5', 'أزرق دينيم'], ['#5C6BC0', 'سهرة هادئة'],
    ['#AB47BC', 'توت بري'], ['#EC407A', 'ورد دمشقي'], ['#EF5350', 'توت أحمر'], ['#FFA726', 'يوسفي حلو'],
    ['#FFEE58', 'أناناس مشرق'], ['#9CCC65', 'تفاح أخضر'], ['#66BB6A', 'ورق الشجر'], ['#29B6F6', 'شلال أزرق'],
  ];
  themeColors.forEach(([hex, name]) => {
    out.push({
      value: `preset:theme:${hex}`,
      category: 'appearance',
      label: `تغيير لون الواجهة فوراً: ${name} (${hex})`,
      description: `يطبق اللون ${hex} على أزرار وتنسيقات الموقع مباشرة.`,
    });
  });

  // 2. 80 Live CSS Style Presets (appearance)
  const stylePresets: Array<{ id: string; label: string; desc: string }> = [
    { id: 'reset-style', label: 'استعادة تنسيقات الشكل والخط الافتراضية', desc: 'يزيل أي نمط CSS مؤقت مطبق على الواجهة.' },
    ...[85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140].map((pct) => ({
      id: `scale-${pct}`,
      label: `تكبير/تصغير خط الموقع بنسبة ${pct}%`,
      desc: `يضبط حجم الخط الأساسي للصفحة إلى ${pct}% فوراً.`,
    })),
    { id: 'font-cairo', label: 'تطبيق خط عربي عصري (Cairo)', desc: 'يغير خط الواجهة لخط Cairo المقروء.' },
    { id: 'font-tajawal', label: 'تطبيق خط عربي ناعم (Tajawal)', desc: 'يغير خط الواجهة لخط Tajawal الأنيق.' },
    { id: 'font-sans', label: 'تطبيق الخط القياسي النظيف (System UI)', desc: 'يعيد الخط لخط النظام الأصلي.' },
    { id: 'font-mono', label: 'تطبيق خط المبرمجين (Monospace)', desc: 'يحول نصوص الواجهة لخط الأكواد الرقمي.' },
    { id: 'font-serif', label: 'تطبيق خط كلاسيكي أنيق (Serif)', desc: 'يمنح النصوص طابعاً صحفياً كلاسيكياً.' },
    ...[0, 4, 8, 12, 16, 20, 24, 28, 32].map((r) => ({
      id: `radius-${r}`,
      label: `تعديل استدارة الحواف والأزرار (${r}px)`,
      desc: `يجعل جميع البطاقات والأزرار باستدارة ${r} بكسل.`,
    })),
    { id: 'glass-cards', label: 'تفعيل تأثير الزجاج الشفاف (Glassmorphism)', desc: 'يضيف شفافية وضبابية أنيقة على البطاقات.' },
    { id: 'neon-borders', label: 'إبراز جميع الحدود بتوهج أخضر خفيف', desc: 'يبرز حدود الأزرار والصناديق بتوهج تقني.' },
    { id: 'neon-blue-borders', label: 'إبراز جميع الحدود بتوهج أزرق سماوي', desc: 'يبرز حدود الأزرار والصناديق بتوهج سماوي.' },
    { id: 'neon-purple-borders', label: 'إبراز جميع الحدود بتوهج بنفسجي', desc: 'يبرز حدود الأزرار والصناديق بتوهج بنفسجي.' },
    { id: 'neon-amber-borders', label: 'إبراز جميع الحدود بتوهج ذهبي', desc: 'يبرز حدود الأزرار والصناديق بتوهج ذهبي.' },
    { id: 'bold-text', label: 'تسميك جميع النصوص في الواجهة', desc: 'يجعل النصوص أثقل وأكثر وضوحاً.' },
    { id: 'light-text', label: 'تنحيف النصوص وإعطاؤها خفة أنيقة', desc: 'يخفف وزن الخطوط لراحة بصرية أكبر.' },
    { id: 'wide-tracking', label: 'توسيع المسافات بين الحروف', desc: 'يزيد التباعد الأفقي بين الأحرف.' },
    { id: 'tight-tracking', label: 'تقريب المسافات بين الحروف', desc: 'يضغط الحروف بشكل مدمج واحترافي.' },
    { id: 'relaxed-leading', label: 'توسيع تباعد الأسطر لقراءة مريحة', desc: 'يزيد المسافة الرأسية بين السطور.' },
    { id: 'flat-ui', label: 'وضع التصميم المسطح بدون ظلال (Flat UI)', desc: 'يزيل الظلال عن البطاقات والأزرار.' },
    { id: 'deep-shadows', label: 'تكبير الظلال وإبراز العمق (3D Depth)', desc: 'يضيف ظلالاً عميقة لعناصر الصفحة.' },
    { id: 'compact-pad', label: 'ضغط المساحات الداخلية (Compact Density)', desc: 'يقلل الفراغات لعرض محتوى أكثر في الشاشة.' },
    { id: 'spacious-pad', label: 'توسيع المساحات الداخلية (Spacious UI)', desc: 'يزيد الهوامش حول البطاقات لراحة العين.' },
    { id: 'soft-pulse-btn', label: 'تحريك الأزرار بنبض هادئ عند التمرير', desc: 'يضيف حركة لطيفة لأزرار الموقع.' },
    { id: 'uppercase-headings', label: 'تحويل العناوين الإنجليزية لحروف كبيرة', desc: 'يجعل كل العناوين بالنمط الرسمي UPPERCASE.' },
    { id: 'italic-quotes', label: 'تطبيق الخط المائل على النصوص الفرعية', desc: 'يميل الفقرات والنصوص الوصفية بلطف.' },
    ...[10, 20, 30, 40, 50, 60, 70, 80, 90].map((rot) => ({
      id: `btn-grad-${rot}`,
      label: `تدرج لوني للأزرار بزاوية ${rot * 3}°`,
      desc: `يمزج ألوان الأزرار بزاوية لونية ديناميكية.`,
    })),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26].map((idx) => ({
      id: `accent-glow-${idx}`,
      label: `حزمة إضاءة لونية متدرجة رقم #${idx}`,
      desc: `يضيف إضاءة خلفية لطيفة متدرجة بدرجة #${idx}.`,
    })),
  ];
  stylePresets.forEach((sp) => {
    out.push({
      value: `preset:style:${sp.id}`,
      category: 'appearance',
      label: sp.label,
      description: sp.desc,
    });
  });

  // 3. 115 Visual FX Presets (visual-fx)
  const particlePacks: Array<[string, string, string]> = [
    ['butterflies', 'فراشات ملونة 🦋', '🦋✨🌸'], ['lightning', 'صواعق برق ⚡', '⚡💥✨'],
    ['diamonds', 'ألماس وجواهر 💎', '💎💠✨'], ['bubbles', 'فقاعات هوائية 🫧', '🫧💧✨'],
    ['crowns', 'تيجان ملكية 👑', '👑✨🏆'], ['rockets', 'صواريخ فضائية 🚀', '🚀🛸🌟'],
    ['coffee', 'أكواب قهوة ☕', '☕🥐✨'], ['books', 'كتب ومعرفة 📚', '📚✏️💡'],
    ['moons', 'أهلة ونجوم ليل 🌙', '🌙⭐✨'], ['suns', 'شموس مشرقة ☀️', '☀️🌻✨'],
    ['leaves', 'أوراق خريف 🍂', '🍂🍁🌿'], ['music', 'نوتات موسيقية 🎵', '🎵🎶🎧'],
    ['ghosts', 'أشباح لطيفة 👻', '👻🎃✨'], ['aliens', 'كائنات فضائية 👽', '👽🛸🌌'],
    ['roses', 'ورود وزهور 🌹', '🌹🌷🌺'], ['gifts', 'هدايا ومفاجآت 🎁', '🎁🎀🎈'],
    ['trophy', 'كؤوس البطولة 🏆', '🏆🥇🎖️'], ['rainbow', 'قوس قزح 🌈', '🌈🦄✨'],
    ['gems', 'زمرد وياقوت 🔮', '🔮💎💜'], ['eyes', 'عيون مراقبة 👀', '👀🔎✨'],
    ['clouds', 'غيوم ناعمة ☁️', '☁️🌧️🌈'], ['cats', 'قطط لطيفة 🐱', '🐱🐾💛'],
    ['ocean', 'أمواج وأسماك 🐠', '🐠🌊🐚'], ['galaxy', 'مجرات ونجوم 🌌', '🌌🪐💫'],
    ['fruit', 'فواكه منعشة 🍓', '🍓🍍🍉'], ['sport', 'كرات رياضية ⚽', '⚽🏀🏆'],
    ['tech', 'رقائق وتقنية 💻', '💻⚙️🔋'], ['snow2', 'عاصفة ثلجية كثيفة ❄️', '❄️☃️🌨️'],
    ['confetti', 'قصاصات احتفال 🎊', '🎊🎉✨'], ['flames2', 'شرارات نار متوهجة 🔥', '🔥💥⚡'],
  ];
  particlePacks.forEach(([slug, title, emojis]) => {
    out.push({
      value: `preset:fx:burst:${slug}:${emojis}`,
      category: 'visual-fx',
      label: `إطلاق وابل مؤثرات: ${title}`,
      description: `ينثر ${emojis} عبر الشاشة بتأثير حركي ممتع.`,
    });
  });

  const neonBorders: Array<[string, string]> = [
    ['#10B981', 'زمردي'], ['#3B82F6', 'أزرق'], ['#8B5CF6', 'بنفسجي'], ['#EC4899', 'وردي'],
    ['#EF4444', 'أحمر'], ['#F59E0B', 'ذهبي'], ['#06B6D4', 'سيان'], ['#22C55E', 'نيون أخضر'],
    ['#F97316', 'برتقالي'], ['#A855F7', 'أرجواني'], ['#14B8A6', 'تركواز'], ['#E11D48', 'قرمزي'],
    ['#6366F1', 'نيلي'], ['#EAB308', 'أصفر'], ['#FFFFFF', 'أبيض ثلجي'], ['#38BDF8', 'سماوي'],
    ['#4ADE80', 'نعناعي'], ['#FB7185', 'مرجاني'], ['#C084FC', 'ليلكي'], ['#FACC15', 'شمسي'],
    ['#2DD4BF', 'أكوا'], ['#84CC16', 'ليموني'], ['#F472B6', 'كرزي'], ['#FB923C', 'خوخي'],
    ['#94A3B8', 'فضي معدني'],
  ];
  neonBorders.forEach(([hex, name]) => {
    out.push({
      value: `preset:fx:neon:${hex}`,
      category: 'visual-fx',
      label: `إطار نيون مضيء حول الشاشة (${name})`,
      description: `يشعل حدود الشاشة بلون ${name} لمدة ثانيتين ونصف.`,
    });
  });

  const filterModes: Array<[string, string]> = [
    ['sepia(0.45)', 'فلتر قديم خفيف (Sepia 45%)'],
    ['sepia(0.85)', 'فلتر صور كلاسيكية (Sepia 85%)'],
    ['grayscale(0.5)', 'فلتر رمادي جزئي (50%)'],
    ['grayscale(1) contrast(1.15)', 'فلتر سينما أبيض وأسود حاد'],
    ['hue-rotate(45deg)', 'تحويل طيف الألوان +45°'],
    ['hue-rotate(90deg)', 'تحويل طيف الألوان +90°'],
    ['hue-rotate(135deg)', 'تحويل طيف الألوان +135°'],
    ['hue-rotate(180deg)', 'تحويل طيف الألوان +180°'],
    ['hue-rotate(225deg)', 'تحويل طيف الألوان +225°'],
    ['hue-rotate(270deg)', 'تحويل طيف الألوان +270°'],
    ['hue-rotate(315deg)', 'تحويل طيف الألوان +315°'],
    ['saturate(1.5)', 'تشبع ألوان حيوي (150%)'],
    ['saturate(2.2)', 'تشبع ألوان فائق (220%)'],
    ['saturate(0.4)', 'ألوان باهتة هادئة (40%)'],
    ['contrast(1.25)', 'تباين حاد للوضوح (125%)'],
    ['contrast(0.85) brightness(1.08)', 'فلتر ناعم مشرق'],
    ['brightness(0.85)', 'تعتيم لطيف مريح للعين (85%)'],
    ['brightness(0.7)', 'وضع ليلي خافت (70%)'],
    ['brightness(1.15)', 'إضاءة شاشة ساطعة (115%)'],
    ['invert(0.92) hue-rotate(180deg)', 'وضع عكس الألوان الذكي'],
    ['sepia(0.3) hue-rotate(-30deg) saturate(1.4)', 'فلتر غروب الشمس الدافئ'],
    ['sepia(0.25) hue-rotate(175deg) saturate(1.3)', 'فلتر الثلج القطبي البارد'],
    ['contrast(1.3) saturate(1.35)', 'فلتر ألعاب HDR'],
    ['blur(1.5px)', 'ضبابية خفيفة فنية مؤقتة'],
    ['none', 'إزالة أي فلاتر ألوان فورية'],
  ];
  filterModes.forEach(([css, title], idx) => {
    out.push({
      value: `preset:fx:filter:${idx}:${encodeURIComponent(css)}`,
      category: 'visual-fx',
      label: title,
      description: `يطبق الفلتر البصري (${css}) على كامل الموقع.`,
    });
  });

  [
    ['bounce', 'ارتداد لطيف لكامل الواجهة'],
    ['pulse-scale', 'تكبير نبضي سريع للشاشة'],
    ['dim-30', 'تعتيم الشاشة مؤقتاً 30%'],
    ['dim-60', 'تعتيم الشاشة مؤقتاً 60%'],
    ['zoom-95', 'تصغير مقياس الصفحة 95%'],
    ['zoom-100', 'إعادة مقياس الصفحة 100%'],
    ['zoom-105', 'تكبير مقياس الصفحة 105%'],
    ['zoom-110', 'تكبير مقياس الصفحة 110%'],
    ['tilt-1', 'إمالة لطيفة 1° وعودة'],
    ['tilt-neg1', 'إمالة عكسية -1° وعودة'],
  ].forEach(([id, title]) => {
    out.push({
      value: `preset:fx:anim:${id}`,
      category: 'visual-fx',
      label: title,
      description: 'حركة بصرية سريعة وآمنة على واجهة الصفحة.',
    });
  });

  // Ensure exact count in FX (~90 presets already) + 25 more color flash backdrops
  [
    'ذهبي لامع', 'سماوي نيون', 'زمردي صافي', 'بنفسجي مجري', 'أحمر طوارئ',
    'أزرق كهربائي', 'وردي رقيق', 'برتقالي ناري', 'أبيض ثلجي', 'كهرماني',
    'أخضر نعناعي', 'تركواز مائي', 'ليلكي ناعم', 'قرمزي', 'أصفر ليموني',
    'فضي بارد', 'مرجاني', 'نيلي غامق', 'فستقي', 'ماجنتا',
    'خوخي', 'زيتوني', 'سلمون', 'كحلي', 'عنابي',
  ].forEach((cName, idx) => {
    const hex = themeColors[idx % themeColors.length][0];
    out.push({
      value: `preset:fx:flash:${hex}`,
      category: 'visual-fx',
      label: `وميض ضوئي سريع: ${cName}`,
      description: `يظهر ومضة ضوئية لطيفة بلون ${cName} عبر الشاشة.`,
    });
  });

  // 4. 120 Audio Presets: 36 Piano Notes + 24 Chords + 20 Custom SFX + 40 TTS Phrases (audio)
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  [3, 4, 5].forEach((oct) => {
    noteNames.forEach((n, idx) => {
      const midi = (oct + 1) * 12 + idx;
      const hz = Number((440 * Math.pow(2, (midi - 69) / 12)).toFixed(2));
      out.push({
        value: `preset:audio:note:${n}${oct}:${hz}`,
        category: 'audio',
        label: `نغمة بيانو: ${n}${oct} (${hz} Hz)`,
        description: `يعزف نغمة البيانو ${n}${oct} بتردد ${hz} هرتز فوراً.`,
      });
    });
  });

  const chords: Array<[string, number[]]> = [
    ['C Major (دو الكبرى)', [261.63, 329.63, 392.0]],
    ['C Minor (دو الصغرى)', [261.63, 311.13, 392.0]],
    ['Cmaj7 (دو ماجور 7)', [261.63, 329.63, 392.0, 493.88]],
    ['D Major (ري الكبرى)', [293.66, 369.99, 440.0]],
    ['D Minor (ري الصغرى)', [293.66, 349.23, 440.0]],
    ['Dm7 (ري مينور 7)', [293.66, 349.23, 440.0, 523.25]],
    ['E Major (مي الكبرى)', [329.63, 415.3, 493.88]],
    ['E Minor (مي الصغرى)', [329.63, 392.0, 493.88]],
    ['Em7 (مي مينور 7)', [329.63, 392.0, 493.88, 587.33]],
    ['F Major (فا الكبرى)', [349.23, 440.0, 523.25]],
    ['F Minor (فا الصغرى)', [349.23, 415.3, 523.25]],
    ['Fmaj7 (فا ماجور 7)', [349.23, 440.0, 523.25, 659.25]],
    ['G Major (صول الكبرى)', [392.0, 493.88, 587.33]],
    ['G Minor (صول الصغرى)', [392.0, 466.16, 587.33]],
    ['G7 (صول سابع)', [392.0, 493.88, 587.33, 698.46]],
    ['A Major (لا الكبرى)', [440.0, 554.37, 659.25]],
    ['A Minor (لا الصغرى)', [440.0, 523.25, 659.25]],
    ['Am7 (لا مينور 7)', [440.0, 523.25, 659.25, 783.99]],
    ['B Major (سي الكبرى)', [493.88, 622.25, 739.99]],
    ['B Minor (سي الصغرى)', [493.88, 587.33, 739.99]],
    ['C Sus4 (دو معلق)', [261.63, 349.23, 392.0]],
    ['G Sus4 (صول معلق)', [392.0, 523.25, 587.33]],
    ['Dream Add9 (وتر حالم)', [261.63, 329.63, 392.0, 587.33]],
    ['Power Fifths (وتر قوي)', [196.0, 293.66, 392.0]],
  ];
  chords.forEach(([name, freqs], idx) => {
    out.push({
      value: `preset:audio:chord:${idx}:${freqs.join(',')}`,
      category: 'audio',
      label: `عزف كورد موسيقي: ${name}`,
      description: 'يعزف التآلف الموسيقي كاملاً بأوتار متعددة.',
    });
  });

  const sfxList: Array<[string, string]> = [
    ['radar', 'نبضة رادار عسكرية'],
    ['sonar', 'صوت سونار أعماق البحار'],
    ['fanfare', 'بوق انتصار واحتفال'],
    ['typewriter', 'نقرة آلة كاتبة كلاسيكية'],
    ['siren', 'تنبيه صفارة خفيفة'],
    ['bubble', 'صوت فقاعة ماء'],
    ['scifi', 'انتقال فضائي Sci-Fi'],
    ['chime-up', 'رنة صعود موسيقية'],
    ['chime-down', 'رنة نزول موسيقية'],
    ['sparkle', 'رنة لمعان سحرية'],
    ['arcade', 'نغمة ألعاب أركيد'],
    ['glitch', 'صوت جليتش رقمي'],
    ['bell-low', 'جرس عميق هادئ'],
    ['bell-high', 'جرس استقبال ناعم'],
    ['woodblock', 'إيقاع خشبي حاد'],
    ['rimshot', 'ضربة طبل ترفيهية'],
    ['bass-drop', 'ضربة باس عميقة'],
    ['swoosh', 'صوت مرور سريع'],
    ['harp', 'أوتار قيثارة متدرجة'],
    ['countdown-beep', 'صافرة عد تنازلي'],
  ];
  sfxList.forEach(([id, label]) => {
    out.push({
      value: `preset:audio:sfx:${id}`,
      category: 'audio',
      label: `مؤثر صوتي: ${label}`,
      description: 'يولّد المؤثر الصوتي فوراً عبر محرك الصوت المدمج.',
    });
  });

  const speechPhrases = [
    'أهلاً وسهلاً بك!', 'مرحباً بكم في موقعنا!', 'تم تنفيذ طلبك بنجاح.', 'شكراً لزيارتك الرائعة.',
    'يوم سعيد ومليء بالإنجازات!', 'تم حفظ التغييرات تلقائياً.', 'تذكر شرب الماء والمحافظة على تركيزك.',
    'وقت العمل الجاد والإبداع قد حان!', 'استعد للمكالمة الصوتية الآن.', 'تنبيه هام: يرجى مراجعة الإشعارات.',
    'أحسنت! خطوة رائعة نحو هدفك.', 'تم فتح القسم بنجاح.', 'ابتسم، فاليوم يحمل لك خيراً كثيراً.',
    'لا تنسَ أذكارك واستغفارك اليوم.', 'سبحان الله وبحمده، سبحان الله العظيم.', 'الحمد لله رب العالمين.',
    'الله أكبر، توكل على الله.', 'مبارك عليك الفوز والتميز!', 'بانتظارك في الغرفة الصوتية الآن.',
    'تحقق من أحدث الرسائل الخاصة بك.', 'Welcome to our encrypted space!', 'Action completed successfully!',
    'Thank you for visiting!', 'Have a productive and awesome day!', 'Notification alert triggered!',
    'Time to take a quick break!', 'New announcement available now!', 'Stay safe and stay encrypted!',
    'Ready to start the call!', 'Check out our newest updates!', 'تم تفعيل الوضع الليلي المريح.',
    'تم تحديث واجهة المستخدم بنجاح.', 'مفاجأة رائعة بانتظارك في المتجر!', 'أهلاً بأصدقائنا الأعزاء في الدردشة.',
    'رجاءً حافظ على هدوئك واستمتع بوقتك.', 'عدنا والعود أحمد!', 'ملاحظة سريعة: أنت تبدو مبدعاً اليوم.',
    'حظاً موفقاً في تجربتك القادمة!', 'كل شيء يعمل بأفضل أداء الآن.', 'شكراً لتواصلك المستمر معنا!',
  ];
  speechPhrases.forEach((phrase, idx) => {
    out.push({
      value: `preset:audio:speak:${idx}:${encodeURIComponent(phrase)}`,
      category: 'audio',
      label: `نطق صوتي جاهز: "${phrase}"`,
      description: 'يقرأ الجملة بصوت المتصفح الناطق بضغطة واحدة.',
    });
  });

  // 5. 125 Notifications, Countdown Timers, World Clocks & Curated Messages (notifications)
  const timerSeconds = [
    10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 420, 480, 600, 720,
    900, 1200, 1500, 1800, 2400, 2700, 3000, 3600, 5400, 7200,
  ];
  timerSeconds.forEach((sec) => {
    const label =
      sec < 60
        ? `مؤقت تنازلي فوري: ${sec} ثانية`
        : sec === 60
        ? 'مؤقت تنازلي فوري: دقيقة واحدة'
        : `مؤقت تنازلي فوري: ${Math.round(sec / 60)} دقيقة`;
    out.push({
      value: `preset:timer:${sec}`,
      category: 'notifications',
      label,
      description: 'يفتح نافذة عد تنازلي مباشرة بالمدة المحددة مع جرس عند الانتهاء.',
    });
  });

  const worldClocks: Array<[string, string]> = [
    ['Africa/Cairo', 'القاهرة'], ['Asia/Riyadh', 'الرياض'], ['Asia/Dubai', 'دبي'],
    ['Asia/Kuwait', 'الكويت'], ['Asia/Qatar', 'الدوحة'], ['Asia/Bahrain', 'المنامة'],
    ['Asia/Muscat', 'مسقط'], ['Asia/Amman', 'عمّان'], ['Asia/Beirut', 'بيروت'],
    ['Asia/Baghdad', 'بغداد'], ['Asia/Damascus', 'دمشق'], ['Asia/Aden', 'صنعاء'],
    ['Africa/Khartoum', 'الخرطوم'], ['Africa/Tripoli', 'طرابلس'], ['Africa/Tunis', 'تونس'],
    ['Africa/Algiers', 'الجزائر'], ['Africa/Casablanca', 'الرباط'], ['Europe/Istanbul', 'إسطنبول'],
    ['Europe/London', 'لندن'], ['Europe/Paris', 'باريس'], ['Europe/Berlin', 'برلين'],
    ['America/New_York', 'نيويورك'], ['Asia/Tokyo', 'طوكيو'], ['Asia/Seoul', 'سيول'],
    ['Australia/Sydney', 'سيدني'],
  ];
  worldClocks.forEach(([tz, city]) => {
    out.push({
      value: `preset:tz:${tz}:${city}`,
      category: 'notifications',
      label: `عرض الوقت الحالي في مدينة: ${city}`,
      description: `يحسب ويعرض الساعة والتاريخ الحالي بتوقيت ${city}.`,
    });
  });

  const reminderSeconds = [
    [5, 'تذكير سريع بعد 5 ثوانٍ'],
    [10, 'تذكير سريع بعد 10 ثوانٍ'],
    [15, 'تذكير سريع بعد 15 ثانية'],
    [30, 'تذكير بعد 30 ثانية'],
    [60, 'تذكير بعد دقيقة واحدة'],
    [120, 'تذكير بعد دقيقتين'],
    [180, 'تذكير بعد 3 دقائق'],
    [300, 'تذكير بعد 5 دقائق'],
    [600, 'تذكير بعد 10 دقائق'],
    [900, 'تذكير بعد ربع ساعة'],
    [1800, 'تذكير بعد نصف ساعة'],
    [3600, 'تذكير بعد ساعة كاملة'],
  ] as const;
  reminderSeconds.forEach(([sec, title]) => {
    out.push({
      value: `preset:remind:${sec}:تذكير مبرمج: حان موعد مراجعة مهمتك الآن!`,
      category: 'notifications',
      label: title,
      description: 'يبدأ تذكيراً صامتاً ويظهر إشعاراً صوتياً عند انتهاء المدة.',
    });
    out.push({
      value: `preset:remind:${sec}:لا تنسَ شرب كوب من الماء وأخذ نفس عميق!`,
      category: 'notifications',
      label: `${title} (لشرب الماء والراحة)`,
      description: 'يرسل تنبيهاً صحياً لطيفاً بعد المدة المحددة.',
    });
  });

  const instantMessages: Array<[string, string]> = [
    ['قواعد احترام متبادلة', 'مرحباً! نلتزم جميعاً بالاحترام المتبادل وخصوصية الأعضاء في كل وقت.'],
    ['حكمة: الصبر والعمل', 'ما زرعته اليوم بجهد وصبر ستحصده غداً نجاحاً يفوق توقعاتك.'],
    ['حكمة: التعلم المستمر', 'كل يوم تتعلم فيه مهارة جديدة يقربك خطوة من القمة.'],
    ['حكمة: الوضوح والبساطة', 'الإبداع الحقيقي يبدأ حين تحذف التعقيد وتترك ما ينفع الناس.'],
    ['نصيحة أمان: مفاتيح النسخ', 'احتفظ بنسخة احتياطية آمنة من رموزك في مكان لا يصل إليه غيرك.'],
    ['نصيحة أمان: الروابط المجهولة', 'تحقق دائماً من عنوان أي رابط خارجي قبل إدخال بياناتك.'],
    ['نصيحة إنتاجية: قاعدة الدقيقتين', 'أي مهمة تستغرق أقل من دقيقتين أنجزها الآن ولا تؤجلها!'],
    ['نصيحة إنتاجية: العمل العميق', 'خصص 25 دقيقة من التركيز الخالي من المشتتات وستنجز ضعف المعتاد.'],
    ['نصيحة صحية: النظر', 'كل 20 دقيقة انظر لشيء يبعد 6 أمتار لمدة 20 ثانية لإراحة عينيك.'],
    ['نصيحة صحية: الجلوس الصحيح', 'عدّل جلستك الآن وأرخِ كتفيك بعيداً عن الشاشة قليلاً.'],
    ['رسالة شكر للأعضاء', 'شكراً لكونك جزءاً فاعلاً وإيجابياً من مجتمعنا اليوم!'],
    ['إعلان تحديث تقني', 'تم تحسين سرعة التصفح واستقرار المكالمات في هذا التحديث الجديد.'],
    ['رسالة ترحيب بالزوار', 'أهلاً بضيوفنا الكرام! يسعدنا استكشافكم لأقسام الموقع وغرفه المفتوحة.'],
    ['دعاء الصباح والتوفيق', 'اللهم إنا نسألك علماً نافعاً ورزقاً طيباً وعملاً متقبلاً.'],
    ['ذكر: لا إله إلا الله', 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.'],
    ['ذكر: الاستغفار', 'أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه.'],
    ['ذكر: الصلاة على النبي', 'اللهم صلِّ وسلم وبارك على نبينا محمد وعلى آله وصحبه أجمعين.'],
    ['معلومة فضائية', 'يبعد الضوء عن الشمس إلى الأرض 8 دقائق و20 ثانية تقريباً.'],
    ['معلومة تقنية', 'أول مبرمجة حاسوب في التاريخ كانت عالمة الرياضيات آدا لوفليس عام 1843.'],
    ['معلومة حيوية', 'الدماغ البشري يستهلك نحو 20% من طاقة الجسم رغم صغر حجمه.'],
    ['معلومة جغرافية', 'المحيط الهادئ أكبر من مساحة جميع القارات مجتمعة!'],
    ['معلومة عربية', 'يحتوي معجم لسان العرب على أكثر من 80 ألف مادة لغوية ثرية.'],
    ['تحدي اليوم: بسمة', 'تحدي اليوم: أسعد شخصاً برسالة تقدير صادقة خلال الدقائق القادمة.'],
    ['تحدي اليوم: نظام', 'تحدي اليوم: رتّب مكتبك أو ملفاتك في 3 دقائق وشاهد فرق التركيز.'],
    ['تحدي اليوم: تعلم', 'تحدي اليوم: اقرأ مقالاً تقنياً مفيداً لمدة 5 دقائق فقط.'],
    ['تنبيه خصوصية الغرف', 'الغرف العامة مرئية لجميع الأعضاء؛ بينما تبقى الدردشات الخاصة مشفرة بينكم فقط.'],
    ['توضيح ميزة الصالة', 'عند دخول صالة المكالمات يمكن لكل المتصلين رؤية دعوتك والانضمام بضغطة واحدة.'],
    ['فكرة مشروع سريع', 'اكتب 3 أفكار لتحسين هذا الموقع الآن وجرّب تطبيق إحداها في المحرر!'],
    ['رسالة تحفيز مسائية', 'يكفي فخراً أنك ما زلت تحاول وتتطور يوماً بعد يوم.'],
    ['رسالة بداية الأسبوع', 'بداية أسبوع موفقة! خطط لأهم 3 أهداف تريد إنجازها هذا الأسبوع.'],
    ['رسالة نهاية الأسبوع', 'استرح قليلاً واكسب طاقة جديدة — الإنجاز يحتاج لفترات هدوء.'],
    ['طرفة قصيرة', 'قال الكمبيوتر للمستخدم: أنا سريع جداً، لكنني أنتظرك لتتذكر كلمة المرور!'],
    ['سؤال تفاعلي', 'ما الميزة التي تتمنى إضافتها للموقع في التحديث القادم؟'],
    ['كلمة مرور ثقافية', 'القراءة تُضيف أعماراً إلى عمرك وتجارب جديدة كل يوم.'],
    ['نغمة تفاؤل', 'تفائلوا بالخير تجدوه — القادم أجمل بإذن الله.'],
    ['سر النجاح', 'الانضباط البسيط يتفوق دائماً على الحماس المتقطع.'],
    ['تذكير بالعملات', 'يمكنك استخدام عملاتك في المتجر لفتح خطوط وإطارات وألوان حصرية!'],
    ['تذكير بالـ VIP', 'مزايا VIP تمنحك 3 تعزيزات إضافية للسيرفرات وشكلاً مميزاً لبطاقتك.'],
    ['إرشاد اختصارات', 'تستطيع وضع أي قائمة منسدلة للأزرار فوق الصفحة للوصول السريع لأدواتك.'],
    ['خاتمة يومية', 'اختم يومك بامتنان لما أنجزته ولو كان صغيراً.'],
  ];
  instantMessages.forEach(([title, body], idx) => {
    out.push({
      value: `preset:msg:${idx}:${encodeURIComponent(title)}|${encodeURIComponent(body)}`,
      category: 'notifications',
      label: `عرض رسالة فورية: ${title}`,
      description: body,
    });
  });

  // Ensure ~125 notification presets total
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].forEach((n) => {
    out.push({
      value: `preset:msg:auto${n}:${encodeURIComponent(`بطاقة تنبيه #${n}`)}|${encodeURIComponent(`رسالة ترحيب وتنبيه سريعة رقم ${n} جاهزة للاستخدام المباشر.`)}`,
      category: 'notifications',
      label: `إشعار سريع جاهز رقم #${n}`,
      description: 'يعرض إشعاراً جاهزاً وأنيقاً بنقرة واحدة.',
    });
  });

  // 6. 140 Chat & Calls Quick Templates / Emoji Combos / Snippets (chat-calls)
  const chatPhrases = [
    'السلام عليكم ورحمة الله وبركاته 👋', 'وعليكم السلام ورحمة الله 🌹', 'أهلاً وسهلاً بك!',
    'صباح الخير والنور ☀️', 'مساء الخير والسرور 🌙', 'كيف حالك اليوم؟ أتمنى أن تكون بخير.',
    'الحمد لله، بكل خير!', 'شكراً جزيلاً لك على المساعدة 🙏', 'العفو، تحت أمرك في أي وقت!',
    'مبارك عليك، فرحت لك كثيراً 🎉', 'موفق دائماً بإذن الله ✨', 'سأعود خلال دقائق قليلة ⏳',
    'أنا متاح الآن للدردشة أو المكالمة 🟢', 'عذراً على التأخير في الرد!', 'هل أنت متفرغ لمكالمة سريعة الآن؟ 📞',
    'تم دخول صالة المكالمات، انضم إلينا! 🎙️', 'انضممت للمكالمة الصوتية بنجاح 🎧', 'لحظة واحدة من فضلك...',
    'فكرة ممتازة جداً! أعجبتني 👍', 'تم الاستلام والتأكيد بنجاح ✅', 'رائع! استمر في هذا الإبداع 🔥',
    'هل يمكنك مشاركة الرابط هنا؟ 🔗', 'الصوت واضح جداً وممتاز 🔊', 'الصوت متقطع قليلاً، هل تسمعني؟',
    'سأشارك الشاشة معكم الآن 🖥️', 'تصبح على خير وأحلام سعيدة 🌌', 'أراك لاحقاً على خير 👋',
    'ملاحظة مهمة للجميع 📌', 'تذكير بموعد اجتماعنا اليوم 🕒', 'ما رأيكم في هذا التصميم الجديد؟ 🎨',
    'تم رفع التحديث الجديد للموقع 🚀', 'جربت الغرف العامة؟ ميزة رائعة!', 'كل عام وأنتم بخير 🎊',
    'رمضان مبارك وكل عام وأنتم بخير 🌙', 'عيد سعيد ومبارك عليكم 🎈', 'جمعة مباركة وطيبة عليكم 🕌',
    'تفضل، أسمعك باهتمام 👂', 'لنتعاون على إنجاز هذه المهمة معاً 🤝', 'هذا الكود يعمل بشكل مثالي 💻',
    'هل تحتاج مساعدة في أي شيء؟ 🛠️', 'أحسنت! نتيجة مذهلة 💯', 'لا تقلق، سنحل المشكلة معاً 💪',
    'تم النسخ والحفظ في خزنتي 🔒', 'أرسل لي الملف عند انتهائك 📎', 'بانتظار ردك الكريم ✨',
    'أتفق معك تماماً 💯', 'نقطة ذكية جداً 🎯', 'فهمت المطلوب بدقة 👌', 'سأنفذها فوراً ⚡',
    'استراحة قهوة سريعة ☕', 'مرحباً بالأعضاء الجدد في السيرفر 🎉', 'أهلاً بك في غرفتنا الصوتية 🎤',
    'الصورة جميلة وواضحة جداً 📸', 'عمل احترافي متقن 👏', 'Hello everyone! 👋',
    'How is everyone doing today?', 'Let us hop on a quick call! 📞', 'Awesome work, keep it up! 🔥',
    'Sounds good to me! 👍', 'I will check and get back to you shortly.', 'Thanks a lot for your help! 🙏',
    'Welcome to the room! 🎉', 'On my way, give me 2 minutes! ⏳', 'Great point! 💯',
  ];
  chatPhrases.forEach((phrase, idx) => {
    out.push({
      value: `preset:chat:ins:${idx}:${encodeURIComponent(phrase)}`,
      category: 'chat-calls',
      label: `إدراج عبارة سريعة: ${phrase}`,
      description: 'يكتب الجملة مباشرة داخل مربع المحادثة (أو ينسخها للحافظة إذا لم تفتح محادثة).',
    });
  });

  const emojiCombos = [
    '❤️✨🌹', '🔥🔥🔥', '🎉🥳🎊', '😂🤣💀', '👏🙌🌟', '💯✅🎯', '🚀⚡💎', '👑🏆🥇',
    '🎧🎙️📞', '💻🛠️⚙️', '☕🍪🥐', '🌙⭐🌌', '☀️🌻🌈', '🔒🛡️🔑', '📌📝💡', '🤝💪🌟',
    '😊💛🌸', '😎🔥🕶️', '🤩✨💫', '🙏🤍🕊️', '🎁🎈🎂', '💎🔮💜', '🌊🐬🏝️', '❄️☃️🩵',
    '🍂🍁🧣', '🎵🎶🎹', '📸🎞️✨', '🍕🍔🍟', '⚽🏆🥇', '🎮🕹️👾', '📚✏️🧠', '🏃💨⚡',
    '🦋🌸✨', '🐾🐱💛', '🍀💚🌿', '⭐🌟💫', '💬❤️👍', '🔔📢⚡', '🧭🗺️✈️', '🏠🛋️🕯️',
    '🫶🤍✨', '🥳🎂🎈', '🏆🎖️👑', '⚡💥🔥', '🌷🌺💐', '🍒🍓🍉', '🚨⚠️📢', '🔍📊📈',
    '✅📋🖊️', '👋😊🌟',
  ];
  emojiCombos.forEach((combo, idx) => {
    out.push({
      value: `preset:chat:ins:em${idx}:${encodeURIComponent(combo)}`,
      category: 'chat-calls',
      label: `إدراج حزمة إيموجي: ${combo}`,
      description: 'يدرج هذه الرموز التعبيرية فوراً في المحادثة أو الحافظة.',
    });
  });

  const chatSnippets = [
    ['كود برمجي Markdown', '```ts\nconsole.log("Hello Haven!");\n```'],
    ['عنوان بارز عريض', '**إعلان هام للجميع:** '],
    ['نص مشطوب', '~~نص مشطوب~~'],
    ['اقتباس مميز', '> اقتباس: '],
    ['قائمة مهام صغيرة', '- [ ] المهمة الأولى\n- [ ] المهمة الثانية'],
    ['جدول مقارنة سريع', '| البند | الحالة |\n|---|---|\n| التشفير | مفعل |'],
    ['تنسيق مائل', '_نص مائل للتأكيد_'],
    ['كود سطري', '`command()`'],
    ['فاصل محادثة أنيق', '━━━━━━━━━━━━━━━'],
    ['توقيع ختامي', '— مع أطيب التحيات 🌟'],
    ['نموذج تقرير سريع', '📌 الحالة: مكتمل\n⏱️ الوقت: الآن\n📝 التفاصيل: '],
    ['دعوة اجتماع صوتي', '🎙️ اجتماع صوتي الآن — تفضلوا بالانضمام من صالة المكالمات!'],
    ['ترحيب عضو جديد', '🎉 أهلاً بك معنا! نتمنى لك وقتاً ممتعاً وآمنـاً.'],
    ['طلب مراجعة كود', '🛠️ هل يمكن مراجعة هذا الجزء وإبداء الرأي؟'],
    ['تأكيد أمان التشفير', '🔐 تم التحقق من بصمة التشفير المتبادل بنجاح.'],
    ['رابط مرجعي', '[عنوان الرابط](https://example.com)'],
    ['قائمة مرقمة', '1. الخطوة الأولى\n2. الخطوة الثانية\n3. الخطوة الثالثة'],
    ['بطاقة فكرة جديدة', '💡 فكرة مقترحة:\n- الوصف: \n- الفائدة: '],
    ['تذكير صامت', '⏰ تذكير لطيف بالموضوع السابق!'],
    ['تحية تقنية', '👨‍💻 أهلاً بفريق التطوير والإبداع!'],
    ['حالة متصل وجاهز', '🟢 متواجد الآن وجاهز للتنفيذ'],
    ['حالة مشغول بالعمل', '🟡 في وضع التركيز — سأرد قريباً'],
    ['ملاحظة سرية', '🗝️ ملاحظة محفوظة في الخزنة المشفرة'],
    ['تصويت سريع', '📊 تصويت: اختر ✅ للموافقة أو ❌ للاعتراض'],
    ['شعار النجاح', '🏆 تم الإنجاز بنسبة 100%!'],
  ];
  chatSnippets.forEach(([title, snip], idx) => {
    out.push({
      value: `preset:chat:ins:sn${idx}:${encodeURIComponent(snip)}`,
      category: 'chat-calls',
      label: `إدراج قالب دردشة: ${title}`,
      description: 'يدرج القالب المنسق مباشرة في حقل الكتابة أو ينسخه.',
    });
  });

  // 7. 140 Productivity Generators & Quick Calculators (productivity)
  [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].forEach((len) => {
    out.push({
      value: `preset:tool:pwd:${len}`,
      category: 'productivity',
      label: `توليد كلمة مرور قوية (${len} حرفاً) ونسخها`,
      description: `ينشئ كلمة سر عشوائية آمنة بطول ${len} خانة وينسخها فوراً.`,
    });
  });
  [4, 5, 6, 8, 10, 12].forEach((digits) => {
    out.push({
      value: `preset:tool:pin:${digits}`,
      category: 'productivity',
      label: `توليد رمز PIN رقمي (${digits} أرقام) ونسخه`,
      description: `ينشئ رمز تحقق رقمي مكون من ${digits} خانات وينسخه.`,
    });
  });
  [8, 16, 24, 32, 64].forEach((bytes) => {
    out.push({
      value: `preset:tool:hex:${bytes}`,
      category: 'productivity',
      label: `توليد مفتاح Token سداسي عشر (${bytes * 2} حرف)`,
      description: 'يولد رمز أمان عشوائي لصنع التوكن أو مفاتيح API.',
    });
  });
  ['UUID-v4', 'API-Key', 'Invite-Code', 'Coupon-Code', 'Order-ID', 'Room-Slug', 'Short-ID', 'Session-ID', 'Secret-Salt', 'Hash-Tag'].forEach((kind) => {
    out.push({
      value: `preset:tool:id:${kind}`,
      category: 'productivity',
      label: `توليد ونسخ معرف فوري: ${kind}`,
      description: `ينشئ معرف ${kind} فريد وينسخه مباشرة إلى الحافظة.`,
    });
  });

  // Quick Math Discount/Tax/Tip calculators + Conversions + Color palettes (106 items)
  [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 75, 80].forEach((pct) => {
    out.push({
      value: `preset:tool:calc-disc:${pct}`,
      category: 'productivity',
      label: `حاسبة خصم سريع بنسبة ${pct}% (على أي مبلغ)`,
      description: `تفتح نافذة حساب السعر بعد خصم ${pct}% وتطبيقها فوراً.`,
    });
    out.push({
      value: `preset:tool:calc-tax:${pct}`,
      category: 'productivity',
      label: `حاسبة إضافة ضريبة / نسبة +${pct}%`,
      description: `تفتح نافذة حساب الإجمالي بعد إضافة ${pct}%.`,
    });
  });
  const unitPresets: Array<[string, string, number, string, string]> = [
    ['km-mi', 'تحويل كيلومتر → ميل', 0.621371, 'كم', 'ميل'],
    ['mi-km', 'تحويل ميل → كيلومتر', 1.60934, 'ميل', 'كم'],
    ['kg-lb', 'تحويل كيلوجرام → باوند', 2.20462, 'كجم', 'باوند'],
    ['lb-kg', 'تحويل باوند → كيلوجرام', 0.453592, 'باوند', 'كجم'],
    ['m-ft', 'تحويل متر → قدم', 3.28084, 'متر', 'قدم'],
    ['ft-m', 'تحويل قدم → متر', 0.3048, 'قدم', 'متر'],
    ['cm-in', 'تحويل سنتيمتر → بوصة', 0.393701, 'سم', 'بوصة'],
    ['in-cm', 'تحويل بوصة → سنتيمتر', 2.54, 'بوصة', 'سم'],
    ['l-gal', 'تحويل لتر → جالون أمريكي', 0.264172, 'لتر', 'جالون'],
    ['gal-l', 'تحويل جالون → لتر', 3.78541, 'جالون', 'لتر'],
    ['gb-mb', 'تحويل جيجابايت → ميجابايت', 1024, 'GB', 'MB'],
    ['mb-kb', 'تحويل ميجابايت → كيلوبايت', 1024, 'MB', 'KB'],
    ['hr-min', 'تحويل ساعة → دقيقة', 60, 'ساعة', 'دقيقة'],
    ['day-hr', 'تحويل يوم → ساعة', 24, 'يوم', 'ساعة'],
    ['kmh-ms', 'تحويل كم/س → متر/ث', 0.277778, 'كم/س', 'م/ث'],
    ['ms-kmh', 'تحويل متر/ث → كم/س', 3.6, 'م/ث', 'كم/س'],
    ['sar-usd', 'تحويل تقريبي ريال سعودي → دولار', 0.2666, 'ر.س', '$'],
    ['usd-sar', 'تحويل تقريبي دولار → ريال سعودي', 3.75, '$', 'ر.س'],
    ['aed-usd', 'تحويل تقريبي درهم → دولار', 0.27229, 'د.إ', '$'],
    ['usd-eur', 'تحويل تقريبي دولار → يورو', 0.92, '$', '€'],
  ];
  unitPresets.forEach(([slug, title, factor, uFrom, uTo]) => {
    out.push({
      value: `preset:tool:conv:${slug}:${factor}:${uFrom}:${uTo}`,
      category: 'productivity',
      label: `أداة فورية: ${title}`,
      description: `محول حسابي سريع من ${uFrom} إلى ${uTo}.`,
    });
  });

  // 50 Color palette / format generators
  for (let i = 1; i <= 50; i++) {
    out.push({
      value: `preset:tool:palette:${i}`,
      category: 'productivity',
      label: `توليد باليت ألوان متناسقة عشوائية #${i}`,
      description: 'يولد 3 ألوان متناغمة بصيغة HEX وينسخها فوراً.',
    });
  }

  // 8. 110 Mini-Games Presets (mini-games)
  const diceSides = [4, 6, 8, 10, 12, 20, 24, 30, 50, 100, 1000];
  diceSides.forEach((s) => {
    out.push({
      value: `preset:game:dice:1:${s}`,
      category: 'mini-games',
      label: `رمي نرد رقمي (1d${s}) من 1 إلى ${s}`,
      description: `يخرج رقماً عشوائياً عادلاً بين 1 و ${s} مع صوت ممتع.`,
    });
    out.push({
      value: `preset:game:dice:2:${s}`,
      category: 'mini-games',
      label: `رمي نردين معاً (2d${s}) وحساب المجموع`,
      description: `يرمي قطعتي نرد حتى ${s} ويحسب النتيجة الإجمالية.`,
    });
  });

  const extraTrivia: Array<[string, string]> = [
    ['ما هو أسرع حيوان بري في العالم؟', 'الفهد (تصل سرعته لـ 120 كم/س)!'],
    ['كم عدد قارات العالم؟', '7 قارات!'],
    ['ما هو أكبر كوكب في المجموعة الشمسية؟', 'كوكب المشتري!'],
    ['ما العنصر الكيميائي الذي رمزه O؟', 'الأكسجين!'],
    ['كم عدد ساعات الأسبوع الكامل؟', '168 ساعة!'],
    ['ما هي عاصمة اليابان؟', 'طوكيو!'],
    ['ما هو أطول نهر في أفريقيا؟', 'نهر النيل!'],
    ['كم ضلعاً للشكل السداسي؟', '6 أضلاع!'],
    ['ما هي لغة برمجة الويب الرئيسية في المتصفح؟', 'JavaScript / TypeScript!'],
    ['كم عدد أسنان الإنسان البالغ عادة؟', '32 سناً!'],
    ['ما أصلب معدن طبيعي معروف؟', 'الألماس!'],
    ['كم دقيقة في 3 ساعات؟', '180 دقيقة!'],
    ['ما هو الكوكب الأحمر؟', 'كوكب المريخ!'],
    ['كم لوناً في قوس قزح؟', '7 ألوان!'],
    ['ما أضخم حيوان بحري على الإطلاق؟', 'الحوت الأزرق!'],
    ['ما الغاز الأكثر وفرة في الغلاف الجوي للأرض؟', 'النيتروجين (78%)!'],
    ['من مخترع شبكة الويب العالمية WWW؟', 'تيم بيرنرز لي!'],
    ['كم يوماً في السنة الكبيسة؟', '366 يوماً!'],
    ['ما أسرع طائر في الغوص الجوي؟', 'صقر الشاهين!'],
    ['ما عاصمة المملكة العربية السعودية؟', 'الرياض!'],
    ['ما عاصمة جمهورية مصر العربية؟', 'القاهرة!'],
    ['ما عاصمة دولة الإمارات العربية المتحدة؟', 'أبو ظبي!'],
    ['كم عدد حروف اللغة العربية؟', '28 حرفاً!'],
    ['ما اسم أصغر كوكب في المجموعة الشمسية؟', 'عطارد!'],
    ['كم يساوي الجذر التربيعي للعدد 144؟', '12!'],
    ['ما الجهاز المسؤول عن ضخ الدم في الجسم؟', 'القلب!'],
    ['ما هي أكبر دولة عربية مساحة؟', 'الجزائر!'],
    ['ما هو البحر الفاصل بين آسيا وأفريقيا؟', 'البحر الأحمر!'],
    ['كم عدد أوتار العود التقليدي غالباً؟', '5 أوتار مزدوجة!'],
    ['في أي عام تأسست شركة Google؟', 'عام 1998!'],
  ];
  extraTrivia.forEach(([q, a], idx) => {
    out.push({
      value: `preset:game:trivia:${idx}:${encodeURIComponent(q)}|${encodeURIComponent(a)}`,
      category: 'mini-games',
      label: `سؤال تحدي معلومات #${idx + 1}: ${q}`,
      description: 'يعرض السؤال وإجابته الصحيحة في نافذة تفاعلية.',
    });
  });

  // 58 more mini-games generators: Tarot-style luck score, Arabic letter, English letter, 52 cards, Roulette, Team Split, Lucky Number
  for (let max = 10; max <= 100; max += 10) {
    out.push({
      value: `preset:game:rng:1:${max}`,
      category: 'mini-games',
      label: `سحب رقم حظ عشوائي (1 - ${max})`,
      description: `سحب عشوائي سريع لرقم بين 1 و ${max}.`,
    });
  }
  out.push(
    { value: 'preset:game:card', category: 'mini-games', label: 'سحب ورقة كوتشينة عشوائية من 52 ورقة', description: 'يسحب ورقة لعب حقيقية (♠ ♥ ♦ ♣).' },
    { value: 'preset:game:roulette', category: 'mini-games', label: 'عجلة الروليت الرقمية (0 - 36)', description: 'يدور عجلة رقمية ويعطي الرقم واللون الأحمر/الأسود/الأخضر.' },
    { value: 'preset:game:bingo', category: 'mini-games', label: 'سحب كرة بينجو (B-I-N-G-O 1–75)', description: 'يسحب رقماً وحرفاً للعبة البينجو الجماعية.' },
    { value: 'preset:game:ar-letter', category: 'mini-games', label: 'اختيار حرف عربي عشوائي (لألعاب الأسماء)', description: 'يختار حرفاً عربياً عشوائياً من الأبجدية للعبة جماد ونبات!' },
    { value: 'preset:game:en-letter', category: 'mini-games', label: 'اختيار حرف إنجليزي عشوائي (A–Z)', description: 'يختار حرفاً إنجليزياً عشوائياً للألعاب الجماعية.' },
    { value: 'preset:game:team', category: 'mini-games', label: 'تقسيم الحظ: الفريق الأحمر أم الأزرق؟', description: 'يفرز اللاعب عشوائياً إلى أحد الفريقين.' },
    { value: 'preset:game:rps-auto', category: 'mini-games', label: 'تحدي سريع: حجر ورقة مقص ضد الحاسوب', description: 'يلعب جولة فورية ويعرض الفائز والنتيجة.' },
    { value: 'preset:game:mood', category: 'mini-games', label: 'مؤشر مزاجك وطاقتك اليوم (%)', description: 'يعرض بطاقة طاقة وحظ ترفيهية لليوم.' },
    { value: 'preset:game:challenge5', category: 'mini-games', label: 'تحدي 5 ثوانٍ: اذكر 3 أشياء!', description: 'يعطي تحدياً سريعاً للعائلة أو الأصدقاء في الدردشة.' },
    { value: 'preset:game:emoji-story', category: 'mini-games', label: 'مولد قصة من 3 رموز إيموجي عشوائية', description: 'يعرض 3 رموز عشوائية لتأليف قصة طريفة حولها!' }
  );
  for (let i = 1; i <= 38; i++) {
    out.push({
      value: `preset:game:lucky-pack:${i}`,
      category: 'mini-games',
      label: `صندوق مفاجآت ومكافآت معنوية رقم #${i}`,
      description: 'يفتح صندوق حظ عشوائي يعطي جائزة أو لقباً طريفاً.',
    });
  }

  // 9. 45 Navigation & Scroll Percentages / Focus shortcuts (navigation)
  [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90].forEach((pct) => {
    out.push({
      value: `preset:nav:scroll:${pct}`,
      category: 'navigation',
      label: `التمرير التلقائي لموضع ${pct}% من الصفحة`,
      description: `ينتقل بنعومة إلى نسبة ${pct}% من ارتفاع المحتوى.`,
    });
  });
  [
    ['focus-search', 'التركيز السريع على مربع البحث في الدردشة', 'ينقل المؤشر لحقل الفلترة والبحث عن الأعضاء.'],
    ['copy-md-link', 'نسخ رابط الموقع بصيغة Markdown', 'ينسخ [اسم الموقع](الرابط) جاهزاً للمشاركة.'],
    ['copy-html-link', 'نسخ رابط الموقع بصيغة HTML', 'ينسخ كود <a href="..."> للرابط الحالي.'],
    ['open-new-tab-self', 'فتح الصفحة في شاشة نظيفة عبر تحديث ناعم', 'ينسخ الرابط ويعرض معاينة معلومات العنوان.'],
    ['check-scroll-pos', 'عرض نسبة التمرير الحالية في الصفحة', 'يحسب موقعك الحالي في الصفحة بالنسبة المئوية.'],
    ['jump-header', 'التركيز على الشريط العلوي', 'يصعد لقمة التمرير ويبرز شريط العنوان.'],
    ['jump-footer', 'الانتقال لأسفل التمرير', 'ينزل إلى نهاية المحتوى المتاح.'],
  ].forEach(([id, label, desc]) => {
    out.push({ value: `preset:nav:fn:${id}`, category: 'navigation', label, description: desc });
  });
  for (let i = 1; i <= 27; i++) {
    out.push({
      value: `preset:nav:bookmark:${i}`,
      category: 'navigation',
      label: `حفظ / فتح علامة مرجعية محلية رقم #${i}`,
      description: 'يحفظ موضع التمرير الحالي في المتصفح أو يعود إليه.',
    });
  }

  // 10. 35 System Diagnostic Quick Checks (system)
  [
    ['lang', 'عرض لغة المتصفح واللغات المفضلة'],
    ['cores', 'فحص عدد أنوية المعالج (CPU Cores)'],
    ['dpr', 'فحص كثافة البكسل للشاشة (Pixel Ratio)'],
    ['orientation', 'فحص وضع الشاشة (عمودي / أفقي)'],
    ['touch', 'فحص دعم شاشة اللمس وعدد النقاط'],
    ['cookies', 'فحص تفعيل الكوكيز والتخزين المحلي'],
    ['dark-pref', 'معرفة تفضيل النظام للوضع الداكن'],
    ['reduced-motion', 'فحص تفضيل تقليل الحركة في النظام'],
    ['viewport', 'عرض مقاسات منطقة العرض الفعلية بالبكسل'],
    ['protocol', 'عرض بروتوكول الاتصال وأمان HTTPS'],
    ['referrer', 'عرض مصدر الدخول للصفحة الحالية'],
    ['history-len', 'عرض عدد صفحات سجل التصفح الحالية'],
    ['storage-est', 'فحص مساحة التخزين المتاحة للتطبيق'],
    ['clipboard-check', 'فحص جاهزية الحافظة للنسخ الفوري'],
    ['speech-voices', 'عرض عدد الأصوات المتاحة للنطق الآلي'],
    ['dom-count', 'إحصاء عدد العناصر النشطة في الصفحة الآن'],
    ['custom-count', 'إحصاء عدد العناصر المخصصة المنشورة الآن'],
    ['hidden-count', 'إحصاء عدد العناصر المخفية مؤقتاً'],
    ['perf-now', 'قياس زمن تحميل الجلسة بالمللي ثانية'],
    ['vibrate-pulse', 'نبضة اهتزاز سريعة مزدوجة للهاتف'],
    ['vibrate-triple', 'نبضة اهتزاز ثلاثية للتنبيه'],
    ['vibrate-heartbeat', 'نبضة اهتزاز بإيقاع نبض القلب'],
    ['audio-test-sweep', 'فحص سماعات الجهاز بمسح ترددي سريع'],
    ['clear-fx', 'تنظيف جميع فلاتر الألوان والمؤثرات فوراً'],
    ['reset-zoom-font', 'إعادة تصفير حجم الخط والتكبير الافتراضي'],
  ].forEach(([id, label]) => {
    out.push({
      value: `preset:sys:check:${id}`,
      category: 'system',
      label,
      description: 'فحص وتشخيص فوري لحالة النظام والمتصفح.',
    });
  });

  // 11. 45 Automation Counter Steps & Milestones (automation)
  [2, 3, 5, 10, 20, 25, 50, 100, 500, 1000].forEach((step) => {
    out.push({
      value: `preset:auto:add:${step}`,
      category: 'automation',
      label: `زيادة العداد التفاعلي بمقدار (+${step})`,
      description: `يضيف +${step} إلى عداد هذا العنصر المحفوظ محلياً.`,
    });
    out.push({
      value: `preset:auto:sub:${step}`,
      category: 'automation',
      label: `إنقاص العداد التفاعلي بمقدار (-${step})`,
      description: `ينقص ${step} من عداد هذا العنصر المحفوظ.`,
    });
  });
  for (let i = 1; i <= 25; i++) {
    out.push({
      value: `preset:auto:goal:${i * 10}`,
      category: 'automation',
      label: `عداد هدف يومي مع احتفال عند الوصول إلى (${i * 10})`,
      description: `يزيد العداد ويطلق احتفالاً تلقائياً عند بلوغ ${i * 10}!`,
    });
  }

  return out;
}

export const EXTENDED_PRESET_ACTIONS: BuilderActionOptionSpec[] = buildExtendedPresetActions();

BUILDER_ACTION_OPTIONS.push(...EXTENDED_PRESET_ACTIONS);

const ACTION_SPEC_MAP = new Map<string, BuilderActionOptionSpec>(
  BUILDER_ACTION_OPTIONS.map((spec) => [spec.value, spec])
);

export function getActionOptionSpec(actionType: BuilderActionType): BuilderActionOptionSpec {
  return (
    ACTION_SPEC_MAP.get(actionType) ||
    BUILDER_ACTION_OPTIONS[BUILDER_ACTION_OPTIONS.length - 1]
  );
}

