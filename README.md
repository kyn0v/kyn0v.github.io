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

## 主题预览

三个入口共用现有作品与博客数据，主题入口按屏幕宽度显示：

- `/`：简洁版，所有设备可用。
- `/classic/`：经典 iOS，仅用于手机（宽度小于 768px），不显示电脑手机外壳。支持打开 / 返回动画、长按排序；桌面和 Dock 分别排序，顺序保存在当前浏览器。
- `/xp/`：Windows XP，仅用于电脑（宽度至少 768px）。支持开始菜单、窗口拖动 / 调整大小 / 最小化 / 最大化、任务栏恢复、分类搜索与前进 / 后退，不做手机窗口布局。

直接访问不适用的主题会显示切换提示，不自动跳转。电脑调试 iOS 主题时，请开启浏览器手机模拟模式。设备边界统一在 `src/styles/theme-devices.css` 定义，XP 的窗口脚本使用相同断点。

本地运行 `npm run dev` 后访问相应路径即可预览。复古主题的原版图标与壁纸目前用于本地视觉原型；公开发布前需确认素材授权或替换。来源说明见 `public/assets/classic/SOURCES.md` 和 `public/assets/xp/SOURCES.md`。

## 加内容

**个人文案** — 在 `src/data/profile.js` 修改 `name`、`slogan` 和 `bio`。`bio` 的每个数组元素是一段个人介绍；留空时不显示介绍区，不会自动生成文字或显示「待填写」。三个主题共用这份内容。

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

两者都会自动出现在首页时间线，无需改动别处。

## 评论

文章页评论基于 [Giscus](https://giscus.app/zh-CN)（GitHub Discussions），零后端、零维护，审核用 GitHub 原生功能（隐藏 / 删除 / 锁定）。

**首次启用需一次性操作**（已配置好代码，只差授权）：

1. 访问 <https://github.com/apps/giscus> 点击 **Install**，仅授权 `kyn0v.github.io` 仓库。
2. 完成后，每篇文章底部的评论区即可使用。

> 评论者需用 GitHub 账户登录——这也是最简单可靠的反垃圾手段。
> 评论内容存储在仓库的 Discussions（按页面路径 `pathname` 自动映射），主题跟随站点日夜模式。
