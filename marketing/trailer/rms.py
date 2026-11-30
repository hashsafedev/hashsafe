import subprocess,sys,numpy as np
f=sys.argv[1]; step=float(sys.argv[2]) if len(sys.argv)>2 else 1.0
sr=8000
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','s16le','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.int16).astype(np.float32)/32768
n=int(sr*step); out=[]
for i in range(0,len(a)-n,n):
    r=np.sqrt(np.mean(a[i:i+n]**2))+1e-9; out.append(f"{i/sr:.0f}:{20*np.log10(r):.0f}")
print(' '.join(out))
