import { button, expect, press, start, test, through, zone } from './driver'

test('plays a physical spell pop, two-sided trap turn, and summon seal without delaying actions', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    Math.random = () => 42 / 4294967296
  })
  const click = (name: string) => press(button(page, name))
  await page.goto('./')
  await click('Thiết lập trận đấu')
  await click('Hải Cơ')
  await click('Máy')
  await click('Nhanh ×2')
  await click('Xác nhận')
  await click('Vào trận')
  await expect(page.locator('.phase small')).toHaveText('Lượt 2', { timeout: 15000 })
  await click('Sổ Tơ')
  await click('Dùng phép')
  await expect(page.locator('.fx-spell')).toHaveCSS('animation-name', 'spell-stamp')
  // The effect is a presentation only; summon immediately while it is active.
  await click('Miên Dệt Nguyệt')
  await press(zone(page, 'unit-0-2'))
  await expect(page.locator('.fx-seal')).toHaveCSS('animation-name', 'seal-imprint')
  await expect(page.locator('.fx-trap .fx-flip-card')).toHaveCSS('animation-name', 'paper-flip')
  await expect(page.locator('.fx-flip-back')).toHaveCSS('backface-visibility', 'hidden')
  await expect(page.locator('.fx-flip-front')).toHaveCSS('backface-visibility', 'hidden')
  const reveal = await page.locator('.fx-trap').evaluate((el) => ({
    center: parseFloat((el as HTMLElement).style.top),
    height: (el as HTMLElement).offsetHeight,
  }))
  expect(reveal.center - reveal.height / 2).toBeGreaterThanOrEqual(8)
  if (process.env.CAPTURE && info.project.use.hasTouch) {
    await page.waitForTimeout(320)
    await page.screenshot({
      path: (process.env.CAPTURE_DIR ?? 'docs/screenshots') + '/trap-motion-mobile.jpg',
      type: 'jpeg',
      quality: 92,
      animations: 'allow',
    })
  }
  await expect(zone(page, 'unit-0-2')).toHaveClass(/occupied/)
  await click('Chiến đấu')
  await press(zone(page, 'unit-1-2'))
  await expect(page.locator('.life.s0 .lp b')).toHaveText('4000')
  await expect(page.locator('.ranks.s0 .spent-label')).toBeVisible()
})

test('shows separate attack, torn card, and LP cues at the true lane', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const s = await start(page, 'sun', 'wild', 700)
  await through(page, s, 5)
  await press(button(page, 'Chiến đấu'))
  if (!(await page.locator('.ranks.s0 .focused').count())) await press(zone(page, 'unit-0-0'))
  await expect(zone(page, 'unit-1-1').locator('.forecast')).toHaveText('−50 LP')
  await press(zone(page, 'unit-1-1'))
  await expect(page.locator('.strike-line')).toHaveCSS('animation-name', 'ink-strike')
  await expect(page.locator('.fx-shatter .card-fragment')).toHaveCount(3)
  await expect(page.locator('.life.s1 .damage')).toHaveText('−50')
  expect(
    await page
      .locator('.feed.compact li.damage')
      .evaluateAll(
        (rows) => rows.length > 0 && rows.every((row) => getComputedStyle(row).position !== 'absolute'),
      ),
  ).toBe(true)
  await expect(zone(page, 'unit-1-1')).toHaveClass(/vacant/)
  await expect(page.locator('.life.s1 .lp b')).toHaveText('3200')
  const shatterAt = await page.locator('.fx-shatter').evaluate((el) => {
    return {
      x: parseFloat((el as HTMLElement).style.left),
      y: parseFloat((el as HTMLElement).style.top),
    }
  })
  const lane = await zone(page, 'unit-1-1').boundingBox()
  expect(lane).not.toBeNull()
  expect(Math.abs(shatterAt.x - (lane!.x + lane!.width / 2))).toBeLessThan(2)
  expect(Math.abs(shatterAt.y - (lane!.y + lane!.height / 2))).toBeLessThan(2)
  if (process.env.CAPTURE && info.project.use.hasTouch) {
    await page.waitForTimeout(250)
    await page.screenshot({
      path: (process.env.CAPTURE_DIR ?? 'docs/screenshots') + '/strike-motion-mobile.jpg',
      type: 'jpeg',
      quality: 92,
      animations: 'allow',
    })
  }
})
