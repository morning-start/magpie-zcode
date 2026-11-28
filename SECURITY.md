# 安全策略 / Security Policy

## 支持范围

| 版本 | 接受安全报告 |
|---|---|
| 最新 Release（见 [Releases](https://github.com/morning-start/magpie-zcode/releases)） | ✅ |
| 上一个 minor 的最新 patch | ✅ |
| 更早的版本 | ❌ 请先升级 |

## 这个插件的边界

插件在你的机器上运行，持有第三方站点（zcode.z.ai / z.ai / bigmodel.cn）的登录态与 token，
并把请求转发到上游。值得报告的问题包括：

- 凭据泄露或落盘位置不当（读 / 写 `~/.config/magpie`、`~/.cache/magpie`、临时目录的部分）；
- 用假的本地端点把请求引到别处、`Host` / `Origin` 校验缺失、OAuth 回调的 state 校验缺失；
- 验证码用的受控浏览器把页面暴露给非本机地址；
- 发布链路（`release` / `publish-npm` / `privacy-scan`）里的供应链风险；
- 错误信息里带出 token / JWT / 账号标识。

## 怎么报

**首选** GitHub 私密报告：<https://github.com/morning-start/magpie-zcode/security/advisories/new>
（仓库需开启 Settings → Code security → Private vulnerability reporting）。

**不要**开公开 issue 贴 PoC —— 那等于先教别人怎么打。

一条能复现的报告至少要有：受影响的文件与行号（或 `git rev-parse HEAD`）、触发前提、
影响（能拿到什么 / 能做什么）、最小复现、你希望的披露时间。

## 承诺

| 阶段 | 时限 |
|---|---|
| 首次回复（确认收到 + 编号） | 3 个工作日内 |
| 定级与修复方案 | 15 个工作日内 |
| 修复发布 | 高危 30 天内，中低危随下一个常规版本 |

修复发布后在 `CHANGELOG.md` 记一条（不写细节，指向 GitHub Security Advisory）。