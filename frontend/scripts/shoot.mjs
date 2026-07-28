import { chromium } from 'playwright'
import { mkdirSync } from 'fs'

const BASE = process.env.BASE || 'http://localhost:5173'
const SHOTS_DIR = 'shots/'
mkdirSync(SHOTS_DIR, { recursive: true })

const routes = [
  ['login', '/login'],
  ['dashboard', '/dashboard'],
  ['learning-path', '/learning-path'],
  ['quiz', '/quiz'],
  ['animation', '/animation'],
  ['storybook', '/storybook'],
  ['progress', '/progress'],
  ['chat', '/chat'],
  ['coding', '/coding'],
  ['lessons', '/lessons'],
  ['records', '/records'],
  ['settings', '/settings'],
]

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (m) => {
  if (m.type() === 'error') console.log('PAGE_ERR:', m.text())
})
page.on('pageerror', (e) => console.log('PAGE_ERR:', e.message))

// 等待 dev server 就绪
let ready = false
for (let i = 0; i < 30; i++) {
  try {
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 3000 })
    ready = true
    break
  } catch {
    await wait(1000)
  }
}
if (!ready) {
  console.error('dev server 未就绪')
  process.exit(1)
}

// 登录
await page.fill('input[name="username"]', 'xiaoming')
await page.fill('input[name="password"]', '123456')
await page.getByRole('button', { name: '登录' }).click()
await wait(2500)

for (const [name, route] of routes) {
  try {
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 20000 })
  } catch {
    try {
      await page.goto(BASE + route, { waitUntil: 'load', timeout: 10000 })
    } catch (e) {
      console.log('NAV_FAIL', name, e.message)
    }
  }
  // 给 lazy 路由 + framer 动画 + monaco 加载留时间
  await wait(name === 'coding' ? 5000 : 2500)
  await page.screenshot({ path: SHOTS_DIR + name + '.png', fullPage: true })
  console.log('SHOT_OK', name)
}

await browser.close()
console.log('ALL_DONE')
