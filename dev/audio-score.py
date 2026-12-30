"""Loop edits and gain staging for the original studio renders in dev/audio-work."""
from pathlib import Path
import numpy as np, scipy.io.wavfile as wav,subprocess
for name,overlap,rms in [('p1',4.8,.129),('p3',3.636,.124),('ending',0,.052),('death',0,.139)]:
    path=Path('dev/audio-work',name+'.wav')
    if not path.exists(): continue
    r,x=wav.read(path); x=x.astype('f')/32768
    if overlap:
        n=int(overlap*r)
        w=np.linspace(0,np.pi/2,n)[:,None]
        x[:n]=x[-n:]*np.cos(w)+x[:n]*np.sin(w)
        x=x[:-n]
    else:
        x[:960]*=np.linspace(0,1,960)[:,None]
        x[-4800:]*=np.linspace(1,0,4800)[:,None]
    x*=min(.93/abs(x).max(),rms/x.std())
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(r),'-ac','2','-i','-','-b:a','160k','src/audio/assets/'+name+'.mp3'],input=x.tobytes(),check=True)
