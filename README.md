# kyn0v.github.io

[Astro](https://astro.build/) 搭建的博客 · [kyn0v.github.io](https://kyn0v.github.io)

Inspired by [cactus](https://github.com/probberechts/hexo-theme-cactus) and [flexy](https://github.com/sjaakvandenberg/flexy).

## 开发

```bash
npm install
npm run dev      # 本地预览
npm run build    # 构建到 dist/
```

推送到 `main` 即自动部署（GitHub Actions）。

## 页面预览 / Page previews

- `/`：作品集首页，展示置顶作品和文章。Record crate with pinned works and articles.
- `/works/`：全部作品、时间线和精选。All works, timeline, and highlights.

## 纸面与声音 / Paper and sound

运行 `npm run dev` 后访问 <http://localhost:4321/>。悬停在后排封套边缘预览，点击切换。用封面上的滚轮、左右滑动、方向键或下方箭头翻看，点击封面打开作品。右上角可切换纸面和星空。点击回转箭头或按 Home 回到第一张。鼠标移入右侧 ♫ 展开随身听，移出即滑回。宽屏可用图钉固定，Esc 收起并取消固定。触屏点 ♫ 展开，点外部收起。

转盘菜单列出 `src/data/entries.js` 中的 `music` 歌单，「我喜欢的音乐」排在首位。转动圆环或按左右键选择，点击歌单打开播放界面，按中心键请求从头播放。点击「播放列表」查看歌曲，点击「返回播放」回到控制区。切换首页语言不会翻译歌单名称。播放界面会锁定转盘选曲和中心键，暂停和继续使用网易云播放器内的按钮。按 MENU 返回列表并解锁，点击 ↗ 在网易云打开选中歌单。歌曲和播放权限由网易云提供，插件可能只显示部分歌曲。

Run `npm run dev`, then open <http://localhost:4321/>. Hover over a rear sleeve to preview it and click to select it. Scroll over the cover, swipe sideways, or use the arrow keys or buttons to browse. Select a cover to open the work. Switch between paper and stars at the top right. Select the reset icon or press Home for the first record. Hover over ♫ to open the player and move away to retract it. Use the pin on wide screens or press Esc to close and unpin. On touchscreens, tap ♫ to open and tap outside to close.

The wheel menu lists `music` playlists from `src/data/entries.js`, with liked music first. Rotate the wheel or use the arrow keys to browse. Select a playlist to open the controls. Press the center button to request playback from the start. Select Playlist to browse songs and Now Playing to return to the controls. Switching the homepage language keeps playlist names unchanged. The player view disables wheel selection and the center button. Use the NetEase controls to pause and resume. Press MENU to return and unlock the wheel or ↗ to open the selected playlist on NetEase. NetEase supplies the tracks and controls playback availability. The embedded player may show only part of a playlist.

## 加内容

**个人文案** — 在 `src/data/profile.js` 修改 `name`、`slogan` 和 `bio`。`bio` 的每个数组元素是一段个人介绍；留空时不显示介绍区，不会自动生成文字或显示「待填写」。全部作品页从这里读取个人介绍。

**写博客** — 在 `src/content/posts/` 新建 `.md`：

```markdown
---
title: "标题"
date: "2026-06-19"
desc: "时间线卡片上的一句话简介"
pinned: false
---
正文（Markdown）
```

**加作品**（代码 / 视频 / 音乐 / 播客）— 在 `src/data/entries.js` 的 `ENTRIES` 加一项，`type` 可选 `code | video | music | podcast | photo`。

两者都会自动出现在 `/works/` 时间线。首页展示全部文章和设置了 `pinned: true` 的作品。

## 评论

文章页评论基于 [Giscus](https://giscus.app/zh-CN)（GitHub Discussions），零后端、零维护，审核用 GitHub 原生功能（隐藏 / 删除 / 锁定）。

**首次启用需一次性操作**（已配置好代码，只差授权）：

1. 访问 <https://github.com/apps/giscus> 点击 **Install**，仅授权 `kyn0v.github.io` 仓库。
2. 完成后，每篇文章底部的评论区即可使用。

> 评论者需用 GitHub 账户登录——这也是最简单可靠的反垃圾手段。
> 评论内容存储在仓库的 Discussions（按页面路径 `pathname` 自动映射），主题跟随站点日夜模式。
