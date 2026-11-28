# MAINTENANCE.md —— 维护台账（给接手的 agent 看）

> 接手前先读这一页，再按 AGENTS.md「一、先定位你在哪一步」读对应文档。
> 每次干完活必须更新「当前状态」与「下一步」。

## 一、身份

| 项 | 值 |
|---|---|
| 仓库 | `morning-start/magpie-zcode` |
| npm 包名 | `magpie-zcode`（未发布；用户走 git 源安装） |
| 当前版本 | `0.2.0` |
| 定位 | magpie 供应商插件：像 ZCode 客户端那样登录 Z.ai / 智谱的 GLM Coding Plan（个人 / 团队席位 / 免费 Start Plan），把 GLM 模型按 Anthropic Messages 接进 magpie，并每日领取 ZCode 的赠送计划 |
| 代码形态 | `index.mjs` 只装配九项钩子；`src/` 46 个模块（17 个 ZCode 域 + 29 个通用层） |

## 二、当前状态（2026-11-28）

```text
分支        feat/claim-all-and-visible-captcha（从 main 的 a83f55a 起）
版本        0.2.0
本批        按插件标准收口：骨架身份残留清零、CI / release 改走严格模式、
            评分卡身份门适配多站点插件；领取 / 签到对齐 zac_3（完整客户端指纹头、
            每请求超时、错误码文案、活跃上报失败可见、领取结果带额度与起止时间）；
            客户端版本改为按安装版发（ZCode 4.0.0），不再写死 3.17.2；
            签到内重读 preview / 营销 feed，领完一个后新放出的 plan 同一次签到继续领，
            领到后留 30 分钟复查以补领晚些投放的福利；没有 Coding Plan / Start Plan 也能
            先登录（keyless，只留 ZCode jwt），签到领到赠送计划后再用；
            验证码无感过不去时把窗口开到屏幕上让人手动点，签到不等他、后台领；
            领取请求头与官方逐字对齐（X-Client-Timezone 发 unknown）
```

| 资产 | 数量 |
|---|---:|
| `src/` 模块 | 46 个 / 9,711 行（17 个 ZCode 域 + 29 个通用层） |
| `tests/` | 46 个 / 568 条（`node --test` 全过） |

已验证：

- `node scripts/check.mjs`：45 通过 / 0 警告 / 0 失败；
- `npm test`：568 通过 / 0 失败；
- `node scripts/check-ua.mjs .`：退出 0（出站 UA 是 ZCode 客户端）；
- `node scripts/check-error-codes.mjs .`：退出 0；
- `node scripts/privacy-scan.mjs`：PASS（0 处）；
- `node scripts/check-docs.mjs`：退出 0；
- `node scripts/score.mjs`：身份门通过（自动分 65/65，C / E 待人工）；
- `npm pack --dry-run`：通过。

未完成（发布门 · B 表）：

- **origin 上一个 `v*` tag 都没有**；本地 `v0.1.0` / `v0.1.1` 指向被重写掉的旧主线，
  不是当前 `main` 的祖先（`git describe` 因此找不到它们）。直接把这两个推上去，
  `release.yml` 的祖先检查会拒绝；
- 当前版本 `0.2.0` 没有 tag / GitHub Release，`node scripts/check-maintenance.mjs` 因此退出 1；
- npm 未发布，评分卡的 E1 / E2 / E3 都还没法验；
- 用户目前只能 `magpie plugin add github:morning-start/magpie-zcode`，README 里
  `#v0.1.2` 的指定版本安装暂不可用（已注明；0.2.0 合并后按 UPDATING 打 tag 再改这一行）。

## 三、下一步

**本批已在分支 `feat/claim-all-and-visible-captcha`（0.2.0 的 CHANGELOG 与 version 已改）；**
**合并后按 UPDATING.md 发版：**

1. 起功能分支，改完 `CHANGELOG.md` 顶部一节并 bump `version`（本步已完成）；
2. 跑 `node scripts/check.mjs`、`npm test`、`node scripts/check-ua.mjs .`、
   `node scripts/check-error-codes.mjs .`、`node scripts/privacy-scan.mjs`、`npm pack --dry-run`；
3. 推分支 → PR 等 `rules` 绿 → 合并；
4. `node scripts/release.mjs --yes`（要发 npm 再加 `--npm`），之后跑五条验证；
5. 打 tag / 建 Release 后再跑一次 `node scripts/check-maintenance.mjs`，退出码应为 0。

**代码侧的独立批次候选（不要混进发布批次）：**

- 模板通用层里仍有 27 个模块未被本插件引用（`api` / `models` / `quota` / `store` …）；
  要精简交付面就整批删掉并同步 `AGENTS.md` 第五节的模块表和对应测试，别一个一个删；
- 阿里云验证码的受控浏览器只在真机上验过；补一条「没有 Chromium 时退回 `captcha`」的回归测试。

## 四、硬约束

- 禁止直推 `main`：功能分支 → PR → 必需检查 `rules` 全绿 → 合并 → 受控发布。
- 发布前必跑：`node --test`、`node scripts/check.mjs`、`node scripts/check-ua.mjs .`、
  `node scripts/check-error-codes.mjs .`、`node scripts/privacy-scan.mjs --staged`、`npm pack --dry-run`。
- 本仓库是派生仓库，`check:template` 已删除：所有门禁只走严格模式，
  占位符（`未命名` / `xxx` / 模板默认端点）一律当失败。
- 改 `HOOKS.md` 的结论前先跑 `python extract-contract.py && node scripts/contract-diff.mjs`。
- 判断要不要跟 magpie 升级只看稳定渠道：`node scripts/check-magpie-stable.mjs`。
- 回收插件代码先读 `RECYCLING.md`：不重复已有模块，不把厂商业务常量包装成“通用”。

## 五、给接手者的最短路径

1. 读本文件与 `RECYCLING.md`；
2. `git status` + `git log --oneline -5` 核实现状；
3. 按 AGENTS.md 定位表读对应专档；
4. 修改后跑完整测试与交付门，再更新本文件。