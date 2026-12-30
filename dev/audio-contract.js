const {createAudio}=await import('/src/audio/index.ts'), {Bus}=await import('/src/core/bus.ts');
const {durations}=await import('/src/audio/durations.ts');
const ac=new OfflineAudioContext(2,24000,24000),bus=new Bus(),c={...__game.ctx,bus};
const api=createAudio(c,ac),starts=[],orig=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(...args){
 if(this.context===ac) starts.push([this.buffer.duration,args[1],args[2]]);
 return orig.apply(this,args);
};
await api.init(c);
api.music('p3');api.play('perfect');
if(starts.length)throw Error('played before unlock');
api.unlock();
const errors=[];
for(const [id,d] of Object.entries(durations)){
  bus.emit('cine:cue',{name:'cine_end'});
  const before=starts.length;
  if(api.say(id)!==d||starts.length!==before+1||Math.abs(starts.at(-1)[0]-d)>.001)errors.push(id);
}
bus.emit('cine:cue',{name:'cine_end'});
for(const kind of ['scroll','ring','zone','page','orb','beam','spike','wave','nova','safe','line','cube']){
 for(const stage of ['spawn','live','hit','end']){
  const before=starts.length;
  bus.emit('hazard',{kind,stage,pos:c.boss.pos});
  if(starts.length!==before+1)errors.push(kind+' '+stage);
 }
 bus.emit('cine:cue',{name:'cine_end'});
}
const tested=starts.length;
api.say('p1_taunt_1');api.say('p1_sweep');api.say('p1_taunt_2');api.say('p1_halfway');api.say('p1_combo_a');api.say('intro_1');api.say('p1_break');
if(starts.length-tested!==4) errors.push('voice priority');
return {errors,count:Object.keys(durations).length,started:starts.length,track:starts[0]};
