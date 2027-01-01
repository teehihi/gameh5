import { CONTACT, HITSTOP, clamp, ease, out } from './timeline.js'

function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const rand=rng(8471)
const sparks=Array.from({length:11},(_,i)=>({angle:(rand()-.5)*2.8 + (i%2?-.5:.6),speed:260+rand()*430,length:10+rand()*23,width:1.35+rand()*1.55,life:.09+rand()*.15,delay:rand()*.024}))
const flakes=Array.from({length:6},()=>({angle:(rand()-.5)*4.6,speed:110+rand()*200,life:.13+rand()*.1,delay:.025+rand()*.02,size:2+rand()*2.8}))

// Authored silhouette curves - no icon, bloom, lens flare, ring or borrowed
// texture. The narrow white blade remains readable in a packed 5-slot board.
function slashPath(c,scale=1,offset=0){
 c.beginPath()
 c.moveTo(-77*scale,25*scale+offset)
 c.bezierCurveTo(-43*scale,-3*scale+offset,-5*scale,-34*scale+offset,79*scale,-21*scale+offset)
 c.bezierCurveTo(43*scale,-11*scale+offset,9*scale,2*scale+offset,-12*scale,17*scale+offset)
 c.bezierCurveTo(-36*scale,30*scale+offset,-57*scale,30*scale+offset,-77*scale,25*scale+offset)
 c.closePath()
}
function taperedLine(c,x1,y1,x2,y2,width,color,alpha=1){
 const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l*width,ny=dx/l*width
 c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x1+dx*.28+nx,y1+dy*.28+ny);c.lineTo(x2,y2);c.lineTo(x1+dx*.28-nx,y1+dy*.28-ny);c.closePath();c.fill()
}
// Trail is generated from the actual screen-projected actor trajectory at
// successive emission times. Shape narrows at both ends, remains short.
export function drawTravel(c,t,path,scale){
 if(t<.16||t>CONTACT+.075)return
 const opacity=ease(.16,.20,t)*(1-ease(CONTACT,CONTACT+.075,t))
 if(opacity<=.005)return
 const newest=Math.min(CONTACT,t),oldest=Math.max(.15,newest-.052),n=18,pts=[]
 for(let i=0;i<=n;i++){
  const q=i/n,tt=newest+(oldest-newest)*q,p=path(tt),p2=path(Math.min(CONTACT,tt+.007))
  const dx=p2.x-p.x,dy=p2.y-p.y,len=Math.hypot(dx,dy)||1
  // The emitter is the fox's moving shoulder/tail root, not the DOM slot.
  const nx=-dy/len,ny=dx/len,w=(Math.sin(Math.PI*q)**.62)*(6.2*scale)*(1-.28*q)
  pts.push({x:p.x,y:p.y,nx,ny,w})
 }
 function strip(mult,off,color,a){
  c.globalAlpha=opacity*a;c.fillStyle=color;c.beginPath()
  pts.forEach((p,i)=>{const px=p.x+p.nx*(p.w*mult+off),py=p.y+p.ny*(p.w*mult+off);i?c.lineTo(px,py):c.moveTo(px,py)})
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];c.lineTo(p.x+p.nx*(-p.w*mult+off),p.y+p.ny*(-p.w*mult+off))}
  c.closePath();c.fill()
 }
 c.save()
 strip(1.15,1*scale,'#152e2e',.45)
 strip(1.00,0,'#429982',.40)
 strip(.55,-1.8*scale,'#a7d4b0',.58)
 strip(.16,-2.8*scale,'#f2e8c4',.60)
 strip(.12,5.0*scale,'#8dceb1',.26)
 c.restore()
}
// All layers have their own ages/ease curves as in a node-based FX graph.
export function drawHit(c,t,point,angle,scale){
 const d=t-CONTACT
 if(d<0||d>.30)return
 c.save();c.translate(point.x,point.y);c.rotate(angle)
 // Tight contact exposure: 1-2 60hz frames. No full screen flash.
 if(d<.037){
  const q=1-d/.037;c.globalAlpha=q*.96;c.fillStyle='#fff7d6'
  c.beginPath();c.moveTo(-17*scale,-2*scale);c.lineTo(-5*scale,-7*scale);c.lineTo(9*scale,-26*scale);c.lineTo(7*scale,-7*scale);c.lineTo(31*scale,-4*scale);c.lineTo(8*scale,4*scale);c.lineTo(12*scale,18*scale);c.lineTo(0,7*scale);c.lineTo(-18*scale,13*scale);c.lineTo(-9*scale,3*scale);c.closePath();c.fill()
 }
 if(d<.105){
  const a=1-ease(.025,.105,d),s=scale*(.51+.17*out(d/.035))
  c.save();c.rotate(-.80+d*2.1)
  // Two asymmetric claw marks share the exact contact, not a large blade.
  for(const [dx,dy,k] of [[-5,-10,.92],[7,12,.73]]){
   c.save();c.translate(dx*scale,dy*scale);c.globalAlpha=a*.85
   c.fillStyle='#27524a';slashPath(c,s*k,1.9*scale);c.fill()
   c.fillStyle='#84bc9b';slashPath(c,s*k*.89,0);c.fill()
   c.fillStyle='#f7edcc';slashPath(c,s*k*.57,-1.8*scale);c.fill()
   c.restore()
  }
  c.restore()
 }
 // A few directional sparks, not a screen-filling particle burst.
 for(const p of sparks){
  const age=d-p.delay;if(age<0||age>p.life)continue
  const k=age/p.life,ox=Math.cos(p.angle)*p.speed*age*scale,oy=Math.sin(p.angle)*p.speed*age*scale+age*age*160*scale
  const len=p.length*scale*(1-k*.68),vx=Math.cos(p.angle)*len,vy=Math.sin(p.angle)*len
  taperedLine(c,ox-vx,oy-vy,ox,oy,p.width*scale*(1-k*.5),p.angle<0?'#f8d396':'#dbe9bb',(1-k)**1.35)
 }
 for(const p of flakes){
  const age=d-p.delay;if(age<0||age>p.life)continue
  const k=age/p.life,x=Math.cos(p.angle)*p.speed*age*scale,y=Math.sin(p.angle)*p.speed*age*scale+age*age*230*scale
  c.save();c.translate(x,y);c.rotate(age*15+p.angle);c.globalAlpha=(1-k)*.86;c.fillStyle='#bfa06c';c.beginPath();c.moveTo(-p.size*scale,0);c.lineTo(p.size*scale*.5,-p.size*scale*.55);c.lineTo(p.size*scale,p.size*scale*.46);c.closePath();c.fill();c.restore()
 }
 c.restore()
}
