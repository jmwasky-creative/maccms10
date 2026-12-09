import type {
  ApiResponse,
  CmsClient,
  DiggResult,
  NavType,
  PaginatedRows,
  ShortFeedItem,
  ShortFeedParams,
  SuggestItem,
  UlogFavoriteItem,
  UserInfo,
  VodDetail,
  VodItem,
  WatchProgress,
  WebAppRemoteConfig,
} from '@/types/cms';

const API_BASE = (import.meta.env.VITE_CMS_API_BASE || '/api.php').replace(/\/+$/, '');
const DEFAULT_SHORT_TYPE_IDS = import.meta.env.VITE_SHORT_DRAMA_TYPE_IDS || '';

export class CmsApiError extends Error {
  code: number;
  constructor(code: number, message: string) {
    super(message);
    this.name = 'CmsApiError';
    this.code = code;
  }
}

function buildUrl(path: string, params?: Record<string, string | number | undefined | null>): string {
  const cleanPath = path.replace(/^\/+/, '');
  const base = `${API_BASE}/${cleanPath}`;
  if (!params) return base;

  const search = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      search.set(key, String(val));
    }
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}

async function requestJson<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST';
    params?: Record<string, string | number | undefined | null>;
    body?: Record<string, unknown>;
  },
): Promise<T> {
  const method = options?.method ?? 'GET';
  const url = buildUrl(path, options?.params);

  const init: RequestInit = {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  };

  if (method === 'POST' && options?.body) {
    const form = new URLSearchParams();
    for (const [k, v] of Object.entries(options.body)) {
      if (v !== undefined && v !== null) {
        form.set(k, typeof v === 'string' ? v : JSON.stringify(v));
      }
    }
    init.headers = {
      ...init.headers,
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    };
    init.body = form.toString();
  }

  const res = await fetch(url, init);
  if (!res.ok) {
    throw new CmsApiError(res.status, `HTTP ${res.status}`);
  }
  const json = (await res.json()) as ApiResponse<T> & { data?: T };
  if (json.code !== 1) {
    throw new CmsApiError(json.code ?? -1, json.msg || '请求失败');
  }
  return (json.info !== undefined ? json.info : json.data) as T;
}

export const cmsApi: CmsClient = {
  async getNavTypes(params) {
    const info = await requestJson<PaginatedRows<NavType>>('type/get_nav_types', {
      params: {
        mid: params?.mid ?? 1,
        parent: params?.parent ?? 1,
      },
    });
    return info?.rows ?? [];
  },

  async getBanner(params) {
    const info = await requestJson<PaginatedRows<VodItem>>('vod/get_banner', {
      params: {
        num: params?.num ?? 6,
        level: params?.level ?? '9',
      },
    });
    return info?.rows ?? [];
  },

  async getHotVod(params) {
    const info = await requestJson<PaginatedRows<VodItem>>('vod/get_hot', {
      params: {
        num: params?.num ?? 16,
        type_id: params?.type_id,
        by: params?.by ?? 'hits_month',
      },
    });
    return info?.rows ?? [];
  },

  async getRecommendList(params) {
    const info = await requestJson<VodItem[] | PaginatedRows<VodItem>>('recommend/list', {
      params: {
        limit: params?.limit ?? 16,
      },
    });
    if (Array.isArray(info)) return info;
    return info?.rows ?? [];
  },

  async getVodList(params) {
    return requestJson<PaginatedRows<VodItem>>('vod/get_list', {
      params: {
        type_id: params?.type_id,
        offset: params?.offset ?? 0,
        limit: params?.limit ?? 24,
        vod_name: params?.vod_name,
        vod_class: params?.vod_class,
        vod_area: params?.vod_area,
        vod_year: params?.vod_year,
        orderby:
          params?.orderby && params.orderby !== 'time' ? params.orderby : undefined,
      },
    });
  },

  async getVodDetail(vodId) {
    return requestJson<VodDetail>('vod/get_detail', {
      params: { vod_id: vodId },
    });
  },

  async getShortFeed(params?: ShortFeedParams) {
    const resolvedTypeIds =
      params && 'type_ids' in params
        ? params.type_ids || undefined
        : DEFAULT_SHORT_TYPE_IDS || undefined;
    return requestJson<PaginatedRows<ShortFeedItem>>('vod/get_short_feed', {
      params: {
        type_ids: resolvedTypeIds,
        offset: params?.offset ?? 0,
        limit: params?.limit ?? 10,
        orderby:
          params?.orderby && params.orderby !== 'time' ? params.orderby : undefined,
        seed: params?.seed,
      },
    });
  },

  async getSuggest(wd, limit = 10) {
    const info = await requestJson<{ rows?: SuggestItem[]; list?: SuggestItem[] } | SuggestItem[]>(
      'vod/suggest',
      {
        params: { wd, limit },
      },
    );
    if (Array.isArray(info)) return info;
    return info?.rows ?? info?.list ?? [];
  },

  async getFilterOptions(typeId) {
    if (!typeId || typeId <= 0) {
      return { classes: [], areas: [], years: [] };
    }
    const [clsRes, areaRes, yearRes] = await Promise.all([
      requestJson<{ rows?: string[] } | string[]>('vod/get_class', {
        params: { type_id_1: typeId },
      }).catch(() => []),
      requestJson<{ rows?: string[] } | string[]>('vod/get_area', {
        params: { type_id_1: typeId },
      }).catch(() => []),
      requestJson<{ rows?: string[] } | string[]>('vod/get_year', {
        params: { type_id_1: typeId },
      }).catch(() => []),
    ]);

    const toArr = (v: { rows?: string[] } | string[]): string[] =>
      Array.isArray(v) ? v : v?.rows ?? [];

    const splitUnique = (arr: string[]) =>
      Array.from(
        new Set(
          arr
            .flatMap((item) => String(item).split(','))
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      );

    return {
      classes: splitUnique(toArr(clsRes)),
      areas: splitUnique(toArr(areaRes)),
      years: splitUnique(toArr(yearRes)),
    };
  },

  async diggVod(vodId, type = 'up') {
    return requestJson<DiggResult>('vod/digg', {
      params: { id: vodId, type },
    });
  },

  getProxyM3u8Url(vodId, sid, nid) {
    return buildUrl('vod/proxy_m3u8', { vod_id: vodId, sid, nid });
  },

  async getMe() {
    return requestJson<UserInfo>('auth/me');
  },

  async login(userName, userPwd) {
    await requestJson<Record<string, unknown>>('user/login', {
      method: 'POST',
      body: { user_name: userName, user_pwd: userPwd },
    });
    return this.getMe();
  },

  async register(userName, userPwd, userPwd2) {
    const url = buildUrl('user/register');
    const form = new URLSearchParams({
      user_name: userName,
      user_pwd: userPwd,
      user_pwd2: userPwd2,
    });
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: form.toString(),
    });
    const json = (await res.json()) as { code: number; msg: string };
    if (json.code !== 1) {
      throw new CmsApiError(json.code, json.msg || '注册失败');
    }
    return json;
  },

  async logout() {
    await requestJson<unknown>('user/logout', { method: 'POST' });
  },

  async getFavorites(page = 1, limit = 30) {
    const info = await requestJson<{
      list?: UlogFavoriteItem[];
      rows?: UlogFavoriteItem[];
      total?: number;
    }>('user/get_ulog', {
      params: { type: 2, mid: 1, page, limit },
    });
    const rows = info?.list ?? info?.rows ?? [];
    return {
      total: info?.total ?? rows.length,
      rows,
    };
  },

  async addFavorite(vodId) {
    const info = await requestJson<{ ulog_id?: number; info?: { ulog_id?: number } }>(
      'user/add_ulog',
      {
        method: 'POST',
        body: { mid: 1, rid: vodId, type: 2 },
      },
    );
    return { ulog_id: info?.ulog_id ?? info?.info?.ulog_id ?? 0 };
  },

  async removeFavorite(ulogIdOrVodId) {
    await requestJson<unknown>('user/del_ulog', {
      method: 'POST',
      body: { ulog_id: ulogIdOrVodId },
    });
  },

  async getFavoritesStatus(vodIds) {
    if (vodIds.length === 0) return [];
    const info = await requestJson<Array<{ rid: number; is_fav: number; ulog_id: number }>>(
      'user/get_favorites_status',
      {
        params: { vod_ids: vodIds.join(','), mid: 1, ulog_type: 2 },
      },
    );
    return Array.isArray(info) ? info : [];
  },

  async saveProgress(progress) {
    return requestJson<WatchProgress>('ulog/progress', {
      method: 'POST',
      body: progress,
    });
  },

  async getProgress(vodId, nid) {
    return requestJson<WatchProgress | null>('ulog/get_progress', {
      params: { vod_id: vodId, nid },
    });
  },

  async getContinueList(page = 1, limit = 12, hideFinished = false) {
    const info = await requestJson<{ list?: WatchProgress[]; rows?: WatchProgress[] }>(
      'ulog/continue_list',
      {
        params: { page, limit, hide_finished: hideFinished ? 1 : 0 },
      },
    );
    return info?.list ?? info?.rows ?? [];
  },

  async deleteProgress(vodId, nid) {
    await requestJson<unknown>('ulog/delete_progress', {
      method: 'POST',
      body: { vod_id: vodId, nid },
    });
  },

  async mergeProgress(list) {
    return requestJson<{ total: number; success: number }>('ulog/merge', {
      method: 'POST',
      body: { list: JSON.stringify(list) },
    });
  },

  async getWebAppConfig() {
    try {
      return await requestJson<WebAppRemoteConfig>('config/get_web_app');
    } catch {
      return null;
    }
  },
};
