# Codex SRT 时间轴修复练习

这是有意留有 bug 的原创练习，不是生产字幕软件。要求 Node.js 20 或更新版本；本站实际测试使用 Node.js 24.24.0、npm 11.21.3（Linux）。无第三方依赖，不需要 npm install。

1. 在解压后的项目目录运行 `npm test`，观察故意留下的失败。
2. 启动 Codex，让它遵守 AGENTS.md，仅修复 src/shift.cjs 中 shiftCue。正负偏移都要同时应用于开始和结束时间；不能改测试。
3. 再次运行 `npm test`，预期 12 项全过。
4. 运行 `node src/cli.cjs fixtures/sample.srt 500 result.srt`，对照 fixtures/expected-plus-500.srt，检查时间码和原字幕内容。result.srt 若已存在会拒绝覆盖，请换一个输出文件名。

仅支持简单 UTF-8 SRT（BOM、CRLF 可读，输出 LF），不支持 WebVTT、ASS、含时间行额外位置指令的特殊格式，不做自动 OCR、语音识别或可变速率校正，不删除重叠字幕。移动到时间 0 之前或 100 小时之后会拒绝输出。请保留原件，在剪辑软件中核对声画同步；若误差随播放增长，固定偏移不适用。
