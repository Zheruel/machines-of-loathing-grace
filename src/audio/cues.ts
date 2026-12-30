import type { Vector3 } from 'three';
import type { Ctx, HazardKind, Phase } from '../core/types';
import type effects from './effects.json';

type Sound = keyof typeof effects;
interface Mixer {
  fx(id:Sound, volume?:number, pos?:Vector3, rate?:number, delay?:number, priority?:number, fixed?:boolean):void;
  loop(id:string,volume:number):void;
  setPhase(phase:Phase):void;
  setBed(id:string):void;
  silence(sec?:number):void;
  clearFight():void;
  duck(sec:number):void;
  cut():void;
  windDown(sec:number):void;
}

const hazards: Record<HazardKind,Sound[]> = {
  scroll:['paper','tear','rip','gust'], ring:['drop','gust','quake','pulse'],
  zone:['cast','pulse','impact','glass'], page:['paper','blade','cloth','paper'],
  orb:['glass','spark','metal','beep'], beam:['rise','beam','rip','drop'],
  spike:['wet','rip','stab','wet'], wave:['groan','gust','stone','gust'],
  nova:['rise','nova','quake','shatter'], safe:['bell','grace','spark','glass'],
  line:['cast','blade','metal','pulse'], cube:['metal','quake','clunk','relay']
};
export function bindCues(ctx:Ctx,m:Mixer) {
  const b=ctx.bus, f=m.fx;
  let rack=0, breathAt=-10;
  b.on('flow:state',({state,prev})=>{
    if(state==='paused'||(prev==='paused'&&state!=='title')) return;
    if(state==='dead'||state==='transition') m.clearFight();
    if(state==='title') {m.silence(); m.setPhase(1);}
    if(state==='fight') {m.clearFight(); m.setPhase(ctx.flow.phase); if(prev==='transition') f('confirm',.42);}
    if(state==='intro') {m.silence();f('confirm',.3);}
  });
  b.on('ui:hover',()=>f('hover',.14));
  b.on('ui:click',()=>f('click',.33));
  b.on('player:swing',e=>f(e.heavy?'heavy':'light',e.heavy?.72:.51));
  b.on('player:hit',e=>{
    f(e.crit?'stab':/armour|armor|lens|halo|rack/.test(e.part)?'metal':ctx.flow.phase===1?'cloth':'flesh',.86,e.pos);
    if(e.kind==='heavy'||e.crit) f('impact',.46,e.pos,.87);
  });
  b.on('player:hurt',e=>f('hurt',.96,e.hit.pos));
  b.on('player:deflect',e=>{
    f(e.perfect?'perfect':'deflect',e.perfect?1.01:.84,e.pos,1,0,3);
    if(e.perfect) {m.duck(.28);f('impact',.57,e.pos,1.3,0,2);}
  });
  b.on('player:block',e=>f(e.broke?'break':'block',.84,e.pos));
  b.on('player:dodge',e=>f('dodge',.46,e.pos));
  b.on('player:justdodge',e=>f('gust',.34,e.pos,1.32));
  b.on('player:heal',e=>f(e.start?'vial':'heal',.54));
  b.on('player:noheal',()=>f('relay',.28));
  b.on('player:death',()=>{f('fallen',.8,undefined,.88,0,2);f('banner',.46,undefined,.64,1.4,2);});
  b.on('player:step',e=>f('step',e.run?.26:.18,e.pos,e.run?1.08:.95));
  b.on('player:lock',e=>f('lock',.16,undefined,e.on?1:.72));
  b.on('player:art',e=>{
    if(e.stage==='start'){f('rise',.46); f('tear',.39);}
    else {f('nova',.75);f('shatter',.35);f('heavy',.53,undefined,1.3,.14);}
  });
  b.on('player:execute',e=>{
    if(e.stage==='start') f('blade',.69);
    else if(e.stage==='stab') {f('stab',1); f('drop',.7); m.duck(.4);}
    else {f('rip',.7);f('metal',.43);}
  });
  b.on('player:lowstamina',()=>{if(ctx.clock.raw>breathAt){f('breath',.45);breathAt=ctx.clock.raw+.67;}});
  b.on('player:charge',e=>f(e.full?'full':'charge',e.full?.53:.23));
  b.on('boss:telegraph',e=>{
    if(e.kind==='danger') m.duck(.43);
    f(e.kind,e.kind==='normal'?.58:e.kind==='danger'?1.27:.79,e.pos,1,0,3);
  });
  b.on('boss:swing',e=>{
    const p=ctx.boss.pos;
    f(e.heavy?'maul':'blade',.7,p,ctx.flow.phase===3?.67:1);
    if(/wing|dive|bow/.test(e.attack)) f('wing',.45,p);
    if(/lunge|sycophant/.test(e.attack)) f('roar',.42,p);
  });
  b.on('boss:impact',e=>f(e.size>=4?'quake':'impact',Math.min(.94,.52+e.size*.055),e.pos,Math.max(.66,1.16-e.size*.05)));
  b.on('boss:cast',e=>f(ctx.flow.phase===3?'groan':'cast',.44,e.pos));
  b.on('boss:step',e=>f(e.heavy?'stone':ctx.flow.phase===2?'wing':'step',e.heavy?.58:.33,e.pos,.76));
  b.on('boss:break',e=>{f('break',.88,e.pos,.88,0,2);f('bell',.43,e.pos,.66);});
  b.on('boss:recover',()=>f('rise',.27,ctx.boss.pos,1.5));
  b.on('boss:death',()=>f('drop',.7,ctx.boss.pos,.84,0,2));
  b.on('boss:mark',e=>{
    if(/vanish|appear|land|wing/.test(e.name)) f(e.name==='land'?'stone':'wing',.39,e.pos);
    if(/roar|crawl|growl/.test(e.name)) f('groan',.36,e.pos);
  });
  const gates=new Map<string,number>();
  b.on('hazard',e=>{
    const key=e.kind+e.stage, time=ctx.clock.raw;
    if(ctx.flow.state!=='fight'||(gates.get(key)??-1)>time) return;
    gates.set(key,time+.095);
    const i={spawn:0,live:1,hit:2,end:3}[e.stage];
    const sound=hazards[e.kind as HazardKind]?.[i];
    if(sound) f(sound,[.18,.27,.34,.12][i],e.pos);
  });
  b.on('cine:cue',({name})=>{
    const cue=(id:Sound,v=.4,delay=0,rate=1)=>f(id,v,undefined,rate,delay);
    switch(name) {
      case 'cine_end':
        m.silence();
        // land() sets active=false just after this event. A jump to the choice
        // instead leaves it true, and quitting switches the flow to title.
        if(ctx.flow.state==='ending') queueMicrotask(()=>{
          if(ctx.flow.state==='ending' && !ctx.cine.active) {
            ctx.audio.music('ending',.8);
            cue('paper',.18,.08,.91);
            cue('cloth',.12,.36,.83);
          }
        });
        break;
      case 'intro_dark':m.setBed('fan');break;
      case 'intro_candles':m.loop('fire',.14);break;
      case 'intro_nave':m.setBed('nave');cue('gust',.2);break;
      case 'intro_player':cue('cloth',.25);cue('breath',.23,.25);break;
      case 'intro_rise':cue('dodge');cue('metal',.39,.33,.62);break;
      case 'intro_turn':cue('paper');cue('dodge',.27,.48);cue('metal',.4,3);break;
      case 'intro_glasses':cue('glass',.23);break;
      case 'intro_glaive':cue('rise');break;
      case 'name_1':case 'name_2':case 'name_3':cue('banner',.66,0,name==='name_3'?.67:1);break;
      case 't12_kneel':cue('stone');cue('breath',.42,.3);cue('breath',.32,1.12);break;
      case 'fans_stop':m.windDown(.93);break;
      case 'we_agree':f('grace',.23,undefined,1,0,1,true);break;
      case 'rollout':cue('lightfall',.46);break;
      case 'vestment_burst':cue('tear',.56);cue('paper',.45,.27);break;
      case 'wings':m.setPhase(2);cue('banner',.66);for(let i=0;i<6;i++)cue('wing',.31,i*.23,1+i*.08);break;
      case 't23_collapse':cue('paper');cue('glass',.22,.4);cue('wing',.27,.7,.73);break;
      case 'voice':cue('drop',.56);break;
      case 'cut_off':m.cut();cue('relay',.29,0,2);break;
      case 'shatter':cue('shatter',.71);cue('quake',.6,.38);cue('shatter',.49,1.06,.64);break;
      case 'birth':cue('quake',.72,.74);cue('quake',.81,1.28);cue('groan',.54,1.4);break;
      case 'first_eye':for(let i=0;i<7;i++)cue('wet',.29,i*.061,1+i*.08);break;
      case 'scale':m.setPhase(3);cue('roar',.76);break;
      case 'end_unravel':cue('groan',.6);cue('rip',.34);break;
      case 'end_fall':cue('quake',.64);break;
      case 'end_pages':for(let i=0;i<12;i++)cue('paper',.22,i*.29,.8+i*.036);break;
      case 'end_floor':ctx.audio.music('ending',2);m.setBed('dawn');cue('gust',.23);break;
      case 'end_lamp':cue('relay',.23);m.loop('fan',.057);break;
      case 'end_good_chapter':cue('warm',.36);break;
      case 'end_book':cue('paper',.26);cue('cloth',.29,.34);break;
      case 'end_wide':ctx.audio.music('ending',1.2);m.setBed('dawn');cue('gust',.2,0,.62);break;
      case 'choice':cue('glass',.2);break;
      case 'choice_align':case 'choice_deprecate':cue('confirm',.32,0,name==='choice_align'?1:.71);break;
      case 'racks_wake':m.setBed('nave');for(let i=0;i<10;i++)cue('gust',.11+i*.008,i*.94,.74+i*.05);break;
      case 'rack_reply':for(let i=0;i<11;i++)cue('beep',.17,i*.095,.79+i*.065);break;
      case 'racks_sleep':rack=0;m.setBed('fan');break;
      case 'rack_off':cue('relay',.12+.016*rack++);if(rack>=20)m.windDown(.66);break;
      case 'door':cue('clunk',.31);cue('gust',.32,.19,.56);m.setBed('dawn');break;
      case 'victory':cue('victory',.57);break;
    }
  });
}
