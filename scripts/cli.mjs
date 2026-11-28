#!/usr/bin/env node
// magpie-plugin —— 一个 bin，转发给仓库里的门禁脚本：
//
//   npx --yes github:morning-start/magpie-zcode check .
//
// npm 的 npx 在一个包有多个 bin 时无法判断该跑哪个，所以对外只暴露这一个名字；
// 直接 `node scripts/check.mjs` 也行。

import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const HERE = dirname(fileURLToPath(import.meta.url))
const COMMANDS = {
  check: "check.mjs",
}

function usage(stream = process.stdout) {
  stream.write(
    [
      "用法：magpie-plugin <check> [参数]",
      "",
      "  check  [目录]                 检查供应商插件，退出码 0 = 合规",
      "",
      "示例：",
      "  npx --yes github:morning-start/magpie-zcode check .",
      "",
    ].join("\n"),
  )
}

const [command, ...args] = process.argv.slice(2)
if (!command || command === "--help" || command === "-h") {
  usage()
  process.exit(0)
}

const script = COMMANDS[command]
if (!script) {
  process.stderr.write(`✗ 不认识的子命令：${command}\n\n`)
  usage(process.stderr)
  process.exit(1)
}

const result = spawnSync(process.execPath, [join(HERE, script), ...args], { stdio: "inherit" })
if (result.error) {
  process.stderr.write(`✗ 启动 ${script} 失败：${result.error.message}\n`)
  process.exit(1)
}
process.exit(result.status ?? 1)