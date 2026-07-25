import React from 'react'

const PALETTE = [
  '#667eea',
  '#f093fb',
  '#43e97b',
  '#fa709a',
  '#f6d365',
  '#4facfe',
  '#a18cd1',
  '#30cfd0',
]

// 由名字稳定地推导一个颜色，保证同一个用户颜色一致
function pickColor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0
  }
  return PALETTE[h % PALETTE.length]
}

/**
 * 彩色字母头像：用名字首字 + 稳定配色替代 emoji 头像，
 * 视觉更统一、专业，也避免“AI 生成感”过重的表情符号。
 */
export default function UserAvatar({
  name,
  size = 40,
  className = '',
}: {
  name: string
  size?: number
  className?: string
}) {
  const ch = (name || '?').trim().charAt(0).toUpperCase()
  const bg = pickColor(name || '?')
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{ width: size, height: size, background: bg, fontSize: Math.round(size * 0.42) }}
    >
      {ch}
    </div>
  )
}
