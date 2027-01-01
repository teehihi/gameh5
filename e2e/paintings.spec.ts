import { cards } from '../src/engine/catalog'
import { button, expect, press, test } from './driver'

test('decodes 44 unique atlas cells and browses unframed paintings, preserving the current card', async ({
  page,
}, info) => {
  test.setTimeout(90000)
  const mobile = info.project.use.hasTouch
  const path = process.env.CAPTURE_DIR ?? 'docs/screenshots'
  const capture = async (name: string) => {
    if (process.env.CAPTURE)
      await page.screenshot({
        path: path + '/' + name + (mobile ? '-mobile' : '') + '.jpg',
        type: 'jpeg',
        quality: 94,
        animations: 'disabled',
      })
  }
  const click = (name: string) => press(button(page, name))
  await page.goto('./')
  await click('Bộ sưu tập')
  const prints = page.locator('.card-grid .tile-paint .art')
  await expect(prints).toHaveCount(cards.length)
  const actual = await prints.evaluateAll(async (items) => {
    const cache = new Map<string, HTMLImageElement>()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 24
    const ctx = canvas.getContext('2d')!
    const cells = []
    for (const item of items) {
      const print = item.querySelector('i')!
      const css = getComputedStyle(print)
      const url = css.backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)?.[1]
      if (!url) throw new Error('Missing painted face ' + item.getAttribute('data-art'))
      let img = cache.get(url)
      if (!img) {
        img = new Image()
        img.src = url
        await img.decode()
        cache.set(url, img)
      }
      const [x, y] = css.backgroundPosition.split(' ').map(parseFloat)
      const [cols, rows] = css.backgroundSize.split(' ').map((s) => parseFloat(s) / 100)
      const w = img.naturalWidth / cols,
        h = img.naturalHeight / rows
      const column = Math.round((x * (cols - 1)) / 100)
      const row = Math.round((y * (rows - 1)) / 100)
      ctx.drawImage(img, column * w, row * h, w, h, 0, 0, 24, 24)
      const sample = ctx.getImageData(0, 0, 24, 24).data
      cells.push({
        id: item.getAttribute('data-art'),
        column,
        row,
        w,
        h,
        signature: sample.reduce((hash, v) => (Math.imul(hash, 31) + v) | 0, 0),
        sheet: new URL(url).pathname.split('/').pop(),
        covers:
          print.getBoundingClientRect().width >= item.clientWidth - 0.5 &&
          print.getBoundingClientRect().height >= item.clientHeight - 0.5,
      })
    }
    return cells
  })
  expect(new Set(actual.map((c) => c.signature)).size).toBe(44)
  expect(actual).toHaveLength(44)
  for (const [i, c] of cards.entries()) {
    expect(actual[i]).toMatchObject({
      id: c.id,
      row: c.art.row,
      column: c.art.column,
      sheet: c.art.sheet + '.webp',
      covers: true,
    })
    expect(actual[i].w).toBe(actual[i].h)
    expect(actual[i].w).toBeGreaterThanOrEqual(400)
  }
  await click('Miên Dệt Nguyệt')
  await click('Xem tranh')
  await expect(page.locator('.painting-print .art')).toHaveAttribute('data-art', 'moon-mien')
  await click('Lá trước')
  await expect(page.locator('.painting .modal-head h2')).toHaveText(cards.at(-1)!.name)
  await page.keyboard.press('ArrowRight')
  await click('Lá sau')
  await expect(page.locator('.painting .modal-head h2')).toHaveText('Nhạc Sư Tơ Bạc')
  await capture('painting')
  if (mobile) {
    for (const [width, height] of [
      [568, 320],
      [667, 375],
      [320, 568],
      [390, 844],
      [844, 390],
      [932, 430],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(page.locator('.painting-print')).toBeInViewport({ ratio: 0.98 })
      await expect(button(page, 'Về lá bài')).toBeInViewport({ ratio: 0.95 })
    }
  }
  await click('Về lá bài')
  await expect(page.locator('.detail-copy h3')).toHaveText('Nhạc Sư Tơ Bạc')
  await click('Đóng')
  await expect(page.locator('.card-detail')).toHaveCount(0)
})
