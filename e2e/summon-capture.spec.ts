import { test, start, press, zone, expect } from './driver'
import { writeFile, mkdir } from 'node:fs/promises'

if (process.env.SUMMON_VIDEO) {
  test('records the actual WebGL summon from a real dealt card', async ({ page }, info) => {
    test.skip(!!info.project.use.hasTouch, 'capture desktop only')
    test.setTimeout(120000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1120, height: 700 })
    await page.clock.install()
    const s = await start(page, 'wild', 'sun', 700)
    const uid = s.players[0].hand.find((card) => card.id === 'wild-ly')!.uid
    const folder = process.env.CAPTURE_DIR ?? 'docs/screenshots'
    const frames = folder + '/frames'
    await mkdir(frames, { recursive: true })
    await press(page.locator('[data-hand="' + uid + '"]'))
    // Capture actual browser frames at stable simulated animation time. Headless
    // Chromium's screencast API does not consistently return frames on Linux.
    const stop = await page.evaluate(() => Date.now() + 80)
    await page.clock.pauseAt(stop)
    let count = 0
    const shot = async () => {
      const filename = 'frame-' + String(count++).padStart(4, '0') + '.jpg'
      await page.screenshot({ path: frames + '/' + filename, quality: 92, type: 'jpeg', timeout: 20000 })
    }
    await shot()
    await zone(page, 'unit-0-1').click({ force: true })
    for (let i = 0; i < 25; i++) {
      await page.clock.fastForward(100)
      await shot()
    }
    await expect(zone(page, 'unit-0-1')).toHaveAttribute('data-model-rendered', 'true', {
      timeout: 20000,
    })
    await writeFile(frames + '/timings.json', JSON.stringify({ count, stepMs: 100 }))
    await page.screenshot({ path: folder + '/summon-live.jpg', quality: 94, type: 'jpeg' })
  })
}
