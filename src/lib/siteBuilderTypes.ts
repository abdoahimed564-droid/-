import type { BuilderActionType } from './builderActionCatalog';

export {
  BUILDER_ACTION_CATEGORIES,
  BUILDER_ACTION_OPTIONS,
  SITE_PAGE_TARGETS,
  getActionOptionSpec,
  type BuilderActionCategory,
  type BuilderActionCategoryMeta,
  type BuilderActionOptionSpec,
  type BuilderActionType,
  type SitePageKey,
  type SitePageTargetMeta,
} from './builderActionCatalog';

export type BuilderElementType =
  | 'button'
  | 'dropdown'
  | 'heading'
  | 'text'
  | 'card'
  | 'badge'
  | 'image'
  | 'divider';

export type BuilderIconName =
  | 'none'
  | 'sparkles'
  | 'rocket'
  | 'crown'
  | 'message'
  | 'shopping'
  | 'shield'
  | 'star'
  | 'link'
  | 'gift'
  | 'bell'
  | 'zap'
  | 'heart'
  | 'flame'
  | 'palette'
  | 'plus';

export interface ChainedBuilderAction {
  actionType: BuilderActionType;
  actionValue?: string;
}

export interface DropdownItemConfig {
  id: string;
  label: string;
  icon: BuilderIconName;
  actionType: BuilderActionType;
  actionValue: string;
  actionExtra?: string;
  modalTitle?: string;
  modalBody?: string;
  customJs?: string;
}

export interface SiteBuilderElement {
  id: string;
  type: BuilderElementType;
  label: string;
  subtext: string;
  imageUrl?: string;
  xPercent: number;
  yPercent: number;
  visibleOn: 'all' | 'app' | 'auth';
  icon: BuilderIconName;
  bgColor: string;
  textColor: string;
  borderColor: string;
  fontSizePx: number;
  borderRadiusPx: number;
  paddingX: number;
  paddingY: number;
  shadow: boolean;
  actionType: BuilderActionType;
  actionValue: string;
  actionExtra?: string;
  modalTitle?: string;
  modalBody?: string;
  customJs?: string;
  openUrlMode?: 'navigate' | 'embed-modal';
  confirmBeforeRun?: boolean;
  confirmMessage?: string;
  delayMs?: number;
  cooldownSec?: number;
  hideAfterClick?: boolean;
  playClickSound?: boolean;
  tooltip?: string;
  toastDurationMs?: number;
  toastTone?: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
  multiActions?: ChainedBuilderAction[];
  dropdownItems?: DropdownItemConfig[];
}

export interface SiteTitleOverrides {
  brandName: string;
  landingBadge: string;
  landingHeadline: string;
  landingSubtitle: string;
  landingCta: string;
  sidebarHeader: string;
  welcomeHeadline: string;
  welcomeSubtitle: string;
}

export interface SiteBuilderData {
  titles: SiteTitleOverrides;
  elements: SiteBuilderElement[];
}

export const DEFAULT_BUILDER_TITLES: SiteTitleOverrides = {
  brandName: '',
  landingBadge: '',
  landingHeadline: '',
  landingSubtitle: '',
  landingCta: '',
  sidebarHeader: '',
  welcomeHeadline: '',
  welcomeSubtitle: '',
};

export const DEFAULT_SITE_BUILDER_DATA: SiteBuilderData = {
  titles: { ...DEFAULT_BUILDER_TITLES },
  elements: [],
};

export function parseSiteBuilderData(rawJson?: string | null): SiteBuilderData {
  if (!rawJson || typeof rawJson !== 'string') {
    return { titles: { ...DEFAULT_BUILDER_TITLES }, elements: [] };
  }
  try {
    const parsed = JSON.parse(rawJson) as Partial<SiteBuilderData>;
    const titles: SiteTitleOverrides = {
      ...DEFAULT_BUILDER_TITLES,
      ...(parsed.titles && typeof parsed.titles === 'object' ? parsed.titles : {}),
    };
    const elements: SiteBuilderElement[] = Array.isArray(parsed.elements)
      ? parsed.elements.filter(
          (el): el is SiteBuilderElement =>
            Boolean(
              el &&
                typeof el === 'object' &&
                typeof el.id === 'string' &&
                typeof el.type === 'string'
            )
        )
      : [];
    return { titles, elements };
  } catch {
    return { titles: { ...DEFAULT_BUILDER_TITLES }, elements: [] };
  }
}

export function serializeSiteBuilderData(data: SiteBuilderData): string {
  return JSON.stringify(data);
}

export const BUILDER_ICON_OPTIONS: Array<{ value: BuilderIconName; label: string }> = [
  { value: 'none', label: 'بدون أيقونة' },
  { value: 'sparkles', label: 'نجمة لامعة (Sparkles)' },
  { value: 'rocket', label: 'صاروخ (Rocket)' },
  { value: 'crown', label: 'تاج (Crown)' },
  { value: 'message', label: 'رسالة (Message)' },
  { value: 'shopping', label: 'متجر (Shop)' },
  { value: 'shield', label: 'درع (Shield)' },
  { value: 'star', label: 'نجمة (Star)' },
  { value: 'link', label: 'رابط (Link)' },
  { value: 'gift', label: 'هدية (Gift)' },
  { value: 'bell', label: 'جرس (Bell)' },
  { value: 'zap', label: 'برق (Zap)' },
  { value: 'heart', label: 'قلب (Heart)' },
  { value: 'flame', label: 'لهب (Flame)' },
  { value: 'palette', label: 'ألوان (Palette)' },
  { value: 'plus', label: 'زائد (+)' },
];

export const ELEMENT_PALETTE_TEMPLATES: Array<{
  type: BuilderElementType;
  paletteTitle: string;
  paletteDesc: string;
  defaults: Omit<SiteBuilderElement, 'id' | 'xPercent' | 'yPercent'>;
}> = [
  {
    type: 'button',
    paletteTitle: 'زر تفاعلي حر',
    paletteDesc: 'زر تضعه في أي مكان وتربطه بأي وظيفة',
    defaults: {
      type: 'button',
      label: 'زر سريع',
      subtext: '',
      visibleOn: 'all',
      icon: 'sparkles',
      bgColor: '#059669',
      textColor: '#ffffff',
      borderColor: '#10b981',
      fontSizePx: 13,
      borderRadiusPx: 12,
      paddingX: 16,
      paddingY: 9,
      shadow: true,
      actionType: 'show-toast',
      actionValue: 'أهلاً بك! تم الضغط على الزر.',
    },
  },
  {
    type: 'dropdown',
    paletteTitle: 'قائمة منسدلة (أزرار متعددة)',
    paletteDesc: 'زر يفتح قائمة منسدلة تحتوي على عدة أزرار ووظائف تختار منها',
    defaults: {
      type: 'dropdown',
      label: 'قائمة سريعة',
      subtext: '',
      visibleOn: 'all',
      icon: 'sparkles',
      bgColor: '#0f172a',
      textColor: '#ffffff',
      borderColor: '#10b981',
      fontSizePx: 13,
      borderRadiusPx: 12,
      paddingX: 14,
      paddingY: 9,
      shadow: true,
      actionType: 'none',
      actionValue: '',
      dropdownItems: [
        {
          id: 'dd_1',
          label: 'فتح المتجر والعملات',
          icon: 'shopping',
          actionType: 'open-shop',
          actionValue: '',
        },
        {
          id: 'dd_2',
          label: 'ترقية VIP والـ Boosts',
          icon: 'crown',
          actionType: 'open-vip',
          actionValue: '',
        },
        {
          id: 'dd_3',
          label: 'تبديل الوضع الليلي / النهاري',
          icon: 'palette',
          actionType: 'toggle-theme',
          actionValue: '',
        },
      ],
    },
  },
  {
    type: 'heading',
    paletteTitle: 'عنوان بارز (Heading)',
    paletteDesc: 'عنوان عريض يلفت الانتباه في أي مكان',
    defaults: {
      type: 'heading',
      label: 'مرحباً بكم في موقعنا',
      subtext: '',
      visibleOn: 'all',
      icon: 'none',
      bgColor: 'transparent',
      textColor: '#ffffff',
      borderColor: 'transparent',
      fontSizePx: 22,
      borderRadiusPx: 10,
      paddingX: 12,
      paddingY: 6,
      shadow: false,
      actionType: 'none',
      actionValue: '',
    },
  },
  {
    type: 'text',
    paletteTitle: 'نص / فقرة حرة',
    paletteDesc: 'إضافة جملة أو ملاحظة أو تعليمات في أي مكان',
    defaults: {
      type: 'text',
      label: 'اكتب النص الذي تريده هنا بحرية تامة.',
      subtext: '',
      visibleOn: 'all',
      icon: 'none',
      bgColor: '#0f172a',
      textColor: '#e2e8f0',
      borderColor: '#334155',
      fontSizePx: 13,
      borderRadiusPx: 10,
      paddingX: 14,
      paddingY: 8,
      shadow: true,
      actionType: 'none',
      actionValue: '',
    },
  },
  {
    type: 'card',
    paletteTitle: 'بطاقة مميزة مع زر',
    paletteDesc: 'بطاقة كاملة تحتوي على عنوان ووصف وإجراء',
    defaults: {
      type: 'card',
      label: 'عرض خاص للأعضاء',
      subtext: 'احصل على مكافآت ومميزات إضافية الآن بضغطة واحدة.',
      visibleOn: 'all',
      icon: 'gift',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
      borderColor: '#10b981',
      fontSizePx: 14,
      borderRadiusPx: 16,
      paddingX: 18,
      paddingY: 14,
      shadow: true,
      actionType: 'open-shop',
      actionValue: '',
    },
  },
  {
    type: 'badge',
    paletteTitle: 'شارة / عداد ملفت',
    paletteDesc: 'شارة أنيقة لتوضيح حالة أو ميزة أو عرض',
    defaults: {
      type: 'badge',
      label: 'جديد · متاح الآن',
      subtext: '',
      visibleOn: 'all',
      icon: 'flame',
      bgColor: '#d97706',
      textColor: '#ffffff',
      borderColor: '#f59e0b',
      fontSizePx: 12,
      borderRadiusPx: 999,
      paddingX: 14,
      paddingY: 6,
      shadow: true,
      actionType: 'show-modal',
      actionValue: '',
      modalTitle: 'تفاصيل التحديث الجديد',
      modalBody: 'يمكنك تعديل هذا المحتوى من محرر الموقع في لوحة الأدمن.',
    },
  },
  {
    type: 'image',
    paletteTitle: 'صورة / شعار مخصص',
    paletteDesc: 'صورة أو بنر مصغر قابل للضغط والسحب',
    defaults: {
      type: 'image',
      label: 'صورة مخصصة',
      subtext: '',
      imageUrl: '',
      visibleOn: 'all',
      icon: 'star',
      bgColor: '#1e293b',
      textColor: '#ffffff',
      borderColor: '#475569',
      fontSizePx: 12,
      borderRadiusPx: 14,
      paddingX: 8,
      paddingY: 8,
      shadow: true,
      actionType: 'none',
      actionValue: '',
    },
  },
  {
    type: 'divider',
    paletteTitle: 'فاصل / شريط زخرفي',
    paletteDesc: 'شريط زخرفي ملون للفصل أو التزيين',
    defaults: {
      type: 'divider',
      label: '',
      subtext: '',
      visibleOn: 'all',
      icon: 'none',
      bgColor: '#10b981',
      textColor: '#ffffff',
      borderColor: 'transparent',
      fontSizePx: 12,
      borderRadiusPx: 999,
      paddingX: 80,
      paddingY: 3,
      shadow: false,
      actionType: 'none',
      actionValue: '',
    },
  },
];
