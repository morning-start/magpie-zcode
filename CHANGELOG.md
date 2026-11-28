# 更新记录

> 每个版本一节，**一条一行**，说用户能感知的变化。
> 格式与规矩见 [MAINTENANCE.md](./MAINTENANCE.md)。
>
> 本仓库派生自 [magpie 插件脚手架](https://github.com/MYCF711/magpie-plugin-scaffold)（模板历史停在 0.3.12），
> 插件自己的版本从 0.1.0 起算。

## 0.2.3 — 2026-11-28

**登录失效按 magpie 契约标 `expired`，不再假装还登录着**

- Start Plan 的 token 过期、或账号没有 key 时：请求回 **401 + `X-Magpie-Sign-In: expired`**
  （以前抛普通 Error，宿主当成传输失败，账号一直显示「已登录」而每个请求都失败）；
  额度卡返回 `signIn: "expired"`，模型列表抛带 `signIn: "expired"` 的错误
- 额度读取遇到上游 **401** 也按登录失效处理（key 或会话被拒），不再一律标 `kept`
- 模型列表在没有登录态时回退到 `provider.models` 的兜底，不再可能是 `undefined`

## 0.2.2 — 2026-11-28

**文档收口：从 19 份收到 7 份，删掉脚手架时代的说明书**

- 只保留：README（用户）、[docs/internals.md](./docs/internals.md)（实现与契约）、
  [MAINTENANCE.md](./MAINTENANCE.md)（台账与发布）、[AGENTS.md](./AGENTS.md)（改代码入口）、
  CHANGELOG、SECURITY、NOTICE
- 删掉 HOOKS / UPDATING / CHECKLIST / ERROR-CODES / SCORING / GUIDE / README-TEMPLATE /
  MULTI-PROVIDER / RECYCLING / OFFICIAL-SOURCES / CONTRIBUTING 与 `examples/split`
- 有用的内容并进两份：错误码与额度窗口规则 → `docs/internals.md` 的「magpie 契约要点」；
  发布步骤 → `MAINTENANCE.md`
- 删掉只为旧文档服务的脚本（create / score / check-magpie-stable / contract-diff），
  npm 包面同步收窄；README 的「指定版本安装」改成已推的 tag
- 行为无变化；npm 仍未发布（等仓库配 `NPM_TOKEN`）

## 0.2.1 — 2026-11-28

**出错时能拿到可交回上游的凭据；领到的额度报得准；「已领、还没生效」说得清**

- **3012 的文案带 `logid`**：响应体的 `logid` 优先、`x-request-id` 兜底（边缘页只有后者），
  都没有就不写。这是上游支持查日志的唯一凭据，领取与 Start Plan 请求两条路都带
- **没有业务码的 3012 也认**：正文的风控短语（`unusual activity`）只在没有 `code` 时才算；
  边缘/CDN 的 HTML 页豁免——那是网络的、不是账号的，把它当账号风控会跳过还能领的 plan，
  页面标记也不再被当成失败原因倒给用户
- **1004 的文案说出「也可能是客户端版本」**：并报出插件实际发的版本号。一次投放把门槛
  抬高时，不会再被误读成「这个账号不行」
- **一个 plan 的多个 entitlement 合计**：1024 这类「3 亿 Flash + 2 亿 GLM」现在报
  `GLM-5.3-Flash 300M + GLM-5.3 200M = 500M tokens`，不再只报第一条
- **「已领、还没到生效时刻」有中间态**：按 `entitlements[].effective_at` 把这类 plan 标成
  pending（卡片一行 `effective 23:00`），不计入额度、也不派发；领取文案同样写出生效时刻

## 0.2.0 — 2026-11-28

**一次签到领全部福利；没有套餐也能先登录；验证码要人工时弹窗给你点**

- **客户端版本按安装版发**：`src/zcode.mjs` 不再写死 `3.17.2`，改读
  `~/.zcode/v2/runtime/provider/<平台>/<版本>`（本机是 ZCode 4.0.0），读不到就用
  `4.0.0`；`ZCODE_APP_VERSION` 可覆盖。ZCode 按 `app_version` 判客户端，旧版本下
  额度、领取、营销 feed 都会回空
- **签到领完全部福利**：领到一个之后重读 `billing/preview` 与营销 feed（最多 3 轮），
  把刚解锁的下一个 plan 在同一次签到里继续领（已试过的 `plan_id` 不重发）；遇 3012 风控、
  验证码解不开、重读被限流就停
- **领到后留 30 分钟复查**（返回值带 `until`）：晚些投放的福利（比如周末计划 19:00 后）
  下一次签到还能补领
- **没有 Coding Plan / Start Plan 也能登录**：以前这种账号被直接拒绝登录，连签到都跑不了；
  现在只保留 ZCode 会话（不保存 Coding Plan 的 key），签到领到赠送计划后即可使用
- **验证码要人工时弹窗**：无感验证过不去就把浏览器窗口开到屏幕上，页面直接打开阿里云的
  验证弹窗，你点完插件继续领；签到不等你（magpie 的期限比人短），人点完后领取在后台发出。
  `MAGPIE_ZCODE_CAPTCHA_VISIBLE=0` 可关掉这个弹窗，退回「去 ZCode App 手动领」
- **签到结果写清领到了什么**：plan 名、token 额度（如 `GLM-5.3, 500M tokens, one-time`）、
  起止时间；领取前的活跃上报失败、上报失败原因也写在卡片上
- **领取链路带完整客户端指纹头**（版本 / 平台 / 语言 / OS / 每请求一个 `x-request-id`），
  每个请求都有超时（领取 25 秒、列表 15 秒、重读 8 秒）
- **请求头与官方逐字对齐**：十项核心头里九项原本就一致，`X-Client-Timezone` 从
  `Asia/Shanghai` 改成官方 JSON 请求的 `unknown`；事件体与模型请求仍是真实时区
- **错误码有稳定文案**（1001 计划没了 / 1002 活动结束 / 1004 不符合条件 / 1005 今日名额用完 /
  3007 验证码 / 401 要重登），1005 按厂商给的 `ends_at` 再问
- 顺手：评分卡身份门适配多站点插件；CI / release 走严格模式（占位符会失败）；
  `src/context.mjs` 的模板占位符清零

> 起因：用户反馈「还是没有办法领取」。查下来 ZCode 4.0.0 下旧版本号被服务端当旧客户端，
> 而「没有套餐」账号根本登录不了 —— 签到（唯一能领福利的动作）从来没跑过。

## 0.1.2 — 2026-11-13

**每日领取：照 ZCode 客户端（zcode-switch 1.7.x）的做法自己过安全验证**

- **preview 补上 `Authorization`**：`/billing/preview` 不是公开接口，不带账号 JWT 就是
  HTTP 401（2026-11-13 五个账号全挂在「the plan list: Unauthorized」），这是签到失败的根因
- **阿里云无感验证自动过**：`claim` 被验证码守着（没 `X-Aliyun-Captcha-Verify-Param` 就
  3007）。插件开一个屏幕外的受控 Chromium，页面载入阿里云官方 SDK 跑
  `startTracelessVerification()`，拿到 `captchaVerifyParam` 再领；解不出（没有浏览器 /
  要人工 / 45 秒超时）才退回 `captcha` 让用户去 App 领。全局串行，多账号不会同时开浏览器
- **每账号一个 `X-Device-Mid`**：没有保存 device 的账号用 key 派生稳定 UUID —— 服务端按
  `device_mid` + 日期去重，多号共用一个会互相顶掉
- **活跃上报改成 ZCode 自己的事件 schema**：`element_name` / `event_id` / `user_id` /
  `screen_resolution` / `device_os_*` / `marketing_params`。原来发的是 `event` +
  `platform`，服务端不认，preview 因此可能一直回空 plans；`user_id` 取账号自己的 uid
  （`stateOf` 以前根本没带出来，一直是空串）
- **1005（今日名额已用完）**：`ineligible` + 按 `data.plan.ends_at` 再问，不再当 failed
  半小时后重撞
- **preview 按 `priority` 降序领**（同优先级保持服务端顺序），和 ZCode App 显示的顺序一致
- **验证码浏览器清理**：Chrome 启动器会 re-exec，只按 pid 杀会漏（实测 5 个临时
  profile 残留、Chrome 还挂着）；改成按 pid + 命令行里的 profile 路径双杀，`rmSync` 带
  重试，并在下次解法开始前扫掉两小时前的残留
- 顺手：`reg query` 的 stderr 噪声（每个没装的浏览器一次）不再打到日志里

## 0.1.1 — 2026-11-08

**签到对齐 deepseek-harness-codearts 的 zcode 领取语义（只对齐语义，不产 captcha）**

- **3012 账号级风控必须短路**：命中后不再发剩余 plan，也不给 `until` 让 magpie 重试 —— 连续重试会把 30 分钟冷却推成 24 小时甚至停用（参考实现 Gitee issue IKJOQB）
- **营销回执（confirm）**：领取成功（code 0 或 1003 已领取）且 plan 带 campaign id 时回执一次，否则服务端每轮都把同一条 campaign 再投放一遍、为一个已领的 plan 反复要验证
- **补活跃上报**：列 plan 前先报 `app_launch` / `app_daily_active`；上报失败只降级，不让整个签到变 failed
- **preview + marketing/touch 合并**：preview 主路径、营销 feed 补充，按 plan id 去重；单源失败只降级、两源都读不到才 failed（卡片那行仍只读 feed）
- **没 plan 的文案**改成「今日暂无可领额度（服务端按日刷新）」；outcome 词表不变（仍是 inactive + 半小时后重问）
- 顺手修 `claimOne` 里未 import 的 `anyDevice`（device 为空时会静默变成 failed）

## 0.1.0 — 2026-11-08

**首个版本：ZCode 的 GLM Coding Plan，按 magpie 插件架构重写**

- 登录：ZCode 的 OAuth 流程（Z.ai / BigModel 智谱）、团队席位（`zcode-team-api-key`）、
  ZCode App 自己的登录态（读 `~/.zcode/v2/credentials.json`，含 3.14 的「数据存储路径」、
  3.15 的 `config.json` 密钥、3.16 的 `project-key-location`），以及直接粘 API key
- 请求路由：有 Coding Plan 走 `api.z.ai/api/anthropic` 或 `open.bigmodel.cn/api/anthropic`；
  没有就走 zcode.z.ai 的免费 Start Plan（请求按 ZCode 自己的形状整形：三段 system、
  当天 `<system-reminder>`、`metadata.user_id`、`x-query-id`、`x-session-id`）；
  两者都有时按「优先用免费额度」把普通模型先花在赠送额度上，被拒再回落到计划
- 额度卡片：Coding Plan 的 5 小时 / 周窗口与套餐、团队席位的窗口、Start Plan 的 bucket
  与未开始计划，MCP 月调用数作为脚注；时间统一转 ISO
- 每日领取：ZCode 营销 feed 里投放的赠送计划由插件代领（1003 已领、3007 要 App 验证码、
  3002 限流时按厂商的等待时间挂起，不空转）
- 并发：Start Plan 每账号 3 个在飞请求排队；被 3008/3009/3010 拒时按 ZCode 客户端
  1s、2s 重试；连续被拒则整台机器暂停 3 分钟，避免 IP 被防火墙 405
- 模型目录：读 ZCode 自己的 provider 配置（在线 `client/configs` 与已安装 ZCode 的
  `zcode-builtin.json` 取 revision 新的那份），赠送额度模型以 `-Trial` 条目出现
- 架构：`index.mjs` 只做九项钩子的装配，实现全部在 `src/`（按域拆成
  zcode / zai-call / keys / signin / own / session / plan / gift / allowance / claim /
  catalog / start / concurrency / answer / loader / prompt 十六个模块）；
  上游 `bun:test` 套件原样移植到 `node --test`（`tests/support/` 提供兼容层）
