import type { NavType, VodDetail } from '@/types/cms';

function svgPoster(title: string, subtitle: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="400" height="600" fill="url(#g)" />
    <circle cx="320" cy="110" r="140" fill="rgba(255,255,255,0.06)" />
    <circle cx="70" cy="490" r="170" fill="rgba(99,102,241,0.16)" />
    <rect x="28" y="420" width="344" height="140" rx="16" fill="rgba(17,24,39,0.72)" />
    <text x="48" y="476" fill="#F9FAFB" font-family="sans-serif" font-size="28" font-weight="700">${title}</text>
    <text x="48" y="518" fill="#A5B4FC" font-family="sans-serif" font-size="18">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function svgSlide(title: string, subtitle: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="sg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="55%" stop-color="${c2}" />
        <stop offset="100%" stop-color="#111827" />
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#sg)" />
    <circle cx="980" cy="210" r="280" fill="rgba(99,102,241,0.22)" />
    <circle cx="840" cy="520" r="220" fill="rgba(255,255,255,0.05)" />
    <text x="860" y="340" fill="rgba(255,255,255,0.14)" font-family="sans-serif" font-size="72" font-weight="800">${title}</text>
    <text x="860" y="395" fill="rgba(165,180,252,0.35)" font-family="sans-serif" font-size="28">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Public CORS-friendly HLS & MP4 test streams
export const TEST_STREAMS = {
  hlsMux: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  hlsBipBop: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
  mp4Blazes: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  mp4Escapes: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  mp4Fun: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  mp4Joy: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyboxes.mp4',
  mp4Meltdowns: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  mp4Bunny: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
};

const SHORT_STREAM_ROTATION = [
  TEST_STREAMS.hlsMux,
  TEST_STREAMS.hlsBipBop,
  TEST_STREAMS.hlsMux,
  TEST_STREAMS.hlsBipBop,
  TEST_STREAMS.mp4Blazes,
  TEST_STREAMS.mp4Escapes,
];

function buildShortEpisodes(
  total: number,
  seedOffset: number,
  namedTitles: string[] = [],
) {
  return Array.from({ length: total }, (_, idx) => ({
    name: namedTitles[idx] || `第${idx + 1}集`,
    url: SHORT_STREAM_ROTATION[(idx + seedOffset) % SHORT_STREAM_ROTATION.length],
  }));
}

export const MOCK_NAV_TYPES: NavType[] = [
  {
    type_id: 1,
    type_name: '电影',
    type_en: 'movie',
    type_pid: 0,
    type_mid: 1,
    type_sort: 1,
    type_extend: {
      class: '科幻,动作,悬疑,剧情,喜剧,冒险',
      area: '中国大陆,美国,日本,韩国,英国',
      year: '2026,2025,2024,2023,2022',
    },
    children: [
      { type_id: 11, type_name: '科幻片', type_pid: 1 },
      { type_id: 12, type_name: '动作片', type_pid: 1 },
      { type_id: 13, type_name: '悬疑片', type_pid: 1 },
    ],
  },
  {
    type_id: 2,
    type_name: '电视剧',
    type_en: 'series',
    type_pid: 0,
    type_mid: 1,
    type_sort: 2,
    type_extend: {
      class: '都市,悬疑,古装,科幻,历史',
      area: '中国大陆,美国,韩国,日本,英国',
      year: '2026,2025,2024,2023',
    },
    children: [
      { type_id: 21, type_name: '国产剧', type_pid: 2 },
      { type_id: 22, type_name: '美剧', type_pid: 2 },
      { type_id: 23, type_name: '韩剧', type_pid: 2 },
    ],
  },
  {
    type_id: 4,
    type_name: '动漫',
    type_en: 'anime',
    type_pid: 0,
    type_mid: 1,
    type_sort: 3,
    type_extend: {
      class: '热血,奇幻,科幻,治愈,冒险',
      area: '日本,中国大陆',
      year: '2026,2025,2024,2023',
    },
    children: [],
  },
  {
    type_id: 5,
    type_name: '短剧',
    type_en: 'short-drama',
    type_pid: 0,
    type_mid: 1,
    type_sort: 4,
    type_extend: {
      class: '甜宠,逆袭,悬疑,古风,都市',
      area: '中国大陆',
      year: '2026,2025',
    },
    children: [],
  },
];

export const MOCK_VODS: VodDetail[] = [
  {
    vod_id: 101,
    vod_name: '星际迷航：深空黎明',
    vod_sub: 'Starbound: Deep Dawn',
    vod_pic: svgPoster('星际迷航', '深空黎明 · 4K HDR', '#1e1b4b', '#312e81'),
    vod_pic_slide: svgSlide('STARBOUND', 'DEEP DAWN · 2026', '#1e1b4b', '#4338ca'),
    vod_actor: '陈远,林夏,周屿,艾琳',
    vod_director: '陆川',
    vod_blurb: '太阳风暴摧毁近地轨道后，一支深空先遣队穿越虫洞寻找人类第二家园。',
    vod_content:
      '太阳风暴摧毁近地轨道后，一支深空先遣队穿越虫洞寻找人类第二家园。在未知星域中，他们不仅要面对极端引力潮汐，还要解开上一代探测船留下的神秘信号。',
    vod_remarks: 'HD 4K',
    vod_duration: '138分钟',
    vod_score: '9.1',
    vod_score_num: 1280,
    vod_area: '中国大陆',
    vod_year: '2026',
    vod_class: '科幻,冒险',
    vod_lang: '国语',
    vod_hits: 98420,
    vod_up: 4320,
    vod_down: 42,
    vod_time: 1765000000,
    vod_isend: 1,
    type_id: 11,
    type_id_1: 1,
    vod_play_list: [
      {
        from: 'hls_main',
        player_info: { show: '极速HLS线路', from: 'hls_main' },
        urls: [{ name: '正片 4K', url: TEST_STREAMS.hlsMux }],
      },
      {
        from: 'mp4_bak',
        player_info: { show: 'MP4备用线路', from: 'mp4_bak' },
        urls: [{ name: '正片 HD', url: TEST_STREAMS.mp4Bunny }],
      },
    ],
  },
  {
    vod_id: 102,
    vod_name: '暗夜回响',
    vod_sub: 'Echoes in the Dark',
    vod_pic: svgPoster('暗夜回响', '悬疑犯罪 · 豆瓣 8.7', '#0f172a', '#334155'),
    vod_pic_slide: svgSlide('ECHOES', 'IN THE DARK', '#0f172a', '#1e293b'),
    vod_actor: '张译,秦昊,宋佳',
    vod_director: '曹保平',
    vod_blurb: '一盘尘封二十年的录音带，将三位旧友重新卷入雨夜迷案。',
    vod_content:
      '一盘尘封二十年的录音带，将三位旧友重新卷入雨夜迷案。随着调查深入，每个人的不在场证明都出现了无法解释的裂痕。',
    vod_remarks: 'HD',
    vod_duration: '124分钟',
    vod_score: '8.7',
    vod_score_num: 860,
    vod_area: '中国大陆',
    vod_year: '2025',
    vod_class: '悬疑,剧情',
    vod_lang: '国语',
    vod_hits: 76210,
    vod_up: 2890,
    vod_down: 19,
    vod_time: 1764900000,
    vod_isend: 1,
    type_id: 13,
    type_id_1: 1,
    vod_play_list: [
      {
        from: 'hls_main',
        player_info: { show: '极速HLS线路', from: 'hls_main' },
        urls: [{ name: '正片', url: TEST_STREAMS.hlsBipBop }],
      },
    ],
  },
  {
    vod_id: 103,
    vod_name: '极速代号：零',
    vod_sub: 'Protocol Zero',
    vod_pic: svgPoster('极速代号', '动作特工 · 2025', '#3b0764', '#1e1b4b'),
    vod_pic_slide: '', // intentionally empty to verify blurred poster fallback in HeroBanner
    vod_actor: '基努·里维斯,真田广之',
    vod_director: '查德·斯塔赫斯基',
    vod_blurb: '退役特工在东京街头遭遇全城通缉，必须在黎明前洗清罪名。',
    vod_content:
      '退役特工在东京街头遭遇全城通缉，必须在黎明前洗清罪名并救出唯一掌握密钥的证人。',
    vod_remarks: '超清',
    vod_duration: '118分钟',
    vod_score: '8.5',
    vod_score_num: 640,
    vod_area: '美国',
    vod_year: '2025',
    vod_class: '动作,悬疑',
    vod_lang: '英语',
    vod_hits: 65100,
    vod_up: 1950,
    vod_down: 30,
    vod_time: 1764800000,
    vod_isend: 1,
    type_id: 12,
    type_id_1: 1,
    vod_play_list: [
      {
        from: 'mp4_main',
        player_info: { show: '直连MP4', from: 'mp4_main' },
        urls: [{ name: '正片', url: TEST_STREAMS.mp4Blazes }],
      },
    ],
  },
  {
    vod_id: 201,
    vod_name: '长安十二时辰·新篇',
    vod_sub: 'Twelve Hours of ChangAn',
    vod_pic: svgPoster('长安新篇', '更新至12集 · 古装悬疑', '#451a03', '#1f2937'),
    vod_pic_slide: svgSlide('CHANG AN', 'TWELVE HOURS', '#451a03', '#78350f'),
    vod_actor: '雷佳音,易烊千玺,周一围',
    vod_director: '曹盾',
    vod_blurb: '上元灯会前夕，靖安司再度接到密报，十二时辰内需破解盛唐危机。',
    vod_content:
      '上元灯会前夕，靖安司再度接到密报，十二时辰内需破解盛唐危机。层层反转之中，长安城灯火依旧璀璨。',
    vod_remarks: '更新至12集',
    vod_duration: '45分钟/集',
    vod_score: '9.0',
    vod_score_num: 2150,
    vod_area: '中国大陆',
    vod_year: '2026',
    vod_class: '古装,悬疑',
    vod_lang: '国语',
    vod_hits: 142000,
    vod_up: 6100,
    vod_down: 55,
    vod_time: 1764950000,
    vod_isend: 0,
    type_id: 21,
    type_id_1: 2,
    vod_play_list: [
      {
        from: 'hls_main',
        player_info: { show: '极速HLS', from: 'hls_main' },
        urls: [
          { name: '第1集', url: TEST_STREAMS.hlsMux },
          { name: '第2集', url: TEST_STREAMS.hlsBipBop },
          { name: '第3集', url: TEST_STREAMS.mp4Blazes },
          { name: '第4集', url: TEST_STREAMS.mp4Escapes },
          { name: '第5集', url: TEST_STREAMS.mp4Fun },
          { name: '第6集', url: TEST_STREAMS.mp4Meltdowns },
        ],
      },
    ],
  },
  {
    vod_id: 202,
    vod_name: '硅谷风云录',
    vod_sub: 'Founders Protocol',
    vod_pic: svgPoster('硅谷风云录', '全8集 · 都市商战', '#064e3b', '#111827'),
    vod_pic_slide: svgSlide('FOUNDERS', 'SILICON VALLEY', '#064e3b', '#0f766e'),
    vod_actor: '杰西·艾森伯格,安德鲁·加菲尔德',
    vod_director: '大卫·芬奇',
    vod_blurb: '从车库实验室到万亿算力帝国，几位极客面临理念与资本的终极抉择。',
    vod_content:
      '从车库实验室到万亿算力帝国，几位极客面临理念与资本的终极抉择。',
    vod_remarks: '全8集',
    vod_duration: '50分钟/集',
    vod_score: '8.8',
    vod_score_num: 940,
    vod_area: '美国',
    vod_year: '2025',
    vod_class: '都市,剧情',
    vod_lang: '英语',
    vod_hits: 81300,
    vod_up: 3200,
    vod_down: 22,
    vod_time: 1764700000,
    vod_isend: 1,
    type_id: 22,
    type_id_1: 2,
    vod_play_list: [
      {
        from: 'mp4_main',
        player_info: { show: '高清直连', from: 'mp4_main' },
        urls: [
          { name: '第1集', url: TEST_STREAMS.mp4Escapes },
          { name: '第2集', url: TEST_STREAMS.mp4Fun },
          { name: '第3集', url: TEST_STREAMS.mp4Meltdowns },
        ],
      },
    ],
  },
  {
    vod_id: 401,
    vod_name: '苍穹机甲：零号机',
    vod_sub: 'Aether Frame 00',
    vod_pic: svgPoster('苍穹机甲', '连载至24集 · 热血科幻', '#172554', '#4c1d95'),
    vod_pic_slide: svgSlide('AETHER FRAME', 'MECHA ANIME', '#172554', '#5b21b6'),
    vod_actor: '花江夏树,石川由依',
    vod_director: '荒木哲郎',
    vod_blurb: '近未来轨道电梯崩塌，少年驾驶尘封百年的零号机甲迎战天外舰队。',
    vod_content:
      '近未来轨道电梯崩塌，少年驾驶尘封百年的零号机甲迎战天外舰队。',
    vod_remarks: '更新至24集',
    vod_duration: '24分钟/集',
    vod_score: '9.3',
    vod_score_num: 3420,
    vod_area: '日本',
    vod_year: '2026',
    vod_class: '热血,科幻,冒险',
    vod_lang: '日语',
    vod_hits: 156000,
    vod_up: 7420,
    vod_down: 18,
    vod_time: 1764980000,
    vod_isend: 0,
    type_id: 4,
    type_id_1: 4,
    vod_play_list: [
      {
        from: 'hls_main',
        player_info: { show: '番剧HLS', from: 'hls_main' },
        urls: [
          { name: '第1话', url: TEST_STREAMS.hlsMux },
          { name: '第2话', url: TEST_STREAMS.hlsBipBop },
          { name: '第3话', url: TEST_STREAMS.mp4Bunny },
        ],
      },
    ],
  },
  {
    vod_id: 501,
    vod_name: '总裁的契约甜妻',
    vod_sub: '竖屏热播短剧 · 甜宠逆袭',
    vod_pic: svgPoster('契约甜妻', '全60集 · 甜宠短剧', '#831843', '#311042'),
    vod_pic_slide: '',
    vod_actor: '林晚晚,顾景琛',
    vod_director: '星火短剧工坊',
    vod_blurb: '被家族逼婚的实习设计师误打误撞与冷面总裁签下百日协议，假戏真做甜翻全场。',
    vod_content:
      '被家族逼婚的实习设计师误打误撞与冷面总裁签下百日协议，携手打脸反派，假戏真做甜翻全场。',
    vod_remarks: '全60集',
    vod_duration: '2分钟/集',
    vod_score: '8.9',
    vod_score_num: 5120,
    vod_area: '中国大陆',
    vod_year: '2026',
    vod_class: '甜宠,都市',
    vod_lang: '国语',
    vod_hits: 280000,
    vod_up: 18420,
    vod_down: 112,
    vod_time: 1765010000,
    vod_isend: 1,
    type_id: 5,
    type_id_1: 5,
    vod_play_list: [
      {
        from: 'short_mp4',
        player_info: { show: '短剧极速流', from: 'short_mp4' },
        urls: buildShortEpisodes(36, 0, [
          '第1集 意外相遇',
          '第2集 百日契约',
          '第3集 宴会风波',
          '第4集 真相浮现',
          '第5集 逆转打脸',
        ]),
      },
      {
        from: 'short_hls_bak',
        player_info: { show: 'HLS超清备用', from: 'short_hls_bak' },
        urls: buildShortEpisodes(36, 1, [
          '第1集 意外相遇',
          '第2集 百日契约',
          '第3集 宴会风波',
        ]),
      },
    ],
  },
  {
    vod_id: 502,
    vod_name: '重生之我在90年代当首富',
    vod_sub: '竖屏爽剧 · 逆袭商战',
    vod_pic: svgPoster('重生当首富', '全48集 · 年代逆袭', '#7c2d12', '#1f2937'),
    vod_pic_slide: '',
    vod_actor: '陈默,苏晴',
    vod_director: '新锐剧场',
    vod_blurb: '破产程序员一觉醒来回到1995年，凭借前世记忆布局互联网浪潮，逆风翻盘。',
    vod_content:
      '破产程序员一觉醒来回到1995年，凭借前世记忆布局互联网浪潮，一步步建立商业版图。',
    vod_remarks: '全48集',
    vod_duration: '2分钟/集',
    vod_score: '9.2',
    vod_score_num: 4890,
    vod_area: '中国大陆',
    vod_year: '2026',
    vod_class: '逆袭,都市',
    vod_lang: '国语',
    vod_hits: 325000,
    vod_up: 24910,
    vod_down: 85,
    vod_time: 1765020000,
    vod_isend: 1,
    type_id: 5,
    type_id_1: 5,
    vod_play_list: [
      {
        from: 'short_hls',
        player_info: { show: '短剧HLS', from: 'short_hls' },
        urls: buildShortEpisodes(18, 4, [
          '第1集 梦回1995',
          '第2集 第一桶金',
          '第3集 商海破局',
          '第4集 巅峰对决',
        ]),
      },
    ],
  },
  {
    vod_id: 503,
    vod_name: '宫墙雪：女帝养成录',
    vod_sub: '竖屏古风 · 权谋复仇',
    vod_pic: svgPoster('宫墙雪', '全52集 · 古风权谋', '#4c0519', '#1e1b4b'),
    vod_pic_slide: '',
    vod_actor: '沈清辞,萧晏',
    vod_director: '锦绣短剧',
    vod_blurb: '冷宫弃妃执棋入局，一步步掀翻后宫阴谋，登临九五之尊。',
    vod_content:
      '冷宫弃妃执棋入局，一步步掀翻后宫阴谋，登临九五之尊。',
    vod_remarks: '全52集',
    vod_duration: '3分钟/集',
    vod_score: '9.0',
    vod_score_num: 3910,
    vod_area: '中国大陆',
    vod_year: '2025',
    vod_class: '古风,悬疑',
    vod_lang: '国语',
    vod_hits: 214000,
    vod_up: 15230,
    vod_down: 64,
    vod_time: 1764960000,
    vod_isend: 1,
    type_id: 5,
    type_id_1: 5,
    vod_play_list: [
      {
        from: 'short_mp4',
        player_info: { show: '短剧极速流', from: 'short_mp4' },
        urls: buildShortEpisodes(15, 3, [
          '第1集 寒夜冷宫',
          '第2集 步步惊心',
          '第3集 金殿反击',
        ]),
      },
    ],
  },
  {
    vod_id: 504,
    vod_name: '迷雾公寓702',
    vod_sub: '竖屏微悬疑 · 高能反转',
    vod_pic: svgPoster('迷雾公寓', '全36集 · 悬疑烧脑', '#1e293b', '#09090b'),
    vod_pic_slide: '',
    vod_actor: '夏末,陆沉',
    vod_director: '黑曜石剧场',
    vod_blurb: '每晚十一点停电的702室，门缝里递进来的纸条究竟是谁写的？',
    vod_content:
      '每晚十一点停电的702室，门缝里递进来的纸条究竟是谁写的？',
    vod_remarks: '全36集',
    vod_duration: '2分钟/集',
    vod_score: '8.8',
    vod_score_num: 2740,
    vod_area: '中国大陆',
    vod_year: '2026',
    vod_class: '悬疑',
    vod_lang: '国语',
    vod_hits: 175000,
    vod_up: 11800,
    vod_down: 41,
    vod_time: 1764990000,
    vod_isend: 1,
    type_id: 5,
    type_id_1: 5,
    vod_play_list: [
      {
        from: 'short_mp4',
        player_info: { show: '短剧极速流', from: 'short_mp4' },
        urls: buildShortEpisodes(12, 5, [
          '第1集 十一点停电',
          '第2集 门缝纸条',
          '第3集 消失的邻居',
        ]),
      },
    ],
  },
];
