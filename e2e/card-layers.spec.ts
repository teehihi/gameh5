import { button, expect, press, test } from './driver'

test.use({ deviceScaleFactor: process.env.CAPTURE_DIR ? 3 : 1 })
test('L08 keeps alpha layers separate and badges flush on all card types', async ({ page }, info) => {
  const mobile = info.project.use.hasTouch
  test.setTimeout(process.env.CAPTURE_DIR ? 240_000 : 90_000)
  await page.addInitScript(() => {
    Math.random = () => 178 / 4294967296
  })
  await page.goto('./')
  await press(button(page, 'Bộ sưu tập'))
  const faces = page.locator('.card-grid .tile')
  await expect(faces).toHaveCount(44)
  await expect(faces.locator('.tile-school, .rarity, .card-tag')).toHaveCount(0)
  await expect(faces.locator('.kind-name', { hasText: 'Bài Phép' })).toHaveCount(12)
  await expect(faces.locator('.kind-name', { hasText: 'Bài Bẫy' })).toHaveCount(8)
  await expect(faces.locator('.stats')).toHaveCount(24)
  await page.evaluate(() => document.fonts.ready)
  for (const tag of ['N', 'R', 'SR', 'SSR', 'UR']) {
    await page.goto('./?preview=card&tag=' + tag)
    if (!(await faces.count())) await press(button(page, 'Bộ sưu tập'))
    await expect(faces.locator('[data-tag="' + tag + '"]')).toHaveCount(44)
    await page.evaluate(() => document.fonts.ready)
    const boxes = await faces.evaluateAll(async (nodes) => {
      const urls = new Set<string>()
      const data = nodes.map((node) => {
        const tag = node.querySelector('.card-tag')!
        const face = node.getBoundingClientRect()
        const label = node.querySelector('.tile-name')!
        const mark = tag.getBoundingClientRect()
        for (const layer of [
          tag,
          node.querySelector('.tile-frame')!,
          node.querySelector('.art')!,
          node.querySelector('.art i')!,
        ]) {
          const url = getComputedStyle(layer).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)?.[1]
          if (!url) throw new Error('Missing layer ' + layer.className)
          urls.add(url)
        }
        return {
          left: mark.left - face.left,
          y: (mark.top - face.top) / face.height,
          w: mark.width / face.width,
          overflow: label.scrollWidth - label.clientWidth,
        }
      })
      await Promise.all(
        [...urls].map(async (url) => {
          const im = new Image()
          im.src = url
          await im.decode()
        }),
      )
      return data
    })
    for (const box of boxes) {
      expect(Math.abs(box.left)).toBeLessThan(0.25)
      expect(box.y).toBeCloseTo(0.208, 2)
      expect(box.w).toBeCloseTo(0.249, 2)
      expect(box.overflow).toBeLessThanOrEqual(1)
    }
    if (process.env.CAPTURE_DIR && mobile) {
      const root = process.env.CAPTURE_DIR
      await press(button(page, 'Công Lưu Ly'))
      await expect(page.locator('.detail-meta')).toContainText('Vân Lộc')
      await page
        .locator('.large-wrap .tile')
        .screenshot({ path: root + '/card-' + tag + '.png', animations: 'disabled' })
      if (tag === 'SR') await page.screenshot({ path: root + '/detail.png', animations: 'disabled' })
      await press(button(page, 'Đóng'))
      await press(button(page, 'Đấu trường'))
      await press(button(page, 'Vào trận'))
      const hand = page.locator('.hand-card .tile').first()
      await expect(hand).toBeVisible()
      for (const height of [375, 479]) {
        await page.setViewportSize({ width: height === 375 ? 812 : 1024, height })
        await expect
          .poll(async () => Math.round((await hand.boundingBox())!.width))
          .toBe(height === 375 ? 58 : 74)
        await hand.screenshot({
          path: root + '/hand-' + height + '-' + tag + '.png',
          animations: 'disabled',
        })
        if (tag === 'SR' && height === 375)
          await page.screenshot({ path: root + '/hand.png', animations: 'disabled' })
      }
      await page.setViewportSize({ width: 844, height: 390 })
    }
  }
})
