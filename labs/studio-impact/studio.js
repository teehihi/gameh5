/* global document, window, performance, requestAnimationFrame, cancelAnimationFrame, ResizeObserver, fetch, MediaRecorder, MediaStream, Blob, URL, setTimeout, console */
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import foxAsset from './assets/wild-ly-studio.glb'
import crabAsset from './assets/gear-cang-studio.glb'
import mixA from './audio/A.wav'
import mixB from './audio/B.wav'
import {CONTACT,HITSTOP,DURATION,bodyTime,rootProgress,recoil,clamp,ease} from './timeline.js'
import {loadBoard,layout,createBackdrop,drawBoard,drawHUD,shadow,isInside} from './board.js'
import {drawTravel,drawContactLight,drawClaw,glowStrength} from './strike.js'

const $=id=>document.getElementById(id)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const stage=$('stage'),ctx=stage.getContext('2d',{alpha:false})
const glCanvas=document.createElement('canvas')
const controls={play:$('play'),reset:$('reset'),seek:$('seek'),speed:$('speed'),mix:$('mix'),models:$('models'),fx:$('fx'),sound:$('sound'),record:$('record')}
let current=0,playing=false,freeze=false,selected=false,recording=false,ready=false
let startAt=0,startTime=0,selectedSpeed=1,useAudioClock=false
let loop=0,L,backdrop,images,fox,crab,sourceGround,targetGround,direction,finish,angle,foxScale,crabScale,hitPoint,impactAngle,lastIdle=0
let frameStats=[],lastFrame=0,rafTimes=[],errors=[],tipSamples=[],rakeGeometry=[]
const clawOffsets=[[.0512,.3267,-.0200],[-.0001,.3267,-.0003],[-.0515,.3267,.0193]]

class StudioAudio{
 constructor(){this.ctx=null;this.urls={A:mixA,B:mixB};this.samples={};this.source=null}
 async init(){
  if(!this.ctx){
   const ac=this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.bus=ac.createGain();this.bus.gain.value=1;this.dest=ac.createMediaStreamDestination();this.bus.connect(ac.destination);this.bus.connect(this.dest)
   await Promise.all(Object.entries(this.urls).map(async([k,url])=>{const b=await fetch(url).then(r=>r.arrayBuffer());this.samples[k]=await ac.decodeAudioData(b)}))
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
  rec.start();const at=this.ctx.currentTime+.060;this.schedule(at,0,1,mix,true);await new Promise(r=>setTimeout(r,(DURATION+.135)*1000));rec.stop();return done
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
   const mat=new T.MeshToonMaterial({color:old.color?.clone()??new T.Color(0xffffff),map:old.map??null,gradientMap:texture,vertexColors:!!node.geometry.attributes.color,side:old.side??T.FrontSide,transparent:false})
   // Matte pigment / cel bands. No specular, bronze environment, clearcoat,
   // glossy PBR or bloom. Existing material/vertex colours are honoured.
   mat.color.multiplyScalar(kind==='crab'?1:1)
   return mat
  }
  node.material=Array.isArray(node.material)?node.material.map(adapt):adapt(node.material)
  node.frustumCulled=false
 })
 const mixer=new T.AnimationMixer(model),clips=Object.fromEntries(file.animations.map(c=>[c.name,c])),actions=new Map()
 return{root,model,mixer,clips,actions,active:'',details:{meshes,triangles,skinned,clips:Object.fromEntries(Object.entries(clips).map(([k,v])=>[k,v.duration]))}}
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
}
function foxPos(t){const q=rootProgress(t);return sourceGround.clone().lerp(finish,q)}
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
 const anchored=(tt,k)=>tipWorld(tt,k).sub(foxPos(tt)).add(foxPos(CONTACT))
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
function drawModels(t,idleClock=0){
 if(!renderer||!controls.models.checked||!fox||!crab)return
 const b=bodyTime(t),attack=t>0||playing
 fox.root.position.copy(foxPos(t));fox.root.rotation.y=angle;fox.root.scale.setScalar(foxScale)
 // Only travel changes the root. All character poses come from baked
 // continuous skinning motion. Do not add arbitrary limb rotations.
 pose(fox,attack?'Attack':'Idle',attack?b:idleClock%(fox.clips.Idle?.duration??2.4))
 const reaction=t>=CONTACT+HITSTOP,rt=Math.max(0,t-CONTACT-HITSTOP)
 crab.root.position.copy(targetGround).addScaledVector(direction,recoil(t)*10*L.scale);crab.root.rotation.y=angle+Math.PI;crab.root.scale.setScalar(crabScale)
 pose(crab,reaction?'Hit':'Idle',reaction?rt:idleClock%(crab.clips.Idle?.duration??2.4))
 clawLight.position.copy(tipWorld(clamp(t,.255,.505)));clawLight.position.y+=14*L.scale
 clawLight.intensity=controls.fx.checked?glowStrength(t)*5400*L.scale*L.scale:0
 clawLight.visible=clawLight.intensity>.01
 renderer.render(scene,camera)
 // The model framebuffer is scaled once, with no extra readback/mask passes.
 ctx.imageSmoothingEnabled=true;ctx.drawImage(glCanvas,0,0,L.w,L.h)
}
function render(t,idleClock=0){
 if(!L)return
 const start=performance.now();current=clamp(t,0,DURATION)
 drawBoard(ctx,L,images,backdrop,current,selected,playing)
 if(controls.models.checked&&renderer){shadow(ctx,project(foxPos(current)),L.scale);shadow(ctx,project(targetGround),L.scale,.60)}
 if(controls.fx.checked&&tipSamples.length){drawTravel(ctx,current,actorTrail,L.scale);drawContactLight(ctx,current,project(tipWorld(clamp(current,.255,.505))),L.scale)}
 drawModels(current,idleClock)
 if(controls.fx.checked&&tipSamples.length)drawClaw(ctx,current,tipPath,L.scale,hitPoint,impactAngle)
 drawHUD(ctx,L,images,current,selected,playing)
 controls.seek.value=String(current);$('time').textContent=current.toFixed(3)+'s / '+DURATION.toFixed(3)+'s'
 if(playing){frameStats.push(performance.now()-start);if(lastFrame)rafTimes.push(start-lastFrame);lastFrame=start}
}
function update(now){
 if(playing){
  const clock=useAudioClock?audio.ctx.currentTime:now/1000
  const t=startTime+Math.max(0,clock-startAt)*selectedSpeed
  render(t)
  if(t>=DURATION){playing=false;freeze=true;controls.play.textContent='Đánh lại';selected=false;render(DURATION)}
 }else if(!freeze&&current===0&&ready&&now-lastIdle>30){lastIdle=now;render(0,now*.001)}
 loop=requestAnimationFrame(update)
}
function pause(){playing=false;freeze=true;audio.stop();controls.play.textContent=current>0&&current<DURATION?'Tiếp tục':'Đánh thử'}
async function play(fromButton=false){
 if(playing){pause();return}
 if(fromButton&&current>=DURATION-.006){current=0}
 if(current>=DURATION-.006)current=0
 selected=true;freeze=false
 await audio.init();selectedSpeed=Number(controls.speed.value);startTime=current;useAudioClock=true;startAt=audio.ctx.currentTime+.04
 audio.schedule(startAt,current,selectedSpeed,controls.mix.value,controls.sound.checked);playing=true;frameStats=[];rafTimes=[];lastFrame=0;controls.play.textContent='Dừng'
}
function setTime(t){pause();selected=false;freeze=true;render(t)}
function reset(){pause();selected=false;current=0;freeze=false;render(0)}
function selectOrStrike(e){
 if(!ready||playing)return
 const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)*L.w/r.width,y=(e.clientY-r.top)*L.h/r.height
 if(isInside(L.attacker,x,y)){selected=true;freeze=true;render(0);return}
 if(isInside(L.defender,x,y)&&selected){current=0;void play();return}
 if(isInside(L.status.command,x,y)){if(!selected){selected=true;render(0)}else{current=0;void play()}return}
}
stage.addEventListener('pointerup',selectOrStrike)
controls.play.onclick=()=>play(true);controls.reset.onclick=reset;controls.seek.oninput=()=>setTime(Number(controls.seek.value))
for(const el of [controls.fx,controls.models,controls.sound,controls.speed,controls.mix])el.onchange=()=>{pause();render(current)}
controls.record.onclick=async()=>{
 if(recording||!stage.captureStream||!window.MediaRecorder)return
 recording=true;controls.record.disabled=true;controls.record.textContent='Đang quay';pause();render(0);await audio.init()
 const track=stage.captureStream(60).getVideoTracks()[0],stream=new MediaStream([track,...audio.dest.stream.getAudioTracks()])
 const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x)),chunks=[]
 const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7000000,audioBitsPerSecond:160000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));a.download='Studio-Impact.'+(rec.mimeType.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);controls.record.disabled=false;controls.record.textContent='Quay có âm';recording=false;track.stop()}
 rec.start();const prior=controls.speed.value;controls.speed.value='1';await play();setTimeout(()=>{pause();rec.stop();controls.speed.value=prior},(DURATION+.145)*1000)
}
function percentile(a,p){if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))]}
function stats(){return{renderedFrames:frameStats.length,elapsedRafMs:rafTimes.reduce((a,b)=>a+b,0),averageRafMs:rafTimes.length?rafTimes.reduce((a,b)=>a+b,0)/rafTimes.length:0,p90RafMs:percentile(rafTimes,.9),medianRenderMs:percentile(frameStats,.5),p90RenderMs:percentile(frameStats,.9),renderer:renderer?.getContext().getParameter(renderer.getContext().VERSION),triangles:renderer?.info.render.triangles,fox:fox?.details,crab:crab?.details,errors}}
async function bootstrap(){
 images=await loadBoard()
 if(renderer){[fox,crab]=await Promise.all([makeFigure(foxAsset,'fox'),makeFigure(crabAsset,'crab')]);sampleClaws()}
 size();
 if(renderer){clawLight.visible=true;renderer.compile(scene,camera);clawLight.visible=false;renderer.compile(scene,camera)}
 ready=true;render(0);controls.play.disabled=controls.record.disabled=false
 $('status').innerHTML=(renderer?'Mô hình skinned · toon':'2D fallback')+'<br>Chỉ kiểm duyệt trình diễn'
 window.studio={ready:true,setTime,play,reset,getStats:stats,setFlags:(models=true,fx=true,sound=true)=>{pause();controls.models.checked=models;controls.fx.checked=fx;controls.sound.checked=sound;render(current)},recordAudioOnly:mix=>audio.capture(mix),getLayout:()=>L,contact:CONTACT,hitstop:HITSTOP,duration:DURATION,setCaptureScale:q=>{renderer?.setPixelRatio(q);renderer?.setSize(L.w,L.h,false);render(current)}}
 new ResizeObserver(()=>{size();render(current)}).observe(document.body)
 loop=requestAnimationFrame(update)
}
bootstrap().catch(e=>{$('error').style.display='block';$('error').textContent='Lỗi nạp bản trình diễn: '+e.message;console.error(e)})
window.addEventListener('pagehide',()=>{cancelAnimationFrame(loop);audio.stop()})
