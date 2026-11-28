// 共享上下文 —— 通用模块（api / models / examples）读这一份
//
// ⚠ 本插件的身份与端点只在 src/zcode.mjs 定义一次；这里**只转出**，不另写一份。
//   两处各写一份的下场是：改了一处、另一处忘改，卡片的供应商名或请求地址
//   静默漂移，而且没有任何报错。

import { PROVIDER, PROVIDER_NAME, ICON, ZAI_BASE, MODELS as ZCODE_MODELS } from "./zcode.mjs"

export { PROVIDER, PROVIDER_NAME, ICON }
export const BASE = ZAI_BASE

/**
 * 决定 API 形状，别乱选：
 *   @ai-sdk/anthropic         → Anthropic Messages  /messages
 *   @ai-sdk/openai            → OpenAI Responses    /responses
 *   @ai-sdk/google            → Gemini              /models/<id>:streamGenerateContent
 *   @ai-sdk/openai-compatible → Chat completions    /chat/completions
 */
export const SDK = "@ai-sdk/anthropic"

/** api_key 只活几分钟/几小时时，提前多久换 */
export const REFRESH_LEAD_MS = 5 * 60_000

/** [id, 显示名, 上下文窗口, 最大输出, reasoning 档位] —— 取自 zcode.mjs 的静态表 */
export const MODELS = ZCODE_MODELS.map((m) => [m.id, m.id, m.context, m.output, m.efforts])

/** 静态模型表（未登录 / 拉取失败时兜底，必须有内容） */
export function staticModels() {
  const out = {}
  for (const [id, name, context, output, efforts] of MODELS) {
    out[id] = {
      id,
      name,
      api: { id, url: BASE, npm: SDK },
      status: "active",
      cost: { input: 0, output: 0, cache: { read: 0, write: 0 } },
      limit: { context, output },
      // config 钩子的静态模型走 modalities；capabilities.input 是 provider.models 路径的字段。
      // 两个都写，避免「只写 capabilities 而 config 路径读不到模态」。
      modalities: { input: ["text"], output: ["text"] },
      capabilities: {
        temperature: true,
        reasoning: Array.isArray(efforts) && efforts.length > 0,
        toolcall: true,
        attachment: false,
        // HOOKS 十一之三：五个模态键必须显式写布尔（省略 image ≠ text）
        input: { text: true, image: false, audio: false, video: false, pdf: false },
        output: { text: true },
      },
      ...(efforts?.length ? { variants: Object.fromEntries(efforts.map((e) => [e, {}])) } : {}),
    }
  }
  return out
}

/** 框里所有小插头拿到的同一份上下文 */
export const ctx = { PROVIDER, PROVIDER_NAME, BASE, SDK, ICON, REFRESH_LEAD_MS, MODELS, staticModels }
