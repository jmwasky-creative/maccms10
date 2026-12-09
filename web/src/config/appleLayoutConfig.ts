export type AppleNavPosition = 'top' | 'top-left' | 'dock';
export type AppleHeroAlign = 'center' | 'left';
export type AppleButtonShape = 'pill' | 'rounded';
export type AppleQuickDockPosition = 'hero-bottom' | 'floating-bottom' | 'hidden';
export type ApplePresetName = 'editorial' | 'tv-plus' | 'compact';
export type AppleHomeSectionId =
  | 'hero'
  | 'bento'
  | 'continue'
  | 'recommend'
  | 'hot'
  | 'categories';

export interface AppleNavItemConfig {
  id: 'home' | 'feed' | 'browse' | 'search' | 'profile';
  label: string;
  to: string;
  visible: boolean;
}

export interface AppleHeroButtonConfig {
  id: 'play' | 'detail' | 'theater' | 'favorite';
  label: string;
  variant: 'primary' | 'secondary' | 'ghost';
  visible: boolean;
}

export interface AppleQuickActionConfig {
  id: 'feed' | 'square' | 'browse' | 'short-cat';
  label: string;
  to: string;
  visible: boolean;
}

export interface AppleLayoutConfig {
  preset: ApplePresetName;
  navPosition: AppleNavPosition;
  navItems: AppleNavItemConfig[];
  heroAlign: AppleHeroAlign;
  buttonShape: AppleButtonShape;
  heroButtons: AppleHeroButtonConfig[];
  quickDockPosition: AppleQuickDockPosition;
  quickActions: AppleQuickActionConfig[];
  homeSections: AppleHomeSectionId[];
}

export const APPLE_LAYOUT_STORAGE_KEY = 'seerr_apple_layout_v1';

export const APPLE_PRESET_META: Array<{
  id: ApplePresetName;
  label: string;
  description: string;
}> = [
  { id: 'editorial', label: '官网编排', description: '居中顶栏 + 明暗 Bento 展台' },
  { id: 'tv-plus', label: 'TV+ 观影', description: '左上导航 + 继续观看置顶' },
  { id: 'compact', label: '悬浮 Dock', description: '底部悬浮胶囊 + 精简按钮' },
];

export const HOME_SECTION_LABELS: Record<AppleHomeSectionId, string> = {
  hero: 'Hero 主展台',
  bento: '明暗交替 Bento 展台',
  continue: '继续观看 (16:9 宽卡)',
  recommend: '精选推荐轨道',
  hot: '全站热播轨道',
  categories: '各频道分类轨道',
};

const DEFAULT_NAV_ITEMS: AppleNavItemConfig[] = [
  { id: 'home', label: '首页', to: '/', visible: true },
  { id: 'feed', label: '剧场', to: '/feed', visible: true },
  { id: 'browse', label: '片库', to: '/browse', visible: true },
  { id: 'search', label: '搜索', to: '/search', visible: true },
  { id: 'profile', label: '我的', to: '/profile', visible: true },
];

const DEFAULT_HERO_BUTTONS: AppleHeroButtonConfig[] = [
  { id: 'play', label: '立即播放', variant: 'primary', visible: true },
  { id: 'detail', label: '进一步了解', variant: 'secondary', visible: true },
  { id: 'theater', label: '红果剧场', variant: 'ghost', visible: true },
  { id: 'favorite', label: '加入收藏', variant: 'ghost', visible: false },
];

const DEFAULT_QUICK_ACTIONS: AppleQuickActionConfig[] = [
  { id: 'feed', label: '红果剧场 · 上下滑刷短剧', to: '/feed', visible: true },
  { id: 'square', label: '短剧广场', to: '/feed?tab=square', visible: true },
  { id: 'browse', label: '探索全部片库', to: '/browse', visible: true },
  { id: 'short-cat', label: '短剧频道', to: '/browse', visible: true },
];

const DEFAULT_SECTIONS: AppleHomeSectionId[] = [
  'hero',
  'bento',
  'continue',
  'recommend',
  'hot',
  'categories',
];

export function isApplePresetName(value: unknown): value is ApplePresetName {
  return value === 'editorial' || value === 'tv-plus' || value === 'compact';
}

export function createApplePreset(preset: ApplePresetName = 'editorial'): AppleLayoutConfig {
  if (preset === 'tv-plus') {
    return {
      preset: 'tv-plus',
      navPosition: 'top-left',
      navItems: DEFAULT_NAV_ITEMS.map((item) => ({ ...item })),
      heroAlign: 'left',
      buttonShape: 'pill',
      heroButtons: [
        { id: 'play', label: '立即播放', variant: 'primary', visible: true },
        { id: 'favorite', label: '加入收藏', variant: 'secondary', visible: true },
        { id: 'detail', label: '影片详情', variant: 'ghost', visible: true },
        { id: 'theater', label: '红果剧场', variant: 'ghost', visible: true },
      ],
      quickDockPosition: 'hero-bottom',
      quickActions: DEFAULT_QUICK_ACTIONS.map((item) => ({ ...item })),
      homeSections: ['hero', 'continue', 'bento', 'recommend', 'hot', 'categories'],
    };
  }

  if (preset === 'compact') {
    return {
      preset: 'compact',
      navPosition: 'dock',
      navItems: DEFAULT_NAV_ITEMS.map((item) => ({ ...item })),
      heroAlign: 'center',
      buttonShape: 'rounded',
      heroButtons: [
        { id: 'play', label: '立即播放', variant: 'primary', visible: true },
        { id: 'detail', label: '了解更多', variant: 'secondary', visible: true },
        { id: 'theater', label: '红果剧场', variant: 'ghost', visible: false },
        { id: 'favorite', label: '收藏', variant: 'ghost', visible: false },
      ],
      quickDockPosition: 'floating-bottom',
      quickActions: DEFAULT_QUICK_ACTIONS.map((item) => ({
        ...item,
        visible: item.id === 'feed' || item.id === 'browse',
      })),
      homeSections: ['hero', 'bento', 'continue', 'recommend', 'hot', 'categories'],
    };
  }

  return {
    preset: 'editorial',
    navPosition: 'top',
    navItems: DEFAULT_NAV_ITEMS.map((item) => ({ ...item })),
    heroAlign: 'center',
    buttonShape: 'pill',
    heroButtons: DEFAULT_HERO_BUTTONS.map((item) => ({ ...item })),
    quickDockPosition: 'hero-bottom',
    quickActions: DEFAULT_QUICK_ACTIONS.map((item) => ({ ...item })),
    homeSections: [...DEFAULT_SECTIONS],
  };
}

export function moveArrayItem<T>(list: readonly T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) {
    return [...list];
  }
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

function mergeOrderedItems<T extends { id: string; label: string; visible: boolean }>(
  rawList: unknown,
  defaults: T[],
  allowedVariants?: readonly string[],
): T[] {
  const defaultMap = new Map(defaults.map((d) => [d.id, d]));
  const result: T[] = [];
  const seen = new Set<string>();

  if (Array.isArray(rawList)) {
    for (const entry of rawList) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === 'string' ? rec.id : '';
      const def = defaultMap.get(id);
      if (!def || seen.has(id)) continue;
      seen.add(id);

      const label =
        typeof rec.label === 'string' && rec.label.trim().length > 0
          ? rec.label.trim().slice(0, 24)
          : def.label;
      const visible = typeof rec.visible === 'boolean' ? rec.visible : def.visible;

      const merged = { ...def, label, visible } as T & { variant?: string };
      if (
        allowedVariants &&
        typeof rec.variant === 'string' &&
        allowedVariants.includes(rec.variant)
      ) {
        merged.variant = rec.variant;
      }
      result.push(merged);
    }
  }

  for (const def of defaults) {
    if (!seen.has(def.id)) {
      result.push({ ...def });
    }
  }

  return result;
}

export function sanitizeAppleLayoutConfig(
  raw: unknown,
  fallbackPreset: ApplePresetName = 'editorial',
): AppleLayoutConfig {
  const base = createApplePreset(fallbackPreset);
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;
  const preset = isApplePresetName(obj.preset) ? obj.preset : base.preset;
  const presetDefaults = createApplePreset(preset);

  const navPosition: AppleNavPosition =
    obj.navPosition === 'top' || obj.navPosition === 'top-left' || obj.navPosition === 'dock'
      ? obj.navPosition
      : presetDefaults.navPosition;

  const heroAlign: AppleHeroAlign =
    obj.heroAlign === 'center' || obj.heroAlign === 'left'
      ? obj.heroAlign
      : presetDefaults.heroAlign;

  const buttonShape: AppleButtonShape =
    obj.buttonShape === 'pill' || obj.buttonShape === 'rounded'
      ? obj.buttonShape
      : presetDefaults.buttonShape;

  const quickDockPosition: AppleQuickDockPosition =
    obj.quickDockPosition === 'hero-bottom' ||
    obj.quickDockPosition === 'floating-bottom' ||
    obj.quickDockPosition === 'hidden'
      ? obj.quickDockPosition
      : presetDefaults.quickDockPosition;

  const navItems = mergeOrderedItems(obj.navItems, presetDefaults.navItems);
  const heroButtons = mergeOrderedItems(obj.heroButtons, presetDefaults.heroButtons, [
    'primary',
    'secondary',
    'ghost',
  ]);
  const quickActions = mergeOrderedItems(obj.quickActions, presetDefaults.quickActions);

  const validSections = new Set<AppleHomeSectionId>(DEFAULT_SECTIONS);
  const homeSections: AppleHomeSectionId[] = [];
  const seenSections = new Set<AppleHomeSectionId>();
  if (Array.isArray(obj.homeSections)) {
    for (const s of obj.homeSections) {
      if (
        typeof s === 'string' &&
        validSections.has(s as AppleHomeSectionId) &&
        !seenSections.has(s as AppleHomeSectionId)
      ) {
        const sid = s as AppleHomeSectionId;
        seenSections.add(sid);
        homeSections.push(sid);
      }
    }
  }
  for (const s of presetDefaults.homeSections) {
    if (!seenSections.has(s)) {
      homeSections.push(s);
    }
  }

  return {
    preset,
    navPosition,
    navItems,
    heroAlign,
    buttonShape,
    heroButtons,
    quickDockPosition,
    quickActions,
    homeSections,
  };
}

export function loadAppleLayoutConfig(envPreset?: string): AppleLayoutConfig {
  const fallbackPreset: ApplePresetName = isApplePresetName(envPreset)
    ? envPreset
    : 'editorial';
  if (typeof window === 'undefined') return createApplePreset(fallbackPreset);

  try {
    const raw = window.localStorage.getItem(APPLE_LAYOUT_STORAGE_KEY);
    if (!raw) return createApplePreset(fallbackPreset);
    return sanitizeAppleLayoutConfig(JSON.parse(raw), fallbackPreset);
  } catch {
    return createApplePreset(fallbackPreset);
  }
}

export function saveAppleLayoutConfig(config: AppleLayoutConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APPLE_LAYOUT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}

export function exportAppleLayoutJson(config: AppleLayoutConfig): string {
  return JSON.stringify(config, null, 2);
}
