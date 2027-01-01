import numpy as np, scipy.signal as sig, subprocess, hashlib,json
from scipy.io.wavfile import write
from pathlib import Path
SR=48000; LENGTH=.82
N=int(SR*LENGTH)
R=Path('raw')
def load(name):
    p=R/(name+'.ogg')
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(SR),'-']),np.float32).astype(float)
sources={p.stem:load(p.stem) for p in R.glob('*.ogg')}
def band(x,lo,hi):
    return sig.sosfilt(sig.butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),x)
def extract(name,start,dur,rate=1,lo=100,hi=10000,rev=False):
    raw=sources[name][int(start*SR):]
    n=int(dur*SR)
    indices=np.arange(n)*rate
    raw=np.interp(indices,np.arange(len(raw)),raw,right=0)
    if rev: raw=raw[::-1].copy()
    return band(raw,lo,hi)
def edge(n,attack=.002,release=.012):
    t=np.arange(n)/SR; d=n/SR
    return np.minimum(1,np.clip(t/attack,0,1))**.7*np.minimum(1,np.clip((d-t)/release,0,1))**1.2
def unit(x):
    return x/(max(abs(x))+1e-9)
def fade(x,a=.002,b=.012,dec=None):
    t=np.arange(len(x))/SR
    y=x*edge(len(x),a,b)
    if dec: y*=np.exp(-t/dec)
    return unit(y)
def room(x,amt=.08):
    y=x.copy()
    for dt,g in [(0.011,.6),(.019,.42),(.033,.25),(.051,.14),(.073,.06)]:
        k=int(dt*SR); y[k:]+=x[:-k]*g*amt
    return y
def insert(buf,x,when,peak,pan=0):
    i=round(when*SR); n=min(len(x),N-i)
    # no stereo phase trick; center impact retains mono punch
    buf[i:i+n,0]+=x[:n]*peak*(1-pan*.26)
    buf[i:i+n,1]+=x[:n]*peak*(1+pan*.26)
def breath(name,start,dur,rate,lo,hi):
    x=extract(name,start,dur,rate,lo,hi)
    return fade(x,.016,.038)
def air(name,start,dur,lo,hi,rev=False):
    # force acceleration out of a cloth/fabric macrotexture; warped playback, two bands
    raw=sources[name][int(start*SR):]
    n=int(dur*SR); t=np.linspace(0,1,n)
    ix=(t*.45+t**2.6*.65)*n
    raw=np.interp(ix,np.arange(len(raw)),raw,right=0)
    if rev: raw=raw[::-1].copy()
    bass=band(raw,lo,700); mid=band(raw,500,hi); hiss=band(raw,2200,9000)
    env=np.sin(np.pi*np.clip(t**1.75,0,1))**.8
    env*=np.linspace(.25,1.2,n)
    return unit((.58*unit(bass)+(.3+.32*t)*unit(mid)+.12*t*unit(hiss))*env*edge(n,.014,.008))
def strike(name,start,dur,rate,lo,hi,a=.001,dec=.045):
    return fade(extract(name,start,dur,rate,lo,hi),a,.015,dec)
def weight(name,rate,dur,lo,hi,dec):
    x=extract(name,0,dur,rate,lo,hi)
    # compression shape, then parallel band gives mass on phone speaker not just sub
    y=unit(x); mid=unit(band(x,170,900))
    y=.56*np.tanh(y*1.7)+.44*np.tanh(mid*1.35)
    return fade(y,.0009,.022,dec)
def wav(path,x):
    write(path,SR,np.round(np.clip(x,-1,1)*32767).astype(np.int16))
def enc(path):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(path),'-c:a','libvorbis','-q:a','6',str(path.with_suffix('.ogg'))],check=True)
def mono(x):return np.mean(x,axis=1)
def rms(x):return 20*np.log10(np.sqrt(np.mean(x*x))+1e-12)
def dbpk(x):return 20*np.log10(max(abs(x).max(),1e-12))
# variety across temporal contour, source, texture; no bell or sword-clash source.
variants=[
 dict(id='A',name='Raptor — fast, muscular crack',cloth='cloth2',clothstart=.078,wind='cloth1',windstart=.105,windrev=True,airdur=.155,windgain=.26,body='impactSoft_heavy_001',rate=.79,bodydur=.18,bodygain=.70,dec=.064,crack='impactWood_heavy_001',crackrate=1.12,crackgain=.57,metal='impactMetal_heavy_004',metalrate=.87,metalgain=.24,tail=.08),
 dict(id='B',name='Rend — lean, dry claw snap',cloth='cloth1',clothstart=.15,wind='knifeSlice2',windstart=.16,windrev=False,airdur=.135,windgain=.32,body='impactSoft_heavy_001',rate=1.08,bodydur=.14,bodygain=.55,dec=.038,crack='impactGeneric_light_003',crackrate=.93,crackgain=.72,metal='impactMetal_medium_000',metalrate=1.17,metalgain=.17,tail=.043),
 dict(id='C',name='Breach — armored body knock',cloth='dropLeather',clothstart=.072,wind='cloth2',windstart=.084,windrev=True,airdur=.172,windgain=.23,body='impactSoft_heavy_001',rate=.65,bodydur=.24,bodygain=.78,dec=.09,crack='impactWood_heavy_001',crackrate=.86,crackgain=.45,metal='impactPlate_heavy_001',metalrate=.82,metalgain=.34,tail=.15),
]
out=Path('exports');out.mkdir(exist_ok=True)
mixes=[]; report=[]
for v in variants:
    d=out/v['id'];d.mkdir(exist_ok=True)
    stems={k:np.zeros((N,2)) for k in ['windup','strike','impact','tail']}
    insert(stems['windup'],breath(v['cloth'],v['clothstart'],.12,.94,180,3600),.036,.11,-.36)
    # short leather creak under body windup
    insert(stems['windup'],breath('dropLeather',.062,.082,1.08,125,1000),.078,.05,.13)
    w=air(v['wind'],v['windstart'],v['airdur'],115,5200,v['windrev'])
    insert(stems['strike'],w,.333-v['airdur'],v['windgain'],-.23)
    # additional narrow, nonpitched edge from cloth/knife foley. Keep below the main whoosh.
    insert(stems['strike'],fade(extract('knifeSlice2',.21,.046,1.05,1400,7000),.012,.007),.285,.085,.25)
    insert(stems['impact'],weight(v['body'],v['rate'],v['bodydur'],98,2300,v['dec']),.333,v['bodygain'])
    insert(stems['impact'],strike(v['crack'],0,.075,v['crackrate'],380,7300,.0015,.022),.333,v['crackgain'])
    insert(stems['impact'],strike(v['metal'],0,.13,v['metalrate'],320,4700,.0018,.033),.34,v['metalgain'],.14)
    insert(stems['tail'],strike('metalClick',.27,.115,.93,500,3900,.003,.039),.402,v['tail'],.3)
    insert(stems['tail'],breath('dropLeather',.115,.16,.83,145,2200),.423,v['tail']*.7,-.15)
    for k in stems:
        # short near-arena reflection only; no diffuse cavern
        stems[k]=np.column_stack([room(stems[k][:,i],.10 if k=='impact' else .055) for i in range(2)])
    total=sum(stems.values()); factor=.82/max(np.max(abs(total)),1e-9)
    for k in stems:
        # timeline-aligned full-duration stems
        wav(d/(k+'.wav'),stems[k]*factor)
        enc(d/(k+'.wav'))
    total*=factor
    wav(d/'mix.wav',total);enc(d/'mix.wav')
    m=mono(total); phone=band(m,260,5000)
    p=np.argmax(abs(m))/SR
    report.append(dict(variant=v['id'],label=v['name'],peak_dbfs=round(dbpk(total),2),mono_peak_dbfs=round(dbpk(m),2),peak_time=round(p,4),wind_rms=round(rms(m[int(.15*SR):int(.333*SR)]),2),impact_rms=round(rms(m[int(.333*SR):int(.433*SR)]),2),phone_wind_rms=round(rms(phone[int(.15*SR):int(.333*SR)]),2),phone_impact_rms=round(rms(phone[int(.333*SR):int(.433*SR)]),2),tail_rms=round(rms(m[int(.6*SR):]),2),gain=float(factor),params=v))
    mixes.append(total)
# two consecutive passes each at same peak and spacing, no labels/tones: A B C / A B C.
gap=np.zeros((int(.55*SR),2)); sequence=[]
for _ in range(2):
    for mix in mixes: sequence.extend([mix,gap])
wav(out/'ABC_listen.wav',np.concatenate(sequence));enc(out/'ABC_listen.wav')
manifest={'source_license':'CC0-1.0 https://creativecommons.org/publicdomain/zero/1.0/', 'source_files':[],'contact_s':.333,'event_offsets_s':{'anticipation':.036,'strike':'.161–.198 depending on variant','impact':.333,'metal':.340,'tail':.402},'render':'48 kHz stereo 16-bit PCM WAV / Ogg Vorbis q6; 820 ms per stem, all timeline aligned; no music or commercial game audio; all audio based on samples', 'report':report}
for p in sorted(R.glob('*.ogg')):
    pack='impact-sounds' if p.stem.startswith('impact') else 'rpg-audio'
    manifest['source_files'].append({'file':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'author':'Kenney','license_page':'https://kenney.nl/assets/'+pack,'retrieved_url':f'https://raw.githubusercontent.com/Mcamento8/open-game-sfx-index/34bbe8b525b5ceff3804915ea745532af11f6055/audio/{pack}/{p.name}'})
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(report,indent=2))
