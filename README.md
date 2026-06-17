# Codex 实战指南

面向中文开发者的独立 Codex 教程网站。纯静态站点，无构建步骤，可直接部署到 GitHub Pages、Cloudflare Pages 或 Vercel。

## 本地预览

```powershell
npx serve .
```

## 发布

GitHub Pages 使用仓库根目录的静态文件。推送到默认分支后，在仓库设置中将 Pages 来源设为 `Deploy from a branch`，选择 `main / root`。

## 内容结构

- `index.html`：首页和学习路线
- `articles/`：Codex 教程文章
- `tools/`：免费工具页
- `resources/`：可下载模板资源

## 接入 Google AdSense

1. 先发布站点，并准备原创内容、隐私政策、清晰导航和稳定域名。
2. 在 Google AdSense 提交站点并等待审核。
3. 审核通过后，在 `config.js` 填写 `ca-pub-...` 客户 ID 和广告位 ID。
4. 将 AdSense 提供的 `ads.txt` 内容放到站点根目录。
5. 重新发布并检查广告展示与移动端体验。

```js
window.SITE_CONFIG = {
  adsenseClient: "ca-pub-你的发布商ID",
  adSlots: {
    top: "顶部广告位ID",
    article: "正文广告位ID"
  }
};
```

AdSense 是否批准以及实际收入取决于内容质量、访问量、用户地区、广告政策和点击质量，不能保证收益。不要点击自己的广告，也不要诱导用户点击。

完整增长与变现路线见 [`MONETIZATION.md`](MONETIZATION.md)。

需要登录账号或提供验证文件时，按 [`ACCOUNT_SETUP.md`](ACCOUNT_SETUP.md) 处理。

## 内容维护

- 产品功能和命令以 [OpenAI Codex 官方文档](https://developers.openai.com/codex/) 为准。
- 发布新文章前检查事实、链接和移动端排版。
- 保持独立站免责声明，避免让访问者误以为本站属于 OpenAI。
