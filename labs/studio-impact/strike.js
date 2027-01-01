/* Original studio study: sampled paw trajectory, 3 compact swept-lit marks,
   contact-local illumination and finite-lifetime particles. No external VFX. */
import {CONTACT,HITSTOP,clamp,ease,out} from './timeline.js'
function rand(seed){let x=seed>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
const r=rand(30277)
const motes=Array.from({length:13},(_,i)=>({a:(r()-.5)*2.8+(i%3===0?2.6:0),v:75+r()*250,len:4+r()*11,life:.12+r()*.12,delay:r()*.028,w:.65+r()*.95}))
function strip(ctx,pts,power,colour,alpha,offset=0){
 if(pts.length<2)return
 ctx.fillStyle=colour;ctx.globalAlpha=alpha;ctx.beginPath()
 pts.forEach((p,i)=>{const x=p.x+p.nx*(p.w*power+offset),y=p.y+p.ny*(p.w*power+offset);i?ctx.lineTo(x,y):ctx.moveTo(x,y)})
 for(let i=pts.length-1;i>=0;i--){const p=pts[i];ctx.lineTo(p.x+p.nx*(-p.w*power+offset),p.y+p.ny*(-p.w*power+offset))}
 ctx.closePath();ctx.fill()
}
function samples(path,a,b,n,width,taper=1){
 const pts=[]
 for(let i=0;i<=n;i++){
  const q=i/n,t=a+(b-a)*q,p=path(t),p0=path(Math.max(a,t-.005)),p1=path(Math.min(b,t+.005)),dx=p1.x-p0.x,dy=p1.y-p0.y,v=Math.hypot(dx,dy)||1
  pts.push({x:p.x,y:p.y,nx:-dy/v,ny:dx/v,w:width*(Math.sin(Math.PI*q)**taper)})
 }
 return pts
}
function radial(ctx,x,y,r,c1,c2,alpha){
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c1);grad.addColorStop(.36,c2);grad.addColorStop(1,'#799ffc00');ctx.fillStyle=grad;ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
// Three fine atmosphere streaks, present only on the acceleration.
export function drawTravel(c,t,path,s){
 if(t<.19||t>CONTACT+.035)return
 const a=ease(.19,.23,t)*(1-ease(.32,.368,t));if(a<=0)return
 const end=Math.min(CONTACT,t),start=Math.max(.16,end-.035),pts=samples(path,start,end,12,3.8*s,.7)
 c.save();c.globalCompositeOperation='lighter'
 strip(c,pts,1.9,'#2e6894',a*.24)
 strip(c,pts,.8,'#81d3e9',a*.56)
 strip(c,pts,.3,'#f3f7da',a*.82)
 strip(c,pts,.19,'#91b3fc',a*.5,9*s)
 strip(c,pts,.12,'#badde6',a*.34,-11*s)
 c.restore()
}
export function glowStrength(t){return ease(.255,.32,t)*(1-ease(.346,.505,t))}
export function drawContactLight(c,t,p,s){
 const a=glowStrength(t);if(!a)return
 // Small world-space glimmer behind both models. A real point light is also
 // updated in the Three scene, with the same envelope and paw location.
 c.save();c.globalCompositeOperation='screen';radial(c,p.x,p.y,74*s,'#9bdfea80','#4f77d639',a*.9);c.restore()
}
// The trace is built from each claw tip's actual projected motion. Artistic
// curvature and spacing are authored only as a modest orthogonal stylization.
export function drawClaw(c,t,tipPath,s,point,angle){
 if(t<.288||t>.565)return
 const d=t-CONTACT
 const front=Math.min(.433,t),start=.263
 const reveal=ease(.288,.325,t),die=1-ease(.377,.535,t),a=reveal*die
 c.save()
 for(let i=2;i>=0;i--){
  const line=tt=>tipPath(tt,i)
  const pts=samples(line,start,front,20,(2.5+(i===1?.4:0))*s,.66)
  // A broad low-energy edge plus two narrow painted layers, with separate
  // hot inner streak. In contrast to a sword silhouette, each line tapers
  // at both ends, leaves gaps and shares a common rake direction.
  c.globalCompositeOperation='screen'
  strip(c,pts,3.3,'#4567b7',a*.20)
  strip(c,pts,2.1,'#6ba8de',a*.45)
  strip(c,pts,1.25,'#a7edec',a*.78)
  strip(c,pts,.66,'#e4ffff',a*.92)
  strip(c,pts,.20,'#fff9e1',a*.98)
 }
 if(d>=0&&d<.045){
  c.save();c.translate(point.x,point.y);c.rotate(angle-.66);c.globalCompositeOperation='lighter'
  const k=1-d/.045
  radial(c,0,0,28*s,'#ebffffcf','#91d3f05e',k*.94)
  c.fillStyle='#fffbe8';c.globalAlpha=k
  c.beginPath();c.moveTo(-19*s,0);c.lineTo(-3*s,-3*s);c.lineTo(0,-19*s);c.lineTo(4*s,-4*s);c.lineTo(22*s,0);c.lineTo(3*s,3*s);c.lineTo(0,13*s);c.lineTo(-3*s,3*s);c.closePath();c.fill()
  c.restore()
 }
 if(d>=0){
  for(const p of motes){
   const q=d-p.delay;if(q<0||q>=p.life)continue
   const frac=q/p.life,aa=(1-frac)**1.6,dir=angle+p.a
   const x=point.x+Math.cos(dir)*p.v*q*s,y=point.y+Math.sin(dir)*p.v*q*s+q*q*160*s
   const vx=Math.cos(dir)*p.len*s*(1-frac*.75),vy=Math.sin(dir)*p.len*s*(1-frac*.75),nx=-Math.sin(dir)*p.w*s,ny=Math.cos(dir)*p.w*s
   c.globalCompositeOperation='lighter';c.globalAlpha=aa*.86;c.fillStyle=p.a>1?'#ffd6a5':'#c8f5ff'
   c.beginPath();c.moveTo(x-vx,y-vy);c.lineTo(x-vx*.30+nx,y-vy*.30+ny);c.lineTo(x,y);c.lineTo(x-vx*.30-nx,y-vy*.30-ny);c.closePath();c.fill()
  }
 }
 c.restore()
}
