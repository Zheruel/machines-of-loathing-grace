# Audio checks

The game loads the shipped MP3s directly. The original recording reels and listening copies stay local in the ignored audio-work directory. Audio generation is separate from the game build.

Run from the project root with the usual dev server already running on port 5199. The offline mixer replays a 60-second event script through the production Web Audio graph for each phase. It includes a voice over a warning, two types of deflect, a blocked hit, hazard stages and falling boss health.

```sh
sh dev/audio-check.sh 1 2 3
python3 dev/audio-verify.py
node tools/shot.mjs 'index.html?auto=1&skip=1&manual=1&quality=low' dev/audio-work/contract.png --js "$(cat dev/audio-contract.js)"
node tools/shot.mjs 'index.html?manual=1&quality=low' dev/audio-work/pause.png --js "$(cat dev/audio-pause.js)"
node tools/shot.mjs 'index.html?auto=1&skip=1&phase=3&manual=1&quality=low' dev/audio-work/end.png --js "$(cat dev/audio-ending.js)"
```

The Python checks need NumPy, SciPy and ffmpeg. The optional studio scripts audio-effects.py, audio-voices.py and audio-score.py rebuild the MP3s from local original WAVs. The effects bank uses three variants of each sound with a 60 ms gap between slices. The voice cutter uses silence near the requested cue boundaries, then writes the exact trimmed lengths to the runtime table. Recheck the edits by ear after changing the reels.

The title reprises the ending. Phase two currently reprises the chamber recording from 68 seconds in, up a semitone. Music playback, fades and intensity use the music channel. The three environmental beds follow the effects slider because the game has no separate ambience setting.
