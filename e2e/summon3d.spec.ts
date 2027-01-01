import { button, expect, perform, press, start, test, verify, zone } from './driver'
import { legal } from '../src/engine/rules'
import { play } from '../src/engine/match'
import type { Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const output = process.env.CAPTURE_DIR ?? 'docs/screenshots'

async function summonFox(page: Page, entry = './') {
  const s = await start(page, 'wild', 'sun', 700, entry)
  const uid = s.players[0].hand.find((card) => card.id === 'wild-ly')!.uid
  const move = legal(s).find(
    (m) => m.type === 'summon' && m.uid === uid && m.lane === 2 && m.stance === 'attack',
  )!
  await perform(page, s, move)
  await verify(page, play(s, move))
  return zone(page, 'unit-0-2')
}

test('renders a real summoned fox on its live lane without intercepting input', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const canvas = page.locator('.summon-canvas')
  const field = await summonFox(page)
  const supported = await page.evaluate(() => {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  test.skip(!supported, 'Browser has no WebGL2, fallback test covers this configuration')
  await expect(canvas).toHaveAttribute('data-state', 'ready', { timeout: 20000 })
  await expect(field).toHaveAttribute('data-model-rendered', 'true')
  await expect(field.locator('.unit-name')).toHaveText('Hồ Ly Chuông Ngọc')
  const pointer = await field.evaluate((slot) => {
    const r = slot.getBoundingClientRect()
    return slot.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  expect(pointer).toBe(true)
  await page.waitForTimeout(650)
  if (process.env.CAPTURE) {
    await page.screenshot({
      path: output + '/summon-' + info.project.name + '.jpg',
      type: 'jpeg',
      quality: 94,
    })
    if (!info.project.use.hasTouch) {
      await field.screenshot({ path: output + '/summon-detail.jpg', type: 'jpeg', quality: 98 })
    }
  }
  await press(field)
  await expect(field).toHaveAttribute('aria-pressed', 'true')
  await press(button(page, 'Tạm dừng'))
  await press(button(page, 'Mô hình triệu hồi · 3D'))
  await expect(field).not.toHaveAttribute('data-model-rendered', 'true')
  await expect(field.locator('.unit-face > .art')).toBeVisible()
  await press(button(page, 'Mô hình triệu hồi · 2D'))
  await press(button(page, 'Tiếp tục'))
  await expect(field).toHaveAttribute('data-model-rendered', 'true', { timeout: 20000 })
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(field).toHaveAttribute('data-model-rendered', 'true')
  const fits = await page.locator('.unit-slot,.commands button:not(:disabled)').evaluateAll((nodes) =>
    nodes.every((el) => {
      const b = el.getBoundingClientRect()
      return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1
    }),
  )
  expect(fits).toBe(true)
})

test('keeps original illustrated card if WebGL2 is not available', async ({ page }) => {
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
  const field = await summonFox(page)
  await expect(page.locator('.summon-canvas')).toHaveAttribute('data-state', 'fallback')
  await expect(field).not.toHaveAttribute('data-model-rendered', 'true')
  await expect(field.locator('.unit-face > .art')).toBeVisible()
  await press(field)
  await expect(field).toHaveAttribute('aria-pressed', 'true')
})

test('renders the standalone model from embedded bytes with no network', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    !!process.env.DEV_SERVER || browserName === 'webkit',
    'requires standalone WebGL2 production file',
  )
  const file = pathToFileURL(resolve('dist/gameh5-offline.html')).href
  const external: string[] = []
  page.on('request', (request) => {
    if (request.url() !== file && !request.url().startsWith('data:'))
      external.push(request.url().slice(0, 120))
  })
  await context.setOffline(true)
  const field = await summonFox(page, file)
  const supported = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  test.skip(!supported, 'requires WebGL2')
  await expect(field).toHaveAttribute('data-model-rendered', 'true', { timeout: 20000 })
  expect(external).toEqual([])
})
