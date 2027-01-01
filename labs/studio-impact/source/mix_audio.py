import numpy as np, scipy.signal as sig, json, hashlib, subprocess
from scipy.io.wavfile import write
from pathlib import Path
SR=48000; DUR=.86; N=round(DUR*SR)
SRC=Path('../gameh5-claw-drive/combat')
IDS=[729225,728515,728521,547035,95270]
M=json.loads((SRC/'manifest.json').read_text()); metadata={a['id']:a for a in M['assets'] if a['id'] in IDS}
X={}
for i,a in metadata.items():
 p=SRC/a['drive_file']; assert hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256']
 X[i]=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','2','-ar',str(SR),'-']),np.float32).astype(float).reshape(-1,2)
out=Path('exports');out.mkdir(exist_ok=True)
def unit(x):return x/(np.max(np.abs(x)) + 1e-12)
def band(x,lo,hi):
 return sig.sosfilt(sig.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),x,axis=0)
def extract(i,start,end,rate,lo,hi):
 y=X[i][round(start*SR):round(end*SR)]
 n=round(len(y)/rate); ix=np.arange(n)*rate
 z=np.column_stack([np.interp(ix,np.arange(len(y)),y[:,k],right=0) for k in (0,1)])
 return band(z,lo,hi)
def envelope(x,attack,release,decay=None,bend=1):
 t=np.arange(len(x))/SR; d=len(x)/SR
 env=np.minimum(1,np.clip(t/attack,0,1))**bend*np.minimum(1,np.clip((d-t)/release,0,1))
 if decay:env*=np.exp(-t/decay)
 return x*env[:,None]
def focus(x,width):
 m=x.mean(axis=1,keepdims=True)
 return m+(x-m)*width
def insert(buf,x,start,gain,pan=0):
 pos=round(start*SR)
 n=min(N-pos,len(x)); assert n>0
 buf[pos:pos+n]+=x[:n]*gain*np.array([1-pan*.22,1+pan*.22])
def comp(x):
 # modest transient-friendly parallel saturator, only for dense impact body
 u=unit(x)
 return .72*u+.28*np.tanh(u*2.0)
def body(start,end,rate,decay):
 x=extract(728515,start,end,rate,90,3200)
 low=unit(band(x,100,480)); mid=unit(band(x,310,2800))
 y=comp(.68*low+.44*mid)
 return unit(envelope(y,.0018,.035,decay))
def crack(start,end,rate,decay):
 x=extract(547035,start,end,rate,260,8600)
 # keep tactile broad scrape, notch out the potential ringing mid
 y=sig.lfilter(*sig.iirnotch(3350,2,SR),x,axis=0)
 return unit(envelope(focus(y,.38),.0018,.025,decay))
def airy():
 x=extract(729225,9.10,9.47,1.85,145,8500)
 # raises moving air mids/upper texture rather than sub drone
 m=unit(band(x,450,2900)); h=unit(band(x,2400,8500)); l=unit(band(x,150,650))
 return unit(envelope(focus(.33*l+.65*m+.3*h,.85),.045,.018,bend=1.3))
def magical_air():
 x=extract(729225,3.32,3.75,1.66,160,9400)
 y=.25*unit(band(x,160,620))+.57*unit(band(x,480,3200))+.30*unit(band(x,2800,9500))
 return unit(envelope(focus(y,.72),.045,.025,bend=1.5))
def hardwhoosh(start,end,rate,lo,hi,att,rel,decay=None):
 x=extract(728521,start,end,rate,lo,hi)
 return unit(envelope(focus(x,.15),att,rel,decay))
def sheen(start,end,rate,dec):
 # airborne glitter from broadband whoosh texture; no pitched oscillator/music
 x=extract(729225,start,end,rate,2750,9200)
 return unit(envelope(focus(x,.65),.006,.036,dec))
def shard():
 x=extract(95270,.007,.119,.92,850,4300)
 x=sig.lfilter(*sig.iirnotch(2100,1.9,SR),x,axis=0)
 return unit(envelope(focus(x,.4),.002,.02,.023))
def wav(p,x):
 write(p,SR,np.round(np.clip(x,-1,1)*32767).astype(np.int16))
def ogg(p):
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-c:a','libvorbis','-q:a','6',str(p.with_suffix('.ogg'))],check=True)
def rms(x):return float(20*np.log10(np.sqrt(np.mean(x*x))+1e-12))
def peak(x):return float(20*np.log10(np.max(np.abs(x))+1e-12))
def report(v,mix):
 mono=mix.mean(axis=1)
 phone=band(mono,260,5500)
 seg=lambda y,a,b:y[round(a*SR):round(b*SR)]
 return {'variant':v,'peak_dBFS':round(peak(mix),2),'mono_peak_dBFS':round(peak(mono),2),'strongest_peak_s':round(np.argmax(np.abs(mono))/SR,4),
 'precontact_rms_dBFS':round(rms(seg(mono,.15,.333)),2),'first_100ms_impact_rms_dBFS':round(rms(seg(mono,.333,.433)),2),
 'phone_precontact_rms_dBFS':round(rms(seg(phone,.15,.333)),2),'phone_impact_rms_dBFS':round(rms(seg(phone,.333,.433)),2),
 'phone_delta_dB':round(rms(seg(phone,.333,.433))-rms(seg(phone,.15,.333)),2),'tail_rms_after_650ms_dBFS':round(rms(seg(mono,.65,DUR)),2)}
reports=[]; mixes=[]
for v in ['A','B']:
 d=out/v;d.mkdir(exist_ok=True); stems={k:np.zeros((N,2)) for k in ['windup','strike','impact','tail']}
 # use restrained whiplash pre-roll separated from the hard impact source
 if v=='A':
  insert(stems['windup'],hardwhoosh(.035,.112,1,180,2600,.025,.024),.057,.055,-.2)
  insert(stems['strike'],airy(),.133,.25,-.35)
  insert(stems['strike'],hardwhoosh(.092,.211,1,600,6900,.022,.008),.214,.23,.12)
  insert(stems['impact'],crack(.009,.212,1.13,.052),.333,.64,.09)
  insert(stems['impact'],body(.01,.26,1.03,.070),.335,.67,0)
  # brief double rasp within one paw rake—not a second impact or ringing bell
  insert(stems['impact'],crack(.035,.11,1.31,.022),.349,.12,-.12)
  insert(stems['tail'],sheen(9.49,9.75,1.22,.039),.384,.075,.3)
  insert(stems['tail'],shard(),.381,.061,.2)
 else:
  insert(stems['windup'],hardwhoosh(.025,.12,1,125,2250,.02,.02),.039,.085,-.22)
  insert(stems['strike'],magical_air(),.074,.26,-.25)
  # sweep from 0.105s to 0.218s of source; cut before its big built-in slam
  insert(stems['strike'],hardwhoosh(.102,.219,.87,380,8200,.028,.006),.198,.29,.1)
  # built-in thump of cinematic hard sound, under separate core crack; no duplicative giant boom
  insert(stems['impact'],hardwhoosh(.218,.405,1.05,100,3700,.002,.04,.055),.333,.32,0)
  insert(stems['impact'],crack(.009,.25,.92,.067),.333,.65,.08)
  insert(stems['impact'],body(.014,.28,.91,.085),.336,.49,0)
  insert(stems['impact'],crack(.045,.13,1.2,.025),.350,.12,-.17)
  insert(stems['tail'],sheen(3.70,4.2,1.58,.063),.372,.14,.3)
  insert(stems['tail'],shard(),.391,.082,.15)
 mix=sum(stems.values()); g=.83/max(np.max(abs(mix)),1e-9)
 # no limiter/constant loudness; same linear factor all stems preserves their sum.
 mix*=g
 for k in stems:
  wav(d/(k+'.wav'),stems[k]*g);ogg(d/(k+'.wav'))
 wav(d/'mix.wav',mix);ogg(d/'mix.wav')
 reports.append(report(v,mix));mixes.append(mix)
seg=[]
for _ in range(2):
 for mix in mixes:seg.extend([mix,np.zeros((round(.58*SR),2))])
wav(out/'AB_listen.wav',np.concatenate(seg));ogg(out/'AB_listen.wav')
processing={
'A':{'windup':'728521 35–112ms, band 180–2600','strike':'729225 9100–9470ms accelerated 1.85x, 728521 92–211ms; pre-impact only','impact':'547035 9–212ms at 1.13x plus short 35–110ms rasp; 728515 10–260ms at 1.03x, weighted 100–480/310–2800Hz, gentle parallel saturation','tail':'729225 9490–9750ms 1.22x, band 2750–9200 short exp; 95270 7–119ms 0.92x band 850–4300 short exp'},
'B':{'windup':'728521 25–120ms, band 125–2250Hz','strike':'729225 3320–3750ms accelerated 1.66x, 728521 102–219ms at .87x','impact':'728521 218–405ms at 1.05x, band 100–3700, short exp; 547035 9–250ms at .92x plus short 45–130ms rasp; 728515 14–280ms at .91x, weighted body','tail':'729225 3700–4200ms at 1.58x short exp plus 95270 7–119ms .92x short exp'}}
record={'source':'User-provided Drive combat folder, exact verified source checksums','license':'CC0-1.0; only specified 5 IDs used. Parent independently verified their official Freesound license pages. Original raw previews unchanged. No music, no Sonniss, no commercial game audio, no Kenney.','sources':[metadata[i] for i in IDS],'sample_rate':SR,'duration_s':DUR,'timeline_s':{'windup_A':.057,'windup_B':.039,'strike_A':.133,'strike_B':.074,'contact_both':.333,'tail_A':.381,'tail_B':.372},'processing':processing,'report':reports,'output_sha256':{}}
for p in sorted(out.rglob('*')):
 if p.is_file() and p.suffix in ('.wav','.ogg'):record['output_sha256'][str(p.relative_to(out))]=hashlib.sha256(p.read_bytes()).hexdigest()
(out/'manifest.json').write_text(json.dumps(record,indent=2,ensure_ascii=False))
print(json.dumps(reports,indent=2))
