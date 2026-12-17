# 展示广告接入与验收

本站以展示广告为收入方向，教程、模板与工具继续免费。不开设咨询、课程或付费功能。

## 当前状态

- `ads.js` 已在首页、文章、工具与资源页面共用，隐私和关于页面不投放。
- 首页预留一个 `top` 手动广告位，教程正文各预留一个 `article` 广告位。
- `config.js` 已配置发布商 ID 和两个自适应展示广告单元。审核期间 `adsEnabled` 保持 `false`，页面不请求广告。
- 隐私消息、收款资料、网站审核和实际展示状态以 AdSense 后台为准。账号资料不要写入仓库。

## 1. 开户和网站地址

访问 [AdSense](https://adsense.google.com/)。使用真实收款国家/地区与资料，不能按代理出口所在地选择。已有 AdSense 账号时复用已有账号。

注册和网站验证使用 `https://aka-vijay.github.io`。教程仍使用 `https://aka-vijay.github.io/codex-cn-guide/`。保留文章链接和搜索入口。

## 2. 网站验证与申请审核

拿到平台提供的真实 `ca-pub-` 发布商 ID 后，在仓库运行：

```text
node scripts/configure-ads.mjs --client <真实ca-pub-ID> --mode review
```

此命令更新配置、各 HTML 的静态 `google-adsense-account` 元标记，并生成真实 `ads.txt`。先发布，再在 AdSense 选择元标记验证并申请审核。审核期间保持 `adsEnabled: false`。代码接入、验证成功、审核通过和广告实际展示是不同状态。

### ads.txt 的主机根目录

Google 需要访问 `https://aka-vijay.github.io/ads.txt`。同步本仓库的记录到用户主页仓库 `AKA-VIJAY/aka-vijay.github.io` 的 `ads.txt`，并核对根首页的元标记。更新发布商时两处均要更新。仅发布到项目子目录不能完成根网址验证。

## 3. 审核通过后的广告投放

首页教程列表前和文章正文各使用独立的自适应展示广告单元。更换时可以运行同一命令并指定 `--top-slot` 和 `--article-slot`。更换发布商会清空旧账号的广告位。

在“隐私权和消息”中配置适用地区的 Google 认证 CMP 消息。本站普通隐私政策不能代替认证 CMP。完成后用 `--mode live` 开启广告，发布到线上。

本站仅在正式 HTTPS 域名上加载手动广告。无广告位的页面、预览和其他域名均不请求广告。后台自动广告保持关闭，避免与手动广告重复。更换域名时要同步修改 `ads.js` 中的主机名和测试。

## 4. 验收

- 配置是真实账号 ID，不使用示例 ID。
- 所有投放页面共用一个脚本加载入口。
- `localhost`、非 HTTPS 预览和审核模式不发送真实广告请求。
- 未配置广告位、脚本加载失败或未填充时隐藏广告区域。
- 广告标注为“广告”，不覆盖教程、按钮或下载入口。
- 不点击本站广告进行测试，不刷新制造无效曝光。
- 在 AdSense 检查网站、ads.txt、政策中心与广告展示报告，记录实际状态。

## 官方依据

- [添加网站与三种验证方式](https://support.google.com/adsense/answer/12169212?hl=zh-Hans)
- [注册时的网址要求](https://support.google.com/adsense/answer/2784438?hl=zh-Hans)
- [广告与隐私消息要求](https://support.google.com/adsense/answer/13554116?hl=zh-Hans)
- [供用户撤消同意的链接](https://support.google.com/adsense/answer/10959060?hl=zh-Hans)
- [设置自动广告](https://support.google.com/adsense/answer/9261307/)

审核结果、投放量和收入由平台及真实流量决定，接入代码不代表审核通过。
