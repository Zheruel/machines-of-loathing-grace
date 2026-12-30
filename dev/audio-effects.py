"""Render original foley, resonators and atmospheric beds. Run from project root with numpy, scipy and ffmpeg."""
import numpy as np, scipy.signal as sig, subprocess, json
from pathlib import Path
out=Path('src/audio/assets')
R=32000
rng=np.random.default_rng(907)
u=rng.uniform
def clock(d): return np.arange(round(d*R))/R
def env(t,x,y): return np.interp(t,x,y)
def osc(f,t): return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/R)
def noise(t,lo,hi):
    a=sig.sosfilt(sig.butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    return a/(a.std()+1e-8)
def tone(f,d,a=.002,k=5,fall=0):
    t=clock(d)
    return osc(f*(1+fall*np.exp(-t*40)),t)*np.minimum(1,t/a)*np.exp(-k*t/d)
def ring(f,d,ratios=(1,1.48,2.035,2.69,3.98,5.29,6.83)):
    return sum(tone(f*r*u(.995,1.005),d,.001,4+i*.9)*u(.75,1)/((1+i)**.6) for i,r in enumerate(ratios) if f*r<13500)
def air(d,l,h,a=.01,k=6):
    t=clock(d)
    return noise(t,l,h)*np.minimum(1,t/a)*np.exp(-np.maximum(t-a,0)*k/d)
def add(b,x,p=0,v=1):
    i=round(R*p)
    if i<len(b): b[i:i+len(x)]+=x[:len(b)-i]*v
def boom(f,d):
    t=clock(d)
    return np.tanh(tone(f,d,.002,6,2.8)*1.3+air(d,40,230)*.7+air(d,350,3800,.001,45)*.55)
def grit(b,n,d,l,h,v):
    for _ in range(n):
        p=u(0,d); add(b,air(u(.012,.065),l,h,.001),p,u(.25,1)*v*(1-.8*p/d))
def choir(d,f):
    t=clock(d)
    return sum(osc(f*r*(1+u(-.006,.006)+.004*np.sin(t*u(18,33))),t)/r**.7 for r in [1,1.5,2,2.5,3,4,5,6,8,9,10] for _ in range(3))*.22
def voice(d,f,depth):
    t=clock(d)
    p=2*np.pi*np.cumsum(f*(1+.08*np.sin(t*21)+.05*noise(t,2,23))*env(t,[0,d*.22,d],[1,1.35,.61]))/R
    a=np.tanh(2*np.sin(p)+.6*noise(t,35,800)+depth*np.sin(p*.51))+noise(t,100,3200)*.22
    return sum(sig.sosfilt(sig.butter(1,[h*.78,h*1.22],fs=R,btype='bandpass',output='sos'),a)*v for h,v in [(f,1),(390,1.1),(780,.7),(1300,.3)])*env(t,[0,d*.08,d*.4,d],[0,1,.65,0])
def effect(name,d):
    t=clock(d); b=t*0
    def put(x,v=1,p=0):add(b,x,p,v)
    f=u(.94,1.06)
    if name in ['light','heavy','blade','maul','dodge','wing','gust','paper','tear']:
        low=name in ['heavy','maul','wing','gust']
        a=d*u(.19,.35)
        for i in range(5):
            k=(120 if low else 350)*1.65**i
            put(air(d,k,k*2,a*(1+i*.11),6+i)*(.3+.7*np.minimum(1,t/a)),.85**i)
        if name in ['blade','maul','light','heavy']:
            put(osc((190 if low else 510)*f*(1.9-t/d*1.55),t)*np.exp(-((t-a)*7/d)**2),.85)
            put(ring(470*f,d),.3,a)
        else:grit(b,int(95*d),d*.77,1400,9500,1.6 if name in ['paper','tear'] else .7)
        if name=='tear':put(noise(t,250,4500)*np.maximum(0,np.sin(180*t+np.sin(15*t)*3))**3,1.5)
    elif name in ['cloth','flesh','step','stone','hurt','stab','wet']:
        foot=name in ['step','stone']
        put(boom((99 if foot else 76)*f,d))
        put(air(d*.6,380,2300,.001),.75,.026)
        grit(b,20,d*.65,1500,7900,.5)
        if name!='cloth':
            for j in range(8):
                z=clock(.063);put(osc(u(400,2000)*(1+22*z),z)*np.exp(-z*93),.087 if foot else .22,u(.012,.12))
        if name in ['hurt','stab']:put(voice(d,128*f,1),1.25,.04)
        if name=='stone':put(boom(46,d),1.3,.048)
    elif name in ['metal','block','deflect','perfect','break','shatter','relay','glass','normal','bell','click','hover','confirm','full','lock']:
        base={'metal':430,'block':255,'deflect':740,'perfect':932,'break':184,'shatter':148,'relay':375,'glass':1770,'normal':1396,'bell':293,'click':475,'hover':720,'confirm':587,'full':880,'lock':1060}[name]*f
        put(ring(base,d),.8)
        put(air(.096,1200,11000,.001),.45)
        if name in ['perfect','deflect','metal','break','block','relay','shatter','click']:
            put(boom(112*f,min(d,.35)),1.6);put(ring(316*f,d*.52),.65,.008)
        if name in ['perfect','full','confirm','normal']:
            put(ring(base*1.5,d,(1,1.99,2.88)),.53,.036)
            put(air(.25,2400,8200,.035),.18)
        if name in ['break','shatter']:
            grit(b,135,d*.8,900,11700,1.2)
            for i in range(32):put(ring(u(720,2300),.32),u(.08,.27),u(0,d*.65))
            put(boom(48,d),1.6)
        if name in ['perfect','deflect']:
            # A very short scrape and two detuned, differently damped steel plates.
            put(air(.127,1700,9400,.003,8),.84)
            put(ring(1180*f,.29,(1,1.34,1.73,2.185,3.54,4.2)),.59,.005)
            put(ring(816*f,.52,(1,1.93,2.31,3.6,4.13)),.38,.011)
    elif name=='danger':
        # Two grating low horn calls. Upper partials carry on small speakers.
        for start,root in [(0,147),(.235,106)]:
            z=clock(.51)
            a=sum(osc(root*r*(1.025-.065*z+.019*np.sin(z*51)),z)/r**.59 for r in [1,1.025,2,3,4,5,7])
            put(np.tanh(a*1.25)*env(z,[0,.019,.14,.23,.5],[0,1,.91,.23,0]),1,start)
        put(boom(59,d),.48);put(ring(244*f,d),.57);put(air(d,160,770,.02),.22)
        put(ring(362*f,.52,(1,1.036,1.49,2.1,3.2)),.71,.19)
        b=np.tanh(b*1.35)
    elif name=='aoe':
        for start,root in [(0,554),(.126,739),(.252,1046)]:
            put(ring(root,.48,(1,1.006,2.42,3.28)),.67,start)
        put(air(.58,600,3500,.12),.19)
    elif name in ['cast','charge','rise','beam','pulse']:
        freq={'cast':230,'charge':146,'rise':110,'beam':185,'pulse':67}[name]
        sweep=env(t/d,[0,.18,.75,1],([1,1.01,1.5,2] if name!='charge' else [1]*4))
        for r in [1,1.01,2,3,5,6]:
            put(osc(freq*r*sweep,t)/r**.82)
        b=np.tanh(b*1.5+noise(t,110,1700)*.12)
        b*=env(t/d,[0,.045,.61,1],[0,1,.75,0]) if name!='charge' else .7
    elif name in ['impact','quake','drop','rip','nova','clunk']:
        put(boom((81 if name in ['impact','clunk'] else 45)*f,d))
        put(air(d,40,128,.07),.6);put(air(d,280,950,.002,12),.4)
        grit(b,80,d*.7,800,5500,.38)
        if name in ['rip','nova','quake']:put(boom(38,d),.65,.13);put(air(d,80,900,.15),.53)
        if name=='drop':put(osc(115*np.exp(-t*2.35)+28,t)*np.exp(-t*3),2)
    elif name in ['breath','roar','groan','fallen']:
        put(voice(d,{'breath':125,'roar':43,'groan':65,'fallen':117}[name]*f,1.5),.22 if name=='breath' else 1)
        put(air(d,300,1200,d*.18),.35)
        if name=='roar':put(voice(d,87,1),.7,.1);put(boom(38,d),.5)
    elif name in ['vial','heal','spark','beep']:
        for i in range(5 if name!='beep' else 1):
            put(ring(f*(830 if name!='heal' else 440)*[1,1.25,1.5,2,3][i],d,(1,2.54,4.2)),.5,i*d*.086)
        if name in ['vial','heal']:
            for i in range(15):
                z=clock(.075);put(osc(u(300,1200)*(1+29*z),z)*np.exp(-z*62),.44,u(0,.27))
    elif name in ['grace','lightfall','warm','victory','banner']:
        put(choir(d,146.83 if name!='warm' else 98)*np.sin(np.pi*t/d)**1.4)
        if name in ['victory','banner','lightfall']:put(boom(51,d),1.4);put(ring(293.66,d),.55)
        if name=='grace':put(air(d,600,3000,.23),.24)
    return b
def seam(b,s):
    n=round(R*s); a=np.linspace(0,1,n)
    b[:n]=b[:n]*a+b[-n:]*(1-a)
    return b[:-n]
def encode(name,b,rate=96):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a',str(rate)+'k',str(out/(name+'.mp3'))],input=b.astype('f').tobytes(),check=True)
def norm(b):
    return b*min(.89/np.max(abs(b)),.14/np.std(b))
dur=dict(light=.32,heavy=.51,blade=.46,maul=.67,dodge=.44,wing=1.15,gust=1.4,paper=.72,tear=.83,cloth=.29,flesh=.32,step=.24,stone=.46,hurt=.53,stab=.68,wet=.25,metal=.46,block=.43,deflect=.79,perfect=1.52,**{'break':1.32},shatter=2.3,relay=.29,glass=.76,normal=.36,bell=1.7,click=.16,hover=.115,confirm=.49,full=.62,lock=.18,danger=.79,aoe=.74,cast=.52,charge=1.8,rise=1.44,beam=1.13,pulse=.34,impact=.62,quake=1.65,drop=1.3,rip=1.1,nova=2.36,clunk=.43,breath=.62,roar=2.65,groan=1.7,fallen=1.12,vial=.42,heal=1.13,spark=.65,beep=.17,grace=1.56,lightfall=4,warm=3.5,victory=3.2,banner=1.7)
# Studio foley layers. Each row specifies source onsets (repeated where an
# alternate was silent), followed by an optional maximum usable duration.
from scipy.io.wavfile import read
layers={}
def reel(name,table):
    path=Path('dev/audio-work',name+'.wav')
    if not path.exists():raise SystemExit('Missing original foley reel: '+str(path))
    sr,x=read(path)
    x=sig.resample_poly(x.mean(axis=1)/32768,R,sr)
    for key,starts in table.items():
        layers[key]=[]
        for start in starts[:3]:
            a=round(start*R);n=round(min(dur[key],starts[3] if len(starts)>3 else 10)*R)
            y=x[a:a+n].copy()
            # Remove lead-in while preserving the start of the transient.
            hit=np.flatnonzero(abs(y)>.059*max(abs(y)))[0]
            y=y[max(0,hit-160):]
            y*=np.minimum(1,np.arange(len(y))[::-1]/(R*.06))
            layers[key].append(norm(y))
reel('steel',{'perfect':[.24,3.2,6.2],'deflect':[9.24,11.24,13.25],'metal':[15.23,16.71,18.23],
    'block':[19.71,21.23,22.72],'break':[24.22,26.2,28.22],'normal':[30.2,31.7,30.2,.26]})
reel('cloth',{'light':[.35,1.52,2.77],'blade':[.35,2.77,1.52],'heavy':[4.13,5.86,7.44],
    'maul':[7.48,5.86,4.14],'step':[10.63,12.41,13.32],'stone':[16.7,18.2,19.7],
    'cloth':[21.2,22.7,24.2],'flesh':[25.7,24.2,21.2],'paper':[28.96,29.8,30.84],
    'wing':[34.7,37.68,34.71],'dodge':[28.97,29.87,30.86]})
reel('wild',{'hurt':[.17,1.7,3.2],'fallen':[4.72,6.96,9.1],'breath':[11.34,12.94,14.48],
    'roar':[16.1,20.1,24.1],'groan':[28.54,31.54,34.54],'wet':[37.1,37.11,37.12],
    'tear':[38.6,41.6,44.61],'shatter':[47.6,50.6,53.6,1.41]})
reel('stone',{'impact':[.2,2.2,4.2],'quake':[6.2,9.2,12.2],'rip':[15.2,17.2,19.2],
    'nova':[21.2,27.8,21.21],'relay':[31.23,34.23,31.22],'clunk':[35.65,36.78,38.49],
    'vial':[42.12,42.31,42.51],'gust':[45.2,45.33,45.51]})
bank=[]; meta={}; at=0
for name,d in dur.items():
    meta[name]=[round(at,5),d]
    for j in range(3):
        t=clock(d);b=effect(name,d)
        if name in ['cast','rise','beam','pulse','charge']:
            b=.33*b+air(d,290,2400,d*.27)*.26+choir(d,110)*.57*np.sin(np.pi*t/d)
        if name in layers:
            b=norm(b)*({'perfect':.5,'deflect':.53,'normal':.59,'block':.47,'light':.67,
                        'hurt':.52,'flesh':.65,'stone':.48,'vial':.22,'step':.3,'wing':.47}.get(name,.32))
            add(b,layers[name][j],.033 if name=='hurt' else 0,.93)
        if name=='charge':b*=np.minimum(1,np.minimum(t,t[::-1])/.09)
        else:b*=np.minimum(1,clock(d)/.001)*np.minimum(1,clock(d)[::-1]/.028)
        bank.extend([norm(b),clock(.06)*0]);at+=d+.06
encode('effects',np.concatenate(bank),112)
Path('src/audio/effects.json').write_text(json.dumps(meta,indent=2)+'\n')
for name in ['nave','radiance','void','fan','fire','dawn']:
    d=19 if name in ['nave','radiance','void'] else 7
    t=clock(d);b=air(d,60,510,.2,0)*.18
    if name in ['nave','fan']:
        for f in [49.8,50.2,100,149,201,313,720]:b+=osc(f+.25*np.sin(t*1.2),t)*18/f
        b+=noise(t,230,1900)*.065
    if name in ['nave','fire']:
        grit(b,int(d*9),d,1600,9700,.23 if name=='nave' else 1.4)
    if name in ['nave','dawn']:
        for i in range(9):add(b,ring(u(710,1490),.31,(1,1.97)),u(0,d),u(.04,.18))
    if name=='radiance':b+=choir(d,146.83)*(.6+.25*np.cos(t*1.6))
    if name=='void':
        b+=noise(t,28,101)*(.3+.14*np.sin(t*1.42))
        for i in range(4):add(b,voice(5,u(33,62),2),u(0,d),.64)
    encode(name,norm(seam(b,1)),72)
