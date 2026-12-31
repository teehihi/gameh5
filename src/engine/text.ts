import type { Aura, Card, Special } from './catalog'
import { specialText } from './rules'

export const kindText = { unit: 'Quái', spell: 'Phép', trap: 'Bẫy' }
export const rarityText = { legend: 'Huyền thoại', rare: 'Hiếm', common: 'Thường' }
const scales: Record<Aura['scale'], string> = {
  one: '',
  allies: ' với mỗi đồng đội khác',
  guard: ' nếu có đồng đội khác đang thủ',
  spell: ' trong lượt bạn đã dùng phép',
  supports: ' với mỗi lá ở hàng sau bên mình',
  tide: ' khi ở Cột Triều',
  alone: ' khi là quái duy nhất bên mình',
  defending: ' trong lượt đối thủ',
  spent: ' với mỗi lá đã dùng (tối đa 3)',
}
const join = (...items: string[]) => items.filter(Boolean).join(' và ')
const sign = (n: number) => (n > 0 ? '+' + n : '−' + Math.abs(n))
function changes(e: { atk: number; def: number }) {
  return e.atk === e.def
    ? sign(e.atk) + ' ATK/DEF'
    : join(e.atk ? sign(e.atk) + ' ATK' : '', e.def ? sign(e.def) + ' DEF' : '')
}
export function cardType(c: Card) {
  if (c.kind === 'unit') return c.summon.normal ? 'Quái' : 'Quái chủ lực'
  if (c.kind === 'spell') return c.ability.when === 'present' ? 'Phép duy trì' : 'Phép tức thì'
  return 'Bẫy'
}
export function condition(c: Card) {
  if (c.kind !== 'unit') return ''
  const key: Special = c.summon.special
  if (key === 'never') return 'Triệu hồi thường.'
  return (
    (c.summon.normal ? 'Có thể gọi đặc biệt khi ' : 'Chỉ gọi đặc biệt khi ') +
    specialText[key][0].toLowerCase() +
    specialText[key].slice(1)
  )
}

export function effectText(c: Card): string {
  const a = c.ability
  if (a.when === 'none') return 'Không có hiệu ứng bổ sung.'
  if (a.when === 'present') {
    const e = a.effect
    return (
      { self: 'Lá này', team: 'Mọi quái bên mình', others: 'Các quái khác bên mình' }[e.target] +
      ' được ' +
      changes(e) +
      scales[e.scale] +
      '.'
    )
  }
  if (a.when === 'attack' || a.when === 'direct') {
    return (
      'Chặn đòn ' +
      (a.when === 'direct' ? 'trực tiếp ' : '') +
      'đầu tiên của đối thủ' +
      (a.effect.heal ? ' và hồi ' + a.effect.heal + ' LP' : '') +
      '.'
    )
  }
  if (a.when === 'targeted') {
    const e = a.effect
    return (
      'Khi quái mình bị đánh, ' +
      (e.target === 'attacker' ? 'quái tấn công' : 'quái bị đánh') +
      ' nhận ' +
      changes(e) +
      ' ' +
      (e.duration === 'turn' ? 'đến hết lượt.' : 'đến khi rời sân.')
    )
  }
  if (a.when === 'special') {
    const e = a.effect
    return e.op === 'rotate'
      ? 'Khi đối thủ gọi đặc biệt ở thế công, chuyển quái đó sang thủ.'
      : 'Quái đối phương vừa được gọi đặc biệt nhận ' +
          changes(e) +
          (e.duration === 'turn' ? ' đến hết lượt.' : ' đến khi rời sân.')
  }
  const e = a.effect
  switch (e.op) {
    case 'gain': {
      const text = join(e.draw ? 'rút ' + e.draw + ' lá' : '', e.heal ? 'hồi ' + e.heal + ' LP' : '')
      return (
        (a.when === 'summoned' ? 'Khi vào sân, ' + text : text.charAt(0).toUpperCase() + text.slice(1)) +
        '.'
      )
    }
    case 'break':
      return 'Phá hủy 1 phép hoặc bẫy trên sân đối thủ, kể cả bài úp.'
    case 'rotate':
      return 'Đổi tư thế của 1 quái đối thủ.'
    case 'alter':
      return (
        { ally: '1 quái bên mình', enemy: '1 quái đối thủ', allies: 'Mọi quái đang có bên mình' }[
          e.target
        ] +
        ' nhận ' +
        changes(e) +
        (e.duration === 'turn' ? ' đến hết lượt.' : ' đến khi rời sân.')
      )
  }
  throw new Error('Hiệu ứng chưa hỗ trợ ' + c.id)
}
