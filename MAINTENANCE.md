# MAINTENANCE.md — 维护台账

> 接手先读这一页，再按 [AGENTS.md](./AGENTS.md) 与 [docs/internals.md](./docs/internals.md) 看细节。
> 每次干完活更新「当前状态」与「下一步」。

## 一、身份

| 项 | 值 |
|---|---|
| 仓库 | `morning-start/magpie-zcode` |
| npm 包名 | `magpie-zcode`（**尚未发布**；用户走 git 源安装） |
| 当前版本 | `0.2.3` |
| 定位 | magpie 供应商插件：像 ZCode 客户端那样登录 Z.ai / 智谱的 GLM Coding Plan（个人 / 团队席位 / 免费 Start Plan），把 GLM 模型按 Anthropic Messages 接进 magpie，并每日领取 ZCode 的赠送计划 |
| 代码形态 | `index.mjs` 只装配钩子；`src/` 46 个模块（ZCode 域 + 模板通用层） |

## 二、当前状态（2026-11-28）

```text
分支        feat/expired-signin（登录失效按 magpie 契约标 expired，待合并）
版本        0.2.3
tag/Release v0.2.2 已打 tag 并发布；v0.2.1 / v0.2.0 / v0.1.2 也都有 tag；v0.2.3 合并后再发
CI          main 上 check 通过；从 v0.2.1 起 release 跑都只挂在 npm 一步（缺 NPM_TOKEN）
npm         未发布：本机 npm 未登录（且默认 registry 是腾讯镜像），仓库也没有 NPM_TOKEN secret
```

文档从 19 份收到 7 份（README / internals / MAINTENANCE / AGENTS / CHANGELOG / SECURITY / NOTICE）；
错误码与窗口规则并进 `docs/internals.md` 的「magpie 契约要点」，发布步骤并进本文件。

| 资产 | 数量 |
|---|---:|
| `src/` 模块 | 46 个（ZCode 域 + 模板通用层） |
| `tests/` | 46 个 / 577 条（`node --test` 全过） |

已验证：

- `node --test`：577 通过 / 0 失败；
- `node scripts/check.mjs`：45 通过 / 0 警告 / 0 失败；
- `check-docs`、`check-error-codes`、`check-ua`、`privacy-scan`：全部退出 0；
- `npm pack --dry-run`：通过。

## 三、下一步

**发布侧（只差 npm）**——二选一：

1. 仓库 Settings → Secrets → Actions 加 `NPM_TOKEN`（npm 的 Automation token），然后
   `gh workflow run release.yml -f tag=v0.2.2`；release workflow 会重跑检查、重建正文、发 npm。
2. 本机 `npm login --registry=https://registry.npmjs.org`，再用
   `$env:npm_config_registry="https://registry.npmjs.org"; npm run publish:npm`
   （本机 registry 配的是镜像，不加这个环境变量会发到镜像上）。

发完按 AGENTS.md「门 2」做五条验证（`npm view magpie-zcode version`、tarball 里的
CHANGELOG、本机 `magpie plugin list`、Release `draft:false`、`check-maintenance` 退出 0）。

**代码侧（独立批次，别混进发布）**：

- 模板通用层里仍有约 27 个模块未被本插件引用（`api` / `models` / `quota` / `store` …）；
  要精简交付面就整批删掉，并同步 `check-error-codes` 的扫描面与 `docs/internals.md` 的模块表；
- 「一场签到复用一个 Chromium」评估过但不做：param 数量省不了（每 plan 一个），暖页面要加
  「空闲过期重开」协议（8 秒后要重开、15 秒回 F001），收益约 3 秒/plan/天，风险不成比例。

**已知缺口**：CHANGELOG 里 `0.1.0` / `0.1.1` 两节的 commit 在历史重写时成了孤儿（不在 `main`
上），不能打 tag —— `check-maintenance` 因此常驻 1 条警告，属结构性，不是漏发。

## 四、发布步骤（功能分支 → 受控发布）

1. 起功能分支，改完在 `CHANGELOG.md` 顶部加一节并 bump `package.json` 的 `version`；
2. `node --test` + `check.mjs` + `check-docs` + `check-errors` + `check-ua` + `privacy-scan` + `npm pack --dry-run`；
3. 推分支 → 提 PR → 等必需的 `rules` 检查绿 → squash 合并（**不许直推 `main`**）；
4. `node scripts/release.mjs --yes`（发 npm 再加 `--npm`；它只给已合并的 HEAD 打 tag）；
5. 五条验证；`check-maintenance` 退出 0 之后才可以说「已发布」。

⚠ 合并后、打 tag **之前**跑 `check-maintenance` 会因「当前版本还没有 tag」失败一次，属预期；
打了 tag 再跑必须退出 0。

## 五、硬约束

- 禁止直推 `main`：功能分支 → PR → `rules` 绿 → 合并 → 受控发布。
- 发布前必跑：`node --test`、`check.mjs`、`check-ua`、`check-error-codes`、`privacy-scan --staged`、`npm pack --dry-run`。
- 本仓库是派生仓库，所有门禁走严格模式：占位符（`未命名` / `xxx` / 模板默认端点）一律当失败。
- 判断要不要跟 magpie 升级：看稳定渠道
  （`curl -s "https://usemagpie.ai/api/latest?channel=stable"`），不看「每个版本」渠道。
- 改行为前先读 [docs/internals.md](./docs/internals.md) 对应一节；别去改 magpie 的缓存文件。

## 六、接手最短路径

1. 读本文件，再读 [AGENTS.md](./AGENTS.md) 的坑表；
2. `git status` + `git log --oneline -5` 核实现状（上面的「当前状态」可能已过期）；
3. 按 [docs/internals.md](./docs/internals.md) 找到要改的模块；
4. 改完跑门 1，再更新本文件的「当前状态」与「下一步」。