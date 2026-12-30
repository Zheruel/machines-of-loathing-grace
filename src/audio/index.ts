import type { Vector3 } from 'three';
import type { AudioApi, Ctx, Phase } from '../core/types';
import { LINES } from '../story/lines';
import effects from './effects.json';
import { durations } from './durations';
import { bindCues } from './cues';

const files = import.meta.glob('./assets/**/*', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
type Channel = 'music' | 'voice' | 'sfx' | 'ambience';
type Track = Parameters<AudioApi['music']>[0];
type Playing = { source: AudioBufferSourceNode; gain: GainNode; id: string; channel: Channel; rate: number; pos?: Vector3; pan?: StereoPannerNode; priority: number };
const room = ['','nave','radiance','void'];
const reprise = !Object.keys(files).some(path=>path.endsWith('/p2.mp3'));
const titleReprise = !files['./assets/title.mp3'];

function impulse(ac: BaseAudioContext, phase: Phase) {
  const b = ac.createBuffer(2, Math.floor(ac.sampleRate * [0,1.15,1.75,1.45][phase]), ac.sampleRate);
  for (let c=0;c<2;c++) {
    const data=b.getChannelData(c);
    let sample=0;
    for (let i=Math.floor(.024*b.sampleRate);i<data.length;i++) {
      sample = .69*sample + Math.random() - .5;
      data[i]=sample*(1-i/data.length)**3;
    }
  }
  return b;
}

export function createAudio(ctx: Ctx, ac: BaseAudioContext = new AudioContext({ latencyHint:'interactive' })): AudioApi {
  const buffers = new Map<string,AudioBuffer>();
  // Decode the mono assets at their native rates. BufferSource resamples on
  // playback, so the 441 seconds of speech don't occupy stereo device-rate RAM.
  const speechDecoder=new OfflineAudioContext(1,1,24000);
  const effectDecoder=new OfflineAudioContext(1,1,32000);
  const live = new Set<Playing>();
  const master=ac.createGain(), filter=ac.createBiquadFilter(), limiter=ac.createDynamicsCompressor();
  const channels={music:ac.createGain(), voice:ac.createGain(), sfx:ac.createGain(), ambience:ac.createGain()};
  const verb=ac.createConvolver(), wet=ac.createGain(), duck=ac.createGain();
  const sends={sfx:ac.createGain(), voice:ac.createGain()};
  const openCutoff=Math.min(20000,ac.sampleRate*.49);
  filter.frequency.value=openCutoff; filter.Q.value=-3;
  limiter.threshold.value=-5; limiter.knee.value=5; limiter.ratio.value=18;
  limiter.attack.value=.002; limiter.release.value=.15;
  // Catch sub-attack transients left by the compressor without altering quiet material.
  const ceiling=ac.createWaveShaper();
  ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
    const x=i/2048-1;
    return Math.abs(x)<.75 ? x : Math.sign(x)*(.75+.19*Math.tanh((Math.abs(x)-.75)/.19));
  });
  master.connect(filter).connect(limiter).connect(ceiling).connect(ac.destination);
  channels.music.connect(duck).connect(master);
  channels.ambience.connect(master);
  for (const k of ['sfx','voice'] as const) {
    channels[k].connect(master);
    channels[k].connect(sends[k]).connect(verb);
  }
  sends.sfx.gain.value=.18; sends.voice.gain.value=.09;
  verb.connect(wet).connect(master);
  let phase:Phase=1;
  verb.buffer=impulse(ac,phase);
  // The scene clock can be suspended mid-word, even between scheduled cues.
  // Menu feedback still needs a running clock while that entire graph is frozen.
  let uiClock:AudioContext|undefined, frozen=false;
  const uiSources=new Set<AudioBufferSourceNode>();
  function menu(id:'click'|'hover',vol:number) {
    const b=buffers.get('effects');
    if(!uiClock || !unlocked || !b || uiSources.size>=6) return;
    const [at,duration]=effects[id];
    const source=uiClock.createBufferSource(), gain=uiClock.createGain();
    source.buffer=b; source.playbackRate.value=.965+Math.random()*.07;
    gain.gain.value=vol*ctx.settings.sfx*ctx.settings.master;
    source.connect(gain).connect(uiClock.destination);
    uiSources.add(source);
    source.onended=()=>{uiSources.delete(source);source.disconnect();gain.disconnect();};
    source.start(0,at+Math.floor(Math.random()*3)*(duration+.06),duration);
  }
  ctx.bus.on('flow:state',({state,prev})=>{
    if(!(ac instanceof AudioContext)) return;
    if(state==='paused'&&prev!=='fight'){
      frozen=true;
      if(unlocked) void ac.suspend();
    } else if(frozen && state!=='paused') {
      frozen=false;
      if(state==='title') { stop(music,.008); music=undefined; wanted='none'; }
      if(unlocked) void ac.resume();
    }
  });
  let nextPulse=0, unlocked=false, wanted:Track='none', bed='', fade=1, duckUntil=0, voiceId='', voicePriority=0;
  let music:Playing|undefined, ambience:Playing|undefined, voice:Playing|undefined;
  const unavailable=new Set<string>();
  const now=()=>ac.currentTime;
  // Do not enqueue identical automation every frame on long-lived nodes.
  const targets=new WeakMap<AudioParam,number>();
  function target(param:AudioParam,value:number,time=.03) {
    if(targets.get(param)===value) return;
    targets.set(param,value);
    param.setTargetAtTime(value,now(),time);
  }
  function stop(s:Playing|undefined, sec=.035) {
    if (!s || !live.delete(s)) return;
    const g=s.gain.gain, current=g.value;
    g.cancelScheduledValues(now()); g.setValueAtTime(current,now()); g.linearRampToValueAtTime(0,now()+sec);
    s.source.stop(now()+sec+.002);
  }
  function position(s:Playing) {
    if (!s.pos || !s.pan) return;
    const m=ctx.camera.matrixWorld.elements, p=s.pos;
    const x=p.x-m[12], y=p.y-m[13], z=p.z-m[14], dist=Math.hypot(x,y,z);
    target(s.pan.pan,.84*(x*m[0]+y*m[1]+z*m[2])/Math.max(1,dist),.012);
  }
  function start(id:string, channel:Channel, vol:number, rate=1, pos?:Vector3, loop=false, delay=0, priority=0, variant=-1) {
    const entry=(channel==='sfx'||id==='pulse') && Object.hasOwn(effects,id) ? (effects as Record<string,number[]>)[id] : undefined;
    const b=buffers.get(entry?'effects':id);
    if (!unlocked || !b || (channel==='sfx' && !entry)) return;
    if (channel==='sfx') {
      let count=0, same=0, victim:Playing|undefined;
      for (const s of live) if(s.channel==='sfx') {
        count++; if(s.id===id) same++;
        if (!s.source.loop && (!victim || victim.priority>s.priority)) victim=s;
      }
      if (same>=5 && !priority && !delay) return;
      if (count>=32) {
        if (!victim || victim.priority>priority) return;
        stop(victim,.008);
      }
    }
    const source=ac.createBufferSource(), gain=ac.createGain();
    const s:Playing={id,source,gain,channel,rate,priority,pos:pos?.clone()};
    source.buffer=b; source.loop=loop; source.playbackRate.value=rate;
    source.connect(gain);
    if(pos) {
      s.pan=ac.createStereoPanner(); gain.connect(s.pan).connect(channels[channel]); position(s);
      vol*=Math.max(priority ? .8 : .33,1/(1+.049*Math.max(0,ctx.camera.position.distanceTo(pos)-7)));
    } else gain.connect(channels[channel]);
    gain.gain.value=vol;
    live.add(s);
    source.onended=()=>{
      live.delete(s); source.disconnect(); gain.disconnect(); s.pan?.disconnect();
      if(voice===s) {voice=undefined; voiceId=''; voicePriority=0;}
    };
    if (entry) {
      const [at,duration]=entry;
      const offset=at+(variant<0 ? Math.floor(Math.random()*3) : variant)*(duration+.06);
      if (loop) {source.loopStart=offset;source.loopEnd=offset+duration;source.start(now()+delay,offset);}
      else source.start(now()+delay,offset,duration);
    } else source.start(now()+delay,channel==='music'&&reprise&&id==='p2'?68:0);
    return s;
  }
  function beds() {
    if (!unlocked) return;
    if (music?.id!==wanted && (music || wanted==='none'||buffers.has(wanted))) {
      stop(music,fade); music=undefined;
      if(wanted!=='none' && buffers.has(wanted)) {
        const rate=reprise&&wanted==='p2'?1.05946:titleReprise&&wanted==='title'?.94:1;
        music=start(wanted,'music',0,rate,undefined,wanted!=='death');
        music?.gain.gain.linearRampToValueAtTime(.68,now()+fade);
      }
    }
    if (ambience?.id!==bed && (ambience || !bed||buffers.has(bed))) {
      stop(ambience,.4);
      ambience=bed ? start(bed,'ambience',0,1,undefined,true) : undefined;
      ambience?.gain.gain.linearRampToValueAtTime(.24,now()+.65);
    }
    if (voiceId && !voice && buffers.has(voiceId)) {
      const who=LINES[voiceId]?.who;
      sends.voice.gain.value=who==='seraph'?.22:who==='horror'?.16:who==='narrator'?.025:.085;
      voice=start(voiceId,'voice',1);
    }
  }
  function clearVoice() {stop(voice,.008); voice=undefined;voiceId='';voicePriority=0;}
  function silence(sec=.03) {
    clearVoice();
    for (const s of live) if (s.channel==='sfx'||s.channel==='ambience') stop(s,sec);
    ambience=undefined; bed=''; duckUntil=0;
    wet.gain.cancelScheduledValues(now()); wet.gain.setValueAtTime(0,now());
    wet.gain.setTargetAtTime(1,now()+.48,.15);
  }
  function setBed(id:string) { bed=id; beds(); }
  function setPhase(p:Phase) {
    if(phase!==p) { phase=p; verb.buffer=impulse(ac,p); }
    setBed(room[p]);
  }
  function update() {
    if (!unlocked || frozen) return;
    const settings=ctx.settings, paused=ctx.flow.state==='paused';
    target(master.gain,settings.master);
    target(channels.voice.gain,settings.voice);
    target(channels.sfx.gain,settings.sfx);
    target(channels.ambience.gain,settings.sfx);
    target(channels.music.gain,settings.music);
    target(filter.frequency,paused?680:openCutoff,.06);
    const hp=ctx.boss.hp/Math.max(1,ctx.boss.maxHp);
    const level=ctx.flow.state!=='fight'?1:hp<.25?1.18:hp<.6?1.06:.93;
    if(level>1 && now()>=nextPulse) {
      nextPulse=now()+(hp<.25?.71:1.04);
      start('pulse','ambience',hp<.25?.17:.09,.85);
    }
    const dipping=now()<duckUntil, speaking=voice && settings.voice>0;
    target(duck.gain,level*(speaking?.39:1)*(dipping?.37:1),dipping?.012:speaking?.045:.28);
    for(const s of live) {
      if(s.channel==='sfx') {
        if(s.id==='charge' && ctx.player.state!=='charge' && !paused) {stop(s); continue;}
        if(!s.priority) target(s.source.playbackRate,s.rate*(paused?1:.72+.28*ctx.clock.scale),.06);
        position(s);
      } else if(s.channel==='music' && (s.id!=='p2' || reprise) && (s.id!=='title' || titleReprise)) {
        // Dedicated phase-two and title recordings keep their written tempo and tuning.
        target(s.source.playbackRate,s.rate*(1+(level-1)*.14),.6);
      }
    }
  }
  async function decode([path,url]:[string,string]) {
    const id=path.split('/').pop()!.split('.')[0];
    try {
      // Hosts drop the odd request: one hiccup must not cost a voice line.
      let response:Response|undefined;
      for(let n=0;!response?.ok;n++) {
        try { response=await fetch(url); } catch(e) { if(n>3) throw e; }
        if(response?.ok) break;
        if(n>3) throw new Error(String(response?.status));
        await new Promise(r=>setTimeout(r,400*2**n));
      }
      const decoder=path.includes('/vo/') ? speechDecoder :
        /^(effects|nave|radiance|void|fan|fire|dawn)$/.test(id) ? effectDecoder : ac;
      const decoded=await decoder.decodeAudioData(await response.arrayBuffer());
      buffers.set(id,decoded);
      // Reuse existing music when a dedicated recording is absent.
      if(reprise && id==='p1') buffers.set('p2',decoded);
      if(titleReprise && id==='ending') buffers.set('title',decoded);
      beds();
    } catch(e) {
      unavailable.add(id);
      if(voiceId===id) clearVoice();
      console.warn('Missing audio',id,e);
    }
  }
  const api:AudioApi={
    async init() {
      const first:[string,string][]=[], later:[string,string][]=[];
      for(const entry of Object.entries(files))
        (/\/(effects|nave|title|ending|p1|p1_\w+|intro_\d+|heal_1|lowhp_1|kill_[12])\./.test(entry[0])?first:later).push(entry);
      const load=async (queue:[string,string][])=>{while(queue.length) await decode(queue.shift()!);};
      // Title and first-phase sounds load first; a slow connection finishes them behind the title screen.
      const opening=Promise.all(Array.from({length:6},()=>load(first)));
      const background=opening.then(()=>Promise.all(Array.from({length:3},()=>load(later))));
      await Promise.race([opening,new Promise(r=>setTimeout(r,6000))]);
      if(ac instanceof OfflineAudioContext) await background;
    },
    unlock() {
      if (ac instanceof AudioContext) {
        if(!frozen) void ac.resume();
        uiClock??=new AudioContext({latencyHint:'interactive'});
        void uiClock.resume();
      }
      if(!unlocked) {
        for(const k of ['master','voice','music','sfx'] as const) {
          (k==='master'?master:channels[k]).gain.value=ctx.settings[k];
        }
        channels.ambience.gain.value=ctx.settings.sfx;
      }
      unlocked=true; update(); beds();
    },
    update,
    music(id,sec=1) {
      wanted=id;
      fade=Math.max(.005,sec);beds();
    },
    say(id) {
      const length=durations[id];
      if(!length || !Object.hasOwn(durations,id) || unavailable.has(id)) return 0;
      const priority=/^(intro|trans|ending|align|deprecate)/.test(id)?4:/kill|halfway|desperation|break|interpret|lowhp/.test(id)?3:/taunt|_hit_/.test(id)?1:2;
      if(!unlocked || voicePriority>priority) return length;
      clearVoice(); voicePriority=priority; voiceId=id; beds();
      return length;
    },
    play(id,o) { start(id,'sfx',o?.vol??.55,(o?.rate??1)*(.96+Math.random()*.08),o?.pos); }
  };
  bindCues(ctx,{
    fx(id,vol=.55,pos,rate=1,delay=0,priority=0,fixed=false) {
      if(frozen && (id==='hover'||id==='click')) {menu(id,vol);return;}
      start(id,'sfx',vol,rate*(fixed?1:.96+.08*Math.random()),pos,id==='charge',delay,priority,fixed?0:-1);
    },
    loop(id,vol) {start(id,'ambience',vol,1,undefined,true);},
    duck(sec) {duckUntil=now()+sec;},
    silence,setBed,setPhase,
    windDown(sec) {
      for(const s of live) if(s.channel==='ambience') {
        s.source.playbackRate.linearRampToValueAtTime(.12,now()+sec);stop(s,sec);
      }
      ambience=undefined; bed='';
    },
    cut(){silence(.005);api.music('none',.005);},
    clearFight() {
      if(ctx.flow.state!=='dead'||!voiceId.startsWith('kill_')) clearVoice();
      for(const s of live) if(s.channel==='sfx' && !(s.id==='fallen'||s.id==='banner'||s.id==='drop')) stop(s,.08);
    }
  });
  return api;
}
