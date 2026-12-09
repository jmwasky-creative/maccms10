export interface ApiResponse<T> {
  code: number;
  msg: string;
  info: T;
}

export interface PaginatedRows<T> {
  offset?: number;
  limit?: number;
  total: number;
  rows: T[];
}

export interface VodEpisode {
  name: string;
  url: string;
}

export interface VodPlaySource {
  from: string;
  player_info?: {
    show?: string;
    from?: string;
  };
  urls: VodEpisode[];
}

export interface VodItem {
  vod_id: number;
  vod_name: string;
  vod_sub?: string;
  vod_en?: string;
  vod_pic: string;
  vod_pic_thumb?: string;
  vod_pic_slide?: string;
  vod_actor?: string;
  vod_director?: string;
  vod_blurb?: string;
  vod_content?: string;
  vod_remarks?: string;
  vod_duration?: string;
  vod_score?: string | number;
  vod_score_num?: number;
  vod_area?: string;
  vod_year?: string;
  vod_class?: string;
  vod_lang?: string;
  vod_version?: string;
  vod_state?: string;
  vod_hits?: number;
  vod_up?: number;
  vod_down?: number;
  vod_time?: number;
  vod_isend?: number;
  vod_points_play?: number;
  type_id: number;
  type_id_1?: number;
  type_is_vip_exclusive?: number;
  is_fav?: number;
  fav_ulog_id?: number;
  user_has_up?: number;
  vod_link?: string;
  vod_play_link?: string;
}

export interface VodDetail extends VodItem {
  vod_play_from?: string;
  vod_play_list: VodPlaySource[];
  vod_down_list?: VodPlaySource[];
  vod_pwd_play?: string;
}

export interface ShortFeedEpisode {
  sid: number;
  nid: number;
  name: string;
  from: string;
  url: string;
}

export interface ShortFeedItem {
  vod_id: number;
  vod_name: string;
  vod_sub?: string;
  vod_pic: string;
  vod_pic_slide?: string;
  vod_blurb?: string;
  vod_remarks?: string;
  vod_score?: string | number;
  vod_year?: string;
  vod_area?: string;
  vod_class?: string;
  vod_up: number;
  type_id: number;
  total_episodes: number;
  locked: 0 | 1;
  first_episode: ShortFeedEpisode | null;
  is_fav?: number;
  user_has_up?: number;
}

export interface NavType {
  type_id: number;
  type_name: string;
  type_en?: string;
  type_pid: number;
  type_mid?: number;
  type_sort?: number;
  type_link?: string;
  type_extend?: {
    class?: string;
    area?: string;
    year?: string;
    lang?: string;
    [key: string]: string | undefined;
  };
  children?: NavType[];
}

export interface UserInfo {
  is_login: 0 | 1;
  user_id: number;
  user_name: string;
  nick_name: string;
  group_id: number;
  group_name: string;
  points: number;
  user_portrait: string;
  vip_expire_time: number;
}

export interface WatchProgress {
  vod_id: number;
  sid: number;
  nid: number;
  point: number;
  duration: number;
  time?: number;
  vod_name?: string;
  vod_pic?: string;
  vod_remarks?: string;
  episode_name?: string;
  percent?: number;
  finished?: boolean;
  type_id?: number;
}

export interface UlogFavoriteItem {
  ulog_id: number;
  ulog_rid: number;
  ulog_mid: number;
  ulog_type: number;
  ulog_time: number;
  data?: VodItem;
}

export interface VodListParams {
  type_id?: number;
  offset?: number;
  limit?: number;
  vod_name?: string;
  vod_class?: string;
  vod_area?: string;
  vod_year?: string;
  orderby?: 'time' | 'pubdate' | 'hits' | 'hits_day' | 'hits_week' | 'hits_month' | 'score' | 'up';
}

export interface ShortFeedParams {
  type_ids?: string;
  offset?: number;
  limit?: number;
  orderby?: 'time' | 'hits' | 'score' | 'rand';
  seed?: string;
}

export interface SuggestItem {
  vod_id?: number;
  id?: number;
  name: string;
  pic?: string;
  sub?: string;
}

export interface DiggResult {
  up: number;
  down: number;
}

export interface WebAppRemoteConfig {
  default_skin?: string;
  allow_user_skin?: boolean;
  apple_layout?: unknown;
}

export interface CmsClient {
  getNavTypes: (params?: { mid?: number; parent?: number }) => Promise<NavType[]>;
  getBanner: (params?: { num?: number; level?: string }) => Promise<VodItem[]>;
  getHotVod: (params?: { num?: number; type_id?: number; by?: string }) => Promise<VodItem[]>;
  getRecommendList: (params?: { limit?: number }) => Promise<VodItem[]>;
  getVodList: (params?: VodListParams) => Promise<PaginatedRows<VodItem>>;
  getVodDetail: (vodId: number) => Promise<VodDetail>;
  getShortFeed: (params?: ShortFeedParams) => Promise<PaginatedRows<ShortFeedItem>>;
  getSuggest: (wd: string, limit?: number) => Promise<SuggestItem[]>;
  getFilterOptions: (typeId?: number) => Promise<{
    classes: string[];
    areas: string[];
    years: string[];
  }>;
  diggVod: (vodId: number, type?: 'up' | 'down') => Promise<DiggResult>;
  getProxyM3u8Url: (vodId: number, sid: number, nid: number) => string;

  // Auth & User
  getMe: () => Promise<UserInfo>;
  login: (userName: string, userPwd: string) => Promise<UserInfo>;
  register: (
    userName: string,
    userPwd: string,
    userPwd2: string,
  ) => Promise<{ code: number; msg: string }>;
  logout: () => Promise<void>;

  // Favorites (ulog type=2)
  getFavorites: (page?: number, limit?: number) => Promise<PaginatedRows<UlogFavoriteItem>>;
  addFavorite: (vodId: number) => Promise<{ ulog_id: number }>;
  removeFavorite: (ulogIdOrVodId: number) => Promise<void>;
  getFavoritesStatus: (
    vodIds: number[],
  ) => Promise<Array<{ rid: number; is_fav: number; ulog_id: number }>>;

  // Watch Progress (ulog/progress)
  saveProgress: (progress: Omit<WatchProgress, 'time'>) => Promise<WatchProgress>;
  getProgress: (vodId: number, nid?: number) => Promise<WatchProgress | null>;
  getContinueList: (
    page?: number,
    limit?: number,
    hideFinished?: boolean,
  ) => Promise<WatchProgress[]>;
  deleteProgress: (vodId: number, nid?: number) => Promise<void>;
  mergeProgress: (list: Array<Omit<WatchProgress, 'time'>>) => Promise<{
    total: number;
    success: number;
  }>;

  // WebApp global config (skin & Apple layout from MacCMS10 admin)
  getWebAppConfig: () => Promise<WebAppRemoteConfig | null>;
}
