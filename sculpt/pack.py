import numpy as np, zlib, sys
b=open('/tmp/heart.raw','rb').read();nv,nt=np.frombuffer(b,'<i4',2);o=8
def take(t,n):
    global o;a=np.frombuffer(b,t,n,o);o+=a.nbytes;return a
pos=take('<i2',nv*3).reshape(-1,3);nor=take('i1',nv*3).reshape(-1,3);ao=take('u1',nv);th=take('u1',nv);bl=take('u1',nv);vi=take('u1',nv);rc=take('i1',nv*2).reshape(-1,2);rl=take('<i2',nv);T=take('<i4',nt);nvine=take('<i4',1);vine=take('<i2',nvine[0]*70*3)
def planes16(a):
    d=np.diff(a.astype(np.int32),prepend=0).astype('<i2').view('u1').reshape(-1,2);return d[:,0].tobytes()+d[:,1].tobytes()
def d8(a): return np.diff(a.astype(np.int16),prepend=0).astype('i1').tobytes()
out=np.array([nv,nt],'<i4').tobytes()
for c in range(3): out+=planes16(pos[:,c])
for c in range(3): out+=d8(nor[:,c])
for a in (ao,th,bl,vi): out+=d8(a)
for c in range(2): out+=d8(rc[:,c])
out+=planes16(rl)
t=T.reshape(-1,3);base=np.diff(t[:,0],prepend=0);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0]
for a in (base,e1,e2):
    v=a.astype('<i4').view('u1').reshape(-1,4);out+=b''.join(v[:,k].tobytes() for k in range(3))
out+=nvine.astype('<i4').tobytes()+vine.tobytes()
z=zlib.compress(out,9);open('src/heart.bin','wb').write(z);print(len(out),len(z))
