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
        const layer = node.querySelector('.art')!.getBoundingClientRect()
        const subject = node.querySelector('.art i')!.getBoundingClientRect()
        if (
          Math.abs(subject.y + subject.height / 2 - (layer.y + layer.height / 2)) > 0.25 ||
          Math.abs(subject.x + subject.width / 2 - (layer.x + layer.width / 2)) > 0.25 ||
          subject.height * 0.926 > layer.height + 0.25
        )
          throw new Error('Clipped illustration ' + label.textContent)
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

test('VIP and energy are independent, centered and reserved for units', async ({ page }, info) => {
  test.setTimeout(120000)
  await page.addInitScript(() => {
    Math.random = () => 178 / 4294967296
  })
  for (const frame of ['normal', 'vip']) {
    await page.goto('./?preview=card&tag=SR&frame=' + frame + '&energy=5')
    await press(button(page, 'Bộ sưu tập'))
    await expect(page.locator('.card-grid .energy-rail')).toHaveCount(24)
    await expect(page.locator('.card-grid .energy-rail i')).toHaveCount(120)
    await expect(page.locator('.card-grid [data-frame="vip"]')).toHaveCount(frame === 'vip' ? 24 : 0)
    await expect(page.locator('.tile:is(.spell,.trap) :is(.energy-rail,.stats)')).toHaveCount(0)
    const card = page.locator('.card-grid .tile.unit').first()
    const center = await card.evaluate((el) => {
      const tile = el.getBoundingClientRect()
      const bolt = el.querySelector('.energy-rail i:last-child')!.getBoundingClientRect()
      return {
        x: (bolt.right - tile.left) / tile.width,
        y: (bolt.y + bolt.height / 2 - tile.top) / tile.height,
        ratio: bolt.width / bolt.height,
      }
    })
    expect(center.x).toBeCloseTo(0.946, 2)
    expect(center.y).toBeCloseTo(frame === 'vip' ? 0.1474 : 0.1405, 2)
    expect(center.ratio).toBeCloseTo(1, 1)
    const root = process.env.CAPTURE_DIR
    if (root && info.project.use.hasTouch) {
      await page.evaluate(() => document.fonts.ready)
      for (const [id, name] of [
        ['fox', 'Hồ Ly Chuông Ngọc'],
        ['spell', 'Sáo Gọi Bầy'],
        ['trap', 'Mắt Rừng'],
      ]) {
        if (frame === 'normal' && id !== 'fox') continue
        await press(button(page, name))
        await page
          .locator('.large-wrap .tile')
          .screenshot({ path: root + '/' + frame + '-' + id + '.png', animations: 'disabled' })
        await press(button(page, 'Đóng'))
      }
      await press(button(page, 'Đấu trường'))
      await press(button(page, 'Vào trận'))
      const hand = page.locator('.hand-card .tile.unit').first()
      await expect(hand).toBeVisible()
      for (const height of [375, 479]) {
        await page.setViewportSize({ width: height === 375 ? 812 : 1024, height })
        await expect
          .poll(async () => Math.round((await hand.boundingBox())!.width))
          .toBe(height === 375 ? 58 : 74)
        await hand.screenshot({
          path: root + '/' + frame + '-hand-' + height + '.png',
          animations: 'disabled',
        })
        if (height === 375)
          await page.screenshot({ path: root + '/' + frame + '-phone.png', animations: 'disabled' })
      }
      await page.setViewportSize({ width: 844, height: 390 })
    }
  }
})
