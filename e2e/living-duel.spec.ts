import { button, expect, perform, press, start, test, through, verify, zone } from './driver'
import { play } from '../src/engine/match'
import type { Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import type { TimedCue } from '../src/ui/soundSynth'
const summon = { type: 'summon', uid: 0, lane: 0, stance: 'attack', mode: 'special' } as const
const attack = { type: 'attack', lane: 0, target: 3 } as const
const output = process.env.CAPTURE_DIR ?? 'docs/screenshots'
type Trace = Window & { __sfxTrace: TimedCue[] }
async function observe(page: Page) {
  await page.addInitScript(() => {
    const w = window as Trace
    w.__sfxTrace = []
    window.addEventListener('gameh5:sfx', (event) =>
      w.__sfxTrace.push((event as CustomEvent<TimedCue>).detail),
    )
  })
}
const readTrace = (page: Page) => page.evaluate(() => (window as Trace).__sfxTrace)
const resetTrace = (page: Page) =>
  page.evaluate(() => {
    ;(window as Trace).__sfxTrace = []
  })
async function opening(page: Page) {
  let s = await start(page, 'wild', 'gear', 33)
  for (const move of [
    { type: 'place', uid: 8, slot: 0 },
    { type: 'place', uid: 6, slot: 1 },
    { type: 'summon', uid: 2, lane: 3, stance: 'defense', mode: 'normal' },
    { type: 'end' },
  ] as const) {
    await perform(page, s, move)
    s = play(s, move)
  }
  return through(page, s, 3)
}

test('actual articulated idle, summon, sound-synchronized hit and destruction at LP 3950', async ({
  page,
}, info) => {
  test.setTimeout(150000)
  const film = !!process.env.LIVING_VIDEO && !info.project.use.hasTouch
  if (film) await page.setViewportSize({ width: 1200, height: 750 })
  await observe(page)
  let s = await opening(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await press(button(page, 'Bật âm thanh'))
  await resetTrace(page)
  const fox = zone(page, 'unit-0-0'),
    crab = zone(page, 'unit-1-3')
  const canvas = page.locator('.summon-canvas')
  const frames = output + '/living-frames'
  if (film) await mkdir(frames, { recursive: true })
  await press(page.locator('[data-hand="0"]'))
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 70))
  let count = 0
  const origin = await page.evaluate(() => performance.now())
  let summoningAt: number | null = null,
    contactAt: number | null = null
  const shot = async () => {
    if (film)
      await page.screenshot({
        path: frames + '/frame-' + String(count++).padStart(4, '0') + '.jpg',
        type: 'jpeg',
        quality: 92,
        timeout: 20000,
      })
  }
  const step = async () => {
    await page.clock.fastForward(100)
    if (film) {
      const now = await page.evaluate(() => performance.now())
      if ((await canvas.getAttribute('data-contact-fired')) === 'true' && contactAt === null)
        contactAt = now
      await page.evaluate(
        ({ summonTime, contactTime }) => {
          const sample = (selector: string, ms: number | null) => {
            if (ms === null) return
            document.querySelectorAll(selector).forEach((node) => {
              node.getAnimations().forEach((anim) => {
                anim.pause()
                anim.currentTime = ms
              })
            })
          }
          sample('.fx-seal,.fx-summon-ink,.fx-summon-ink .fleck', summonTime)
          sample(
            '.fx-model-clash .clash-impact,.fx-model-clash .card-fragment,.fx-model-clash .ink-flecks .fleck,.fx-model-clash .impact-beat,.life > .damage',
            contactTime,
          )
        },
        {
          summonTime: summoningAt === null ? null : now - summoningAt,
          contactTime: contactAt === null ? null : now - contactAt,
        },
      )
    }
    await shot()
  }
  await shot()
  for (let i = 0; i < 3; i++) await step()
  summoningAt = await page.evaluate(() => performance.now())
  await fox.click({ force: true })
  const anglesFox = new Set<string>(),
    anglesCrab = new Set<string>()
  let idleFrames = 0
  for (let i = 0; i < (film ? 57 : 75); i++) {
    await step()
    // Real GLTF fetch/decode uses native browser tasks outside Playwright's fake clock.
    if (!film) await new Promise((resolve) => setTimeout(resolve, 30))
    if (
      (await fox.getAttribute('data-rig')) === 'idle' &&
      (await crab.getAttribute('data-rig')) === 'idle'
    ) {
      const f = await fox.getAttribute('data-joint-angle'),
        c = await crab.getAttribute('data-joint-angle')
      if (f !== null) anglesFox.add(f)
      if (c !== null) anglesCrab.add(c)
      idleFrames++
      if (process.env.CAPTURE && idleFrames === 2)
        await page.screenshot({
          path: output + '/living-idle-a-' + info.project.name + '.jpg',
          type: 'jpeg',
          quality: 94,
        })
      if (process.env.CAPTURE && idleFrames === 5)
        await page.screenshot({
          path: output + '/living-idle-b-' + info.project.name + '.jpg',
          type: 'jpeg',
          quality: 94,
        })
    }
  }
  await expect(fox).toHaveAttribute('data-model-rendered', 'true')
  await expect(crab).toHaveAttribute('data-model-rendered', 'true')
  expect(anglesFox.size).toBeGreaterThan(2)
  expect(anglesCrab.size).toBeGreaterThan(2)
  s = play(s, summon)
  await verify(page, s)
  let trace = await readTrace(page)
  expect(trace.some((e) => e.cue === 'summon-wild')).toBe(true)
  await button(page, 'Chiến đấu').click({ force: true })
  s = play(s, { type: 'battle' })
  await step()
  if ((await fox.getAttribute('aria-pressed')) !== 'true') await fox.click({ force: true })
  for (let i = 0; i < 5; i++) await step()
  await crab.click({ force: true })
  let contact = false,
    defeat = false,
    shotContact = false
  for (let i = 0; i < 12; i++) {
    await step()
    if ((await canvas.getAttribute('data-clash-defender')) === 'defeated') defeat = true
    if ((await canvas.getAttribute('data-clash')) === 'contact') {
      contact = true
      if (defeat && !shotContact && process.env.CAPTURE) {
        await page.screenshot({
          path: output + '/living-impact-' + info.project.name + '.jpg',
          type: 'jpeg',
          quality: 95,
        })
        shotContact = true
      }
    }
  }
  expect(contact && defeat).toBe(true)
  await verify(page, play(s, attack))
  await expect(zone(page, 'unit-1-3')).toHaveClass(/vacant/)
  await expect(page.locator('.life.s1 .lp b')).toHaveText('3950')
  for (let i = 0; i < 12; i++) await step()
  trace = await readTrace(page)
  const wind = trace.find((e) => e.cue === 'attack-wild'),
    hit = trace.find((e) => e.cue === 'contact-wild')
  expect(wind).toBeTruthy()
  expect(hit).toBeTruthy()
  expect(hit!.ms - wind!.ms).toBeGreaterThanOrEqual(190)
  expect(hit!.ms - wind!.ms).toBeLessThanOrEqual(500)
  expect(trace.filter((e) => e.cue === 'contact-wild')).toHaveLength(1)
  expect(trace.some((e) => e.cue === 'shatter')).toBe(true)
  expect(trace.some((e) => e.cue === 'damage')).toBe(true)
  if (process.env.CAPTURE)
    await page.screenshot({
      path: output + '/living-after-' + info.project.name + '.jpg',
      type: 'jpeg',
      quality: 95,
    })
  if (film)
    await writeFile(
      output + '/living-audio-timeline.json',
      JSON.stringify(
        {
          durationMs: count * 100,
          frames: count,
          events: trace.filter((e) => e.ms >= origin).map((e) => ({ ...e, ms: e.ms - origin })),
        },
        null,
        2,
      ),
    )
})

test('mute and WebGL fallback preserve the same legal damage without an attack sound', async ({
  page,
}) => {
  await observe(page)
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
  await expect(page.locator('.summon-canvas')).toHaveAttribute('data-state', 'fallback')
  await perform(page, s, { type: 'battle' })
  s = play(s, { type: 'battle' })
  await resetTrace(page)
  await perform(page, s, attack)
  await verify(page, play(s, attack))
  await page.waitForTimeout(450)
  expect(
    (await readTrace(page)).filter(
      (e) => e.cue.startsWith('attack') || e.cue.startsWith('contact') || e.cue === 'damage',
    ),
  ).toEqual([])
  await expect(page.locator('.life.s1 .lp b')).toHaveText('3950')
})

test('actual Xoáy Neo trap cancels strike: guard sound and no normal impact or LP hit', async ({
  page,
}) => {
  await observe(page)
  // A specific real rule-seeded opening; only UI actions drive this match.
  let s = await start(page, 'wild', 'gear', 194)
  s = await through(page, s, 3)
  const normal = { type: 'summon', uid: 4, lane: 4, stance: 'attack', mode: 'normal' } as const
  await perform(page, s, normal)
  s = play(s, normal)
  await perform(page, s, { type: 'battle' })
  s = play(s, { type: 'battle' })
  await press(button(page, 'Bật âm thanh'))
  await resetTrace(page)
  const strike = { type: 'attack', lane: 3, target: 4 } as const
  await perform(page, s, strike)
  const result = play(s, strike)
  await verify(page, result)
  expect(result.log.slice(s.log.length).some((e) => e.type === 'cancel')).toBe(true)
  await page.waitForTimeout(550)
  const names = (await readTrace(page)).map((e) => e.cue)
  expect(names).toContain('trap')
  expect(names).toContain('guard')
  expect(
    names.includes('damage') || names.includes('shatter') || names.some((c) => c.startsWith('contact-')),
  ).toBe(false)
  await expect(page.locator('.life.s1 .lp b')).toHaveText(String(s.players[1].lp))
})
