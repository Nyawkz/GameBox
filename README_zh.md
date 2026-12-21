# GameBox

**GameBox** 是 Sonara 推出的开放式游戏平台，用于发现、启动和分享浏览器游戏。

## 项目状态

GameBox 仍处于早期开发阶段。当前仓库包含一个响应式平台界面、用户身份验证、演示概念游戏目录以及基础玩家设置。

## 已实现功能

- 使用电子邮箱和密码注册，并通过一次性验证码验证邮箱。
- 使用电子邮箱和密码登录。
- 通过 Neon Auth 使用 Google 登录（使用 Neon 提供的共享 OAuth 凭据）。
- 恢复已保存的用户会话。
- 首页包含玩家资料、好友区域、推荐横幅和游戏卡片。
- 修改昵称和头像并同步到账户；访客设置仍保存在本地。
- 支持搜索和分类筛选的游戏目录。
- 本地收藏游戏库。
- 浅色和深色主题，并支持跟随系统设置。
- PWA 安装和基础离线缓存。
- 响应式界面，右侧设有垂直导航栏。

## 尚未实现的功能

目录中已经收录了已发布的项目：Chess Chaos、Chemistry Lab、NPC — Dummy Lab、Tech Business 和 Shelter Sonara。部分卡片可能代表仍在开发中的项目。在线状态和游戏成就尚未实现。玩家搜索、好友申请及好友列表现已可用。已登录玩家可以在搜索中看到昵称和头像；电子邮箱地址不会公开。已登录用户的昵称和头像保存在 Neon Data API 中，因此用户可在其他设备登录后继续使用。访客设置和收藏游戏列表目前仍保存在本地浏览器中。

GitHub 登录尚未配置。正式上线前，建议配置自己的 Google OAuth 凭据。

## 技术栈

HTML、CSS、JavaScript（ES 模块）、Neon Auth、Neon Data API、GitHub Pages、GitHub Actions 和 PWA。

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm ci
npm run check
npm run build
```

静态构建文件将生成在 `dist/` 目录中。

## 身份验证

GameBox 使用 Neon Auth。公开服务端点配置在 `src/config.js` 中。请勿将数据库密码、私钥或服务器密钥放入浏览器端代码。

身份验证设置和受信任的重定向来源可在 Neon Console 中管理。开发时允许使用 localhost。

## 部署

在 **Settings → Pages** 中选择 **GitHub Actions** 作为发布来源。工作流 `.github/workflows/deploy.yml` 会在每次推送到 `main` 后构建网站并发布 `dist/`。

网站：https://nyawkz.github.io/GameBox/

## 项目结构

- `index.html` — 平台界面。
- `src/main.js` — 界面逻辑。
- `src/auth.js` — Neon Auth 集成。
- `src/config.js` — 公开身份验证配置。
- `src/style.css` — 样式。
- `manifest.json` 和 `sw.js` — PWA 清单和离线缓存。
- `scripts/build.mjs` — 构建脚本。
- `.github/workflows/deploy.yml` — 自动部署工作流。

所有语言版本请参阅根目录的 [README.md](README.md)。

## 已发布项目

- [Chess Chaos](https://nyawkz.github.io/chess-chaos/) — 支持 AI、Stockfish 和在线对局的国际象棋。
- [Chemistry Lab](https://nyawkz.github.io/chemistry/) — 交互式 3D 实验室。
- [NPC — Dummy Lab](https://nyawkz.github.io/npc/) — NPC 实验沙盒。
- [Tech Business](https://nyawkz.github.io/tech-buisness/) — 科技公司模拟经营游戏。
- [Shelter Sonara](https://nyawkz.github.io/bunker/) — 桌游《Bunker》角色与灾难生成器。
