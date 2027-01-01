import { button, expect, perform, press, start, test, through, verify, zone } from './driver'
import { play } from '../src/engine/match'
import type { Play } from '../src/engine/model'
import type { Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const summon = { type: 'summon', uid: 0, lane: 0, stance: 'attack', mode: 'special' } as const
const attack = { type: 'attack', lane: 0, target: 3 } as const
const folder = process.env.CAPTURE_DIR ?? 'docs/screenshots'
async function opening(page: Page) {
  let s = await start(page, 'wild', 'gear', 33)
  const openingMoves = [
    { type: 'place', uid: 8, slot: 0 },
    { type: 'place', uid: 6, slot: 1 },
    { type: 'summon', uid: 2, lane: 3, stance: 'defense', mode: 'normal' },
    { type: 'end' },
  ] as const
  for (const move of openingMoves) {
    await perform(page, s, move)
    s = play(s, move)
  }
  return through(page, s, 3)
}

test('real 3D fox crosses three lanes then returns, with exact destruction and LP result', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  const film = !!process.env.CLASH_VIDEO && !info.project.use.hasTouch
  if (film) await page.setViewportSize({ width: 1120, height: 700 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  const before = await opening(page)
  const src = zone(page, 'unit-0-0')
  const target = zone(page, 'unit-1-3')
  const canvas = page.locator('.summon-canvas')
  const frames = folder + '/frames'
  if (film) await mkdir(frames, { recursive: true })
  let count = 0
  const shot = async () => {
    if (film)
      await page.screenshot({
        path: frames + '/frame-' + String(count++).padStart(4, '0') + '.jpg',
        type: 'jpeg',
        quality: 92,
        timeout: 20000,
      })
  }
  let cueTime: number | null = null
  const step = async (ms: number) => {
    await page.clock.fastForward(ms)
    if (film && (await canvas.getAttribute('data-contact-fired')) === 'true') {
      cueTime = cueTime === null ? 0 : cueTime + ms
      // CSS uses a compositor clock while Playwright is stepping browser JS.
      // Sample the *actual* CSS animations at the same recording instant.
      await page.evaluate((time) => {
        for (const node of document.querySelectorAll(
          '.fx-model-clash .clash-impact,.fx-model-clash .card-fragment,.life > .damage',
        )) {
          for (const animation of node.getAnimations()) {
            animation.pause()
            animation.currentTime = time
          }
        }
      }, cueTime)
    }
    await shot()
  }
  await press(page.locator('[data-hand="0"]'))
  // Stop the simulated timeline while real browser output is captured.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 80))
  for (let i = 0; i < 5; i++) await step(80)
  await src.click({ force: true })
  for (let i = 0; i < 24; i++) await step(100)
  await expect(src).toHaveAttribute('data-model-rendered', 'true', { timeout: 20000 })
  await expect(target).toHaveAttribute('data-model-rendered', 'true', { timeout: 20000 })
  await expect(src).toContainText('Hồ Ly Chuông Ngọc')
  let s = play(before, summon)
  await verify(page, s)
  if (process.env.CAPTURE)
    await page.screenshot({
      path: folder + '/clash-summoned-' + info.project.name + '.jpg',
      type: 'jpeg',
      quality: 95,
    })
  await button(page, 'Chiến đấu').click({ force: true })
  s = play(s, { type: 'battle' } as Play)
  await step(80)
  if ((await src.getAttribute('aria-pressed')) !== 'true') await src.click({ force: true })
  for (let i = 0; i < 6; i++) await step(80)
  const sourceBounds = await src.boundingBox()
  const targetBounds = await target.boundingBox()
  expect(sourceBounds).not.toBeNull()
  expect(targetBounds).not.toBeNull()
  await target.click({ force: true })
  let maxX = 0,
    minY = Infinity,
    contact = false,
    defeated = false,
    impactShot = false
  for (let i = 0; i < 12; i++) {
    await step(70)
    const x = Number(await canvas.getAttribute('data-clash-x'))
    const y = Number(await canvas.getAttribute('data-clash-y'))
    if (x > 0) {
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
    }
    if ((await canvas.getAttribute('data-clash-defender')) === 'defeated') defeated = true
    if ((await canvas.getAttribute('data-clash')) === 'contact') {
      if (!impactShot && defeated && process.env.CAPTURE)
        await page.screenshot({
          path: folder + '/clash-contact-' + info.project.name + '.jpg',
          type: 'jpeg',
          quality: 95,
        })
      if (defeated) impactShot = true
      contact = true
    }
  }
  expect(contact).toBe(true)
  expect(defeated).toBe(true)
  await expect(canvas).toHaveAttribute('data-contact-fired', 'true')
  expect(maxX).toBeGreaterThan(sourceBounds!.x + sourceBounds!.width)
  expect(minY).toBeLessThan(sourceBounds!.y)
  await verify(page, play(s, attack))
  await expect(target).toHaveClass(/vacant/)
  await expect(page.locator('.life.s1 .lp b')).toHaveText('3950')
  expect(await canvas.getAttribute('data-clash')).toBeNull()
  // Still usable, no animation ever gates the rule actions.
  await expect(button(page, 'Kết lượt')).toBeEnabled()
  for (let i = 0; i < 15; i++) await step(90)
  if (process.env.CAPTURE)
    await page.screenshot({
      path: folder + '/clash-after-' + info.project.name + '.jpg',
      type: 'jpeg',
      quality: 95,
    })
})

test('same exact attack uses normal 2D card and settles outcome without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === 'webgl2') return null
      return Reflect.apply(original, this, [type, ...args])
    } as typeof original
  })
  let s = await opening(page)
  await perform(page, s, summon)
  s = play(s, summon)
  const src = zone(page, 'unit-0-0')
  await expect(src.locator('[data-art="wild-ly"]')).toBeVisible()
  await expect(page.locator('.summon-canvas')).toHaveAttribute('data-state', 'fallback')
  await expect(src).not.toHaveAttribute('data-model-rendered', 'true')
  await perform(page, s, { type: 'battle' })
  s = play(s, { type: 'battle' })
  await perform(page, s, attack)
  await verify(page, play(s, attack))
  await expect(zone(page, 'unit-1-3')).toHaveClass(/vacant/)
  await expect(page.locator('.life.s1 .lp b')).toHaveText('3950')
})
