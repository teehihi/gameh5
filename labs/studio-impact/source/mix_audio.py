import numpy as np, scipy.signal as sg, subprocess, json, hashlib
from pathlib import Path
from scipy.io.wavfile import write
SR=48000
SOURCE=Path('../gameh5-claw-drive/combat')
ids=(729225,728515,728521,547035,95270)
srcmeta={x['id']:x for x in json.loads((SOURCE/'manifest.json').read_text())['assets'] if x['id'] in ids}
for i,author,description,slug,cdn in [
 (524999,"geraldfiebig","Ceramic cup shatters on tile floor; own Zoom H2 field recording","geraldfiebig","https://cdn.freesound.org/previews/524/524999_4438201-hq.mp3"),
 (686849,"ccen18","Glass shatter; metal cutlery dropped on glass ceramic surface","ccen18","https://cdn.freesound.org/previews/686/686849_14918565-hq.mp3")]:
 p=Path('raw')/f'{i}.mp3'
 srcmeta[i]={'id':i,'author':author,'title':description,'url':f'https://freesound.org/people/{slug}/sounds/{i}/','link':cdn,'license':'CC0-1.0','license_url':'https://creativecommons.org/publicdomain/zero/1.0/','sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'format':'Unmodified Freesound public HQ MP3 preview','file':str(p),'verified':'Official Freesound page describes recording and displays Creative Commons 0'}
X={}
for i,m in srcmeta.items():
 p=SOURCE/m['drive_file'] if 'drive_file' in m else Path(m['file'])
 assert hashlib.sha256(p.read_bytes()).hexdigest()==m['sha256']
 X[i]=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','2','-ar',str(SR),'-']),np.float32).astype(float).reshape(-1,2)
def zero(duration):return np.zeros((round(duration*SR),2))
def unit(x):return x/(np.max(abs(x))+1e-12)
def band(x,lo,hi):return sg.sosfilt(sg.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),x,axis=0)
def width(x,w):
 m=x.mean(axis=1,keepdims=True);return m+(x-m)*w
def cut(i,a,b,rate,lo,hi,widthval=.65):
 x=X[i][round(a*SR):round(b*SR)]
 n=round(len(x)/rate);j=np.arange(n)*rate
 y=np.column_stack([np.interp(j,np.arange(len(x)),x[:,k],right=0) for k in range(2)])
 return width(band(y,lo,hi),widthval)
def shape(x,attack=.002,release=.02,decay=None,power=1):
 t=np.arange(len(x))/SR; d=len(x)/SR
 env=np.clip(t/attack,0,1)**power*np.clip((d-t)/release,0,1)
 if decay:env*=np.exp(-t/decay)
 return unit(x*env[:,None])
def insert(buf,x,start,peak,pan=0):
 j=round(start*SR);n=min(len(x),len(buf)-j); assert j>=0 and n>0
 buf[j:j+n]+=x[:n]*peak*np.array([1-.24*pan,1+.24*pan])
def impact(rate=.96,a=.009,b=.17,dec=.041):
 x=cut(547035,a,b,rate,275,8300,.36)
 x=sg.lfilter(*sg.iirnotch(3350,2.1,SR),x,axis=0)
 return shape(x,.0016,.018,dec)
def body(rate,dec,a=.014,b=.21):
 x=cut(728515,a,b,rate,110,3200,.15)
 x=.63*unit(band(x,105,480))+.48*unit(band(x,280,2500))
 x=.75*unit(x)+.25*np.tanh(unit(x)*1.8)
 return shape(x,.0018,.03,dec)
def metal(a=.006,b=.13,rate=.82,dec=.04):
 x=cut(95270,a,b,rate,430,4900,.45)
 # reduce narrow ringing metallic upper edge; keep physical tang.
 x=sg.lfilter(*sg.iirnotch(2100,2.4,SR),x,axis=0)
 return shape(x,.0015,.018,dec)
def sweep(a,b,rate,attack,release):
 x=cut(729225,a,b,rate,145,9000,.78)
 y=.28*unit(band(x,155,620))+.60*unit(band(x,480,3300))+.31*unit(band(x,2800,8700))
 return shape(y,attack,release,None,1.4)
def force(a,b,r,lo,hi,att,rel,dec=None):
 return shape(cut(728521,a,b,r,lo,hi,.12),att,rel,dec)
def shade(a,b,r,dec=.045):
 return shape(cut(729225,a,b,r,2500,8900,.72),.005,.025,dec)
def wav(p,x):
 write(p,SR,np.round(np.clip(x,-1,1)*32767).astype(np.int16))
def ogg(p):
 subprocess.run(['ffmpeg','-y','-v','error','-i',str(p),'-c:a','libvorbis','-q:a','6',str(p.with_suffix('.ogg'))],check=True)
def peak(x):return float(20*np.log10(np.max(abs(x))+1e-12))
def rms(x):return float(20*np.log10(np.sqrt(np.mean(x*x))+1e-12))
def phone(x):return band(x.mean(axis=1),260,5500)
def meter(mix,contacts):
 r=[]
 for c in contacts:
  i=round(c*SR); z=mix[i:i+round(.085*SR)]; p=phone(z)
  r.append({'contact_s':c,'peak_dbfs':round(peak(z),2),'phone_rms_dbfs':round(rms(p),2),'peak_rel_contact_ms':round(np.argmax(np.abs(z.mean(axis=1)))/SR*1000,2)})
 return {'peak_dbfs':round(peak(mix),2),'mono_peak_dbfs':round(peak(mix.mean(axis=1)),2),'contacts':r}

# Outcome: guard = one Linh Trao wind, distinctly rigid barrier deflection, no damage/debris.
guard=zero(1)
insert(guard,force(.035,.112,1,180,2600,.025,.024),.057,.057,-.18)
insert(guard,sweep(9.10,9.47,1.85,.045,.018),.133,.235,-.25)
insert(guard,force(.092,.211,1,600,6900,.022,.008),.214,.215,.18)
insert(guard,metal(.006,.16,.88,.047),.333333,.52,.06)
# narrow, short defensive body resonance; intentionally no fleshy crack
insert(guard,metal(.009,.096,.65,.025),.335333,.29,-.09)
insert(guard,force(.232,.305,1.12,180,1300,.0018,.020,.03),.337333,.20,0)
insert(guard,shade(9.49,9.75,1.32,.028),.38,.049,.18)
# Upward rebound breath; no fragments or defeat sound
reverse_sweep=sweep(6.46,6.65,1.5,.014,.026)[::-1].copy()
reverse_sweep=shape(reverse_sweep,.009,.03,.043)
insert(guard,reverse_sweep,.419,.055,-.25)

# Events consist of pre-hit swoosh and contact; schedule at cue offset before collision, not collision itself.
# peak-gain progress deliberately increasing; all events share a common master.
hits=[]
for k,lead,pan,rate,ig,bg,wg,sl in [
 (1,.142,-.60,1.12,.48,.38,.215,(9.18,9.44,1.85)),
 (2,.143,.60,.96,.57,.47,.24,(6.27,6.55,1.96)),
 (3,.178,-.13,.83,.79,.72,.34,(3.36,3.75,2.19))]:
 dur=lead+(.150 if k<3 else .245)
 e=zero(dur)
 w=sweep(*sl,.028 if k<3 else .04,.010)
 insert(e,w,0,wg,pan)
 # use fast accelerating attack edge from hard whoosh, cut before source hit
 hw=force(.110,.219,1.02 if k<3 else .86,450,8100,.020,.008)
 insert(e,hw,max(.015,lead-len(hw)/SR),.16 if k<3 else .25,-pan*.2)
 insert(e,impact(rate,.009,.163 if k<3 else .235,.037 if k<3 else .064),lead,ig,pan*.12)
 insert(e,body(rate*.96,.046 if k<3 else .078,b=.19 if k<3 else .26),lead+.002,bg,0)
 # tiny claw texture a few milliseconds later, not separate hits
 insert(e,impact(rate*1.21,.037,.10,.020),lead+.013,.10 if k<3 else .16,-pan*.12)
 if k==3:
  insert(e,force(.218,.405,1,100,3000,.002,.04,.05),lead,.28,0)
  insert(e,shade(3.7,4.02,1.6,.036),lead+.045,.085,.18)
 hits.append((k,lead,e * (1.5 if k==1 else 1.28 if k==2 else 1)))
# Shatter: genuine ceramic fracture and glass-ceramic/cutlery foley as crack/particles.
# Starts post-final hit only, with independent release; first contact at .860.
destruction=zero(.453333)
fract=shape(cut(524999,.185,.69,1.13,220,8800,.78),.002,.045,.095)
# reinforce fractured material's middle range; ensure crack reads on mobile speaker
fract=unit(fract+.38*unit(band(fract,550,3900)))
insert(destruction,fract,0,.65,.06)
gran=shape(cut(686849,.1,.49,1.10,400,7600,.85),.004,.035,.112)
insert(destruction,gran,.033,.25,-.28)
# small fragments from later part of physical shatter, then airy decay—not a generic explosion.
chip=shape(cut(524999,.397,.59,1.35,1050,8400,.7),.002,.021,.05)
insert(destruction,chip,.129,.115,.46)
insert(destruction,shade(3.79,4.20,1.38,.084),.048,.12,-.1)
# trim fade terminal 30ms to avoid cuts
end=np.linspace(1,0,round(.03*SR))[:,None]
destruction[-len(end):]*=end

T=4/3; contacts=[.300,16/30,.800]; onsets=[c-lead for c,(_,lead,_) in zip(contacts,hits)]; DEST=.86
total=zero(T)
for onset,(_,lead,e) in zip(onsets,hits):insert(total,e,onset,1)
insert(total,destruction,DEST,1)
# global shared scaling: peak headroom even with event overlays and render. No per-slice compression.
g=min(1,.82/np.max(abs(total)))
fg=.60/np.max(abs(guard))
total*=g; guard*=fg
out=Path('exports'); out.mkdir(exist_ok=True)
for name,x in [('guard_mix',guard),('finisher_mix',total),('destruction',destruction*g)]+[(f'finisher_hit{k}',e*g) for k,lead,e in hits]:
 wav(out/(name+'.wav'),x);ogg(out/(name+'.wav'))
# audition guard followed by finisher twice, consistent gain
gap=zero(.65)
ab=np.concatenate([guard,gap,total,gap,guard,gap,total])
wav(out/'guard_finisher_listen.wav',ab);ogg(out/'guard_finisher_listen.wav')
r={'guard':meter(guard,[.333333]),'finisher':meter(total,contacts),'destruction':meter(destruction*g,[0.0]),'global_finisher_gain':g,'guard_gain':fg}
manifest={'source':'Drive CC0 pack exact verified hashes plus independently verified Freesound CC0 ceramic and cutlery/glass recording','sources':list(srcmeta.values()),'sample_rate_hz':SR,'guard_duration_s':1,'finisher_duration_s':T,'guard_contact_s':.333333,'finisher_contact_s':contacts,'finisher_events':[
 {'file':f'finisher_hit{k}.wav','schedule_at_s':onset,'contact_offset_s':lead,'contact_at_s':c}
 for onset,c,(k,lead,e) in zip(onsets,contacts,hits)]+[{'file':'destruction.wav','schedule_at_s':DEST,'contact_offset_s':0,'contact_at_s':DEST}],
 'integration':'Play guard_mix.wav or finisher_mix.wav once at clip start (do not layer with event bank). Alternatively schedule individual finisher events at schedule_at_s at unity gain; these match mastered sequential mix because shared linear gain. The dissolution sound only occurs on destroying outcome.',
 'processing':'Guard = retained Linh Trao whiplash (729225/728521), restrained hard barrier double body resonance using one 95270 metal clang at varied rates, abrupt fade. Finisher = escalating alternating left/right/strong downward physical paw swipe using multiple 729225 whoosh segments, hard whoosh 728521 pre-slam cut, 547035 tactile crack, 728515 phone-focused body. Final cut has additional short 728521 impact, high-band 729225 shear and substantial physical transient. Destruction = ceramic cup shatter 185–690ms 1.13x, cutlery/glass foley 100–490ms 1.10x, further ceramic fragment 397–590ms 1.35x and short airy residue. Stereo narrowed for center impact, no long artificial reverb, filters/envelopes, shared peak-gain; no music/commercial game audio. Exact cuts/gains in build.py.',
 'metrics':r,'output_sha256':{}}
for p in out.iterdir():
 if p.suffix in ['.wav','.ogg']:manifest['output_sha256'][p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
(out/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
print(json.dumps(r,indent=2)); print(json.dumps(manifest['finisher_events'],indent=2))
