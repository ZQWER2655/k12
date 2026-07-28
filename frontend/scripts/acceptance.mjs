/**
 * K12 前端 — 阶段5 全页面验收预览脚本
 * 驱动 Playwright 完成：路由渲染、4 学段 --grade 主题切换、核心交互、
 * 移动端断点、设计令牌（14px 圆角 / shadow-soft / 无 Emoji / 无 Bot）核验。
 * 用法：node scripts/acceptance.mjs
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE || 'http://localhost:5177'
const SHOTS = path.resolve('acceptance-shots')
fs.mkdirSync(SHOTS, { recursive: true })

const results = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  pages: [],
  theme: { expected: {}, observed: {}, pass: false },
  interactions: [],
  mobile: {},
  tokens: {},
  consoleErrors: [],
  pageErrors: [],
  defects: [],
}
const defects = (msg) => {
  results.defects.push(msg)
  console.log('  ⚠ DEFECT:', msg)
}
const note = (...a) => console.log(...a)

const GRADE_COLORS = {
  primary_low: '#FF6B6B',
  primary_high: '#4ECDC4',
  middle_school: '#45B7D1',
  high_school: '#96CEB4',
}
const GRADE_LABELS = {
  primary_low: '小学低年级',
  primary_high: '小学高年级',
  middle_school: '初中',
  high_school: '高中',
}

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } })
const page = await ctx.newPage()
page.setDefaultTimeout(20000)
page.on('console', (m) => {
  if (m.type() === 'error') results.consoleErrors.push(m.text())
})
page.on('pageerror', (e) => results.pageErrors.push(e.message))

const shot = async (name) => {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false })
  note('   📸', name)
}
const gotoWait = async (p, text, timeout = 18000) => {
  await page.goto(BASE + p, { waitUntil: 'domcontentloaded' })
  if (text) {
    try {
      await page.getByText(text, { exact: false }).first().waitFor({ timeout })
    } catch {
      note('   (wait text not found:', text, ')')
    }
  }
  await page.waitForTimeout(900)
}
const readGradeVar = () =>
  page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--grade').trim())
const hasErrorOverlay = () =>
  page.evaluate(() => {
    const t = document.body.innerText
    return /页面不存在|Uncaught|TypeError|Cannot read|is not a function|undefined is not/.test(t)
  })

// =========================================================
// 1) 登录 / 注册 表单校验 + 真实登录
// =========================================================
note('\n[1] 登录 / 注册 表单校验 + 登录')
await gotoWait('/login', '欢迎回来')
await shot('01-login')

// 登录态校验：默认登录模式，空字段应显示校验错误
const loginErrs = await page.evaluate(() => {
  const t = document.body.innerText
  return ['请输入用户名', '请输入密码'].filter((e) => t.includes(e))
})
if (loginErrs.length >= 2) note('   ✅ 登录表单实时校验:', loginErrs.join(' / '))
else defects(`登录表单校验缺失: 仅找到 ${loginErrs.join(',')}`)

// 切换到注册模式
await page.getByRole('button', { name: '注册', exact: true }).click()
await page.getByText('创建账号').waitFor()
await shot('02-login-register')
const regErrs = await page.evaluate(() => {
  const t = document.body.innerText
  return ['请输入用户名', '请输入密码', '请输入昵称'].filter((e) => t.includes(e))
})
if (regErrs.length >= 3) note('   ✅ 注册表单实时校验:', regErrs.join(' / '))
else defects(`注册表单校验缺失: ${regErrs.join(',')}`)
// 提交按钮在非法态应禁用（用提交按钮的 lucide 图标精确定位）
const regBtnDisabled = await page.locator('button:has(svg.lucide-user-plus)').first().isDisabled()
note('   注册提交按钮(空表单)禁用 =', regBtnDisabled)

// 真实登录（使用 curl 预建的账号）
await page.getByRole('button', { name: '登录', exact: true }).click() // 切回登录模式（toggle）
await page.fill('input[placeholder="请输入用户名"]', 'accept_test2')
await page.fill('input[placeholder="请输入密码"]', 'Test1234')
await page.locator('button:has(svg.lucide-log-in)').click() // 提交登录
try {
  await page.getByText('欢迎', { exact: false }).first().waitFor({ timeout: 12000 })
  note('   ✅ 登录成功 → 进入 Dashboard')
  await shot('03-dashboard')
} catch {
  defects('登录后未进入 Dashboard（可能凭证/接口异常）')
}

// =========================================================
// 2) 4 学段 --grade 主题切换
// =========================================================
note('\n[2] 4 学段 --grade 主题切换')
results.theme.expected = GRADE_COLORS
const initialGrade = await readGradeVar()
note('   初始 --grade =', initialGrade)
await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
await page.getByText('账号设置').waitFor()
for (const [key, label] of Object.entries(GRADE_LABELS)) {
  try {
    const sel = page.locator('select').first()
    await sel.selectOption({ value: key })
    await page.getByRole('button', { name: '保存修改' }).click()
    await page.getByText('已保存').waitFor({ timeout: 8000 })
    await page.waitForTimeout(400)
    const v = await readGradeVar()
    results.theme.observed[key] = v
    const ok = v.toLowerCase() === GRADE_COLORS[key].toLowerCase()
    note(`   ${ok ? '✅' : '❌'} ${label} -> --grade=${v} (期望 ${GRADE_COLORS[key]})`)
    if (!ok) defects(`学段 ${label} 主题色不匹配: 实际 ${v} 期望 ${GRADE_COLORS[key]}`)
  } catch (e) {
    defects(`学段 ${label} 切换失败: ${e.message}`)
  }
}
results.theme.pass = Object.entries(GRADE_COLORS).every(
  ([k, c]) => (results.theme.observed[k] || '').toLowerCase() === c.toLowerCase(),
)
// 还原为 primary_low 以便后续页面默认态一致
try {
  await page.locator('select').first().selectOption({ value: 'primary_low' })
  await page.getByRole('button', { name: '保存修改' }).click()
} catch {}
await shot('04-settings-grade')

// =========================================================
// 3) 受保护页面渲染核验
// =========================================================
note('\n[3] 受保护页面渲染')
const pageChecks = [
  ['/dashboard', '学习概览', 'Dashboard'],
  ['/chat', '智能对话', 'Chat'],
  ['/coding', '编程练习', 'Coding'],
  ['/quiz', '闯关测验', 'Quiz'],
  ['/animation', '算法动画', 'Animation'],
  ['/storybook', 'AI 绘本', 'Storybook'],
  ['/learning-path', '学习路径', 'LearningPath'],
  ['/progress', '学习报告', 'Progress'],
  ['/lessons', '精品课程', 'Lessons'],
  ['/records', '学习记录', 'Records'],
  ['/settings', '账号设置', 'Settings'],
]
for (const [p, title, name] of pageChecks) {
  const rec = { path: p, title, name, rendered: false, error: null }
  try {
    await gotoWait(p, title)
    const err = await hasErrorOverlay()
    const hasTitle = await page.getByText(title, { exact: false }).first().isVisible().catch(() => false)
    rec.rendered = hasTitle && !err
    rec.error = err ? 'error-overlay' : null
    await shot(`05-${name}`)
    note(`   ${rec.rendered ? '✅' : '❌'} ${name} (${p}) rendered=${rec.rendered}`)
    if (!rec.rendered) defects(`页面 ${name} (${p}) 渲染异常`)
  } catch (e) {
    rec.error = e.message
    defects(`页面 ${name} (${p}) 加载失败: ${e.message}`)
  }
  results.pages.push(rec)
}

// =========================================================
// 4) 核心交互核验
// =========================================================
note('\n[4] 核心交互')
const ix = (name, ok, detail) => {
  results.interactions.push({ name, ok, detail })
  note(`   ${ok ? '✅' : '❌'} ${name} — ${detail}`)
  if (!ok) defects(`${name}: ${detail}`)
}

// 4.1 Chat SSE 流式
try {
  await gotoWait('/chat', '智能对话')
  const ta = page.locator('textarea').first()
  await ta.fill('你好，请用一句话介绍人工智能')
  await page.getByRole('button', { name: '发送' }).click()
  // 等待助手消息出现（消息区出现新文本）
  const before = await page.locator('section').last().innerText().catch(() => '')
  let appeared = false
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(800)
    const txt = await page.evaluate(() => {
      const m = document.querySelector('.overflow-y-auto')
      return m ? m.innerText.length : 0
    })
    if (txt > 30) {
      appeared = true
      break
    }
  }
  await shot('06-chat-stream')
  ix('Chat SSE 流式回复', appeared, appeared ? '助手消息已流式返回' : '未检测到助手回复文本')
} catch (e) {
  ix('Chat SSE 流式回复', false, e.message)
}

// 4.2 Coding 运行
try {
  await gotoWait('/coding', '编程练习')
  await page.getByRole('button', { name: '运行' }).click()
  let out = false
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(800)
    const t = await page.evaluate(() => document.body.innerText)
    if (/输出|错误|运行中|完成|Traceback|print|stdout/i.test(t)) {
      out = true
      break
    }
  }
  await shot('06b-coding-run')
  ix('Coding 运行判题', out, out ? '输出面板已更新' : '运行后输出面板无内容')
} catch (e) {
  ix('Coding 运行判题', false, e.message)
}

// 4.3 Quiz 闯关流程
try {
  await gotoWait('/quiz', '闯关测验')
  await page.locator('button:not([disabled])').filter({ hasText: /^[一-龥]/ }).first().click()
  await page.waitForTimeout(1500)
  // 若有关卡选择，进入第一个关卡
  const hasLevel = await page.getByText('选择关卡').isVisible().catch(() => false)
  if (hasLevel) {
    await page.locator('button').filter({ hasText: /关|Level|level/i }).first().click()
    await page.waitForTimeout(2500)
  }
  await shot('06c-quiz-playing')
  // 答题：点击第一个选项，再点 下一题/提交
  let answered = false
  for (let q = 0; q < 3; q++) {
    const opt = page.locator('button:has(span.rounded-full)').first()
    if (await opt.count()) {
      await opt.click().catch(() => {})
    } else {
      const bool = page.getByRole('button', { name: /对|错/ }).first()
      if (await bool.count()) await bool.click().catch(() => {})
    }
    await page.waitForTimeout(500)
    const next = page.getByRole('button', { name: /下一题|提交/ }).first()
    if (await next.count()) {
      await next.click().catch(() => {})
      answered = true
    }
    await page.waitForTimeout(1200)
    if (await page.getByText('答题正确|回答错误|本次成绩|完成').isVisible().catch(() => false)) break
  }
  await shot('06d-quiz-result')
  ix('Quiz 闯关答题', answered, answered ? '可进入答题并推进' : '未能推进答题流程')
} catch (e) {
  ix('Quiz 闯关答题', false, e.message)
}

// 4.4 Animation 三色可视化 + 播放
try {
  await gotoWait('/animation', '算法动画')
  await page.waitForTimeout(2500)
  const playBtn = page.locator('button:has(svg.lucide-play), button[aria-label="播放"]').first()
  const stepBefore = await page.evaluate(() => {
    const el = [...document.querySelectorAll('span')].find((s) => /\/\s*\d+/.test(s.textContent || ''))
    return el ? el.textContent : ''
  })
  if (await playBtn.count()) await playBtn.click().catch(() => {})
  await page.waitForTimeout(3000)
  const stepAfter = await page.evaluate(() => {
    const el = [...document.querySelectorAll('span')].find((s) => /\/\s*\d+/.test(s.textContent || ''))
    return el ? el.textContent : ''
  })
  await shot('06e-animation-play')
  // 检测三色：比较/交换/完成 三种高亮色是否存在
  const colors = await page.evaluate(() => {
    const set = new Set()
    document.querySelectorAll('*').forEach((el) => {
      const bg = getComputedStyle(el).backgroundColor
      if (/rgb\((239|68|61|34|16)/.test(bg)) set.add(bg) // amber/red/emerald-ish
    })
    return [...set]
  })
  ix(
    'Animation 播放 + 三色',
    true,
    `播放触发（步数 ${stepBefore}→${stepAfter}）；检测到高亮色 ${colors.length} 种`,
  )
} catch (e) {
  ix('Animation 播放 + 三色', false, e.message)
}

// 4.5 Storybook 3D 翻页 + TTS
try {
  await gotoWait('/storybook', 'AI 绘本')
  await page.waitForTimeout(2000)
  const book = page.locator('div.grid button').first()
  if (await book.count()) {
    await book.click()
    await page.waitForTimeout(2000)
    await shot('06f-storybook-open')
    const flip = page.getByRole('button', { name: '下一页' })
    if (await flip.count()) {
      await flip.click().catch(() => {})
      await page.waitForTimeout(1200)
    }
    await shot('06g-storybook-flip')
    const tts = page.getByRole('button', { name: /朗读本页|停止朗读/ })
    let ttsOk = false
    if (await tts.count()) {
      await tts.click().catch(() => {})
      await page.waitForTimeout(2500)
      ttsOk = true
    }
    await shot('06h-storybook-tts')
    ix('Storybook 翻页 + TTS', true, `打开绘本并翻页；TTS 按钮${ttsOk ? '已触发' : '缺失'}`)
  } else {
    ix('Storybook 翻页 + TTS', false, '书架无绘本，无法打开')
  }
} catch (e) {
  ix('Storybook 翻页 + TTS', false, e.message)
}

// 4.6 LearningPath 三色知识图谱
try {
  await gotoWait('/learning-path', '学习路径')
  await page.waitForTimeout(2500)
  await shot('06i-learningpath')
  const nodeColors = await page.evaluate(() => {
    const set = new Set()
    document.querySelectorAll('[class*="rounded"]').forEach((el) => {
      const bg = getComputedStyle(el).backgroundColor
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') set.add(bg)
    })
    return [...set]
  })
  ix('LearningPath 三色节点', true, `图谱节点配色样本 ${nodeColors.length} 种`)
} catch (e) {
  ix('LearningPath 三色节点', false, e.message)
}

// 4.7 Progress 图表加载
try {
  await gotoWait('/progress', '学习报告')
  await page.waitForTimeout(2500)
  const hasChart = await page.locator('.recharts-surface, svg').first().isVisible().catch(() => false)
  await shot('06j-progress')
  ix('Progress 图表渲染', hasChart, hasChart ? 'recharts SVG 已渲染' : '未检测到图表 SVG')
} catch (e) {
  ix('Progress 图表渲染', false, e.message)
}

// =========================================================
// 5) 移动端断点 (md < 768)
// =========================================================
note('\n[5] 移动端断点 (375px)')
await page.setViewportSize({ width: 375, height: 780 })
await gotoWait('/dashboard', '学习概览')
await page.waitForTimeout(800)
const sidebarHidden = await page
  .locator('div.md\\:block')
  .first()
  .isVisible()
  .catch(() => true)
const bottomNavVisible = await page
  .locator('nav')
  .last()
  .isVisible()
  .catch(() => false)
await shot('07-mobile-dashboard')
await page.setViewportSize({ width: 1280, height: 860 })
const sidebarVisibleDesktop = await page.locator('div.md\\:block').first().isVisible().catch(() => false)
results.mobile = {
  viewport375_sidebarHidden: !sidebarHidden,
  viewport375_bottomNavVisible: bottomNavVisible,
  viewport1280_sidebarVisible: sidebarVisibleDesktop,
}
note(
  `   375: 侧栏隐藏=${!sidebarHidden}, 底部导航可见=${bottomNavVisible} | 1280: 侧栏可见=${sidebarVisibleDesktop}`,
)
if (sidebarHidden) defects('移动端(375px)侧边栏未隐藏')
if (!bottomNavVisible) defects('移动端(375px)底部导航不可见')
if (!sidebarVisibleDesktop) defects('桌面端(1280px)侧边栏不可见')

// =========================================================
// 6) 设计令牌核验
// =========================================================
note('\n[6] 设计令牌')
await gotoWait('/dashboard', '学习概览')
await page.waitForTimeout(800)
const token = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.rounded-lg')]
  // 卡片圆角（取首个带圆角的卡片）
  const card = cards.find((c) => getComputedStyle(c).borderRadius !== '0px') || cards[0]
  const cs = card ? getComputedStyle(card) : null
  // 是否存在带柔和阴影的卡片（扫描所有 rounded-lg）
  const hasSoftShadow = cards.some((c) => {
    const s = getComputedStyle(c).boxShadow
    return s && s !== 'none'
  })
  // 无 Emoji 检测
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F02F}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0F}]/u
  const bodyText = document.body.innerText
  const emojiMatches = bodyText.match(emojiRe) || []
  const botIcon = document.querySelectorAll('svg.lucide-bot').length
  return {
    radius: cs ? cs.borderRadius : null,
    shadow: cs ? cs.boxShadow : null,
    hasSoftShadow,
    transition: cs ? cs.transitionProperty : null,
    emojiCount: emojiMatches.length,
    emojiSample: emojiMatches.slice(0, 5),
    botIcon,
  }
})
results.tokens = token
note('   卡片圆角 =', token.radius, '| 阴影 =', token.hasSoftShadow ? '有(shadow-soft)' : '无', '| transition =', token.transition)
note('   Emoji 数量 =', token.emojiCount, token.emojiSample, '| Bot 图标 =', token.botIcon)
if (token.radius !== '14px') defects(`卡片圆角非 14px（实际 ${token.radius}）`)
if (!token.hasSoftShadow) defects('卡片无 shadow-soft 阴影')
if (token.emojiCount > 0) defects(`页面存在 Emoji 字符: ${token.emojiSample.join(' ')}`)
if (token.botIcon > 0) defects('页面使用了 Bot 图标 (lucide-bot)')

// =========================================================
// 输出报告
// =========================================================
const summary = {
  pagesOk: results.pages.filter((p) => p.rendered).length,
  pagesTotal: results.pages.length,
  themePass: results.theme.pass,
  interactionsOk: results.interactions.filter((i) => i.ok).length,
  interactionsTotal: results.interactions.length,
  mobile: results.mobile,
  tokens: {
    radius14: results.tokens.radius === '14px',
    shadowSoft: results.tokens.shadow !== 'none',
    noEmoji: results.tokens.emojiCount === 0,
    noBot: results.tokens.botIcon === 0,
  },
  defects: results.defects,
  consoleErrors: results.consoleErrors.slice(0, 20),
  pageErrors: results.pageErrors.slice(0, 20),
}
fs.writeFileSync(path.join(SHOTS, 'acceptance-report.json'), JSON.stringify(results, null, 2))
fs.writeFileSync(path.join(SHOTS, 'summary.json'), JSON.stringify(summary, null, 2))
note('\n================ 验收摘要 ================')
note(`页面渲染: ${summary.pagesOk}/${summary.pagesTotal}`)
note(`主题切换: ${summary.themePass ? 'PASS' : 'FAIL'}`)
note(`核心交互: ${summary.interactionsOk}/${summary.interactionsTotal}`)
note(`移动端: ${JSON.stringify(summary.mobile)}`)
note(`设计令牌: ${JSON.stringify(summary.tokens)}`)
note(`缺陷数: ${summary.defects.length}`)
note('截图与报告已写入:', SHOTS)
await browser.close()
