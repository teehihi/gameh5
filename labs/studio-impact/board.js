/* global document, Image */
import coveURL from '../../public/art/cove.webp'
import backURL from '../../public/ui/card-back.svg'
import foxURL from './assets/fox.webp'
import crabURL from './assets/crab.webp'
import birdURL from './assets/bird.webp'
import treeURL from './assets/tree.webp'
import lotusURL from './assets/lotus.webp'
import stagURL from './assets/stag.webp'
import {clamp,ease} from './timeline.js'
import {cardStats} from './resolve.ts'
const RECT=(x,y,w,h)=>({x,y,w,h})
const C={ink:'#0c2427',field:'#163331',line:'#8b9c7958',muted:'#9bada0',ivory:'#eee5c9',gold:'#d1b478',jade:'#9cd5b4',red:'#e29f76'}
function image(url){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url})}
export async function loadBoard(){const vals=await Promise.all([coveURL,backURL,foxURL,crabURL,birdURL,treeURL,lotusURL,stagURL].map(image));return Object.fromEntries(['cove','back','fox','crab','bird','tree','lotus','stag'].map((k,i)=>[k,vals[i]]))}
export function layout(w,h,portrait=false){
 const wide=!portrait&&h<600
 const board=portrait?RECT(30,144,w-60,h-360):RECT(214,wide?48:60,w-428,h-(wide?146:194))
 const gap=10,pad=14,cw=(board.w-2*pad-4*gap)/5,top=board.y+pad,bottom=board.y+board.h-pad,innerH=bottom-top
 const sup=innerH*.145,front=innerH*.335,space=innerH*.018
 const erow=top+sup+space,prow=bottom-sup-space-front
 const columns=Array.from({length:5},(_,i)=>board.x+pad+i*(cw+gap))
 const slot=(i,row)=>RECT(columns[i],row,cw,front)
 const support=(i,row)=>RECT(columns[i],row,cw,sup)
 const card=(r)=>{const hh=Math.min(r.h-10,r.w*.91),ww=Math.min(r.w-10,hh*.75);return RECT(r.x+(r.w-ww)/2,r.y+(r.h-hh)/2,ww,hh)}
 const attacker=slot(0,prow),defender=slot(3,erow),ally=slot(3,prow),trap=support(1,bottom-sup),fieldSpell=support(0,bottom-sup)
 const pedestal=r=>{const hh=Math.min(r.h*.65,r.w*.65),ww=Math.min(r.w-12,hh*1.06);return RECT(r.x+(r.w-ww)/2,r.y+r.h-hh-5,ww,hh)}
 const sourceCard=pedestal(attacker),defCard=pedestal(defender),allyCard=card(ally)
 const anchor=(r)=>({x:r.x+r.w/2,y:r.y+r.h*.25})
 const handHeight=portrait?106:wide?68:91,handGap=9,handWidth=handHeight*.72,handTotal=handWidth*2+handGap
 const hands=[RECT(w/2-handTotal/2,h-handHeight-7,handWidth,handHeight),RECT(w/2-handTotal/2+handWidth+handGap,h-handHeight-7,handWidth,handHeight)]
 const status=portrait?{enemy:RECT(24,35,328,79),player:RECT(w-352,35,328,79),command:RECT(w/2-174,h-190,348,45),phase:RECT(w/2-148,h-217,296,22)}:{enemy:RECT(19,62,178,84),player:RECT(19,h-128,178,87),command:RECT(w-190,h-119,171,47),phase:RECT(w-198,h*.41,180,107)}
 return {w,h,portrait,wide,board,gap,cw,front,sup,top,bottom,erow,prow,columns,slot,support,attacker,defender,ally,trap,fieldSpell,sourceCard,defCard,allyCard,source:anchor(sourceCard),target:anchor(defCard),hands,status,midY:(erow+front+prow)/2,scale:Math.min(cw/158,front/117)}
}
function round(c,x,y,w,h,r=5){c.beginPath();c.roundRect(x,y,w,h,r)}
function fillRound(c,r,color,radius=5){c.fillStyle=color;round(c,r.x,r.y,r.w,r.h,radius);c.fill()}
function strokeRound(c,r,color,radius=5,width=1){c.strokeStyle=color;c.lineWidth=width;round(c,r.x,r.y,r.w,r.h,radius);c.stroke()}
function text(c,label,x,y,size=14,color=C.ivory,weight=600,align='left'){c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px system-ui, sans-serif';c.fillText(label,x,y)}
function cover(c,img,r){const s=Math.max(r.w/img.width,r.h/img.height),sw=r.w/s,sh=r.h/s;c.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,r.x,r.y,r.w,r.h)}
function drawSlot(c,r,small=false){
 fillRound(c,r,small?'#142b2cbd':'#102729c7',4)
 strokeRound(c,r,'#8ea17b48',4,1.2)
 c.strokeStyle='#a9b69655';c.lineWidth=1.3
 const d=small?8:12,e=3
 for(const [x,y,sx,sy] of [[r.x+e,r.y+e,1,1],[r.x+r.w-e,r.y+e,-1,1],[r.x+e,r.y+r.h-e,1,-1],[r.x+r.w-e,r.y+r.h-e,-1,-1]]){
  c.beginPath();c.moveTo(x,y+sy*d);c.lineTo(x,y);c.lineTo(x+sx*d,y);c.stroke()
 }
 if(!small){c.strokeStyle='#6b94762a';c.lineWidth=1;c.beginPath();c.moveTo(r.x+r.w/2-8,r.y+r.h/2);c.lineTo(r.x+r.w/2,r.y+r.h/2-8);c.lineTo(r.x+r.w/2+8,r.y+r.h/2);c.lineTo(r.x+r.w/2,r.y+r.h/2+8);c.closePath();c.stroke()}
 else {text(c,'PHÉP / BẪY',r.x+r.w/2,r.y+r.h/2,Math.min(10,r.h*.26),'#78988a7a',600,'center')}
}
export function createBackdrop(L,images){
 const cv=document.createElement('canvas');cv.width=L.w;cv.height=L.h;const c=cv.getContext('2d')
 cover(c,images.cove,RECT(0,0,L.w,L.h));c.fillStyle='#071b20a8';c.fillRect(0,0,L.w,L.h)
 const v=c.createRadialGradient(L.w/2,L.h/2,L.h*.2,L.w/2,L.h/2,L.w*.69);v.addColorStop(0,'#06171900');v.addColorStop(1,'#041115bd');c.fillStyle=v;c.fillRect(0,0,L.w,L.h)
 const B=L.board;c.save();c.shadowColor='#0009';c.shadowBlur=12;c.shadowOffsetY=4;fillRound(c,B,'#172b28f5',10);c.restore()
 const g=c.createLinearGradient(0,B.y,0,B.y+B.h);g.addColorStop(0,'#1c3c36');g.addColorStop(.55,'#102b2b');g.addColorStop(1,'#173a34');fillRound(c,RECT(B.x+5,B.y+5,B.w-10,B.h-10),g,7)
 strokeRound(c,B,'#b5a477',10,2);strokeRound(c,RECT(B.x+7,B.y+7,B.w-14,B.h-14),'#8b9b735a',5,1)
 c.fillStyle='#102425';c.fillRect(B.x+12,L.midY-4,B.w-24,8);c.strokeStyle='#aaad805e';c.lineWidth=1;c.beginPath();c.moveTo(B.x+12,L.midY-5);c.lineTo(B.x+B.w-12,L.midY-5);c.moveTo(B.x+12,L.midY+5);c.lineTo(B.x+B.w-12,L.midY+5);c.stroke()
 for(let i=0;i<5;i++){drawSlot(c,L.support(i,L.top),true);drawSlot(c,L.slot(i,L.erow));drawSlot(c,L.slot(i,L.prow));drawSlot(c,L.support(i,L.bottom-L.sup),true);text(c,String(i+1).padStart(2,'0'),L.columns[i]+9,L.prow+L.front-9,10,'#8dab8769',600);const x=L.columns[i]+L.cw/2;c.fillStyle='#aeaa7566';c.beginPath();c.moveTo(x,L.midY-4);c.lineTo(x+5,L.midY);c.lineTo(x,L.midY+4);c.lineTo(x-5,L.midY);c.closePath();c.fill()}
 if(!L.portrait){text(c,'BẾN GIAO TRIỀU',B.x,B.y-22,12,'#d7c390c9',700);text(c,'TRẬN MẪU · ENGINE THẬT',B.x+B.w,B.y-22,10,'#91ada291',500,'right')}
 else{text(c,'BẾN GIAO TRIỀU · 5 Ô',B.x,B.y-14,11,'#cfbf8d',700)}
 // Opponent's cards are deliberately visible in a small stack, not cropped.
 const bw=L.wide?26:32,bh=bw*1.4,cx=L.w/2
 if(!L.portrait){const y=3;for(let i=-1;i<=1;i++){c.save();c.translate(cx+i*bw*.74,y+bh/2);c.rotate(i*.075);c.drawImage(images.back,-bw/2,-bh/2,bw,bh);c.restore()}}
 return cv
}
function card(c,r,img,name,atk,def,{kind='unit',back=false,alpha=1,select=false,foe=false,shake=0}={}){
 c.save();c.globalAlpha=alpha;c.translate(shake,0)
 const border=kind==='spell'?'#7ea88b':kind==='trap'?'#b37962':'#bfa274'
 fillRound(c,r,'#111f21',3);strokeRound(c,r,border,3,1.4)
 if(back){c.drawImage(img,r.x+2,r.y+2,r.w-4,r.h-4);c.restore();return}
 const a=RECT(r.x+3,r.y+3,r.w-6,r.h*.66-5);cover(c,img,a)
 c.fillStyle='#e9d9ad';c.fillRect(r.x+2,r.y+r.h*.66,r.w-4,r.h*.15)
 c.fillStyle='#182b2a';c.fillRect(r.x+2,r.y+r.h*.81,r.w-4,r.h*.19-2)
 const size=clamp((r.w-5)/(name.length*.62),5,11)
 text(c,name,r.x+r.w/2,r.y+r.h*.735,size,'#29372d',700,'center')
 const statSize=clamp(r.w*.16,9,13)
 if(kind==='unit'){text(c,String(atk),r.x+r.w*.27,r.y+r.h*.9,statSize,'#f7e2b4',700,'center');text(c,String(def),r.x+r.w*.73,r.y+r.h*.9,statSize,'#aadad8',700,'center');c.fillStyle='#b9a67455';c.fillRect(r.x+r.w*.5,r.y+r.h*.83,1,r.h*.14)}
 else text(c,kind==='spell'?'PHÉP':'BẪY',r.x+r.w/2,r.y+r.h*.9,statSize,kind==='spell'?'#c8e2bd':'#f1c2a1',700,'center')
 if(select){strokeRound(c,RECT(r.x-2,r.y-2,r.w+4,r.h+4),foe?'#f0a16f':'#d9c078',4,2.6)}
 c.restore()
}
export function drawBoard(c,L,images,backdrop,t,selected,playing,v){
 c.drawImage(backdrop,0,0)
 const s=v.before;if(!L.portrait)text(c,s.players[1].hand.length+' lá',L.w/2+55,3+(L.wide?26:32)*.7,11,'#b9c9b9');const a=cardStats(s,0,0),d=cardStats(s,1,3),broken=v.outcome==='destroy'
 const hide=broken?ease(.88,1.15,t):0
 card(c,L.sourceCard,images.fox,'Hồ Ly Chuông Ngọc',a.atk,a.def,{select:selected||playing})
 if(hide<.995){
  const age=Math.max(0,t-v.lastContact),shake=t>=v.lastContact?Math.sin(age*53)*Math.exp(-age*21)*3.2:0
  card(c,L.defCard,images.crab,'Càng Kẹp Đồng',d.atk,d.def,{select:selected,foe:true,shake,alpha:1-hide})
 }
 if(s.players[0].field[3]){const ally=cardStats(s,0,3);card(c,L.allyCard,images.bird,'Công Lưu Ly',ally.atk,ally.def)}
 const sr=L.fieldSpell
 if(s.players[0].back[0])card(c,RECT(sr.x+sr.w*.19,sr.y+3,sr.w*.62,sr.h-6),images.tree,'Cội Mây',0,0,{kind:'spell'})
 const tr=L.support(1,L.top)
 if(s.players[1].back[1]&&!(v.outcome==='cancel'&&t>.55))card(c,RECT(tr.x+tr.w*.28,tr.y+3,tr.w*.44,tr.h-6),images.back,'Xoáy Neo',0,0,{back:true,kind:'trap',alpha:v.outcome==='cancel'?1-ease(.34,.55,t):1})
 card(c,L.hands[0],images.lotus,'Sen Mở Sương',0,0,{kind:'spell'})
 card(c,L.hands[1],images.stag,'Lộc Vương Vân Đỉnh',1550,1250)
 if(selected&&!playing){strokeRound(c,RECT(L.attacker.x-1,L.attacker.y-1,L.attacker.w+2,L.attacker.h+2),'#d2be7c',5,2);strokeRound(c,RECT(L.defender.x-1,L.defender.y-1,L.defender.w+2,L.defender.h+2),'#e89b72',5,2)}
 if(hide<.995){
  const stance=s.players[1].field[3].stance==='defense'?'DEF':'ATK'
  text(c,stance+' '+(stance==='DEF'?d.def:d.atk),L.defender.x+L.defender.w*.5,L.defender.y+10,Math.max(10,12*L.scale),stance==='DEF'?'#afe3dc':'#f2cdac',700,'center')
 }
 text(c,'ATK '+a.atk,L.attacker.x+L.attacker.w*.5,L.attacker.y+10,Math.max(10,12*L.scale),'#e9d49c',700,'center')
}
export function shadow(c,p,scale,alpha=.62){if(!p)return;c.save();c.translate(p.x,p.y);c.scale(1,.34);const r=45*scale,g=c.createRadialGradient(0,0,r*.12,0,0,r);g.addColorStop(0,'#031314b5');g.addColorStop(.55,'#0313146a');g.addColorStop(1,'#03131400');c.globalAlpha=alpha;c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.restore()}
function life(c,r,images,img,school,side,lp,accent,loss=0,age=0){
 fillRound(c,r,'#102426e8',6);strokeRound(c,r,'#a4a07a74',6,1.4);const size=Math.min(r.h-12,r.w*.29),y=r.y+6,x=r.x+7
 cover(c,images[img],RECT(x,y,size,size));strokeRound(c,RECT(x,y,size,size),accent,3,1.5)
 const tx=x+size+8; text(c,school,tx,r.y+17,14,C.ivory,700);text(c,String(lp),tx,r.y+42,23,C.ivory,700);text(c,'LP',tx+61,r.y+46,10,accent,600)
 c.fillStyle='#304d47';c.fillRect(tx,r.y+r.h-18,r.x+r.w-tx-8,5);c.fillStyle=accent;c.fillRect(tx,r.y+r.h-18,(r.x+r.w-tx-8)*lp/4000,5)
 text(c,side,r.x+r.w-8,r.y+9,9,accent,700,'right')
 if(loss>0&&age>=0&&age<.45){const fade=1-ease(.25,.45,age);c.save();c.globalAlpha=fade;text(c,'−'+loss,r.x+r.w-12,r.y+r.h+14-10*ease(0,.33,age),24,'#f2c29a',800,'right');c.restore()}
}
export function drawHUD(c,L,images,t,selected,playing,v){
 const enemy=L.status.enemy,player=L.status.player,phase=L.status.phase,btn=L.status.command
 const s=v.before,after=v.after,show=after&&t>=v.lastContact
 const lp0=show?after.players[0].lp:s.players[0].lp,lp1=show?after.players[1].lp:s.players[1].lp
 life(c,enemy,images,'crab','Hải Cơ','ĐÍCH',lp1,C.red,s.players[1].lp-lp1,t-v.lastContact)
 life(c,player,images,'fox','Vân Lộc','BẠN',lp0,C.jade,s.players[0].lp-lp0,t-v.lastContact)
 const revealGrave=after&&t>=(v.outcome==='destroy'?1.10:v.outcome==='cancel'?.55:v.lastContact)
 const grave=(revealGrave?after:s).players[1].grave.length
 const label=t>=v.lastContact&&after?(v.outcome==='guard'?'Phản lực':v.outcome==='bounce'?'Thủ hòa':v.outcome==='cancel'?'Bẫy vô hiệu hóa':v.outcome==='destroy'?'Phá hủy':'Đã phân xử'):(playing?'Đang diễn hoạt':selected?'Chọn Càng Đồng':'Chạm Hồ Ly')
 if(!L.portrait){text(c,'LƯỢT '+String(s.turn).padStart(2,'0'),phase.x+phase.w/2,phase.y+8,11,C.muted,700,'center');text(c,'Chiến đấu',phase.x+phase.w/2,phase.y+29,19,C.ivory,700,'center');c.fillStyle='#c4b47d4a';c.fillRect(phase.x+15,phase.y+45,phase.w-30,1);text(c,label,phase.x+phase.w/2,phase.y+66,12,selected?C.gold:C.muted,600,'center');text(c,'MỘ BÀI '+grave+' lá',phase.x+phase.w/2,phase.y+85,11,'#d7bd9a',700,'center')}
 else text(c,'LƯỢT '+s.turn+' · '+label+' · MỘ '+grave,L.w/2,phase.y+phase.h/2,13,C.muted,700,'center')
 fillRound(c,btn,playing?'#263d37':selected?'#ba925f':'#866a48',5);strokeRound(c,btn,selected?'#eed19a':'#bc9b74',5,1.6)
 text(c,playing?'ĐANG ĐÁNH':after?'THỬ LẠI':selected?'TẤN CÔNG':'CHỌN HỒ LY',btn.x+btn.w/2,btn.y+btn.h/2,13,selected&&!playing?'#172721':'#eee3c8',700,'center')
 if(!L.portrait){text(c,'TRẬN MẪU · LUẬT THẬT',18,20,10,'#b9a87e',700);text(c,'1 lệnh đánh / 1 kết quả',18,35,11,'#9bad9d',500);text(c,'LP từ engine',L.w-18,21,10,'#a9b9a6',500,'right')}
}
export function isInside(r,x,y){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
