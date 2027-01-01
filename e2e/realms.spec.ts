import { button, expect, perform, press, start, test, through, verify, zone } from './driver'
import { catalog, factions, schools } from '../src/engine/catalog'
import { chronicles, cardOrigin } from '../src/engine/realms'
import { LANES, SLOTS } from '../src/engine/model'
import { legal } from '../src/engine/rules'
import { play } from '../src/engine/match'
import { choose } from '../src/engine/ai'

const output = process.env.CAPTURE_DIR ?? 'docs/screenshots'
const sizes = [
  { width: 1440, height: 900 },
  { width: 932, height: 430 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]

test('explores three coherent linked chapters and actual card lore in every deck', async ({
  page,
}, info) => {
  test.setTimeout(180000)
  await page.goto('./')
  for (const faction of factions) {
    await press(button(page, 'Chọn ' + schools[faction].name))
    await expect(page.locator('.chronicle-open')).toContainText(chronicles[faction].title)
    if (process.env.CAPTURE && faction === 'wild') {
      await page.screenshot({
        path: output + '/realms-lobby-' + info.project.name + '.jpg',
        quality: 94,
        type: 'jpeg',
        animations: 'disabled',
        timeout: 20000,
      })
    }
    await press(page.locator('.chronicle-open'))
    const spread = page.locator('.chronicle')
    await expect(spread).toBeVisible()
    await expect(spread.locator('.chronicle-cover h3')).toHaveText(chronicles[faction].title)
    for (const [i, chapter] of chronicles[faction].chapters.entries()) {
      await press(button(page, 'Chương ' + (i + 1)))
      await expect(spread.locator('.chapter-heading h4')).toContainText(chapter.title)
      await expect(spread.locator('.chapter-cards button')).toHaveCount(chapter.cards.length)
      if (process.env.CAPTURE && faction === 'wild' && i === 0) {
        await page.screenshot({
          path: output + '/wild-chronicle-' + info.project.name + '.jpg',
          quality: 94,
          type: 'jpeg',
          animations: 'disabled',
          timeout: 20000,
        })
      }
      const card = catalog[faction === 'wild' && i === 0 ? 'wild-ly' : chapter.cards[0]]
      await press(button(page, 'Câu chuyện ' + card.name))
      await expect(page.locator('.card-detail .card-lore')).toContainText(cardOrigin(card).location)
      await expect(page.locator('.card-detail .card-lore p')).toHaveText(cardOrigin(card).lore)
      if (process.env.CAPTURE && faction === 'wild' && i === 0) {
        await page.screenshot({ path: output + '/wild-card-lore-' + info.project.name + '.jpg', type: 'jpeg', quality: 94, animations: 'disabled', timeout: 20000 })
      }
      await press(page.locator('.card-detail .modal-head .icon'))
    }
    await press(spread.locator('.modal-head .icon'))
  }
})

test('uses the fifth monster and fifth support positions and holds fit through all viewport sizes', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  let s = await start(page, 'wild', 'sun', 1000)
  for (const seat of [0, 1]) {
    await expect(page.locator('.ranks.s' + seat + ' .unit-slot')).toHaveCount(LANES)
    await expect(page.locator('.backline.s' + seat + ' .support-slot')).toHaveCount(SLOTS)
    await expect(page.locator('.backline.s' + seat + ' .pile')).toHaveCount(2)
  }
  await expect(page.locator('.tide-line > span')).toHaveCount(LANES)
  const fox = s.players[0].hand.find((c) => c.id === 'wild-ly')!
  const trap = s.players[0].hand.find((c) => c.id === 'wild-gai')!
  const moves = [
    legal(s).find(
      (m) => m.type === 'summon' && m.uid === fox.uid && m.lane === 4 && m.stance === 'attack',
    )!,
    legal(s).find((m) => m.type === 'place' && m.uid === trap.uid && m.slot === 4)!,
  ]
  for (const action of moves) {
    await perform(page, s, action)
    s = play(s, action)
    await verify(page, s)
  }
  await expect(zone(page, 'unit-0-4')).toHaveClass(/occupied/)
  await expect(zone(page, 'support-0-4')).toHaveClass(/facedown/)
  const supported = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (supported)
    await expect(zone(page, 'unit-0-4')).toHaveAttribute('data-model-rendered', 'true', {
      timeout: 25000,
    })
  if (process.env.CAPTURE)
    await page.screenshot({
      path: output + '/five-summon-' + info.project.name + '.jpg',
      quality: 94,
      type: 'jpeg',
      animations: 'disabled',
      timeout: 20000,
    })
  for (const size of sizes) {
    await page.setViewportSize(size)
    const name = size.width + 'x' + size.height
    const fit = await page
      .locator('.unit-slot,.support-slot,.pile,.commands button:visible')
      .evaluateAll((elements) =>
        elements.every((e) => {
          const r = e.getBoundingClientRect()
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.left >= -1 &&
            r.right <= innerWidth + 1 &&
            r.top >= -1 &&
            r.bottom <= innerHeight + 1
          )
        }),
      )
    expect(fit, 'full board fit ' + name).toBe(true)
    const hits = await page.locator('.unit-slot.occupied,.support-slot.facedown').evaluateAll((el) =>
      el.every((e) => {
        const r = e.getBoundingClientRect()
        return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }),
    )
    expect(hits, 'unit/support input ' + name).toBe(true)
  }
})

test('plays a real match with both ten monster positions filled and captures the five-lane board', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  let s = await start(page, 'gear', 'gear', 119)
  s = await through(page, s, 7)
  while (!s.result && s.revision < 28) {
    expect(s.active).toBe(0)
    const move = choose(s)
    await perform(page, s, move)
    s = play(s, move)
  }
  await verify(page, s)
  expect(s.players.map((p) => p.field.filter(Boolean).length)).toEqual([5, 5])
  await expect(page.locator('.unit-slot.occupied')).toHaveCount(10)
  await expect(page.locator('.unit-slot.occupied .unit-name')).toHaveCount(10)
  if (process.env.CAPTURE) {
    await page.screenshot({
      path: output + '/five-packed-' + info.project.name + '.jpg',
      quality: 94,
      type: 'jpeg',
      animations: 'disabled',
      timeout: 20000,
    })
  }
  // Use the actual next action on lane 4 or another legal position; the game
  // remains driven by the engine instead of a CSS-only board.
  await press(zone(page, 'unit-0-4'))
  await expect(zone(page, 'unit-0-4')).toHaveAttribute('aria-pressed', 'true')
})
