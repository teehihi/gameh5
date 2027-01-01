import { expect, press, button, start, test, through, zone } from './driver'
import type { Page } from '@playwright/test'

const sizes = [
  { width: 1440, height: 900 },
  { width: 932, height: 430 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]
async function fits(page: Page, selector: string) {
  return page.locator(selector).evaluateAll((elements) =>
    elements.every((element) => {
      const r = element.getBoundingClientRect()
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= -1 &&
        r.top >= -1 &&
        r.right <= innerWidth + 1 &&
        r.bottom <= innerHeight + 1
      )
    }),
  )
}
async function clearTouchTargets(page: Page, selector: string) {
  return page.locator(selector).evaluateAll((elements) =>
    elements.every((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    }),
  )
}

test('keeps the table, complete enemy hand, and named cards on screen through every viewport', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  const seed = await start(page, 'sun', 'wild', 700)
  await through(page, seed, 5)
  const capture = async (name: string, width: number, height: number) => {
    if (!process.env.CAPTURE || !info.project.use.hasTouch) return
    await page.screenshot({
      path:
        (process.env.CAPTURE_DIR ?? 'docs/screenshots') +
        '/' +
        name +
        '-' +
        width +
        'x' +
        height +
        '.jpg',
      type: 'jpeg',
      quality: 91,
      animations: 'disabled',
    })
  }
  for (const size of sizes) {
    await page.setViewportSize(size)
    const name = size.width + 'x' + size.height
    await expect(page.locator('.opponent-hand')).toHaveAttribute('aria-label', 'Máy cầm 1 lá')
    await expect(page.locator('.enemy-hand-count')).toContainText('1 lá')
    expect(await fits(page, '.opponent-hand .card-back'), 'enemy backs ' + name).toBe(true)
    expect(
      await fits(page, '.arena .duel-table, .unit-slot, .support-slot, .hand-card'),
      'board and hand ' + name,
    ).toBe(true)
    expect(
      await clearTouchTargets(page, '.unit-slot.occupied, .commands button:not(:disabled)'),
      'main controls ' + name,
    ).toBe(true)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    expect(overflow, 'document overflow ' + name).toBe(false)
    if (size.width > size.height) {
      const width = await page
        .locator('.duel-table')
        .evaluate((e) => e.getBoundingClientRect().width / innerWidth)
      expect(width, 'field share ' + name).toBeGreaterThan(0.5)
    }
    await capture('battle', size.width, size.height)
  }
  await page.setViewportSize({ width: 844, height: 390 })
  await press(button(page, 'Chiến đấu'))
  if (!(await page.locator('.ranks.s0 .focused').count())) await press(zone(page, 'unit-0-4'))
  await expect(page.locator('.arena')).toHaveClass(/choosing-target/)
  await expect(page.locator('.forecast')).toHaveCount(2)
  for (const size of sizes) {
    await page.setViewportSize(size)
    const name = size.width + 'x' + size.height
    expect(
      await fits(page, '.forecast, .attacker-label, .tide-line .current, .tide-line .next'),
      'target forecasts ' + name,
    ).toBe(true)
    expect(await clearTouchTargets(page, '.unit-slot.hostile'), 'target tap ' + name).toBe(true)
    await expect(page.locator('.tide-line .next')).toContainText('Kế tiếp')
    await capture('target', size.width, size.height)
  }
  await page.setViewportSize({ width: 568, height: 320 })
  await press(zone(page, 'unit-1-0'))
  await expect(page.locator('.ranks.s0 .spent-label')).toBeVisible()
  await expect(page.locator('.arena')).not.toHaveClass(/choosing-target/)
  await expect(page.locator('.fx')).toHaveCSS('display', 'none')
})
