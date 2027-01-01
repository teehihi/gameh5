import { describe,it,expect } from 'vitest'
import { scenario, acceptAttack,cardStats,type Scenario } from '../labs/studio-impact/resolve'
import { legal, stats } from '../src/engine/rules'
import { submit } from '../src/engine/match'

describe('rule-engine-backed outcome presentation fixtures',()=>{
 it.each([
  ['guard',1000,1150,'guard',3850,4000,true,[]],
  ['equal',1150,1150,'bounce',4000,4000,true,[]],
  ['break-def',1400,950,'destroy',4000,4000,false,['gear-cang']],
  ['break-atk',1400,1350,'destroy',4000,3950,false,['gear-cang']],
  ['cancel',1400,950,'cancel',4000,4000,true,['gear-neo']],
 ] as const)('%s follows one legal attack and authoritative outcomes',(kind,atk,def,outcome,lp0,lp1,survives,grave)=>{
  const s=scenario(kind),p=s.players
  expect(cardStats(s,0,0).atk).toBe(atk)
  const other=stats(s,1,3)
  expect(p[1].field[3]!.stance==='defense'?other.def:other.atk).toBe(def)
  const r=acceptAttack(s)
  expect(r.outcome).toBe(outcome)
  expect(r.events.filter(e=>e.type==='attack')).toHaveLength(1)
  expect(r.after.revision).toBe(s.revision+1)
  expect(r.after.players.map(x=>x.lp)).toEqual([lp0,lp1])
  expect(!!r.after.players[1].field[3]).toBe(survives)
  expect(r.after.players[1].grave.map(x=>x.id)).toEqual(grave)
  expect(r.events.filter(e=>e.type==='damage')).toHaveLength(lp0!==4000||lp1!==4000?1:0)
  expect(r.events.filter(e=>e.type==='break'&&e.lane!==undefined)).toHaveLength(survives?0:1)
  expect(s.players[0].field[0]!.attacked).toBe(0)
  expect(legal(r.after).some(m=>m.type==='attack'&&m.lane===0)).toBe(false)
  expect(()=>submit(r.after,0,s.revision,{type:'attack',lane:0,target:3},s.lastTime+2)).toThrow()
 })
 it.each(['guard','equal','break-def','break-atk','cancel'] as Scenario[])('conserves real starter deck instances in %s',(kind)=>{
  const s=scenario(kind),r=acceptAttack(s)
  for(const p of [s,r.after])for(const player of p.players){
   const all=[...player.deck,...player.hand,...player.grave,...player.field.filter(Boolean),...player.back.filter(Boolean)]
   expect(new Set(all.map(c=>c!.uid)).size).toBe(all.length)
   expect(all.length).toBe(24)
  }
 })
})
