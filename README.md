# Codex 实战指南

面向中文开发者的独立 Codex 教程网站。纯静态站点，无构建步骤，可直接部署到 GitHub Pages、Cloudflare Pages 或 Vercel。

## 在线阅读

- [中文指南与学习路线](https://aka-vijay.github.io/codex-cn-guide/) · [从零安装 Codex CLI](https://aka-vijay.github.io/codex-cn-guide/articles/codex-cli-quickstart.html)
- [Windows 安装报错](https://aka-vijay.github.io/codex-cn-guide/articles/codex-windows-install.html) · [登录卡住](https://aka-vijay.github.io/codex-cn-guide/articles/codex-login.html) · [远程主机找不到 CLI](https://aka-vijay.github.io/codex-cn-guide/articles/codex-remote-cli.html)
- [设置项目规则](https://aka-vijay.github.io/codex-cn-guide/articles/agents-md-template.html) · [中文示例](resources/agents-md-template-zh.md) · [英文模板](resources/agents-md-template.md)
- [搜索测试 Skill](https://aka-vijay.github.io/codex-cn-guide/articles/codex-skills.html) · [配置文档 MCP](https://aka-vijay.github.io/codex-cn-guide/articles/codex-mcp.html) · [免费工具](https://aka-vijay.github.io/codex-cn-guide/tools/)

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

当前收入策略以展示广告为主，内容和工具免费。完整接入与主机根目录 `ads.txt` 注意事项见 [ADVERTISING_SETUP.md](ADVERTISING_SETUP.md)。

1. 先将元标记和 `ads.txt` 发布到 `aka-vijay.github.io` 用户主页仓库。教程仍在本仓库。
2. 使用审核模式发布教程及广告配置，检查网站首页、文章和隐私政策。
3. 在 AdSense 验证根网址、提交网站审核并完成收款信息。
4. 待网站就绪并核对适用的隐私消息后，再开启广告。检查实际展示、移动端体验和后台报告。

```js
window.SITE_CONFIG = {
  adsenseClient: "ca-pub-你的发布商ID",
  adsEnabled: false, // 审核通过并完成必要隐私消息配置后才启用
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
