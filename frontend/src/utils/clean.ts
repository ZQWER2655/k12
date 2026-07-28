/**
 * 文本清洗工具：去除 AI 输出中的 emoji 表情符号。
 *
 * 用于兜底——后端提示词已要求模型不使用 emoji，
 * 但部分模型仍可能夹带，这里在展示层再做一次过滤，保证界面清爽。
 * 保留常用排版符号（★ ☆ → • ·），只剔除 emoji 图形字符。
 */

// 主 emoji / 符号区段（使用 \u 转义，避免源文件编码隐患）
const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu

// 需要保留的基础排版符号
const KEEP = new Set(['\u2605', '\u2606', '\u2192', '\u2022', '\u00B7'])

/** 去除字符串中的 emoji 表情符号，保留文字与基础排版符号 */
export function stripEmoji(text: string): string {
  let out = text.replace(EMOJI_RE, (ch) => (KEEP.has(ch) ? ch : ''))
  // 去掉残留的变体选择符（FE0F）与零宽连接符
  out = out.replace(/\uFE0F|\u200D/g, '')
  return out
}
