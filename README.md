# 智谱 ZCode for magpie

像 ZCode 自己那样登录 Z.ai / 智谱的 **GLM Coding Plan**，把 GLM 模型按 Anthropic Messages 形状接进 magpie。Provider id：`zcode`。

```text
4 种登录方式  ·  Coding Plan / 团队席位 / 免费 Start Plan 三条通道
5 小时 / 周窗口  ·  签到自动过阿里云验证码  ·  模型跟随 ZCode 官方目录
```

---

## 功能

- **登录** —— ZCode 的 OAuth（浏览器里签 Z.ai 或智谱）、团队席位、跟随本机 ZCode App 的登录态、直接粘 API key：四种任选。**没有 Coding Plan / Start Plan 也能先登录**：只保留 ZCode 会话，签到领到赠送计划后就能用。
- **路由** —— 账号有 Coding Plan 就用它；没有就找团队席位；再没有就用 ZCode 的免费 **Start Plan**；连 Start Plan 都还没领到时，账号仍会保留，签到自动领取。
- **额度卡片** —— Coding Plan 的 5 小时 / 周窗口、套餐与续费、还能重置几次；团队席位与 Start Plan 的 bucket 各自成窗口。
- **每日领取** —— 自动领 ZCode 的赠送计划（preview + 营销 feed 合并去重），领取前的阿里云**无感验证由受控浏览器自动过**。
- **模型目录** —— 读 ZCode 自己的 provider 配置；`-Trial` 条目就是赠送额度的模型；登录失效时退回静态表，卡片不会空。
- **并发与退避** —— Start Plan 每账号 3 个在飞请求；被拒按 ZCode 客户端的节奏重试；整机被防火墙盯上时暂停 3 分钟。

---

## 模型

**智谱 / Z.ai 的 GLM 系列** —— 登录后跟随 ZCode 官方配置上下架。下表是没登录时的静态兜底：

| 代表模型 | 上下文 | 输出 | 思考档 | 说明 |
|---|---|---|---|---|
| `GLM-5.3` | 1,000,000 | 128,000 | low / high / max | 旗舰；**Start Plan 不给这个** |
| `GLM-5.3-Flash` | 1,000,000 | 128,000 | low / high / max | 快速档 |
| `GLM-5.2` | 1,000,000 | 128,000 | none / high / max | 热门 |
| `GLM-5-Turbo` | 200,000 | 64,000 | none / high | 热门 |
| `<模型>-Trial` | 同上 | 同上 | 同上 | 赠送额度服务；选择器里就是「用赠送额度」 |

> 只列代表。模型目录随时上下架，全量以装好后的 `magpie plugin list` 为准。

---

## 每日领取

`auth.checkin` 领 ZCode 的赠送计划：`billing/preview` 的每日赠送 + 营销 feed（`/api/v1/marketing/touch`）里投放的活动，按 plan id 合并去重，领到后给营销活动回执。领到一个后会重读两个列表（最多 3 轮），把刚解锁的下一个 plan 在同一次签到里继续领；遇到 3012 风控、验证码解法失败或重读被限流就停，剩余 plan 留给下一次签到或 App。领到后还会留一个 30 分钟后的复查（`until`），晚些投放的福利也能补领。

ZCode 的领取被阿里云验证码守着。插件照 ZCode 客户端自己的做法过这一关：开一个屏幕外的受控 Chromium（**真窗口**，不是 headless——无感验证看指纹），页面载入阿里云官方 SDK 跑无感验证，把 `captchaVerifyParam` 放进 `X-Aliyun-Captcha-Verify-Param` 再领。

**无感过不去、要人来点的时候，插件会把验证窗口开到你的屏幕上**（阿里云的弹窗直接打开），你在窗口里点完，插件拿着参数继续领 —— 不用去 App 里手动领。签到本身不等你（magpie 的期限比人短）：它先回答「窗口开着，点完就领」，你点完后领取在后台发出去。想不要这个弹窗：`MAGPIE_ZCODE_CAPTCHA_VISIBLE=0`（退回「去 ZCode App 手动领」）。

机器上没有 Chromium、配置里没有场景、或超时了，才退回 `captcha`，让用户去 ZCode App 手动领。

领取链路的每个请求都带 ZCode 客户端自己的完整请求头（版本 / 平台 / 语言 / OS / 每请求一个 `x-request-id`；`X-Client-Timezone` 按官方请求发 `unknown`），且都有超时（领取 25 秒、列表 15 秒）——一次接口卡住不会把签到挂一整天。领取成功时，签到结果会写明领到了什么：plan 名、额度（一个 plan 有多个模型份额时合计，如 `GLM-5.3-Flash 300M + GLM-5.3 200M = 500M tokens`）和起止时间；还没到生效时刻的会写 `effective …`。错误码也有固定含义：`1001` 计划没了、`1002` 活动结束或暂不可领、`1004` 此刻不给这个 plan（**也**可能是 ZCode 拒了客户端版本，文案会报出我们发的版本）、`1005` 今日名额用完（按厂商给的 `ends_at` 再问）、`3007` 验证码、`401` 要重新登录。被 `3012` 风控拦下时，文案带上游的 `logid`（体里的 `logid`，没有就用响应头的 `x-request-id`）——报障时把它交给 ZCode 支持。

| outcome | 含义 |
|---|---|
| `claimed` | 刚领到 |
| `done` | 今天已经领过（1003） |
| `inactive` | 现在没有可领的计划，半小时后再问（计划常在白天才投放） |
| `captcha` | 安全验证过不去（没有可用浏览器 / 要人工），去 ZCode App 里领 |
| `ineligible` | 这个计划此刻不对这个账号开放（1004，也可能是我方版本被拒），或今日名额已用完（1005，按 `data.plan.ends_at` 再问） |
| `failed` | 读不到或限流（3002）：按厂商的 `Retry-After` 挂起（没有就从 30 分钟翻倍，最多 6 小时） |

---

## 登录方式

| 方式 | 适合谁 |
|---|---|
| **ZCode: Z.ai GLM Coding Plan** / **ZCode: BigModel (智谱) GLM Coding Plan** | 有个人 Coding Plan；浏览器里签一次，插件自动建 `zcode-api-key` |
| **ZCode: a team's GLM Coding Plan** | 只有团队席位（ZCode 里团队计划和个人计划是并列两项） |
| **ZCode app's sign-in** | 本机装了 ZCode App；插件跟着它的登录态走，App 换号插件跟着变 |
| **GLM Coding Plan API key** | 手上已有 `<id>.<secret>` 的 key，直接粘，选 Z.ai 还是智谱 |

---

## 安装

> 插件还没发 npm，magpie 的「发现」里搜不到 —— 走下面的 git 源安装。

### 命令行

```bash
# 从仓库源码（推荐，跟随 main）
magpie plugin add github:morning-start/magpie-zcode

# 钉住某一版（tag 已推）
# magpie plugin add github:morning-start/magpie-zcode#v0.2.3
```

装完确认：

```bash
magpie plugin list
# 智谱 ZCode  on
#   zcode (智谱 ZCode, N models)  signed in as <账号>
```

⚠ 改了代码要 **bump `version`** 再打包 —— 同一版本号重打，bun 会命中缓存（输出 `no changes`）。

---

## 常见问题

**登录后额度卡片是空的？** 先看账号有没有计划：没有 Coding Plan 也没有团队席位时，卡片只列 Start Plan 的 bucket；ZCode 会话过期会在卡上说明原因。

**为什么 Start Plan 看不到 `GLM-5.3`？** ZCode 的免费通道只给 `GLM-5.3-Flash`、`GLM-5.2`、`GLM-5-Turbo`。要旗舰模型需要 Coding Plan。

**签到一直失败？** 先看错误码：`Unauthorized` 是登录态过期（重新登录）；`3007` 是验证码，插件会自动过，机器上没有 Chromium 才退回 `captcha`；`3002` 是限流，等 `Retry-After` 即可。

**模型比 ZCode 客户端里少？** 插件读 ZCode 自己的 provider 配置，没登录时用静态表兜底；登录后两边应该一致，不一致多半是 ZCode 那边还没刷新目录。

**和 ZCode 客户端同时登录会互相影响吗？** 不会。插件用自己的 device id 和登录态，互不覆盖；但同一账号的领取是幂等的，谁先领谁生效。

**为什么要开浏览器？** 领取前的阿里云无感验证只能在浏览器里跑。插件开的是屏幕外的一次性窗口，跑完就关、profile 立刻删除；全程串行，多账号不会同时弹一堆。

---

## 参考源

| 来源 | 用在哪 |
|---|---|
| [pjpv/zcode-switch](https://github.com/pjpv/zcode-switch)（MIT） | 领取链路（preview / claim / `X-Aliyun-Captcha-Verify-*` 头）、失败码语义、`1005` 的 `ends_at` |
| [iJetLi/deepseek-harness-codearts](https://gitee.com/iJetLi/deepseek-harness-codearts) | 签到合并去重、活跃上报、营销回执 |
| ZCode 客户端 / [magpie 插件脚手架](https://github.com/MYCF711/magpie-plugin-scaffold) | 模型目录、额度窗口与九项钩子契约 |

完整的版权声明与逐段出处见 [NOTICE.md](./NOTICE.md)。

---

> 实现细节：[docs/internals.md](./docs/internals.md) · 更新记录：[CHANGELOG.md](./CHANGELOG.md)

## 许可

MIT。
