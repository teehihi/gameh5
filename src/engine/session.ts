import { catalog } from './catalog'
import { forfeit, tick } from './match'
import type { Match, Seat } from './model'

// Pure helpers for a future authoritative host. No socket, account or clock access here.
export const GRACE_MS = 30_000
export interface Presence {
  match: Match
  away: [number | null, number | null]
}
export function settle(session: Presence, now: number): Presence {
  const deadlines = session.away.map((at) => (at === null ? Infinity : at + GRACE_MS))
  const loser: Seat = deadlines[0] <= deadlines[1] ? 0 : 1
  const due = deadlines[loser]
  const match =
    now < due || session.match.result
      ? tick(session.match, now)
      : forfeit(session.match, loser, due, 'disconnect')
  return { ...session, match }
}
export function presence(session: Presence, seat: Seat, connected: boolean, now: number): Presence {
  const updated = settle(session, now)
  if (updated.match.result) return updated
  const away: Presence['away'] = [...updated.away]
  away[seat] = connected ? null : (away[seat] ?? now)
  return { ...updated, away }
}

export function viewFor(s: Match, viewer: Seat) {
  const { players, ...common } = s
  return {
    ...common,
    players: players.map((p, i) => ({
      faction: p.faction,
      lp: p.lp,
      field: p.field,
      grave: p.grave,
      timeouts: p.timeouts,
      deckCount: p.deck.length,
      handCount: p.hand.length,
      hand: viewer === i ? p.hand : undefined,
      back: p.back.map((b) =>
        b && viewer !== i && catalog[b.id].kind === 'trap' ? { hidden: true, placed: b.placed } : b,
      ),
    })),
  }
}
