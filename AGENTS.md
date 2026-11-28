# AGENTS.md — 在这个仓库里干活

> 用户看 [README](./README.md)。这份给改代码的人（和 agent）：仓库长什么样、哪几条写错会
> **静默**出错、干完怎么验。实现细节与取证在 [docs/internals.md](./docs/internals.md)。

---

## 一、仓库

| 位置 | 是什么 |
|---|---|
| `index.mjs` | **只做钩子装配**（config / auth.methods / auth.loader / auth.usage / auth.checkin / provider.models / chat.headers）；实现全在 `src/` |
| `src/` | 46 个模块：ZCode 域（登录、选路、额度、领取、验证码、请求整形…）+ 模板通用层（`quota` / `store` / `openai-sse` 等，多数本插件未引用，属待清理项，别往里加新依赖） |
| `tests/` | 46 个文件 / 577 条，`node --test` 全过才算数 |
| `scripts/` | 交付门（check / check-docs / check-error-codes / check-ua / check-maintenance）、发布（release / publish-npm）、脱敏（privacy-scan）、本地钩子（install-hooks） |
| `registry-entry.json` | magpie 市场卡片；插件对 magpie 的目录**只有读的份**，别去改缓存文件 |
| `docs/internals.md` | 协议怎么反出来的、为什么这么写；改行为前先读对应一节 |

三条不破的约定：

1. **`index.mjs` 只装配**，钩子逻辑进 `src/`；入口被改坏时模块测试拦不住（`tests/mount.test.mjs` 管这个）。
2. **每个打上游的 `fetch` 显式带官方客户端 UA**，不让宿主的 `magpie/<version>` 透传（`npm run check:ua` 卡）。
3. **按账号落的状态用账号身份做键**（`key` / `jwt` / `uid`），不要用可能重名的 `accountId`；不写 magpie 的配置与缓存目录。

---

## 二、会静默出错的坑（症状 → 判据）

| 症状 | 判据 |
|---|---|
| 额度条永远 100%，或这个号在路由里「剩余额度未知」 | `usage.used` 必填且是有限数字；`aside: true` 的窗口**不参与路由**，全部窗口都 aside 等于把号从路由里摘掉（`src/quota.mjs` 会抛） |
| 卡片上额度正常、路由页却排最后 | 时间字段必须转 ISO（`resetsAt` / `runsOutAt` / `until`）；厂商原样时间解析失败会让整条窗口被丢掉 |
| 某一个模型报错，整个账号（甚至所有账号）被停用 | 模型级错误回 **403 / 404**，不是 401 —— 401 可重试会 failover 到每个账号并标登录失效 |
| 账号早就登录过期，界面却一直显示「已登录」，每次请求都失败 | 登录失效必须标 `signIn: "expired"`（usage / models）或 `X-Magpie-Sign-In: expired`（请求回 401），**不要抛普通 Error**；只有模型不可用用 403/404 |
| 免费模型被反复派发 / 收费模型被标成免费 | `free` 只认厂商自己的声明；`rate: 0` 的意思是「没给倍率」，不是免费 |
| 流式输出卡住或只出第一段 | 不要在插件里读流，把 `Response` 原样交回（`src/answer.mjs` 的 `kept`） |
| 点登录转圈很久，或模型列表整个卡住 | `authorize()` 立刻返回；网络请求一律在 `auth.loader` 里做 |
| 第 4 段 system 一加就被 405 / 3012 拒 | ZCode 只收**恰好三段** system；agent 自己的 system 文本并进第三段（`src/start.mjs` 的 `dress`） |
| 升级客户端后每条请求都 405 / 3012 | 版本号与身份块**必须同代**：`X-ZCode-App-Version` 发的是 `max(本机安装, 4.0.0)`，身份块文本也要跟到同代（`src/zcode.mjs` / `src/prompt.mjs`） |
| 被风控后越重试越糟 | `3012` 的 HTTP 码是 **405**，账号级冷却 30 分钟→24 小时→停用；命中就不再发本账号剩余 plan，且不带 `until`。报障要 `logid`（体 `logid` 优先、头 `x-request-id` 兜底），文案里必须带 |
| 请求被拒后把可用账号标成「今日用尽」 | `3008/3009/3010` 是**并发**上限（429，退避重试，不标账号）；`1005/1113` 才是额度用尽 |
| Start Plan 一抖就整机卡很久 | 同一账号同时在飞 ≤ 3；被并发拒绝按 1s、2s 重问；5 次仍被拒说明本机地址被打满，进程暂停 3 分钟（`src/concurrency.mjs`）；额度读取与签到不受影响 |
| 领取反复 3007，或换账号也领不到 | 每个 plan 要**新产**一个 captcha param（一次性的），`region` 必须与产出 param 的那份 `client/configs` 同源；验证码按**设备**限流（150 次/小时），别重试刷 |
| 两个账号串数据 / 同名账号互相覆盖 | per-account 状态一律 `key\0jwt` 这类含身份的组合键；keyless 账号的 `key` 是空串，必须带 `jwt` 才不会共用一把锁（`src/claim.mjs` 的 `holdKey`） |
| 领取成功但卡片额度是 0 | 领取后可能还没到生效时刻（`entitlements[].effective_at`）；这是独立一态（`effective …` 一行，`aside`），**不能**并进 `total` / `used`，否则路由会提前派发 |
| 用户拿到的错误信息无法排查 | 每个错误出口都要 `status` + `code` + 有信息量的 `message`：超时 → 504、暂不可用 → 503、模型不可用 → 404、额度 → 402/429；`message` 不许只写「服务异常」 |

---

## 三、命令

```bash
node --test                       # 语义：577 条，必须全过
node scripts/check.mjs            # 形态：身份、图标、错误码、UA、registry 条目（0 = 合规）
node scripts/check-docs.mjs       # 文档时新性：版本号、台账数字、标题条数、断链
node scripts/check-error-codes.mjs .
node scripts/check-ua.mjs .
node scripts/check-maintenance.mjs # 改没改版本 / 打没打 tag / CHANGELOG 有没有这一节
node scripts/privacy-scan.mjs     # 脱敏（0 = 干净）；--staged 只扫暂存区
npm pack --dry-run                # 发布包里有什么
node scripts/install-hooks.mjs    # 装 pre-commit（脱敏）+ pre-push（分级门禁）

node scripts/release.mjs          # 预演：已合并 HEAD + 检查 / 测试 / pack
node scripts/release.mjs --yes    # tag + GitHub Release（需 gh 登录）
node scripts/publish:npm          # 需要 npm 登录，且 npmjs 上有发布权限
```

---

## 四、两个交付门

**门 1 · 代码交付**：`node --test` 全绿 + `node scripts/check.mjs`、`check:docs`、`check:errors`、
`check:ua`、`privacy-scan`、`npm pack --dry-run` 全过。

**门 2 · 发布**：功能分支 → PR → 必需的 `rules` 检查绿 → 合并 → `release.mjs --yes` →
五条验证（npm 版本 / tarball 内容 / 本机 `magpie plugin list` / Release `draft:false` /
`check-maintenance` 退出 0）。**只 push 过不等于已发布。**

分支与 `main` 是两条分发通道：`main` = 稳定版（git 源跟随默认分支 HEAD），分支 = 测试版
（`magpie plugin add owner/repo#feat-x`）。怕影响用户就推分支，别攒着。

---

## 五、文档

| 文件 | 管什么 |
|---|---|
| [README](./README.md) | 用户门面：安装、登录、能力、错误码、常见问题 |
| [docs/internals.md](./docs/internals.md) | 实现与取证：选路、额度、领取链路、验证码、契约要点 |
| [MAINTENANCE.md](./MAINTENANCE.md) | 维护台账：当前状态、发布步骤、硬约束、待办 |
| [CHANGELOG.md](./CHANGELOG.md) | 每个版本一节，Release 正文的唯一来源 |
| [SECURITY.md](./SECURITY.md) / [NOTICE.md](./NOTICE.md) | 漏洞报告渠道 / 第三方归属与许可 |

维护规矩：**结论要能当场验证**（一条命令、一个字段）；改了行为就同步 `docs/internals.md`
与 CHANGELOG；文档里的数字与版本号交给 `check-docs` 卡，别手写死。

---

## 六、脱敏（公开仓库 = 永久）

真实凭证、手机号 / 邮箱、本机登录名、内网地址、未公开的上游接口与账号 id 都不能进仓库 ——
**删掉提交不算**，历史里那份还在（`git log -p`、任意旧 commit 都能看到）。

提交前跑 `node scripts/privacy-scan.mjs`（0 = 干净）。已经 push 过：先轮换凭证，再
`git filter-repo --replace-text` 重写历史、作者邮箱换 `…@users.noreply.github.com`，
**改前改后 `git rev-parse HEAD^{tree}` 必须一致**（一致才说明用户装到的东西没变），
然后强推并通知还在用的人重新 clone。