// 非博客条目（代码 / 视频 / 音乐 / 播客的外部链接）
// 博客（type: "blog"）由 src/content/posts/*.md 自动加入时间线，不在此列。
export const bandMetronome = {
  date: "2026-10-05", type: "code", pinned: true, cover: "pendulum",
  title: "MiTronome · 小米手环节拍器",
  desc: "基于 Vela JS 的小米手环 9 Pro 离线节拍器，支持 50–250 BPM、击拍测速、多种拍号及振动 / 闪烁提示。AstroBox 投稿已合并。",
  link: "https://github.com/kyn0v/MiTronome",
};

export const tibNet = {
  date: "2020-08-18", type: "code", pinned: true, cover: "tracking", title: "TIB-Net · 微型无人机检测网络",
  desc: "论文配套代码，迭代式骨干网络。", link: "https://github.com/kyn0v/TIB-Net",
};

export const cvColumn = {
  date: "2018-07-26", type: "column", pinned: true, cover: "objects",
  title: "CV 学习之目标检测", desc: "目标检测方向的论文阅读笔记。",
  link: "https://www.zhihu.com/column/c_1022508397446475776",
};

export const ENTRIES = [
  // —— 代码项目（来自 github.com/kyn0v 真实仓库，日期为仓库创建时间）——
  { date: "2026-10-31", type: "code", title: "Tele · A Harness for Musical Interaction", link: "https://github.com/kyn0v/Tele" },
  bandMetronome,
  { date: "2026-06-19", type: "code", title: "ghost-among-us · 跨端多人游戏", desc: "基于 uni-app 的跨端多人游戏，client / server 全栈 TypeScript 实现。", link: "https://github.com/kyn0v/ghost-among-us" },
  { date: "2026-05-31", type: "code", title: "Binwak · 城市漫步 Bingo 打卡", desc: "CityWalk Bingo！", link: "https://github.com/kyn0v/Binwak" },
  tibNet,
  { date: "2020-10-03", type: "code", title: "json-parser · 手写 JSON 解析器", desc: "参照 miloyip 的教程，用 C++ 从零实现一个 JSON 解析器，理解递归下降。", link: "https://github.com/kyn0v/json-parser" },
  { date: "2019-01-20", type: "code", title: "HandsOnDeepLearning · 动手学深度学习", desc: "跟着《动手学深度学习》做的 Jupyter Notebook 实践笔记。", link: "https://github.com/kyn0v/HandsOnDeepLearning" },
  { date: "2017-06-28", type: "code", title: "OSDIY · 自制操作系统", desc: "读《30 天自制操作系统》，用 C 一步步实现一个简单 OS。", link: "https://github.com/kyn0v/OSDIY" },
  { date: "2017-01-12", type: "code", title: "course_experiments · 课程实验", desc: "本科期间一些课程的 C++ 实验代码合集。", link: "https://github.com/kyn0v/course_experiments" },

  // —— 视频：B 站投稿（space.bilibili.com/12334638，多为吉他/音乐 cover）——
  { date: "2026-01-07", type: "video", title: "Sins Of The Father (尾奏 Cover)", link: "https://www.bilibili.com/video/BV1pvimBhEbH" },
  { date: "2025-04-20", type: "video", title: "好不容易 (Cover)", link: "https://www.bilibili.com/video/BV1jP58zAE3w" },
  { date: "2024-07-29", type: "video", pinned: true, cover: "summer", title: "快乐の夏天", desc: "石台夏日", link: "https://www.bilibili.com/video/BV1HYvPe8EjD" },
  { date: "2024-07-07", type: "video", title: "搬家 (Cover) · 补票", link: "https://www.bilibili.com/video/BV1AFhQe9EDN" },
  { date: "2024-02-10", type: "video", pinned: true, cover: "film", title: "我们的冷耍黄金转场", desc: "酷玩曼谷演出", link: "https://www.bilibili.com/video/BV1hB421z72Z" },
  { date: "2022-12-24", type: "video", pinned: true, cover: "bubbles", title: "Bubble Gum (Cover)", link: "https://www.bilibili.com/video/BV14M41117Cd" },
  { date: "2022-10-16", type: "video", title: "采石 · 万青 (Cover)", link: "https://www.bilibili.com/video/BV1Ht4y1F7mJ" },
  { date: "2022-10-07", type: "video", title: "Autumn Leaves · Eric Clapton (尾奏 Cover)", link: "https://www.bilibili.com/video/BV1z8411x7DG" },
  { date: "2022-09-18", type: "video", pinned: true, cover: "cutouts", title: "狂人皮埃罗插曲 (Cover)", link: "https://www.bilibili.com/video/BV1Sd4y1u75r" },
  { date: "2022-08-27", type: "video", title: "No Surprises · Radiohead (Cover) · On-Call Song", link: "https://www.bilibili.com/video/BV1aT411F7ji" },

  // —— 播客：小宇宙《家庭自制》——
  { date: "2025-11-24", type: "podcast", pinned: true, cover: "duet", netease: "https://music.163.com/djradio?id=1230534551", title: "家庭自制", desc: "感受绝对真实，欢迎来到家庭自制", link: "https://www.xiaoyuzhoufm.com/podcast/67dff6130ff066afdbb00285" },

  // —— 音乐：网易云 youngjjj 自建歌单（简介取自歌单本身）——
  { date: "2025-05-05", type: "music", title: "快乐小分队 — 未知欢愉", desc: "Joy Division Unknown Pleasures · 一份阅读札记", link: "https://music.163.com/playlist?id=13671191614" },
  { date: "2025-03-02", type: "music", title: "Philosophy of Aging", desc: "时间的魔法", link: "https://music.163.com/playlist?id=13389930275" },
  { date: "2024-08-02", type: "music", title: "老歌新唱", desc: "", link: "https://music.163.com/playlist?id=12390506204" },
  { date: "2024-07-13", type: "music", title: "陆上行舟 — 赫尔佐格谈音乐", desc: "", link: "https://music.163.com/playlist?id=12301684051" },
  { date: "2023-10-09", type: "music", title: "中文嘿怕", desc: "", link: "https://music.163.com/playlist?id=8791173824" },
  { date: "2023-09-17", type: "music", title: "然而，很美 (But Beautiful)", desc: "「莱斯特的音乐柔软而慵懒，但其中总隐含着某种尖锐……」", link: "https://music.163.com/playlist?id=8737611645" },
  { date: "2023-01-15", type: "music", title: "那些夏天", desc: "乐夏记忆点", link: "https://music.163.com/playlist?id=8060476453" },
  { date: "2022-12-29", type: "music", title: "时代的噪音 (The Sound of Resistance)", desc: "从迪伦到 U2 的抵抗之声", link: "https://music.163.com/playlist?id=7998818478" },
  { date: "2022-11-17", type: "music", title: "爱的一种", desc: "", link: "https://music.163.com/playlist?id=7752222463" },
  { date: "2022-01-04", type: "music", title: "Real.Guitar", desc: "", link: "https://music.163.com/playlist?id=7221856852" },
  { date: "2021-04-08", type: "music", title: "毕业时", desc: "小小少年，又毕业了。", link: "https://music.163.com/playlist?id=6701421943" },
  { date: "2016-01-17", type: "music", title: "电影配乐", desc: "配乐承载着电影的气息", link: "https://music.163.com/playlist?id=155449195" },
  { date: "2015-03-09", type: "music", favorite: true, title: "我喜欢的音乐", desc: "", link: "https://music.163.com/playlist?id=57196439" },
  // —— 知乎专栏和文章 ——
  { date: "2026-06-28", dateSource: "column", type: "article", pinned: true, cover: "frames", title: "Harness Engineering 的本质是什么？", desc: "近期对 AI Harness 的思考。", link: "https://www.zhihu.com/question/2016648624256340425/answer/2057265517468062771" },
  { date: "2020-08-12", dateSource: "column", type: "article", title: "「Intervals」Introduction", desc: "介绍音程。", link: "https://zhuanlan.zhihu.com/p/390464072" },
  cvColumn,
];

const article = { zh: '文章', en: 'Article', icon: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6' };
export const TYPE_META = {
  code:    { zh: '项目', en: 'Project', icon: 'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16' },
  video:   { zh: '影像', en: 'Film', icon: 'M2 5h20v14H2z M2 9h20 M2 15h20 M7 5v4m5-4v4m5-4v4 M7 15v4m5-4v4m5-4v4' },
  blog: article,
  photo:   { zh: '摄影', en: 'Photo', icon: 'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0' },
  music:   { zh: '歌单', en: 'Playlist', icon: 'M9 17V6l11-3v11 M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M20 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0' },
  podcast: { zh: '播客', en: 'Podcast', icon: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4m-4 0h8' },
  column:  { zh: '专栏', en: 'Column', icon: 'M3 4h15v14a2 2 0 0 0 4 0V8h-4 M3 4v14a2 2 0 0 0 2 2h15 M6 8h9 M6 12h3v4H6z M12 12h3m-3 4h3' },
  article,
};
