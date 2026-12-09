-- MacCMS10 科普视频合集后端入库脚本（6 套中英文可站外嵌入合集，共 35 集）
-- 适用数据库：MySQL（匹配 application/database.php 配置）
-- 使用前请先确认你后台的科普分类 type_id：
--   @SCIENCE_TYPE_ID : 科普/纪录片/公开课所属分类的 type_id

SET @SCIENCE_TYPE_ID = 1;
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
  '宇宙自然生命简史', '科学声音 · 宇宙大爆炸与生命演化', 'kexueshengyin-cosmos-history', 1, 'Y', '宇宙,天文,生命演化',
  'https://i.ytimg.com/vi/dTBqWk5QIuI/hqdefault.jpg', 'https://i.ytimg.com/vi/9O2rlZpsKEY/hqdefault.jpg',
  '科学声音,汪诘', '科学声音团队',
  '从大爆炸理论、人择原理、冥王星的发现到突破摄星与超新星观测，全中文带你梳理宇宙与自然生命简史。',
  '6集精选 · YouTube', '15分钟',
  '中国大陆', '国语', '2025', 1, 9,
  132000, 6420, 9.6, 5200,
  @NOW_TS, @NOW_TS,
  '科学声音团队出品的硬核中文天文科普系列，以严谨的科学史脉络拆解宇宙诞生、太阳系探索与恒星演化。',
  'youtube', '', '',
  '第1集 宇宙是怎么诞生的：大爆炸理论$https://www.youtube.com/watch?v=dTBqWk5QIuI#第2集 人择原理：宇宙为何如此完美$https://www.youtube.com/watch?v=6exY-p1cyGw#第3集 冥王星的发现与太阳系面纱$https://www.youtube.com/watch?v=9O2rlZpsKEY#第4集 霍金与突破摄星探测三体计划$https://www.youtube.com/watch?v=OfZ_YN4_Elw#第5集 用肉眼找超新星的神人$https://www.youtube.com/watch?v=k6jdd1Al6xA#第6集 海山二超新星会影响地球吗$https://www.youtube.com/watch?v=wfm4z5WIoGg',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '太阳系新知', '科学声音 · 火星与深空探测前沿', 'kexueshengyin-solar-system', 1, 'T', '太阳系,火星,深空探测',
  'https://i.ytimg.com/vi/YkVIwmHpeYw/hqdefault.jpg', 'https://i.ytimg.com/vi/b2O_FqIaHck/hqdefault.jpg',
  '科学声音', '科学声音团队',
  '聚焦火星陨石、火星找水与甲烷之谜、木卫二冰下海洋以及卡西尼号土星远征等前沿行星科学发现。',
  '6集精选 · YouTube', '12分钟',
  '中国大陆', '国语', '2025', 1, 9,
  118400, 5810, 9.5, 4300,
  @NOW_TS - 100, @NOW_TS - 100,
  '结合 NASA 最新探测器数据与原声记录，讲述人类探索火星、木卫二欧罗巴与土星系统的幕后故事。',
  'youtube', '', '',
  '第1集 天外来客：神秘的火星陨石$https://www.youtube.com/watch?v=YkVIwmHpeYw#第2集 寻找水源：去火星上找水$https://www.youtube.com/watch?v=wyRNg7cXvmA#第3集 洞察生命：火星甲烷之谜$https://www.youtube.com/watch?v=goanfZh7EdA#第4集 深挖证据：火星探索进行时$https://www.youtube.com/watch?v=s2-Bz_SPxEk#第5集 欧罗巴深渊：木卫二孕育生命？$https://www.youtube.com/watch?v=b2O_FqIaHck#第6集 卡西尼号的远征$https://www.youtube.com/watch?v=WPzZlFv71c0',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '航天与工程硬核物理', '科学火箭叔 · 航空发动机与尖端装备拆解', 'rocket-uncle-engineering', 1, 'H', '航空航天,工程物理,机械',
  'https://i.ytimg.com/vi/A5f6haWozcA/hqdefault.jpg', 'https://i.ytimg.com/vi/j5hKN2UEQQI/hqdefault.jpg',
  '科学火箭叔', '科学火箭叔',
  '用硬核机械与物理原理拆解客机发动机榫卯叶片、新型爆震燃气轮机与激光武器等前沿工程奥秘。',
  '5集精选 · YouTube', '14分钟',
  '中国大陆', '国语', '2026', 1, 0,
  146800, 7350, 9.4, 4900,
  @NOW_TS - 200, @NOW_TS - 200,
  '全中文原声工程科普合集，从材料力学、热力学循环到现代精密制造，带你看懂大国重器背后的反常识物理。',
  'youtube', '', '',
  '01 客机引擎叶片为何能徒手晃动：航空榫卯设计$https://www.youtube.com/watch?v=A5f6haWozcA#02 战列舰巨炮300发报废为何不换炮管$https://www.youtube.com/watch?v=fOBLG3BoFZ0#03 迫击炮百年盲打瞄准神技$https://www.youtube.com/watch?v=SJyUNKbrkcg#04 砍掉压缩机的燃气轮机效率暴涨30%$https://www.youtube.com/watch?v=j5hKN2UEQQI#05 10英镑一发的激光武器与未来海战$https://www.youtube.com/watch?v=x1vh1dvg9yY',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '深度学习与大语言模型', 'Neural Networks & Transformers · 3Blue1Brown', '3b1b-neural-networks', 1, 'S', '人工智能,深度学习,数学',
  'https://i.ytimg.com/vi/aircAruvnKk/hqdefault.jpg', 'https://i.ytimg.com/vi/wjZofJX0v4M/hqdefault.jpg',
  'Grant Sanderson', '3Blue1Brown',
  '公认全网最直观的 AI 科普神作：从神经元、梯度下降、反向传播一路可视化讲透大语言模型与 Transformer 架构。',
  '6集精选 · YouTube', '20分钟',
  '美国', '英语/中字', '2025', 1, 0,
  215000, 12800, 9.9, 15600,
  @NOW_TS - 300, @NOW_TS - 300,
  '3Blue1Brown 经典深度学习可视化系列，用直观几何动画解释神经网络训练、微积分链式法则以及 ChatGPT 背后的 Transformer 原理。',
  'youtube', '', '',
  '第1集 什么是神经网络$https://www.youtube.com/watch?v=aircAruvnKk#第2集 梯度下降：神经网络如何学习$https://www.youtube.com/watch?v=IHZwWFHWa-w#第3集 直观理解反向传播$https://www.youtube.com/watch?v=Ilg3gGewQ5U#第4集 反向传播的微积分原理$https://www.youtube.com/watch?v=tIeHLnjs5U8#第5集 大语言模型简明解析$https://www.youtube.com/watch?v=LPZh9BOjkQs#第6集 Transformer：大语言模型背后的核心架构$https://www.youtube.com/watch?v=wjZofJX0v4M',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  '线性代数的本质', 'Essence of Linear Algebra · 3Blue1Brown', '3b1b-linear-algebra', 1, 'X', '数学,线性代数,可视化',
  'https://i.ytimg.com/vi/fNk_zzaMoSs/hqdefault.jpg', 'https://i.ytimg.com/vi/kYB8IZa5AuE/hqdefault.jpg',
  'Grant Sanderson', '3Blue1Brown',
  '抛开枯燥的矩阵算式，用几何空间变换彻底看懂向量、线性组合、矩阵乘法、三维变换与行列式的真正含义。',
  '6集精选 · YouTube', '12分钟',
  '美国', '英语/中字', '2024', 1, 0,
  198000, 11400, 9.9, 14200,
  @NOW_TS - 400, @NOW_TS - 400,
  '无数理工科学生必看的数学启蒙神作，通过动态空间几何直观建立线性代数直觉。',
  'youtube', '', '',
  '第1集 向量究竟是什么$https://www.youtube.com/watch?v=fNk_zzaMoSs#第2集 线性组合、张成的空间与基$https://www.youtube.com/watch?v=k7RM-ot2NWY#第3集 矩阵与线性变换$https://www.youtube.com/watch?v=kYB8IZa5AuE#第4集 矩阵乘法与线性变换复合$https://www.youtube.com/watch?v=XkY2DOUCWMU#第5集 三维空间中的线性变换$https://www.youtube.com/watch?v=rHLEWRxRGiM#第6集 行列式$https://www.youtube.com/watch?v=Ip3X9LOh2dk',
  '', '', ''
),
(
  @SCIENCE_TYPE_ID, 0, 0,
  'Crash Course 天文学入门', 'Crash Course Astronomy · Phil Plait', 'crashcourse-astronomy', 1, 'C', '天文,宇宙,观测',
  'https://i.ytimg.com/vi/0rHUDWjR5gg/hqdefault.jpg', 'https://i.ytimg.com/vi/mYhy7eaazIk/hqdefault.jpg',
  'Phil Plait', 'CrashCourse',
  '天文学家 Phil Plait 主讲的零门槛天文公开课：从肉眼观星、天球周期、月相日月食讲到现代天文望远镜。',
  '6集精选 · YouTube', '11分钟',
  '美国', '英语/中字', '2024', 1, 0,
  124500, 5690, 9.4, 6800,
  @NOW_TS - 500, @NOW_TS - 500,
  '节奏明快、信息密度极高的英文科普经典公开课，适合作为系统认识宇宙与天文观测的第一课。',
  'youtube', '', '',
  '第1集 天文学导论$https://www.youtube.com/watch?v=0rHUDWjR5gg#第2集 肉眼观星$https://www.youtube.com/watch?v=L-Wtlev6suc#第3集 天空的周期运转$https://www.youtube.com/watch?v=01QWC-rZcfE#第4集 月相变化$https://www.youtube.com/watch?v=AQ5vty8f9Xc#第5集 日食与月食$https://www.youtube.com/watch?v=PRgua7xceDA#第6集 望远镜原理$https://www.youtube.com/watch?v=mYhy7eaazIk',
  '', '', ''
);
