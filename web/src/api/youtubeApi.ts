import { YOUTUBE_NAV_TYPES, YOUTUBE_VODS } from '@/api/youtubeData';
import type {
  CmsClient,
  ShortFeedItem,
  UlogFavoriteItem,
  UserInfo,
  VodDetail,
  VodItem,
  WatchProgress,
} from '@/types/cms';

const STORAGE_USER = 'seerr_cms_yt_user';
const STORAGE_FAVS = 'seerr_cms_yt_favs';
const STORAGE_PROGRESS = 'seerr_cms_yt_progress';
const STORAGE_DIGGS = 'seerr_cms_yt_diggs';

const GUEST_USER: UserInfo = {
  is_login: 0,
  user_id: 0,
  user_name: '',
  nick_name: '',
  group_id: 0,
  group_name: '',
  points: 0,
  user_portrait: '',
  vip_expire_time: 0,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function toVodItem(
  d: VodDetail,
  favMap: Record<number, number>,
  diggMap: Record<number, number>,
): VodItem {
  const { vod_play_list: _p, vod_down_list: _d, ...rest } = d;
  const favUlogId = favMap[d.vod_id] || 0;
  return {
    ...rest,
    vod_up: (d.vod_up ?? 0) + (diggMap[d.vod_id] ? 1 : 0),
    is_fav: favUlogId > 0 ? 1 : 0,
    fav_ulog_id: favUlogId,
    user_has_up: diggMap[d.vod_id] ? 1 : 0,
  };
}

export const youtubeApi: CmsClient = {
  async getNavTypes() {
    return YOUTUBE_NAV_TYPES;
  },

  async getBanner(params) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    const num = params?.num ?? 6;
    return YOUTUBE_VODS.filter((v) => v.type_id !== 5)
      .slice(0, num)
      .map((v) => toVodItem(v, favMap, diggMap));
  },

  async getHotVod(params) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    const num = params?.num ?? 16;
    let list = [...YOUTUBE_VODS];
    if (params?.type_id) {
      list = list.filter((v) => v.type_id === params.type_id || v.type_id_1 === params.type_id);
    }
    list.sort((a, b) => (b.vod_hits ?? 0) - (a.vod_hits ?? 0));
    return list.slice(0, num).map((v) => toVodItem(v, favMap, diggMap));
  },

  async getRecommendList(params) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    const limit = params?.limit ?? 12;
    return [...YOUTUBE_VODS]
      .sort((a, b) => Number(b.vod_score ?? 0) - Number(a.vod_score ?? 0))
      .slice(0, limit)
      .map((v) => toVodItem(v, favMap, diggMap));
  },

  async getVodList(params) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    let list = [...YOUTUBE_VODS];

    if (params?.type_id && params.type_id > 0) {
      list = list.filter(
        (v) => v.type_id === params.type_id || v.type_id_1 === params.type_id,
      );
    }
    if (params?.vod_name) {
      const q = params.vod_name.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.vod_name.toLowerCase().includes(q) ||
          (v.vod_sub ?? '').toLowerCase().includes(q) ||
          (v.vod_actor ?? '').toLowerCase().includes(q) ||
          (v.vod_blurb ?? '').toLowerCase().includes(q),
      );
    }
    if (params?.vod_class) {
      list = list.filter((v) => (v.vod_class ?? '').includes(params.vod_class!));
    }
    if (params?.vod_area) {
      list = list.filter((v) => v.vod_area === params.vod_area);
    }
    if (params?.vod_year) {
      list = list.filter((v) => v.vod_year === params.vod_year);
    }

    switch (params?.orderby) {
      case 'hits':
      case 'hits_day':
      case 'hits_week':
      case 'hits_month':
        list.sort((a, b) => (b.vod_hits ?? 0) - (a.vod_hits ?? 0));
        break;
      case 'score':
        list.sort((a, b) => Number(b.vod_score ?? 0) - Number(a.vod_score ?? 0));
        break;
      case 'up':
        list.sort((a, b) => (b.vod_up ?? 0) - (a.vod_up ?? 0));
        break;
      default:
        list.sort((a, b) => (b.vod_time ?? 0) - (a.vod_time ?? 0));
    }

    const offset = params?.offset ?? 0;
    const limit = params?.limit ?? 24;
    const rows = list
      .slice(offset, offset + limit)
      .map((v) => toVodItem(v, favMap, diggMap));
    return { offset, limit, total: list.length, rows };
  },

  async getVodDetail(vodId) {
    const found = YOUTUBE_VODS.find((v) => v.vod_id === vodId);
    if (!found) {
      throw new Error(`未找到科普合集 #${vodId}`);
    }
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    const favUlogId = favMap[vodId] || 0;
    return {
      ...found,
      vod_up: (found.vod_up ?? 0) + (diggMap[vodId] ? 1 : 0),
      is_fav: favUlogId > 0 ? 1 : 0,
      fav_ulog_id: favUlogId,
      user_has_up: diggMap[vodId] ? 1 : 0,
    };
  },

  async getShortFeed(params) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    const hasExplicitTypeIds = params && 'type_ids' in params;
    const typeIds = params?.type_ids
      ? params.type_ids.split(',').map(Number).filter(Boolean)
      : hasExplicitTypeIds
        ? []
        : [5];

    let list =
      typeIds.length > 0
        ? YOUTUBE_VODS.filter(
            (v) => typeIds.includes(v.type_id) || typeIds.includes(v.type_id_1 ?? -1),
          )
        : [...YOUTUBE_VODS];

    if (params?.orderby === 'hits') {
      list.sort((a, b) => (b.vod_hits ?? 0) - (a.vod_hits ?? 0));
    } else if (params?.orderby === 'score') {
      list.sort((a, b) => Number(b.vod_score ?? 0) - Number(a.vod_score ?? 0));
    }

    const offset = params?.offset ?? 0;
    const limit = params?.limit ?? 10;
    const rows: ShortFeedItem[] = list.slice(offset, offset + limit).map((v) => {
      const firstSource = v.vod_play_list[0];
      const firstEp = firstSource?.urls[0];
      return {
        vod_id: v.vod_id,
        vod_name: v.vod_name,
        vod_sub: v.vod_sub,
        vod_pic: v.vod_pic,
        vod_pic_slide: v.vod_pic_slide,
        vod_blurb: v.vod_blurb,
        vod_remarks: v.vod_remarks,
        vod_score: v.vod_score,
        vod_year: v.vod_year,
        vod_area: v.vod_area,
        vod_class: v.vod_class,
        vod_up: (v.vod_up ?? 0) + (diggMap[v.vod_id] ? 1 : 0),
        type_id: v.type_id,
        total_episodes: firstSource?.urls.length ?? 0,
        locked: 0,
        first_episode: firstEp
          ? {
              sid: 1,
              nid: 1,
              name: firstEp.name,
              from: firstSource.from,
              url: firstEp.url,
            }
          : null,
        is_fav: favMap[v.vod_id] ? 1 : 0,
        user_has_up: diggMap[v.vod_id] ? 1 : 0,
      };
    });

    return { offset, limit, total: list.length, rows };
  },

  async getSuggest(wd, limit = 10) {
    const q = wd.trim().toLowerCase();
    if (!q) return [];
    return YOUTUBE_VODS.filter(
      (v) =>
        v.vod_name.toLowerCase().includes(q) ||
        (v.vod_sub ?? '').toLowerCase().includes(q) ||
        (v.vod_actor ?? '').toLowerCase().includes(q),
    )
      .slice(0, limit)
      .map((v) => ({
        vod_id: v.vod_id,
        id: v.vod_id,
        name: v.vod_name,
        pic: v.vod_pic,
        sub: v.vod_sub,
      }));
  },

  async getFilterOptions(typeId) {
    const nav = YOUTUBE_NAV_TYPES.find((t) => t.type_id === typeId);
    const split = (s?: string) => (s ? s.split(',').filter(Boolean) : []);
    return {
      classes: nav?.type_extend?.class
        ? split(nav.type_extend.class)
        : ['黑洞', '免疫系统', '外星文明', '量子物理', '宇宙脑洞'],
      areas: nav?.type_extend?.area ? split(nav.type_extend.area) : ['德国/国际'],
      years: nav?.type_extend?.year
        ? split(nav.type_extend.year)
        : ['2026', '2025', '2024', '2023'],
    };
  },

  async diggVod(vodId) {
    const diggMap = readJson<Record<number, number>>(STORAGE_DIGGS, {});
    diggMap[vodId] = 1;
    writeJson(STORAGE_DIGGS, diggMap);
    const vod = YOUTUBE_VODS.find((v) => v.vod_id === vodId);
    return {
      up: (vod?.vod_up ?? 0) + 1,
      down: vod?.vod_down ?? 0,
    };
  },

  getProxyM3u8Url(vodId, sid, nid) {
    const vod = YOUTUBE_VODS.find((v) => v.vod_id === vodId);
    const ep = vod?.vod_play_list[sid - 1]?.urls[nid - 1];
    return ep?.url ?? '';
  },

  async getMe() {
    return readJson<UserInfo>(STORAGE_USER, GUEST_USER);
  },

  async login(userName) {
    const user: UserInfo = {
      is_login: 1,
      user_id: 20001,
      user_name: userName,
      nick_name: userName,
      group_id: 2,
      group_name: '科普探索者',
      points: 120,
      user_portrait: '',
      vip_expire_time: 0,
    };
    writeJson(STORAGE_USER, user);
    return user;
  },

  async register(userName) {
    return { code: 1, msg: `账号 ${userName} 注册成功（YouTube 科普演示模式）` };
  },

  async logout() {
    localStorage.removeItem(STORAGE_USER);
  },

  async getFavorites() {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const rows: UlogFavoriteItem[] = Object.entries(favMap)
      .map(([ridStr, ulogId]) => {
        const rid = Number(ridStr);
        const vod = YOUTUBE_VODS.find((v) => v.vod_id === rid);
        return {
          ulog_id: ulogId,
          ulog_rid: rid,
          ulog_mid: 1,
          ulog_type: 2,
          ulog_time: Math.floor(Date.now() / 1000),
          data: vod,
        };
      })
      .filter((item) => Boolean(item.data));
    return { total: rows.length, rows };
  },

  async addFavorite(vodId) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    const ulogId = favMap[vodId] || Date.now();
    favMap[vodId] = ulogId;
    writeJson(STORAGE_FAVS, favMap);
    return { ulog_id: ulogId };
  },

  async removeFavorite(ulogIdOrVodId) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    for (const [rid, ulogId] of Object.entries(favMap)) {
      if (Number(rid) === ulogIdOrVodId || ulogId === ulogIdOrVodId) {
        delete favMap[Number(rid)];
      }
    }
    writeJson(STORAGE_FAVS, favMap);
  },

  async getFavoritesStatus(vodIds) {
    const favMap = readJson<Record<number, number>>(STORAGE_FAVS, {});
    return vodIds.map((rid) => ({
      rid,
      is_fav: favMap[rid] ? 1 : 0,
      ulog_id: favMap[rid] ?? 0,
    }));
  },

  async saveProgress(progress) {
    const all = readJson<Record<number, WatchProgress>>(STORAGE_PROGRESS, {});
    const vod = YOUTUBE_VODS.find((v) => v.vod_id === progress.vod_id);
    const ep = vod?.vod_play_list[progress.sid - 1]?.urls[progress.nid - 1];
    const percent =
      progress.duration > 0
        ? Math.min(100, Math.round((progress.point / progress.duration) * 100))
        : 0;
    const saved: WatchProgress = {
      ...progress,
      vod_name: progress.vod_name ?? vod?.vod_name,
      vod_pic: progress.vod_pic ?? vod?.vod_pic,
      vod_remarks: progress.vod_remarks ?? vod?.vod_remarks,
      episode_name: progress.episode_name ?? ep?.name ?? `第${progress.nid}集`,
      type_id: progress.type_id ?? vod?.type_id,
      percent,
      finished: percent >= 95,
      time: Math.floor(Date.now() / 1000),
    };
    all[progress.vod_id] = saved;
    writeJson(STORAGE_PROGRESS, all);
    return saved;
  },

  async getProgress(vodId) {
    const all = readJson<Record<number, WatchProgress>>(STORAGE_PROGRESS, {});
    return all[vodId] ?? null;
  },

  async getContinueList(_page = 1, limit = 12, hideFinished = false) {
    const all = readJson<Record<number, WatchProgress>>(STORAGE_PROGRESS, {});
    return Object.values(all)
      .filter((item) => (!hideFinished ? true : !item.finished))
      .sort((a, b) => (b.time ?? 0) - (a.time ?? 0))
      .slice(0, limit);
  },

  async deleteProgress(vodId) {
    const all = readJson<Record<number, WatchProgress>>(STORAGE_PROGRESS, {});
    delete all[vodId];
    writeJson(STORAGE_PROGRESS, all);
  },

  async mergeProgress(list) {
    let success = 0;
    for (const item of list) {
      await this.saveProgress(item);
      success += 1;
    }
    return { total: list.length, success };
  },

  async getWebAppConfig() {
    return null;
  },
};
