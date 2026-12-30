"""Verify the shipped MP3s against the line inventory, loop points, and offline renders."""
import subprocess,json,re,concurrent.futures
from pathlib import Path
import numpy as np
from scipy.io import wavfile
audio=Path('src/audio')
root=audio/'assets'
work=Path('dev/audio-work')
ids=set(re.findall(r"^  (\w+): [dshn]\(",Path('src/story/lines.ts').read_text(),re.M))
lengths=json.loads((audio/'durations.ts').read_text().split(' = ')[1].strip().rstrip(';'))
assets=list(root.rglob('*.mp3'))
assert ids==set(lengths)==set(f.stem for f in (root/'vo').glob('*.mp3'))
assert sum(f.stat().st_size for f in assets)<=24000000
print(len(ids),'lines',sum(lengths.values()),'sec')
print('bytes',sum(f.stat().st_size for f in assets))
print('voice',sum(f.stat().st_size for f in assets if f.parent.name=='vo'))
def decode(f):
    b=subprocess.check_output(['ffmpeg','-loglevel','error','-threads','1','-i',str(f),'-f','f32le','-ar','24000','-ac','1','-'])
    x=np.frombuffer(b,dtype='f')
    assert np.isfinite(x).all() and x.std()>.001, f
    if f.stem in lengths:
        assert abs(len(x)/24000-lengths[f.stem])<.001, f
        block=(x[:len(x)//240*240].reshape(-1,240)**2).mean(axis=1)**.5
        a=np.flatnonzero(block>.018)
        if a[0]>11 or len(block)-a[-1]>25:print('check edges',f.stem,a[0],len(block)-a[-1])
    elif f.stem not in ['effects','death']:
        print(f.stem,'seam jump',round(float(abs(x[0]-x[-1])),5),'peak step',round(float(abs(np.diff(x)).max()),5))
        wavfile.write(work/(f.stem+'-loop.wav'),24000,(np.r_[x[-72000:],x[:96000]]*32767).astype('int16'))
with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(decode,assets))
for p in range(1,4):
    rate,x=wavfile.read(work/('fight%d.wav'%p));x=x/32768
    assert len(x)==60*rate and np.max(np.abs(x))<.94
    print('Phase',p,'peak',round(20*np.log10(abs(x).max()),2),'RMS',round(20*np.log10(x.std()),2))
