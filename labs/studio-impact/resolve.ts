import { newMatch, submit } from '../../src/engine/match'
import { legal, stats } from '../../src/engine/rules'
import { catalog } from '../../src/engine/catalog'
import type { Match, Instance, Player, Seat, Stance, Entry } from '../../src/engine/model'
export type Scenario = 'guard' | 'equal' | 'break-def' | 'break-atk' | 'cancel'
export type Outcome = 'guard' | 'bounce' | 'destroy' | 'cancel' | 'other'
export const SCENARIOS: Record<Scenario, string> = {
 guard:'ATK < DEF · phản lực', equal:'ATK = DEF · thủ hòa', 'break-def':'ATK > DEF · phá thủ',
 'break-atk':'ATK > ATK · phá công',cancel:'Bẫy chặn đòn'
}
const extract=(p:Player,id:string):Instance=>{
 for(const zone of [p.hand,p.deck]){const j=zone.findIndex(c=>c.id===id);if(j>=0)return zone.splice(j,1)[0]}
 throw Error('Missing fixture card: '+id)
}
const put=(p:Player,id:string,lane:number,stance:Stance='attack')=>{
 p.field[lane]={...extract(p,id),stance,entered:1,rotated:0,attacked:0,modifiers:[]}
}
const support=(p:Player,id:string,slot:number)=>{p.back[slot]={...extract(p,id),placed:1}}
// Explicitly a constructed, card-conserving review position; not a replay
// of the opening turns. All cards come from the real faction starter decks.
// The actual attack is dispatched through the production command boundary.
export function scenario(kind:Scenario):Match{
 const s=newMatch({seats:[{faction:'wild'},{faction:'gear'}],seed:729225,now:0})
 s.turn=kind==='guard'||kind==='equal'?2:3;s.active=0;s.phase='battle'
 put(s.players[0],'wild-ly',0)
 put(s.players[1],'gear-cang',3,kind==='break-atk'?'attack':'defense')
 if(kind==='equal'||kind==='break-def'||kind==='break-atk'||kind==='cancel')support(s.players[0],'wild-cay',0)
 if(kind==='break-def'||kind==='break-atk'||kind==='cancel')put(s.players[0],'wild-cong',3)
 if(kind==='cancel')support(s.players[1],'gear-neo',1)
 // Display two genuine hand cards, from the same actual deck.
 for(const id of ['wild-sen','wild-loc']){
  if(!s.players[0].hand.some(x=>x.id===id))s.players[0].hand.push(extract(s.players[0],id))
 }
 return s
}
export function acceptAttack(s:Match){
 const command=legal(s).find(x=>x.type==='attack'&&x.lane===0&&x.target===3)
 if(!command)throw Error('No legal attack in current review state')
 const next=submit(s,0,s.revision,command,s.lastTime+1),events=next.log.slice(s.log.length)
 const attacked=events.filter(e=>e.type==='attack')
 if(attacked.length!==1)throw Error('Expected exactly one authoritative attack event')
 const breaks=events.filter(e=>e.type==='break'&&e.lane!==undefined)
 const destroyed=breaks.some(e=>e.seat===1&&e.lane===3)
 const cancelled=events.some(e=>e.type==='cancel')
 const outcome:Outcome=cancelled?'cancel':destroyed?'destroy':events.some(e=>e.type==='bounce')?'bounce':events.some(e=>e.type==='damage'&&e.seat===0)?'guard':'other'
 return {before:s,after:next,events,outcome,destroyed,cancelled,damage:events.filter(e=>e.type==='damage'),breaks}
}
export function cardStats(s:Match,seat:Seat,lane:number){return stats(s,seat,lane)}
export const cardName=(id:string)=>catalog[id]?.name??id
export function eventText(e:Entry){return e.text}
