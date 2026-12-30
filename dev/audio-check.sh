#!/bin/sh
set -eu
dest=dev/audio-work
mkdir -p "$dest"
printf '*\n' > "$dest/.gitignore"
for p in "$@"; do
  nice -n 10 node tools/shot.mjs "index.html?auto=1&skip=1&phase=$p&manual=1&quality=low" "$dest/check$p.png" --js "
  const c=__game.ctx, starts=[], original=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){starts.push([this.buffer?.duration,...args]);return original.apply(this,args)};
  c.audio.unlock(); c.bus.emit('player:deflect',{pos:c.player.pos,perfect:true,attack:'sweep'});c.bus.emit('boss:telegraph',{pos:c.boss.pos,kind:'danger'}); await __game.step(.2);
  console.log('starts',JSON.stringify(starts),'known',c.audio.say('intro_4'),'unknown',c.audio.say('missing'));
  AudioBufferSourceNode.prototype.start=original;
  return await (await import('/dev/audio-mix.ts')).fightMix($p)" > "$dest/render$p.txt"
  python3 - "$p" <<'PY'
import base64,wave,sys
p='dev/audio-work/';n=sys.argv[1]
s=open(p+'render'+n+'.txt').read()
print(s[:s.find('js →')][:1200])
prefix,encoded=s.split('js → ',1)
assert not any(e in prefix for e in ('[error]', '[pageerror]', 'Missing audio')),prefix[:1200]
b=base64.b64decode(encoded.strip())
open(p+'render'+n+'.txt','w').write(prefix)
assert len(b)==60*32000*4
with wave.open(p+'fight'+n+'.wav','wb') as w:
 w.setnchannels(2);w.setsampwidth(2);w.setframerate(32000);w.writeframes(b)
PY
done
