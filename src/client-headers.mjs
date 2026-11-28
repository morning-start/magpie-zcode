// src/client-headers.mjs —— zcode.z.ai 的 JSON 接口要的「客户端指纹」头
//
// ZCode 自己的客户端打 zcode.z.ai 时带一整套头（zac_3 的
// src-tauri/src/quota.rs: zai_headers_with_version）：UA、Referer、X-Title、
// app_version、platform、release channel、语言、时区、OS、device_mid、
// Authorization，再加一个每个请求都新的 x-request-id。
//
// 领取链路（billing/preview、billing/claim、marketing/touch、
// marketing/touch/action、event/report、client/configs）以前只带了其中三个；
// 服务端按这套头认「是不是 ZCode 客户端」，缺得越多越容易被当成第三方，
// 也越容易被风控盯上。这里把整套抽出来，一处定义、所有请求共用。
//
// 不带 User-Agent / Authorization / X-Device-Mid：那三个是「按账号」的，
// 由 src/zai-call.mjs 的 call() 和 claimOne 按当前账号补上。

import { release } from "node:os"
import { APP_VERSION, ZCODE, platform, uuid } from "./zcode.mjs"

// ZCODE_LANG 是 marketing/touch 认的两种语言（zh-CN / en-US）：本机是
// zh-Hans-CN、en-GB 也按 ZCode 的归一化发。别的语言它只认 en-US。
export const clientLanguage = () => {
  let l = ""
  try {
    l = Intl.DateTimeFormat().resolvedOptions().locale || ""
  } catch {}
  return /^zh\b/i.test(l) ? "zh-CN" : "en-US"
}

// clientTimezone 是 IANA 时区；Intl 坏掉时发 UTC，仍是一个合法值。
// 这是**事件体**（client_timezone）用的真实时区，不是请求头里的那个。
export const clientTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

// headerTimezone 是 X-Client-Timezone 的值：ZCode 的 JSON 接口（领取、营销
// feed、事件上报、client/configs）请求头里发的是 `unknown` —— 官方
// buildZCodeSourceHeadersFromContext 的缺省值就是它，抓到的官方请求也是
// 逐字这个值（2026-11-28 的十头对照里，九个逐字一致，只有这一项我们发了
// Asia/Shanghai）。模型请求（src/start.mjs 的 startHeaders）不走这里，仍
// 按官方客户端发真实时区。
const HEADER_TIMEZONE = "unknown"

// osCategory 是 ZCode 自己的叫法：windows / macos / linux，不是 Node 的 win32 / darwin。
export const osCategory = () => (process.platform === "win32" ? "windows" : process.platform === "darwin" ? "macos" : "linux")

// osVersion 与 ZCode 客户端一致：Windows 是 10.0.<build>，macOS / Linux 是 uname -r。
export const osVersion = () => {
  try {
    return release()
  } catch {
    return ""
  }
}

/**
 * clientHeaders 是一次 zcode.z.ai JSON 请求的客户端头（不含按账号的三个）。
 *
 * 每个请求都要新的 x-request-id，所以它是函数而不是常量对象。
 *
 * @returns {Record<string, string>}
 */
export function clientHeaders() {
  return {
    "HTTP-Referer": ZCODE,
    "X-Title": "Z Code@electron",
    "X-ZCode-App-Version": APP_VERSION,
    "X-Platform": platform(),
    "X-Release-Channel": "production",
    "X-Client-Language": clientLanguage(),
    "X-Client-Timezone": HEADER_TIMEZONE,
    "X-Os-Category": osCategory(),
    "X-Os-Version": osVersion(),
    "x-request-id": uuid(),
  }
}