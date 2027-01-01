import { test, expect, button, press, start, through, zone } from './driver'
import { type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const messages: string[] = []
  errors.set(page, messages)
  page.on('pageerror', (e) => messages.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') messages.push(msg.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) messages.push(r.status() + ' ' + r.url())
  })
})
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([])
})

for (const [me, foe, seed] of [
  ['moon', 'sun', 93],
  ['wild', 'gear', 178],
  ['sun', 'wild', 509],
  ['gear', 'moon', 670],
] as const) {
  test('plays ' + me + ' to victory from the lobby and starts a rematch', async ({ page }) => {
    const s = await start(page, me, foe, seed)
    await expect(button(page, 'Chiến đấu')).toBeDisabled()
    const finished = await through(page, s)
    expect(finished.result?.winner).toBe(0)
    expect(finished.log.some((e) => e.type === 'trap')).toBe(true)
    await press(button(page, 'Xem lại lịch sử'))
    await expect(page.locator('.feed .trap').first()).toBeVisible()
    await press(button(page, 'Đóng'))
    await press(button(page, 'Đấu lại'))
    await expect(page.locator('.phase small')).toHaveText('Lượt 1')
    await expect(page.locator('.hand-card')).toHaveCount(5)
  })
}

test('inspects, filters, edits, persists, restores, and discards a draft', async ({ page }) => {
  await page.goto('./')
  const click = (name: string) => press(button(page, name))
  await click('Xem bộ bài')
  await expect(page.locator('.deck-inspect button')).toHaveCount(11)
  await click('Đóng')
  await click('Bộ sưu tập')
  await expect(page.locator('.card-grid .tile')).toHaveCount(44)
  await click('Phép')
  await expect(page.locator('.card-grid .tile')).toHaveCount(12)
  await click('Dệt Trăng')
  await page.getByRole('textbox').fill('guong nguyet')
  await expect(page.locator('.card-grid .tile')).toHaveCount(1)
  await click('Gương Nguyệt')
  await expect(page.locator('.detail-copy')).toContainText('+150 ATK/DEF')
  await click('Đóng')
  await click('Xây bộ bài')
  await press(button(page, 'Bớt Thỏ Se Chỉ').first())
  await expect(button(page, 'Lưu bộ bài')).toBeDisabled()
  await click('Đấu trường')
  await click('Ở lại')
  await press(button(page, 'Thêm Hạc Giấy Đêm').first())
  await click('Lưu bộ bài')
  await expect(page.getByRole('status')).toHaveText('Đã lưu bộ bài.')
  await page.reload()
  await expect(page.locator('.custom-stamp')).toHaveCount(1)
  await click('Xây bộ bài')
  await click('Khôi phục bộ gốc')
  await click('Đồng ý')
  await click('Lưu bộ bài')
  await click('Về đấu trường')
  await expect(page.locator('.custom-stamp')).toHaveCount(0)
  await click('Xây bộ bài')
  await press(button(page, 'Bớt Thỏ Se Chỉ').first())
  await click('Đấu trường')
  await click('Rời đi')
  await expect(page.locator('.custom-stamp')).toHaveCount(0)
})

test('offers guard choice, concealed trap, pause, history and surrender', async ({ page }) => {
  await start(page, 'moon', 'wild', 858993459)
  await press(page.locator('.hand-card.playable:has(.unit)').first())
  await press(button(page, 'Thủ'))
  await press(zone(page, 'unit-0-1'))
  await expect(zone(page, 'unit-0-1')).toHaveClass(/defense/)
  await press(page.locator('.hand-card.playable:has(.trap)').first())
  await press(zone(page, 'support-0-0'))
  await expect(zone(page, 'support-0-0')).toHaveClass(/facedown/)
  await press(button(page, 'Nhật ký trận đấu'))
  await expect(page.locator('dialog .feed')).toContainText('Đặt úp một bẫy.')
  await press(button(page, 'Đóng'))
  await press(button(page, 'Tạm dừng'))
  await press(button(page, 'Đầu hàng'))
  await press(button(page, 'Đầu hàng'))
  await expect(page.getByRole('heading', { name: 'Thất bại' })).toBeVisible()
  await press(button(page, 'Về sảnh'))
  await expect(button(page, 'Vào trận')).toBeVisible()
})

test('going second draws once, exposes two traps separately and explains live ATK and DEF', async ({
  page,
}) => {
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
  await expect(page.locator('.hand-card')).toHaveCount(6)
  await expect(zone(page, 'deck-0').locator('b')).toHaveText('18')
  await expect(page.locator('.s1 .facedown')).toHaveCount(2)
  await expect(
    page.getByRole('button', { name: /Cột Triều phải trong cộng 200, tiếp theo phải ngoài/ }),
  ).toBeVisible()
  await click('Miên Dệt Nguyệt')
  await expect(page.locator('.action-text')).toContainText('Đã dùng phép')
  await click('Sổ Tơ')
  await click('Dùng phép')
  await click('Miên Dệt Nguyệt')
  await press(zone(page, 'unit-0-3'))
  await expect(page.locator('.s1 .facedown')).toHaveCount(1)
  await expect(page.locator('.normal-state')).toContainText('Còn 1 lần gọi thường')
  await press(zone(page, 'unit-0-3'))
  await click('Xem chi tiết')
  const table = page.getByRole('table', { name: 'Chỉ số trên sân' })
  await expect(table).toContainText('Cột Triều')
  await expect(table).toContainText('Xích Quá Tải')
  await expect(table).not.toContainText('Xoáy Neo')
  await expect(table.locator('tfoot td')).toHaveText(['1550', '1050'])
  await click('Đóng')
  await click('Chiến đấu')
  await press(zone(page, 'unit-1-3'))
  await expect(page.locator('.s1 .facedown')).toHaveCount(0)
  await expect(page.locator('.life.s0 .lp b')).toHaveText('4000')
  await expect(page.locator('.ranks.s0 .spent-label')).toBeVisible()
  await click('Nhật ký trận đấu')
  await expect(page.locator('dialog .feed .trap')).toHaveCount(2)
  await expect(page.locator('dialog .feed')).toContainText('Chặn đòn đánh.')
})

test('handles a real pointer drag and rejects a wrong row', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'covered by touchscreen case')
  await start(page, 'moon', 'wild', 858993459)
  const source = page.locator('.hand-card.playable:has(.unit)').first()
  await source.dragTo(zone(page, 'support-0-0'), { steps: 12 })
  await expect(page.locator('.hand-card')).toHaveCount(5)
  await source.dragTo(zone(page, 'unit-0-4'), { steps: 14 })
  await expect(zone(page, 'unit-0-4')).toHaveClass(/occupied/)
  await expect(page.locator('.hand-card')).toHaveCount(4)
})

test('drags via touch input', async ({ page, browserName }, info) => {
  test.skip(
    !info.project.use.hasTouch || browserName !== 'chromium',
    'uses Chromium touchscreen protocol',
  )
  await start(page, 'moon', 'wild', 858993459)
  const client = await page.context().newCDPSession(page)
  const from = await page.locator('.hand-card.playable:has(.unit)').first().boundingBox()
  const to = await zone(page, 'unit-0-4').boundingBox()
  if (!from || !to) throw new Error('missing drag endpoint')
  const x = from.x + from.width / 2,
    y = from.y + from.height / 2
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 15; i++)
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: x + ((to.x + to.width / 2 - x) * i) / 15, y: y + ((to.y + to.height / 2 - y) * i) / 15 },
      ],
    })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(zone(page, 'unit-0-4')).toHaveClass(/occupied/)
})

test('pauses the clock in the guide and times out at 90 seconds', async ({ page }) => {
  await page.clock.install()
  await start(page, 'moon', 'wild', 42)
  await press(button(page, 'Hướng dẫn'))
  const time = await page.getByRole('timer', { includeHidden: true }).textContent()
  await page.clock.fastForward(120000)
  expect(await page.getByRole('timer', { includeHidden: true }).textContent()).toBe(time)
  await press(button(page, 'Đóng'))
  await page.clock.fastForward(90500)
  await expect(page.locator('.phase small')).toHaveText('Lượt 2')
  await press(button(page, 'Nhật ký trận đấu'))
  await expect(page.locator('dialog .feed')).toContainText('Hết giờ')
})

test('ending from a paused confirmation never charges that wait to either player', async ({ page }) => {
  await page.clock.install()
  await start(page, 'moon', 'wild', 858993459)
  await press(button(page, 'Kết lượt'))
  await expect(button(page, 'Kết lượt ngay')).toBeVisible()
  await page.clock.fastForward(200000)
  await press(button(page, 'Kết lượt ngay'))
  await expect(page.locator('.phase small')).toHaveText('Lượt 2')
  await press(button(page, 'Nhật ký trận đấu'))
  await expect(page.locator('dialog .feed')).not.toContainText('Hết giờ')
  await expect(page.locator('dialog .feed')).toContainText('Kết thúc lượt.')
})

test('reopens cached production game offline with all card artwork', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(!!process.env.DEV_SERVER, 'requires a production service worker')
  // Start and stop a real, isolated origin. In particular, WebKit's simulated
  // offline mode can suppress navigation itself, including cache-only loads.
  const { preview } = await import('vite')
  const origin = await preview({
    configFile: false,
    logLevel: 'error',
    base: '/gameh5/',
    preview: { host: '127.0.0.1', port: 0 },
  })
  try {
    const address = origin.httpServer.address()
    if (!address || typeof address === 'string') throw new Error('Missing preview port')
    await page.goto('http://127.0.0.1:' + address.port + '/gameh5/', { waitUntil: 'networkidle' })
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === 'activated',
      undefined,
      { timeout: 15000 },
    )
  } finally {
    await origin.close()
  }
  expect(origin.httpServer.listening).toBe(false)
  if (browserName === 'chromium') await context.setOffline(true)
  await page.reload({ waitUntil: 'load' })
  await press(button(page, 'Bộ sưu tập'))
  await expect(page.locator('.tile')).toHaveCount(44)
  const loaded = await page.evaluate(async () =>
    Promise.all(
      ['allies', 'companions', 'rites', 'captains', 'harbor'].map(async (file) => {
        const img = new Image()
        img.src = './art/' + file + '.webp'
        await img.decode()
        return img.naturalWidth > 0
      }),
    ),
  )
  expect(loaded.every(Boolean)).toBe(true)
  await expect
    .poll(() =>
      page
        .locator('.tile .mark use')
        .first()
        .evaluate((el) => (el as SVGUseElement).getBBox().width),
    )
    .toBeGreaterThan(0)
  await press(button(page, 'Đấu trường'))
  await press(button(page, 'Vào trận'))
  await expect(page.locator('.hand-card')).toHaveCount(5)
  await context.setOffline(false)
})

test('plays a full match directly from the standalone file with no network', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(!!process.env.DEV_SERVER, 'requires the standalone production build')
  const file = pathToFileURL(resolve('dist/gameh5-offline.html')).href
  const extra: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url !== file && !url.startsWith('data:')) extra.push(url.slice(0, 120))
  })
  // WebKit's offline emulator rejects even a blank file:// navigation. Block
  // HTTP(S) for that navigation, then use the offline flag during gameplay.
  if (browserName === 'webkit') await context.route(/^https?:\/\//, (route) => route.abort())
  else await context.setOffline(true)
  const s = await start(page, 'wild', 'gear', 178, file)
  if (browserName === 'webkit') await context.setOffline(true)
  const artwork = await page.evaluate(async () => {
    const urls = new Set(
      [...document.querySelectorAll('.art > i, .tile-frame, .harbor, .duel-table, .card-back')]
        .map((el) => getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1])
        .filter((url): url is string => !!url),
    )
    for (const url of urls) {
      if (!url.startsWith('data:image/')) throw new Error('External image')
      const img = new Image()
      img.src = url
      await img.decode()
    }
    await document.fonts.ready
    return urls.size
  })
  expect(artwork).toBeGreaterThanOrEqual(6)
  await expect
    .poll(() =>
      page
        .locator('svg.mark use')
        .first()
        .evaluate((el) => (el as SVGUseElement).getBBox().width),
    )
    .toBeGreaterThan(0)
  const done = await through(page, s)
  expect(done.result?.winner).toBe(0)
  expect(extra).toEqual([])
  await context.setOffline(false)
})

test('keeps summon options and turn controls reachable across rotation with motion enabled', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 667, height: 375 })
  await start(page, 'moon', 'wild', 12)
  const click = (name: string) => press(button(page, name))
  const inFrame = async () => {
    await expect
      .poll(() =>
        page.locator('.console button:visible').evaluateAll((buttons) => {
          return buttons
            .filter((b) => {
              const box = b.getBoundingClientRect()
              return (
                box.top < -1 ||
                box.bottom > innerHeight + 1 ||
                box.left < -1 ||
                box.right > innerWidth + 1
              )
            })
            .map((b) => b.getAttribute('aria-label') ?? b.textContent)
        }),
      )
      .toEqual([])
  }
  await click('Sổ Tơ')
  await click('Dùng phép')
  await click('Hạc Giấy Đêm')
  await expect(button(page, 'Đặc biệt')).toHaveAttribute('aria-pressed', 'true')
  await inFrame()
  await page.setViewportSize({ width: 320, height: 568 })
  await inFrame()
  await click('Thường')
  await click('Thủ')
  await press(zone(page, 'unit-0-2'))
  await expect(zone(page, 'unit-0-2')).toHaveClass(/defense/)
  await expect(page.locator('.fx-seal')).toHaveCSS('animation-name', 'seal-imprint')
  await expect(page.locator('.normal-state')).toContainText('Đã gọi thường')
  await inFrame()
  await page.setViewportSize({ width: 390, height: 844 })
  await inFrame()
  await click('Tạm dừng')
  await click('Tiếp tục')
  await page.setViewportSize({ width: 568, height: 320 })
  await press(zone(page, 'unit-0-2'))
  await click('Xem chi tiết')
  await expect(page.locator('.live-stats tfoot td')).toHaveText(['1150', '1050'])
  await click('Đóng')
  await click('Hủy chọn')
  await inFrame()
})
