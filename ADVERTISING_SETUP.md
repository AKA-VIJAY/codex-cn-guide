# 展示广告接入与验收

本站以展示广告为收入方向，教程、模板与工具继续免费。不开设咨询、课程或付费功能。

## 页面与广告位

- 正式域名为 `https://aka-vijay.github.io`。根首页与指南首页、教程目录、提示词资源、AGENTS.md 生成器使用 `top`。教程正文、关于页和 NCM 格式检测页使用 `article`。隐私政策和音频工作区无广告。
- 各页在打开时由 `ads.js` 初始化一个手动展示广告。广告位置和尺寸见各页的 `data-ad-placement` 与 `placements.css`。页内跳转、生成内容、转换或下载文件都不刷新广告。后台自动广告保持关闭，以免叠加。
- 根首页引用本仓库的广告配置、脚本与样式。根仓库的 FoldPDF 公开页面使用独立的 `pdf/public.js` 和相同的正文单元，隐私选项也由该脚本管理。两个工具的独立文件处理区均不得加载广告脚本。
- `config.js` 已开启正式域名的广告请求。是否获批、是否有合适的广告和实际展示量以 AdSense 为准。后台配置的 Google 认证同意消息处理适用地区的隐私选项。不要将账号登录或支付资料写入仓库。

## 开启或暂停请求

在指南仓库中运行对应命令，检查变更并发布。第一条暂停指南和根首页广告，第二条恢复现有单元。PDF 的配置独立，不受这两条命令影响。

```sh
node scripts/configure-ads.mjs --client ca-pub-2228193488482404 --mode review
node scripts/configure-ads.mjs --client ca-pub-2228193488482404 --mode live
```

调整单元用 `--top-slot` 和 `--article-slot`。更换发布商会清空旧单元，需同时核对根首页、两个仓库的 `ads.txt`、所有公开页面的 `google-adsense-account`、PDF 配置和后台的隐私消息。Google 读取[根目录的 ads.txt](https://aka-vijay.github.io/ads.txt)。域名改变时还要更新脚本的来源限制和测试。

## 验收

在本仓库运行 `node --test tests/advertising.test.mjs` 和 `python -X utf8 scripts/check-site.py`。

- 配置是真实账号 ID，不使用示例 ID。
- 每个页面只加载一次广告脚本，隐私选项入口按 Google 消息接口状态显示。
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
- [自适应广告代码调整](https://support.google.com/adsense/answer/9183363?hl=zh-Hans)
- [广告展示位置](https://support.google.com/adsense/answer/1346295?hl=zh-Hans)
- [设置自动广告](https://support.google.com/adsense/answer/9261307/)

审核结果、投放量和收入由平台及真实流量决定，接入代码不代表审核通过。
