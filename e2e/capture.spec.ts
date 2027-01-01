import { button, expect, press, start, test, through, zone } from './driver'

// Explicit opt-in. Ordinary QA does not rewrite the published screenshots.
if (process.env.CAPTURE) {
  test('captures the real lobby, library, editor and a played mid-game board', async ({
    page,
  }, info) => {
    test.setTimeout(120000)
    const mobile = !!info.project.use.hasTouch
    const folder = process.env.CAPTURE_DIR ?? 'docs/screenshots'
    const shot = async (name: string) => {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((img) => img.decode()))
      })
      await page.mouse.move(1, 1)
      await page.screenshot({
        path: folder + '/' + name + (mobile ? '-mobile' : '') + '.jpg',
        type: 'jpeg',
        quality: 94,
        animations: 'disabled',
        timeout: 20000,
      })
    }
    const click = (name: string) => press(button(page, name))
    await page.goto('./', { waitUntil: 'networkidle' })
    await shot('lobby')
    if (!mobile) {
      await click('Bộ sưu tập')
      await shot('collection')
      await click('Miên Dệt Nguyệt')
      await shot('detail')
      await click('Đóng')
      await click('Xây bộ bài')
      await click('Nhật Vệ')
      await shot('builder')
    }
    const seed = await start(page, 'sun', 'wild', 700)
    const s = await through(page, seed, 5)
    expect(s.turn).toBe(5)
    await shot('battle')
    await click('Chiến đấu')
    if (!(await page.locator('.ranks.s0 .focused').count())) await press(zone(page, 'unit-0-4'))
    await expect(page.locator('.forecast').first()).toBeVisible()
    await shot('target')
    await click('Xem chi tiết')
    await expect(page.locator('.live-stats')).toBeVisible()
    await shot('stats')
  })
}
