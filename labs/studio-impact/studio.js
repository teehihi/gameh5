/* global document, window, performance, requestAnimationFrame, cancelAnimationFrame, ResizeObserver, fetch, MediaRecorder, MediaStream, Blob, URL, setTimeout, console */
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import foxAsset from './assets/wild-ly-studio.glb'
import crabAsset from './assets/gear-cang-studio.glb'
import mixA from './audio/guard.m4a'
import mixB from './audio/finisher.m4a'
import fallbackA from './audio/guard.ogg'
import fallbackB from './audio/finisher.ogg'
import {CONTACT,HITSTOP,DURATION,bodyTime,rootProgress,recoil,clamp,ease} from './timeline.js'
import {loadBoard,layout,createBackdrop,drawBoard,drawHUD,shadow,isInside} from './board.js'
import {drawTravel,drawContactLight,drawClaw,glowStrength} from './strike.js'
import {drawGuard,drawBreak,drawNegate,drawGraveTravel} from './outcomeFx.js'
import {scenario,acceptAttack} from './resolve.ts'
import finisherData from './source/finisher-claw-trajectory.json'

const $=id=>document.getElementById(id)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const stage=$('stage'),ctx=stage.getContext('2d',{alpha:false})
const glCanvas=document.createElement('canvas')
const controls={play:$('play'),reset:$('reset'),seek:$('seek'),speed:$('speed'),scenario:$('scenario'),reduced:$('reduced'),models:$('models'),fx:$('fx'),sound:$('sound'),record:$('record')}
let current=0,playing=false,freeze=false,selected=false,recording=false,ready=false
let startAt=0,startTime=0,selectedSpeed=1,useAudioClock=false
let loop=0,L,backdrop,images,fox,crab,sourceGround,targetGround,direction,finish,angle,foxScale,crabScale,hitPoint,impactAngle,lastIdle=0
let frameStats=[],lastFrame=0,rafTimes=[],errors=[],tipSamples=[],rakeGeometry=[],finRakes=[],finFinish=[]
const clawOffsets=[[.0512,.3267,-.0200],[-.0001,.3267,-.0003],[-.0515,.3267,.0193]]
const BEATS=[.3,16/30,.8], FIN_DURATION=40/30
let match=scenario(controls.scenario.value), resolution=null, resolving=false
const outcome=()=>resolution?.outcome??'none'
const duration=()=>outcome()==='destroy'||(!resolution&&controls.scenario.value.startsWith('break'))?FIN_DURATION:outcome()==='cancel'||(!resolution&&controls.scenario.value==='cancel')?.75:DURATION
const lastContact=()=>outcome()==='destroy'?.8:outcome()==='cancel'?.24:CONTACT
const view=()=>({before:resolution?.before??match,after:resolution?.after??null,outcome:outcome(),lastContact:lastContact()})
function dispatch(){
 if(resolution)return resolution
 resolution=acceptAttack(match);match=resolution.after;controls.seek.max=String(duration());controls.seek.disabled=false
 $('result').textContent='Engine: '+resolution.events.map(e=>e.type).join(' → ')
 return resolution
}
const reduceMotion=()=>controls.reduced.checked||window.matchMedia('(prefers-reduced-motion: reduce)').matches


class StudioAudio{
 constructor(){this.ctx=null;this.urls={A:mixA,B:mixB};this.fallback={A:fallbackA,B:fallbackB};this.samples={};this.source=null}
 async init(){
  if(!this.ctx){
   const ac=this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.bus=ac.createGain();this.bus.gain.value=1;this.dest=ac.createMediaStreamDestination();this.bus.connect(ac.destination);this.bus.connect(this.dest)
   await Promise.all(Object.entries(this.urls).map(async([k,url])=>{const decode=async u=>ac.decodeAudioData(await fetch(u).then(r=>r.arrayBuffer()));try{this.samples[k]=await decode(url)}catch{this.samples[k]=await decode(this.fallback[k])}}))
  }
  await this.ctx.resume()
 }
 stop(){if(this.source){try{this.source.stop()}catch{/* Already stopped. */}this.source=null}}
 schedule(when,offset,speed,mix,enabled){
  this.stop();if(!enabled||offset>=this.samples[mix].duration)return
  const src=this.ctx.createBufferSource();src.buffer=this.samples[mix];src.playbackRate.value=speed;src.connect(this.bus);src.start(when,offset);this.source=src;src.onended=()=>{if(this.source===src)this.source=null;src.disconnect()}
 }
 async capture(mix='B'){
  await this.init();this.stop();const opts=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000}:{}
  const rec=new MediaRecorder(this.dest.stream,opts),chunks=[]
  const done=new Promise(resolve=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>resolve(new Blob(chunks,{type:rec.mimeType}))})
  rec.start();const at=this.ctx.currentTime+.060;this.schedule(at,0,1,mix,true);await new Promise(r=>setTimeout(r,(FIN_DURATION+.135)*1000));rec.stop();return done
 }
}
const audio=new StudioAudio()
const scene=new T.Scene(),camera=new T.OrthographicCamera(-640,640,340,-340,.5,6000)
camera.position.set(0,845,1400);camera.lookAt(0,0,0);camera.updateMatrixWorld()
let renderer
try{
 renderer=new T.WebGLRenderer({canvas:glCanvas,alpha:true,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(.68);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping
}catch(e){errors.push('WebGL: '+e.message)}
scene.add(new T.AmbientLight(0xd6e4df,.42))
const key=new T.DirectionalLight(0xffe1bf,1.75);key.position.set(-420,780,970);scene.add(key)
const fill=new T.DirectionalLight(0x9ccfcc,.32);fill.position.set(800,280,-380);scene.add(fill)
const clawLight=new T.PointLight(0xa1d9ff,0,145,2);scene.add(clawLight)
const texture=new T.DataTexture(new Uint8Array([42,105,176,248]),4,1,T.RedFormat);texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true
const loader=new GLTFLoader()
async function makeFigure(url,kind){
 const file=await loader.loadAsync(url),model=file.scene,root=new T.Group();root.add(model);scene.add(root)
 let meshes=0,triangles=0,skinned=0
 model.traverse(node=>{
  if(!(node instanceof T.Mesh))return
  meshes++;if(node.isSkinnedMesh)skinned++
  triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3
  const adapt=old=>{
   const mat=new T.MeshToonMaterial({color:old.color?.clone()??new T.Color(0xffffff),map:old.map??null,gradientMap:texture,vertexColors:!!node.geometry.attributes.color,side:old.side??T.FrontSide,transparent:kind==='crab'})
   // Matte pigment / cel bands. No specular, bronze environment, clearcoat,
   // glossy PBR or bloom. Existing material/vertex colours are honoured.
   mat.color.multiplyScalar(kind==='crab'?1:1)
   return mat
  }
  node.material=Array.isArray(node.material)?node.material.map(adapt):adapt(node.material)
  node.frustumCulled=false
 })
 const materials=[];model.traverse(n=>{if(n instanceof T.Mesh){for(const m of(Array.isArray(n.material)?n.material:[n.material]))materials.push(m)}})
 const mixer=new T.AnimationMixer(model),clips=Object.fromEntries(file.animations.map(c=>[c.name,c])),actions=new Map()
 return{root,model,mixer,clips,actions,materials,active:'',details:{meshes,triangles,skinned,clips:Object.fromEntries(Object.entries(clips).map(([k,v])=>[k,v.duration]))}}
}
function pose(fig,name,t){
 if(!fig||!fig.clips[name])return
 let action=fig.actions.get(name)
 if(!action){action=fig.mixer.clipAction(fig.clips[name]);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;fig.actions.set(name,action)}
 if(fig.active!==name){fig.mixer.stopAllAction();action.reset().play();fig.active=name}
 action.enabled=true;action.paused=true;action.time=clamp(t,0,Math.max(.0001,fig.clips[name].duration-.0001))
 action.setEffectiveWeight(1);fig.mixer.update(0)
}
const ray=new T.Raycaster(),plane=new T.Plane(vec(0,1,0),0)
function ground(p){ray.setFromCamera(new T.Vector2(2*p.x/L.w-1,1-2*p.y/L.h),camera);return ray.ray.intersectPlane(plane,vec())??vec()}
function project(v){const p=v.clone().project(camera);return{x:(p.x*.5+.5)*L.w,y:(.5-p.y*.5)*L.h}}
function size(){
 const isPortrait=window.innerWidth<window.innerHeight,w=isPortrait?800:1280,h=isPortrait?1080:window.innerWidth/window.innerHeight>1.85?480:680
 if(L?.w===w&&L?.h===h)return
 stage.width=w;stage.height=h;stage.parentElement.style.aspectRatio=w+'/'+h;glCanvas.width=w;glCanvas.height=h
 L=layout(w,h,isPortrait);backdrop=createBackdrop(L,images)
 camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 renderer?.setPixelRatio(h===680?.56:.68);renderer?.setSize(w,h,false)
 sourceGround=ground(L.source);targetGround=ground(L.target);direction=targetGround.clone().sub(sourceGround).normalize();angle=-Math.atan2(direction.z,direction.x)
 foxScale=Math.min(L.cw*.87/3.62,L.front*.71/1.74);crabScale=Math.min(L.cw*.82/3.28,L.front*.67/1.60)
 // Exact fox contact frame reach from original author; crab front reach is
 // authored model's claw envelope. Preserve muzzle clearance, bridge the
 // forepaw via a short, narrow physical strike at the shared contact point.
 const foxPaw=vec(1.7431,.7225,.2698).multiplyScalar(foxScale).applyAxisAngle(vec(0,1,0),angle)
 // The near claw is symmetric to the measured +Z pincer (reach +2.253);
 // use its near-side x/z envelope instead of aiming at the crab centre.
 const claw=vec(2.18,.65,-1.15).multiplyScalar(crabScale).applyAxisAngle(vec(0,1,0),angle+Math.PI).add(targetGround)
 finish=claw.clone().sub(foxPaw);finish.y=0
 const touch=claw.clone()
 hitPoint=project(touch);const pp=project(touch.clone().addScaledVector(direction,80));impactAngle=Math.atan2(pp.y-hitPoint.y,pp.x-hitPoint.x)
 if(fox){fox.root.scale.setScalar(foxScale);fox.root.rotation.y=angle}
 if(crab){crab.root.scale.setScalar(crabScale);crab.root.rotation.y=angle+Math.PI}
 if(tipSamples.length)rakeGeometry=Array.from({length:3},(_,i)=>makeRakeGeometry(i))
 finFinish=finisherData.contacts.map(c=>{const v=vec(...c.tip).multiplyScalar(foxScale).applyAxisAngle(vec(0,1,0),angle);const p=claw.clone().sub(v);p.y=0;return p})
 finRakes=BEATS.map((beat,k)=>Array.from({length:3},(_,i)=>makeFinRake(k,i)))
}
function foxPos(t){
 if(outcome()==='cancel'||outcome()==='none')return sourceGround.clone()
 if(outcome()!=='destroy'){
  let q=rootProgress(t)
  if(t>=CONTACT&&t<.56)q-=Math.sin(clamp((t-CONTACT)/.23)*Math.PI)*.12
  return sourceGround.clone().lerp(finish,q)
 }
 if(t<.3)return sourceGround.clone().lerp(finFinish[0],ease(.11,.30,t))
 if(t<BEATS[1])return finFinish[0].clone().lerp(finFinish[1],ease(.31,BEATS[1],t)).addScaledVector(direction,-Math.sin(Math.PI*clamp((t-.3)/(BEATS[1]-.3)))*13*L.scale)
 if(t<.8)return finFinish[1].clone().lerp(finFinish[2],ease(.56,.80,t)).addScaledVector(direction,-Math.sin(Math.PI*clamp((t-BEATS[1])/(.8-BEATS[1])))*14*L.scale)
 return finFinish[2].clone().lerp(sourceGround,ease(.83,1.30,t))
}
function actorTrail(t){const p=foxPos(t).add(vec(0,.83*foxScale,0)).addScaledVector(direction,-.60*foxScale);return project(p)}
// Pre-sample the actual skinned FL_paw claw tip positions once, with the
// model parent neutral. Runtime evaluates only interpolated trajectory; no
// per-spark skeleton updates. The point light uses the real central claw.
function sampleClaws(){
 const bone=fox.model.getObjectByName('FL_paw')
 if(!bone)throw Error('FL_paw not found in authored rig')
 fox.root.position.set(0,0,0);fox.root.rotation.set(0,0,0);fox.root.scale.setScalar(1)
 for(let i=0;i<=120;i++){
  pose(fox,'Attack',i/120);fox.root.updateMatrixWorld(true)
  tipSamples.push(clawOffsets.map(v=>bone.localToWorld(vec(...v))))
 }
 pose(fox,'Idle',0);fox.root.updateMatrixWorld(true)
}
function tipWorld(t,i=1){
 const f=clamp(bodyTime(t)*120,0,120),n=Math.floor(f),m=Math.min(120,n+1)
 const p=tipSamples[n][i].clone().lerp(tipSamples[m][i],f-n)
 return p.multiplyScalar(foxScale).applyAxisAngle(vec(0,1,0),angle).add(foxPos(t))
}
function makeRakeGeometry(i){
 // Axis measured from actual authored paw sweep in contact-root space.
 // Its curved light wake is artistically extended across three individual
 // claw lanes; the mid stroke crosses the real contact centre.
 const anchored=(tt,k)=>tipWorld(tt,k).sub(foxPos(tt)).add(finish)
 const center=project(anchored(CONTACT,i)),v0=project(anchored(.265,i)),v1=project(anchored(.433,i))
 const ax=Math.atan2(v1.y-v0.y,v1.x-v0.x)
 // Favor a descending rake rather than a horizontal projectile, retaining
 // the authored axis as 42% of the final direction at this camera angle.
 const angle=impactAngle+.95,xx=Math.cos(ax)*.42+Math.cos(angle)*.58,yy=Math.sin(ax)*.42+Math.sin(angle)*.58
 const length=Math.hypot(xx,yy)||1,dx=xx/length,dy=yy/length,nx=-dy,ny=dx
 return{center,dx,dy,nx,ny}
}
function tipPath(t,i){
 const{center,dx,dy,nx,ny}=rakeGeometry[i]
 const u=clamp((bodyTime(t)-.263)/.137,0,1),u0=(CONTACT-.263)/.137
 const size=L.scale,along=(u-u0)*(120-(i-1)**2*11)*size
 const bow=(Math.sin(Math.PI*u)-Math.sin(Math.PI*u0))*21*size
 const lane=(i-1)*13*size
 return{x:center.x+dx*along+nx*(lane+bow),y:center.y+dy*along+ny*(lane+bow)}
}
function finTip(t,k,i=1,root=finFinish[k]){
 const frames=finisherData.frames,bone=finisherData.contacts[k].bone,f=clamp(t*30,0,frames.length-1),n=Math.floor(f),m=Math.min(frames.length-1,n+1)
 const p=vec(...frames[n].tips[bone][i]).lerp(vec(...frames[m].tips[bone][i]),f-n)
 return p.multiplyScalar(foxScale).applyAxisAngle(vec(0,1,0),angle).add(root)
}
function makeFinRake(k,i){
 const beat=BEATS[k],center=project(finTip(beat,k,i)),u=project(finTip(beat-.065,k,i)),v=project(finTip(beat+.065,k,i))
 const ax=Math.atan2(v.y-u.y,v.x-u.x),sty=impactAngle+(k===1?-.72:.95)
 const xx=Math.cos(ax)*.45+Math.cos(sty)*.55,yy=Math.sin(ax)*.45+Math.sin(sty)*.55,len=Math.hypot(xx,yy)||1
 return{center,dx:xx/len,dy:yy/len,nx:-yy/len,ny:xx/len}
}
function finPath(t,k,i){
 const {center,dx,dy,nx,ny}=finRakes[k][i],u=clamp((t-.263)/.137,0,1),u0=(CONTACT-.263)/.137
 const s=L.scale*(k===2?1.16:.84),along=(u-u0)*(124-(i-1)**2*11)*s,bow=(Math.sin(Math.PI*u)-Math.sin(Math.PI*u0))*21*s,lane=(i-1)*13*s
 return{x:center.x+dx*along+nx*(lane+bow),y:center.y+dy*along+ny*(lane+bow)}
}
function currentBeat(t){let k=0;for(let i=1;i<BEATS.length;i++)if(t>=(BEATS[i-1]+BEATS[i])*.5)k=i;return k}
function finGlow(t,k){const d=t-BEATS[k];return ease(-.065,0,d)*(1-ease(.035,.13,d))}
function opacity(t){return outcome()==='destroy'?1-ease(.88,1.075,t):1}
function drawModels(t,idleClock=0){
 if(!renderer||!controls.models.checked||!fox||!crab)return
 const type=outcome(),fin=type==='destroy',attack=type!=='none'&&type!=='cancel'&&(t>0||playing)
 fox.root.position.copy(foxPos(t));fox.root.rotation.y=angle;fox.root.scale.setScalar(foxScale)
 pose(fox,attack?(fin?'Finisher':'Attack'):'Idle',attack?(fin?t:bodyTime(t)):idleClock%(fox.clips.Idle?.duration??2.4))
 const k=currentBeat(t),beat=fin?BEATS[k]:CONTACT
 const reaction=fin?t>=beat:t>=CONTACT+HITSTOP&&attack,rt=Math.max(0,t-beat-(fin?0:HITSTOP))
 const push=fin?Math.sin(rt*31)*Math.exp(-rt*14)*(k===2?18:8):attack?recoil(t)*4:0
 crab.root.position.copy(targetGround).addScaledVector(direction,push*L.scale);crab.root.rotation.y=angle+Math.PI;crab.root.scale.setScalar(crabScale)
 pose(crab,reaction&&type!=='cancel'?'Hit':'Idle',reaction?rt:idleClock%(crab.clips.Idle?.duration??2.4))
 const a=opacity(t);crab.root.visible=a>.008
 for(const mat of crab.materials)mat.opacity=a
 clawLight.position.copy(fin?finTip(clamp(t,beat-.08,beat+.12),k,1,foxPos(t)):tipWorld(clamp(t,.255,.505)));clawLight.position.y+=14*L.scale
 const strength=fin?finGlow(t,k)+(k===2?ease(.84,.86,t)*(1-ease(.90,1.02,t)):.0):attack?glowStrength(t):0
 clawLight.intensity=controls.fx.checked?strength*(fin&&k===2?7300:5400)*L.scale*L.scale:0
 clawLight.visible=clawLight.intensity>.01
 renderer.render(scene,camera);ctx.imageSmoothingEnabled=true;ctx.drawImage(glCanvas,0,0,L.w,L.h)
}
function render(t,idleClock=0){
 if(!L)return
 const start=performance.now();current=clamp(t,0,duration());const v=view(),fin=v.outcome==='destroy',k=currentBeat(current)
 drawBoard(ctx,L,images,backdrop,current,selected,playing,v)
 if(controls.models.checked&&renderer){shadow(ctx,project(foxPos(current)),L.scale);shadow(ctx,project(targetGround),L.scale,.60*opacity(current))}
 if(controls.fx.checked&&tipSamples.length&&v.outcome!=='none'&&v.outcome!=='cancel'){
  if(fin){if(current<.3)drawTravel(ctx,current+.033333,tt=>actorTrail(tt-.033333),L.scale);drawContactLight(ctx,current-BEATS[k]+CONTACT,project(finTip(current,k,1,foxPos(current))),L.scale*(k===2?1.17:.75))}
  else{drawTravel(ctx,current,actorTrail,L.scale);drawContactLight(ctx,current,project(tipWorld(clamp(current,.255,.505))),L.scale)}
 }
 drawModels(current,idleClock)
 if(controls.fx.checked&&tipSamples.length){
  if(fin){
   for(let i=0;i<3;i++){const ct=BEATS[i];if(current<ct-.046||current>ct+.19)continue
    const shifted=current-ct+CONTACT;drawClaw(ctx,shifted,(tt,j)=>finPath(tt,i,j),L.scale*(i===2?1.20:.78),finRakes[i][1].center,impactAngle+(i===1?-.16:0))
   }
   drawBreak(ctx,current,project(targetGround.clone().add(vec(0,crabScale*.72,0))),L.scale);drawGraveTravel(ctx,current,L,images.crab)
  }else if(v.outcome==='guard'||v.outcome==='bounce'){
   drawClaw(ctx,current,tipPath,L.scale*.82,hitPoint,impactAngle);drawGuard(ctx,current,hitPoint,impactAngle,L.scale)
  }else if(v.outcome==='cancel'){drawNegate(ctx,current,project(targetGround),L.scale)}
 }
 drawHUD(ctx,L,images,current,selected,playing,v)
 controls.seek.value=String(current);$('time').textContent=current.toFixed(3)+'s / '+duration().toFixed(3)+'s'
 if(playing){frameStats.push(performance.now()-start);if(lastFrame)rafTimes.push(start-lastFrame);lastFrame=start}
}
function update(now){
 if(playing){
  const clock=useAudioClock?audio.ctx.currentTime:now/1000
  const t=startTime+Math.max(0,clock-startAt)*selectedSpeed
  render(t)
  if(t>=duration()){playing=false;freeze=true;controls.play.textContent='Đánh lại';selected=false;render(duration())}
 }else if(!freeze&&current===0&&ready&&now-lastIdle>30){lastIdle=now;render(0,now*.001)}
 loop=requestAnimationFrame(update)
}
function pause(){playing=false;freeze=true;audio.stop();controls.play.textContent=current>0&&current<duration()?'Tiếp tục':resolution?'Đánh lại':'Đánh thử'}
async function play(){
 if(resolving)return
 if(playing){pause();return}
 if(resolution&&current>=duration()-.006)reset()
 try{
  resolving=true;dispatch();selected=true;freeze=false
  if(reduceMotion()){audio.stop();selected=false;freeze=true;render(duration());controls.play.textContent='Đánh lại';return}
  await audio.init();selectedSpeed=Number(controls.speed.value);startTime=current;useAudioClock=true;startAt=audio.ctx.currentTime+.04
  audio.schedule(startAt,current,selectedSpeed,outcome()==='destroy'?'B':'A',controls.sound.checked&&outcome()!=='cancel')
  playing=true;frameStats=[];rafTimes=[];lastFrame=0;controls.play.textContent='Dừng'
 }finally{resolving=false}
}
function setTime(t){if(!resolution)return;pause();selected=false;freeze=true;render(t)}
function reset(){pause();resolution=null;match=scenario(controls.scenario.value);selected=false;current=0;freeze=false;controls.seek.max=String(duration());controls.seek.disabled=true;controls.play.textContent='Đánh thử';$('result').textContent='Chọn nguồn và đích · một lệnh đánh';render(0)}
function selectOrStrike(e){
 if(!ready||playing||resolving)return
 const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)*L.w/r.width,y=(e.clientY-r.top)*L.h/r.height
 if(isInside(L.attacker,x,y)){if(resolution)reset();selected=true;freeze=true;render(0);return}
 if(isInside(L.defender,x,y)&&selected){void play();return}
 if(isInside(L.status.command,x,y)){if(resolution&&current>=duration()-.006){reset();selected=true;render(0);return}if(!selected){selected=true;render(0)}else void play()}
}
stage.addEventListener('pointerup',selectOrStrike)
controls.play.onclick=()=>play();controls.reset.onclick=reset;controls.scenario.onchange=reset;controls.seek.oninput=()=>setTime(Number(controls.seek.value))
for(const el of [controls.fx,controls.models,controls.sound,controls.speed,controls.reduced])el.onchange=()=>{pause();render(current)}
controls.record.onclick=async()=>{
 if(recording||!stage.captureStream||!window.MediaRecorder)return
 recording=true;controls.record.disabled=true;controls.record.textContent='Đang quay';reset();await audio.init()
 const track=stage.captureStream(60).getVideoTracks()[0],stream=new MediaStream([track,...audio.dest.stream.getAudioTracks()])
 const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x)),chunks=[]
 const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7000000,audioBitsPerSecond:160000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));a.download='Studio-Impact.'+(rec.mimeType.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);controls.record.disabled=false;controls.record.textContent='Quay có âm';recording=false;track.stop()}
 rec.start();const prior=controls.speed.value;controls.speed.value='1';await play();setTimeout(()=>{pause();rec.stop();controls.speed.value=prior},(duration()+.145)*1000)
}
function getReview(){return resolution?{outcome:resolution.outcome,revision:resolution.after.revision,events:resolution.events,beforeLP:resolution.before.players.map(p=>p.lp),afterLP:resolution.after.players.map(p=>p.lp),afterGrave:resolution.after.players.map(p=>p.grave),fields:resolution.after.players.map(p=>p.field.map(x=>x?.id??null)),duration:duration()}:null}
function percentile(a,p){if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))]}
function stats(){return{renderedFrames:frameStats.length,elapsedRafMs:rafTimes.reduce((a,b)=>a+b,0),averageRafMs:rafTimes.length?rafTimes.reduce((a,b)=>a+b,0)/rafTimes.length:0,p90RafMs:percentile(rafTimes,.9),medianRenderMs:percentile(frameStats,.5),p90RenderMs:percentile(frameStats,.9),decodedAudio:Object.fromEntries(Object.entries(audio.samples).map(([k,v])=>[k,v.duration])),renderer:renderer?.getContext().getParameter(renderer.getContext().VERSION),triangles:renderer?.info.render.triangles,fox:fox?.details,crab:crab?.details,errors}}
async function bootstrap(){
 images=await loadBoard()
 if(renderer){[fox,crab]=await Promise.all([makeFigure(foxAsset,'fox'),makeFigure(crabAsset,'crab')]);sampleClaws()}
 size();
 if(renderer){clawLight.visible=true;renderer.compile(scene,camera);clawLight.visible=false;renderer.compile(scene,camera)}
 ready=true;reset();controls.play.disabled=controls.record.disabled=false
 $('status').innerHTML=(renderer?'Mô hình skinned · toon':'2D fallback')+'<br>Luật thật · trận mẫu độc lập'
 window.studio={ready:true,setTime,play,reset,getStats:stats,setFlags:(models=true,fx=true,sound=true)=>{pause();controls.models.checked=models;controls.fx.checked=fx;controls.sound.checked=sound;render(current)},recordAudioOnly:mix=>audio.capture(mix),getLayout:()=>L,contact:CONTACT,hitstop:HITSTOP,duration:duration(),getDuration:duration,setScenario:k=>{controls.scenario.value=k;reset()},submitReview:()=>{dispatch();render(0);return getReview()},getReview,setCaptureScale:q=>{renderer?.setPixelRatio(q);renderer?.setSize(L.w,L.h,false);render(current)}}
 new ResizeObserver(()=>{size();render(current)}).observe(document.body)
 loop=requestAnimationFrame(update)
}
bootstrap().catch(e=>{$('error').style.display='block';$('error').textContent='Lỗi nạp bản trình diễn: '+e.message;console.error(e)})
window.addEventListener('pagehide',()=>{cancelAnimationFrame(loop);audio.stop()})
