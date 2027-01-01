"""Keep approved GLB non-animation data exact; replace only the Attack animation accessors."""
import json,struct,copy
from pathlib import Path
D=Path(__file__).resolve().parent
def read(path):
 b=path.read_bytes();assert b[:4]==b'glTF';size,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a
 j=json.loads(b[20:20+size]);bn,kind=struct.unpack_from('<II',b,20+size);assert kind==0x004e4942
 return j,bytearray(b[28+size:28+size+bn])
old,blob=read(D.parent/'alternate/wild-ly-studio.glb');new,nb=read(D/'generated-rake.glb')
attack=copy.deepcopy(next(a for a in new['animations'] if a['name']=='Attack'))
bone_map={n.get('name'):i for i,n in enumerate(old['nodes'])}
mapacc={}
def transplant(i):
 if i in mapacc:return mapacc[i]
 a=copy.deepcopy(new['accessors'][i]);v=new['bufferViews'][a['bufferView']];assert not v.get('byteStride');assert not a.get('sparse')
 off=v.get('byteOffset',0)+a.get('byteOffset',0);count=a['count'];ts={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];cs={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a['componentType']]
 data=nb[off:off+count*ts*cs];assert len(data)==count*ts*cs
 blob.extend(b'\0'*(-len(blob)%4));offset=len(blob);blob.extend(data)
 view=len(old['bufferViews']);old['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data)})
 a['bufferView']=view;a['byteOffset']=0
 index=len(old['accessors']);old['accessors'].append(a);mapacc[i]=index;return index
for s in attack['samplers']:
 s['input']=transplant(s['input']);s['output']=transplant(s['output'])
for c in attack['channels']:
 target=c['target'];n=new['nodes'][target['node']]['name'];assert n in bone_map;target['node']=bone_map[n]
old['animations']=[attack if a['name']=='Attack' else a for a in old['animations']]
old['buffers'][0]['byteLength']=len(blob)
j=json.dumps(old,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
blob+=b'\0'*(-len(blob)%4)
out=b'glTF'+struct.pack('<II',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
(D/'wild-ly-studio.glb').write_bytes(out)
print('Transplanted exact Attack; original meshes, materials, skin, prior clips retained.',len(out))
