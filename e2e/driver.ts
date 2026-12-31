import { expect, test, type Locator, type Page } from '@playwright/test'
import { catalog, schools, type Faction } from '../src/engine/catalog'
import { choose } from '../src/engine/ai'
import { newMatch, play } from '../src/engine/match'
import type { Match, Play } from '../src/engine/model'
export { test, expect }
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const zone = (page: Page, id: string) => page.locator('[data-zone="' + id + '"]')
export const press = async (el: Locator) => (test.info().project.use.hasTouch ? el.tap() : el.click())

export async function start(page: Page, me: Faction, opponent: Faction, seed: number, entry = './') {
  await page.addInitScript((n) => {
    Math.random = () => n / 4294967296
  }, seed)
  await page.goto(entry, { waitUntil: 'load' })
  await press(button(page, 'Tắt âm thanh'))
  await press(button(page, 'Chọn ' + schools[me].name))
  await press(button(page, 'Thiết lập trận đấu'))
  await press(button(page, schools[opponent].name))
  await press(button(page, 'Nhanh ×2'))
  await press(button(page, 'Xác nhận'))
  await press(button(page, 'Vào trận'))
  const s = newMatch({ seats: [{ faction: me }, { faction: opponent }], seed, now: 0 })
  await verify(page, s)
  return s
}

export async function verify(page: Page, s: Match) {
  if (s.result) {
    await expect(
      page.getByRole('heading', { name: s.result.winner === 0 ? 'Chiến thắng' : 'Thất bại' }),
    ).toBeVisible()
    return
  }
  await expect(page.locator('.turn-panel .phase small')).toHaveText('Lượt ' + s.turn)
  await expect(page.locator('.life.s0 .lp b')).toHaveText(String(s.players[0].lp))
  await expect(page.locator('.life.s1 .lp b')).toHaveText(String(s.players[1].lp))
  await expect(page.locator('.hand-card')).toHaveCount(s.players[0].hand.length)
  for (const [i, p] of s.players.entries()) {
    await expect(page.locator('.ranks.s' + i + ' .occupied')).toHaveCount(p.field.filter(Boolean).length)
    await expect(zone(page, 'deck-' + i).locator('b')).toHaveText(String(p.deck.length))
    await expect(zone(page, 'grave-' + i).locator('b')).toHaveText(String(p.grave.length))
  }
}

export async function perform(page: Page, s: Match, move: Play) {
  const click = (name: string) => press(button(page, name))
  if ('uid' in move) await press(page.locator('[data-hand="' + move.uid + '"]'))
  switch (move.type) {
    case 'summon':
      if (move.stance === 'defense') await click('Thủ')
      if (move.mode === 'normal' && (await button(page, 'Thường').count())) await click('Thường')
      await press(zone(page, 'unit-0-' + move.lane))
      break
    case 'place':
      await press(zone(page, 'support-0-' + move.slot))
      break
    case 'cast': {
      if (move.target === null) {
        await click('Dùng phép')
        break
      }
      const c = catalog[s.players[0].hand.find((x) => x.uid === move.uid)!.id]
      if (c.kind !== 'spell' || c.ability.when !== 'played') throw new Error('unexpected spell')
      const e = c.ability.effect
      const slot =
        e.op === 'break' ? 'support-1-' : 'target' in e && e.target === 'ally' ? 'unit-0-' : 'unit-1-'
      await press(zone(page, slot + move.target))
      break
    }
    case 'shift':
      await press(zone(page, 'unit-0-' + move.lane))
      await press(page.getByRole('button', { name: /^Đổi sang / }))
      break
    case 'dismiss':
      await press(zone(page, 'support-0-' + move.slot))
      await click('Bỏ phép')
      break
    case 'battle':
      await click('Chiến đấu')
      break
    case 'attack': {
      const attacker = zone(page, 'unit-0-' + move.lane)
      if ((await attacker.getAttribute('aria-pressed')) !== 'true') await press(attacker)
      if (move.target === null) await click('Đánh trực tiếp')
      else await press(zone(page, 'unit-1-' + move.target))
      break
    }
    case 'end':
      await click('Kết lượt')
      if (await button(page, 'Kết lượt ngay').count()) await click('Kết lượt ngay')
  }
}

// A deterministic rules replay is an external oracle. Browser state is reached
// solely via the same menu, cards, targets and action buttons a player uses.
export async function through(page: Page, initial: Match, turn = Infinity) {
  let s = initial
  while (!s.result && s.turn < turn) {
    if (s.active === 0) {
      const move = choose(s)
      await perform(page, s, move)
      s = play(s, move)
    } else {
      while (!s.result && s.active === 1) s = play(s, choose(s))
    }
    if (s.active === 0 || s.result) await verify(page, s)
  }
  return s
}
