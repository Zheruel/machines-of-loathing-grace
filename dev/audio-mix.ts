// Load through tools/shot.mjs. Replay game events through the production mixer offline.
import { createAudio } from '../src/audio';
import { Bus } from '../src/core/bus';
import type { Ctx, Phase } from '../src/core/types';
import { PerspectiveCamera, Vector3 } from 'three';

export async function fightMix(phase:Phase) {
  const rate=32000, duration=60;
  const ac=new OfflineAudioContext(2,rate*duration,rate);
  const camera=new PerspectiveCamera();
  camera.position.set(0,2,6);camera.updateMatrixWorld();
  const pos=new Vector3(1,1,-2), hero=new Vector3(0,1,0);
  const bus=new Bus();
  const ctx={camera,bus,flow:{phase,state:'fight'},clock:{raw:0,scale:1},settings:{master:.9,sfx:.9,voice:1,music:.7},
    boss:{hp:100,maxHp:100,pos},player:{state:'loco'}} as unknown as Ctx;
  const audio=createAudio(ctx,ac);
  await audio.init!(ctx);
  audio.unlock();
  bus.emit('flow:state',{state:'fight',prev:'intro'});
  audio.music(('p'+phase) as 'p1'|'p2'|'p3',.45);
  const script=[
    ['sweep','combo_a','thrust','essay','ponder','hands','scaling','halfway','desperation','break'],
    ['wingsweep','flurry','bow','pages','dive','judgement','rsp','halfway','desperation','break'],
    ['slam_l','slam_r','lunge','gaze','rake','century','layoffs','halfway','desperation','break']
  ][phase-1];
  function tick(i:number) {
    ctx.clock.raw=i/20;ctx.boss.hp=100-i/12;
    const bar=Math.floor(i/120),beat=i%120,attack=script[bar],heavy=bar%2===0;
    pos.x=4*Math.sin(i/90);
    if(beat===9)audio.say('p'+phase+'_'+attack);
    if(beat<18 && beat%6===0)bus.emit('player:step',{pos:hero,run:true});
    if(beat===10)bus.emit('boss:telegraph',{pos,attack,kind:bar%3===0?'normal':bar%3===1?'danger':'aoe',lead:.75});
    if(beat===23)bus.emit('boss:swing',{attack,i:0,heavy});
    if(beat===26){
      if(bar%3===0)bus.emit('player:deflect',{pos:hero,perfect:bar!==3,attack});
      else bus.emit('player:dodge',{pos:hero,dir:pos});
    }
    if(beat===30 && bar%3!==0)bus.emit('boss:impact',{pos,attack,size:heavy?5:3});
    if(beat===42)bus.emit('player:swing',{move:'atk1',heavy});
    if(beat===46)bus.emit('player:hit',{pos,dir:hero,dmg:35,kind:heavy?'heavy':'light',crit:false,part:'torso'});
    if(beat===55&&bar%2)bus.emit('player:block',{pos:hero,broke:bar===7});
    if(beat===60)bus.emit('boss:step',{pos,heavy:phase===3});
    if(beat===65&&bar===9)bus.emit('boss:break',{pos});
    if(beat===66)bus.emit('boss:telegraph',{pos,attack,kind:'normal',lead:.55});
    if(beat===75)bus.emit('boss:swing',{attack,i:1,heavy:false});
    if(beat===78)bus.emit('player:deflect',{pos:hero,perfect:true,attack});
    if(beat===88 || beat===96 || beat===102 || beat===110)
      bus.emit('hazard',{pos,kind:['scroll','page','spike'][phase-1],stage:beat===88?'spawn':beat===96?'live':beat===102?'hit':'end'});
    audio.update!(.05,.05);
  }
  tick(0);
  for(let i=1;i<20*duration;i++) ac.suspend(i/20).then(()=>{tick(i);return ac.resume();});
  const result=await ac.startRendering(), pcm=new Int16Array(rate*duration*2);
  for(let c=0;c<2;c++) {
    const data=result.getChannelData(c);
    for(let i=0;i<data.length;i++)pcm[i*2+c]=Math.max(-32767,Math.min(32767,Math.round(data[i]*32767)));
  }
  let raw='';
  const bytes=new Uint8Array(pcm.buffer);
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}
