-- MacCMS10 科普博主合集后端入库脚本（Kurzgesagt – In a Nutshell）
-- 所有视频链接由 MacCMS10 数据库 mac_vod 管理，前端仅通过 /api.php/vod/* 读取展示。
-- 使用前请先确认你后台的分类 type_id：
--   @SCIENCE_TYPE_ID : 普通横屏科普合集所属分类（如 电影/纪录片/科普）
--   @SHORTS_TYPE_ID  : 竖屏科普 Shorts 所属分类（需与前端 VITE_SHORT_DRAMA_TYPE_IDS 一致，如 5 或 26）

SET @SCIENCE_TYPE_ID = 1;
SET @SHORTS_TYPE_ID  = 26;
SET @NOW_TS = UNIX_TIMESTAMP();

INSERT INTO `mac_vod` (
  `type_id`, `type_id_1`, `group_id`,
  `vod_name`, `vod_sub`, `vod_en`, `vod_status`, `vod_letter`, `vod_class`,
  `vod_pic`, `vod_pic_slide`,
  `vod_actor`, `vod_director`, `vod_blurb`, `vod_remarks`, `vod_duration`,
  `vod_area`, `vod_lang`, `vod_year`, `vod_isend`, `vod_level`,
  `vod_hits`, `vod_up`, `vod_score`, `vod_score_num`,
  `vod_time`, `vod_time_add`,
  `vod_content`, `vod_play_from`, `vod_play_server`, `vod_play_note`, `vod_play_url`,
  `vod_down_url`, `vod_plot_name`, `vod_plot_detail`
) VALUES
(
  @SCIENCE_TYPE_ID, 0, 0,
  '宇宙黑洞终极指南', 'Black Holes & Extreme Cosmos · Kurzgesagt', 'kurzgesagt-black-holes', 1, 'Y', '黑洞,天体物理,深空',
  'https://i.ytimg.com/vi/e-P5IFTqB98/hqdefault.jpg', 'https://i.ytimg.com/vi/0FH9cgRhQ-k/hqdefault.jpg',
  'Kurzgesagt – In a Nutshell', 'Kurzgesagt 科学动画团队',
  '从黑洞诞生、视界坠落到黑洞炸弹与奇异星，7 集高清科普动画带你一次看透宇宙最极端的天体物理现象。',
  '7集全 · YouTube', '10分钟',
  '德国/国际', '英语/中字', '2026', 1, 9,
  185400, 9420, 9.8, 12400,
  @NOW_TS, @NOW_TS,
  '本合集精选 Kurzgesagt 最具代表性的宇宙与黑洞专题：包含《黑洞解析：从诞生到毁灭》《宇宙最大黑洞尺度对比》《掉进黑洞会发生什么》《黑洞炸弹与黑洞文明》《中子星》《奇异星》以及《海王星内部异象》。',
  'youtube', '', '',
  '01 黑洞解析：从诞生到毁灭$https://www.youtube.com/watch?v=e-P5IFTqB98#02 宇宙最大黑洞尺度对比$https://www.youtube.com/watch?v=0FH9cgRhQ-k#03 如果掉进黑洞会发生什么$https://www.youtube.com/watch?v=QqsLTNkzvaY#04 黑洞炸弹与黑洞文明$https://www.youtube.com/watch?v=ulCdoCfw-bY#05 中子星：仅次于黑洞的极端天体$https://www.youtube.com/watch?v=udFxKZRyQt4#06 奇异星：宇宙最危险的物质$https://www.youtube.com/watch?v=p_8yK2kmxoo#07 海王星内部究竟发生了什么$https://www.youtube.com/watch?v=or7HNFrK3Lg',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '人体免疫战争全记录', 'The Immune System & Human Body · Kurzgesagt', 'kurzgesagt-immune-system', 1, 'R', '免疫系统,微生物,人体科学',
  'https://i.ytimg.com/vi/zQGOcOUBi6s/hqdefault.jpg', 'https://i.ytimg.com/vi/lXfEK8G8CUI/hqdefault.jpg',
  'Kurzgesagt – In a Nutshell', 'Kurzgesagt 科学动画团队',
  '把你的身体想象成一座拥有数万亿精锐军团的微观星球：深入解析免疫细胞、噬菌体、病毒与细胞修复机制。',
  '7集全 · YouTube', '11分钟',
  '德国/国际', '英语/中字', '2026', 1, 9,
  162300, 8310, 9.7, 10800,
  @NOW_TS - 100, @NOW_TS - 100,
  'Kurzgesagt 生命医学王牌系列合集，用史诗级科幻战争视角拆解人体免疫防线如何抵御细菌、病毒与突变细胞。',
  'youtube', '', '',
  '01 免疫系统解析 I：细菌入侵之战$https://www.youtube.com/watch?v=zQGOcOUBi6s#02 免疫系统究竟如何运转$https://www.youtube.com/watch?v=lXfEK8G8CUI#03 你天生能对抗几乎所有疾病$https://www.youtube.com/watch?v=LmpuerlbJu0#04 地球最致命生物：噬菌体$https://www.youtube.com/watch?v=YI3tsmFsrOg#05 冠状病毒机制与科学应对$https://www.youtube.com/watch?v=BtN-goy9VOY#06 战胜晚期癌症的真实故事$https://www.youtube.com/watch?v=5_Fayfx2NUM#07 死亡比你想象的更复杂$https://www.youtube.com/watch?v=fEjvSbI_PT4',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '费米悖论与外星文明', 'Fermi Paradox & Alien Civilizations · Kurzgesagt', 'kurzgesagt-fermi-paradox', 1, 'F', '外星文明,深空,黑洞',
  'https://i.ytimg.com/vi/sNhhvQGsMEc/hqdefault.jpg', 'https://i.ytimg.com/vi/rhFK5_Nx9xY/hqdefault.jpg',
  'Kurzgesagt – In a Nutshell', 'Kurzgesagt 科学动画团队',
  '宇宙如此辽阔，为什么我们至今没有发现外星人？从费米悖论、黑暗森林法则到卡尔达肖夫文明等级全解析。',
  '5集全 · YouTube', '10分钟',
  '德国/国际', '英语/中字', '2025', 1, 9,
  141200, 7190, 9.6, 9200,
  @NOW_TS - 200, @NOW_TS - 200,
  '围绕外星智慧生命、大过滤器、星际航行极限与人类远未来命运的 5 集硬核太空社会学合集。',
  'youtube', '', '',
  '01 费米悖论：外星人都在哪里$https://www.youtube.com/watch?v=sNhhvQGsMEc#02 黑暗森林：为什么不该寻找外星人$https://www.youtube.com/watch?v=xAUJYP8tnRE#03 卡尔达肖夫指数与文明等级$https://www.youtube.com/watch?v=rhFK5_Nx9xY#04 人类的真正疆界：宇宙边界$https://www.youtube.com/watch?v=uzkD5SeuwzM#05 最后的人类：凝视遥远未来$https://www.youtube.com/watch?v=LEENEFaVUzU',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '宇宙终点与意识之谜', 'Physics, Consciousness & Civilization · Kurzgesagt', 'kurzgesagt-physics-consciousness', 1, 'Y', '量子物理,存在主义,人类文明',
  'https://i.ytimg.com/vi/ijFm6DxNVyI/hqdefault.jpg', 'https://i.ytimg.com/vi/h6fcK_fRYaI/hqdefault.jpg',
  'Kurzgesagt – In a Nutshell', 'Kurzgesagt 科学动画团队',
  '如果真空并不稳定，宇宙会在瞬间坍缩吗？什么是“我”？从真空衰变、短篇科幻《蛋》到人类最早文明与 AI 时代思考。',
  '5集全 · YouTube', '9分钟',
  '德国/国际', '英语/中字', '2026', 1, 9,
  118900, 6150, 9.5, 7600,
  @NOW_TS - 300, @NOW_TS - 300,
  '融合量子场论、意识哲学、考古新发现与当代 AI 议题的思辨合集。',
  'youtube', '', '',
  '01 真空衰变：毁灭宇宙最高效的方式$https://www.youtube.com/watch?v=ijFm6DxNVyI#02 蛋：关于宇宙与意识的短篇故事$https://www.youtube.com/watch?v=h6fcK_fRYaI#03 “你”究竟是什么$https://www.youtube.com/watch?v=JQVmkDUkZT4#04 人类最早文明的新发现$https://www.youtube.com/watch?v=_y9JuojAIg0#05 前沿科技与 AI 伦理深思$https://www.youtube.com/watch?v=_Jm620Z6wyo',
  '', '', ''
),
(
  @SHORTS_TYPE_ID, 0, 0,
  '一分钟脑洞宇宙 Shorts', 'Space & Earth Science Shorts · Kurzgesagt', 'kurzgesagt-space-shorts', 1, 'Y', '宇宙脑洞',
  'https://i.ytimg.com/vi/35No369rmq0/hqdefault.jpg', 'https://i.ytimg.com/vi/hCkyIuXEGGk/hqdefault.jpg',
  'Kurzgesagt Shorts', 'Kurzgesagt 科学动画团队',
  '如果给太阳降温会怎样？如果地球自转快两倍？你脚下其实藏着另一个秘密世界！',
  '3集全 · Shorts', '60秒',
  '德国/国际', '英语/中字', '2026', 1, 0,
  94200, 5120, 9.4, 3420,
  @NOW_TS - 50, @NOW_TS - 50,
  'Kurzgesagt 官方竖屏 Shorts 宇宙与地球专题合集，适配手机上下滑动切换集数。',
  'youtube', '', '',
  '第1集 如果给太阳降温会怎样$https://www.youtube.com/shorts/35No369rmq0#第2集 如果地球自转快两倍$https://www.youtube.com/shorts/hCkyIuXEGGk#第3集 脚下的秘密世界$https://www.youtube.com/shorts/Lz9FwIaCNIE',
  '', '', ''
),
(
  @SHORTS_TYPE_ID, 0, 0,
  '一分钟人体奥秘 Shorts', 'Human Body & Medicine Shorts · Kurzgesagt', 'kurzgesagt-body-shorts', 1, 'Y', '人体奥秘',
  'https://i.ytimg.com/vi/_ak28Nr7JAU/hqdefault.jpg', 'https://i.ytimg.com/vi/KBfIo9sZbC4/hqdefault.jpg',
  'Kurzgesagt Shorts', 'Kurzgesagt 科学动画团队',
  '如果你有两颗心脏会发生什么？药物在大脑中如何起作用？为什么食品要营养强化？',
  '3集全 · Shorts', '60秒',
  '德国/国际', '英语/中字', '2026', 1, 0,
  88100, 4680, 9.3, 2890,
  @NOW_TS - 40, @NOW_TS - 40,
  'Kurzgesagt 官方竖屏 Shorts 人体与医学专题合集。',
  'youtube', '', '',
  '第1集 如果你拥有两颗心脏$https://www.youtube.com/shorts/_ak28Nr7JAU#第2集 氯胺酮在大脑里如何起作用$https://www.youtube.com/shorts/KBfIo9sZbC4#第3集 什么是食品营养强化$https://www.youtube.com/shorts/Y1vEGsnNYek',
  '', '', ''
),
(
  @SHORTS_TYPE_ID, 0, 0,
  '一分钟反常识科学 Shorts', 'Everyday Science Shorts · Kurzgesagt', 'kurzgesagt-everyday-shorts', 1, 'Y', '反常识科学',
  'https://i.ytimg.com/vi/NKeZ_HRk_O8/hqdefault.jpg', 'https://i.ytimg.com/vi/3X0UcSRQOY4/hqdefault.jpg',
  'Kurzgesagt Shorts', 'Kurzgesagt 科学动画团队',
  '打开冰箱门能给房间降温吗？厨房里哪样常见物品能拯救百万生命？',
  '3集全 · Shorts', '60秒',
  '德国/国际', '英语/中字', '2026', 1, 0,
  76500, 3980, 9.2, 2410,
  @NOW_TS - 60, @NOW_TS - 60,
  'Kurzgesagt 官方竖屏 Shorts 日常反常识科学合集。',
  'youtube', '', '',
  '第1集 用冰箱给房间降温可行吗$https://www.youtube.com/shorts/NKeZ_HRk_O8#第2集 厨房里拯救百万生命的发明$https://www.youtube.com/shorts/3X0UcSRQOY4#第3集 一美元能养活多少人$https://www.youtube.com/shorts/39Hc0MZtE4w',
  '', '', ''
);
