/**
 * K12 AI 教学助手 — 全局设计系统唯一真源
 *
 * 所有视觉令牌（学段主题色 / 圆角 / 阴影 / 间距 / 字号 / 字体）集中在此，
 * 业务代码一律通过 Tailwind 工具类引用，禁止在组件中写死色值与尺寸。
 *
 * - 学段主题色由 Layout 注入的 CSS 变量 --grade / --grade-soft 驱动（跟随当前学段）
 * - 圆角统一 rounded-lg = 14px，禁止其他圆角数值
 * - 卡片基础阴影 shadow-soft，hover 阴影 shadow-hover
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 全局基础色
        primary: '#6C5CE7',
        surface: '#F8F9FA',
        ink: '#333333',
        'ink-sub': '#666666',
        line: '#E5E7EB',
        // 学段固定主题色（用于学段选择卡、静态标识）
        'grade-low': '#FF6B6B',
        'grade-high': '#4ECDC4',
        'grade-middle': '#45B7D1',
        'grade-senior': '#96CEB4',
        // 当前学段动态主题色（由 Layout 注入 CSS 变量，跟随用户学段切换）
        grade: 'var(--grade, #6C5CE7)',
        'grade-soft': 'var(--grade-soft, #F0EEFF)',
      },
      borderRadius: {
        lg: '14px',
        full: '9999px',
      },
      boxShadow: {
        soft: '0 4px 12px rgba(0,0,0,0.06)',
        hover: '0 8px 24px rgba(0,0,0,0.10)',
      },
      spacing: {
        'card-x': '22px',
        'card-y': '20px',
        'section': '24px',
        sidebar: '240px',
        topbar: '64px',
      },
      maxWidth: {
        page: '1400px',
      },
      fontSize: {
        '24': ['24px', { lineHeight: '1.3' }],
        '18': ['18px', { lineHeight: '1.4' }],
        '15': ['15px', { lineHeight: '1.6' }],
        '13': ['13px', { lineHeight: '1.5' }],
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite linear',
      },
    },
  },
  plugins: [],
}
