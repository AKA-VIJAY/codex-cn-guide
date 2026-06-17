# Codex Code Review Checklist

## P0: Critical

- Data loss or destructive writes
- Authentication or authorization bypass
- Secret leakage
- Production outage risk

## P1: Important

- Behavior regression
- Backward-incompatible API change
- Missing validation or error handling
- Race condition, timeout, retry, or concurrency issue

## P2: Maintainability

- Missing tests for changed behavior
- Unrelated refactor
- Duplicated logic
- Debug logging or temporary code

## Review prompt

请审查当前改动。只输出具体问题，不要泛泛表扬。

每条问题包含：
- 严重程度：P0/P1/P2
- 文件位置
- 风险说明
- 建议修复
