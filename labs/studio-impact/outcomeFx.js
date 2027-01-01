import {ease,out} from './timeline.js'
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const r=rng(19027)
const shards=Array.from({length:23},(_,i)=>({a:r()*Math.PI*2,v:50+r()*190,size:3+r()*12,rot:r()*6.28,roll:(r()-.5)*12,life:.20+r()*.28,pigment:['#6a9b91','#9d784b','#dcb67a','#c6e9ce'][i%4]}))
function halo(c,x,y,r,alpha,hot='#dfffff'){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hot+'e0');g.addColorStop(.28,'#85dfe772');g.addColorStop(1,'#75aeed00');c.globalAlpha=alpha;c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
export function drawGuard(c,t,p,angle,s){
 const d=t-1/3;if(d<-.025||d>.265)return
 const a=ease(-.025,.006,d)*(1-ease(.10,.265,d))
 c.save();c.translate(p.x,p.y);c.rotate(angle)
 // Convex transparent shield wedge, oriented against the incoming paw.
 // Three nested refractive edges, no badge, UI shield icon or screen flash.
 c.globalCompositeOperation='screen';c.globalAlpha=a*.27;c.fillStyle='#407c9e'
 c.beginPath();c.moveTo(18*s,-55*s);c.quadraticCurveTo(-46*s,0,18*s,55*s);c.quadraticCurveTo(-22*s,0,18*s,-55*s);c.fill()
 for(const [w,col,al,z] of [[9,'#3b92c0',.26,0],[3,'#9ddbf2',.75,0],[1.2,'#efffff',.96,-3]]){
  c.globalAlpha=a*al;c.strokeStyle=col;c.lineWidth=w*s;c.beginPath();c.moveTo((18+z)*s,-54*s);c.quadraticCurveTo((-46+z)*s,0,(18+z)*s,54*s);c.stroke()
 }
 if(d>=0&&d<.065)halo(c,0,0,29*s,(1-d/.065)*.85)
 if(d>=0)for(let i=0;i<8;i++){
  const v=(100+i*19)*s,aa=(i-3.5)*.19,q=d*(1+i*.03),x=-v*q,y=Math.sin(aa)*v*q
  c.globalAlpha=a*(1-d/.29);c.strokeStyle=i%2?'#ecf9e6':'#a6d8ff';c.lineWidth=(.7+i%3*.36)*s;c.beginPath();c.moveTo(x+Math.cos(aa)*10*s,y-Math.sin(aa)*10*s);c.lineTo(x,y);c.stroke()
 }
 c.restore()
}
export function drawNegate(c,t,p,s){
 if(t<.08||t>.60)return
 const a=ease(.08,.23,t)*(1-ease(.42,.60,t))
 c.save();c.translate(p.x,p.y);c.globalCompositeOperation='screen';c.globalAlpha=a*.7;c.strokeStyle='#e7c59d';c.lineWidth=2*s
 // A brief two-line shutter, separate from any physical attack.
 for(const sign of [-1,1]){c.beginPath();c.moveTo(sign*34*s,-35*s);c.lineTo(sign*8*s,-10*s);c.lineTo(sign*20*s,14*s);c.lineTo(sign*12*s,36*s);c.stroke()}
 halo(c,0,0,30*s,a*.45,'#f8ddb3');c.restore()
}
export function drawBreak(c,t,p,s){
 const d=t-.86;if(d<-.04||d>.55)return
 c.save();c.translate(p.x,p.y)
 // Splitting bronze shell with pale energy escaping from the original
 // silhouette. Cracks give way to individual cast-metal/ceramic flakes.
 if(d<.12){
  const a=ease(-.04,.02,d)*(1-ease(.06,.12,d))
  c.globalCompositeOperation='screen';halo(c,0,0,66*s,a*.69)
  c.globalAlpha=a;c.strokeStyle='#f5f4ce';c.lineWidth=1.7*s
  for(const pts of [[[0,0],[-12,-12],[-27,-18],[-42,-12]],[[0,0],[12,-15],[9,-31],[19,-45]],[[0,0],[22,10],[38,3],[59,14]],[[0,0],[-6,19],[5,31],[-6,47]]]){
   c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*s,y*s):c.moveTo(x*s,y*s));c.stroke()
  }
 }
 c.globalCompositeOperation='source-over'
 if(d>=.015)for(const p of shards){
  const q=d-.015;if(q>p.life)continue
  const fade=(1-q/p.life)**1.5,x=Math.cos(p.a)*p.v*q*s,y=Math.sin(p.a)*p.v*q*s+q*q*110*s,z=p.size*s*(1-q/p.life*.65)
  c.save();c.translate(x,y);c.rotate(p.rot+q*p.roll);c.globalAlpha=fade*.97;c.fillStyle=p.pigment;c.strokeStyle='#c9e4ce';c.lineWidth=.6*s
  c.beginPath();c.moveTo(-z*.9,-z*.34);c.lineTo(z*.55,-z*.55);c.lineTo(z*.86,z*.29);c.lineTo(-z*.26,z*.66);c.closePath();c.fill();c.stroke();c.restore()
 }
 c.restore()
}
export function drawGraveTravel(c,t,L,img){
 const d=t-1.03;if(d<0||d>.22)return
 const q=out(d/.22),f=1-ease(.12,.22,d),a=L.defCard,b=L.status.phase
 const x=a.x+a.w/2+(b.x+b.w/2-a.x-a.w/2)*q,y=a.y+a.h/2+(b.y+b.h*.8-a.y-a.h/2)*q
 const width=a.w*(1-q*.8),height=a.h*(1-q*.8)
 c.save();c.translate(x,y);c.rotate(-.11*q);c.globalAlpha=f*.93;c.fillStyle='#1c3433';c.fillRect(-width/2,-height/2,width,height);c.drawImage(img,-width*.46,-height*.45,width*.92,height*.74);c.strokeStyle='#d3b77e';c.lineWidth=1.1;c.strokeRect(-width/2,-height/2,width,height);c.restore()
}
