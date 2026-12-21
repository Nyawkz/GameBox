# GameBox

**GameBox** 是一个开放的游戏平台，用于运行、创建和分享浏览器游戏。

## 当前状态

项目仍处于早期开发阶段。当前仓库包含一个响应式起始页面，支持通过 Supabase Auth 使用电子邮箱和密码注册及登录。Google 和 GitHub 登录标记为开发中，目前尚未启用。

## 初始版本功能

- 使用电子邮箱和密码注册及登录。
- 持久化用户会话并刷新令牌。
- 浅色和深色主题：默认主题遵循设备设置，手动选择会被保存。
- 适配手机和桌面的响应式布局。
- 基础 PWA 支持，并缓存应用外壳以便离线访问。
- 通过 GitHub Actions 发布到 GitHub Pages。

## 技术

HTML、CSS、JavaScript（ES modules）、Supabase Auth REST API、GitHub Pages 和 GitHub Actions。

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm ci
npm run check
npm run build
```

静态网站会生成在 `dist/` 目录中。

## 配置 Supabase

1. 为 GameBox 创建一个 Supabase 项目。
2. 复制 Project URL 和公开的 publishable key（或兼容的 anon key）。
3. 将它们填入 `src/config.js` 中的 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`。
4. 在 Authentication 设置中启用 Email 提供方，并为 GitHub Pages 配置重定向 URL。
5. 切勿将 `service_role` 或 secret key 放入客户端代码。公开密钥可用于浏览器；应用数据访问还必须通过 RLS 策略进行保护。

当 `src/config.js` 中仍是占位值时，注册和登录会保持禁用状态。

## 发布到 GitHub Pages

打开仓库的 **Settings → Pages**，将发布来源设为 **GitHub Actions**。`.github/workflows/deploy.yml` 会构建网站，并在每次推送到 `main` 时发布 `dist/`。

成功发布后：https://nyawkz.github.io/GameBox/

请查看根目录的 [README.md](README.md) 获取所有语言版本。
