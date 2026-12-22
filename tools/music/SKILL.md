---
name: music-rig
description: "KC's music rig: turns MIDI into finished music through his own synth, his CompletedFX pedals and a mastering stage. Use to render, remix or fix a soundtrack, song or loop, or for 'the music rig'."
---

# KC's music rig

MIDI -> our synth -> KC's Daisy pedals (his real CompletedFX code, run on the computer by his daisyrig) -> one shared room (his Grandfather) -> finishing stage -> WAV and MP3.

Everything is in this folder, nothing to download: the synth and its sounds, and `bundled.zip` with all the pedals (code and READMEs) and the runner. The tool unpacks that by itself into `~/.cache/kc-music-rig`. It needs python3 with numpy, scipy and mido, plus g++ and ffmpeg (`pip install mido --break-system-packages` if missing).

## Making a song

```
python3 music.py new "Song.mid"            # picks a sound and pedal for each part, writes Song.json (add --once if the song ends instead of looping)
python3 music.py make "Song.json"          # Song.wav and Song.mp3
python3 music.py check "Song.wav"          # measure it
python3 music.py compare "old.wav" "new.wav" --at 40    # 16 s of each, equally loud
python3 music.py list                      # sounds, pedals, knob settings, finishing settings
```

Work on a copy of the user's MIDI in a folder of its own. The first run of each pedal takes some seconds to build. After that a song takes a few minutes, and a remix that only changes levels or finishing is much faster, because pedal passes are remembered. Run one song per command and use a long timeout. Memory grows with length: a 2:24 loop needs about 3 GB, so for anything over about 4 minutes, use `--once` or split it.

`new` gives a sensible first cast, not a finished mix. Read what it printed, tell KC which sound and pedal each part got, and pass on any NOTE. Snare, hats and other drums have no sounds yet: only kicks play, as the heartbeat.

KC writes the music. If there's no MIDI, ask for it, or ask whether he wants something composed first.

## Song.json

- `sounds`: MIDI channel (`"0"`) or track (`"t1"`) -> sound. For two parts with the same sound, name them `glass` and `glass#2`.
- `dry`: how loud each part is without pedals, in dB. More negative is quieter. A `low` part also gets the phone overtones.
- `pedals`: which parts (`from`) go through which `pedal`, with which `knobs`, how loud (`level`), and nothing below `lowcut` Hz. `then` chains more pedals. `"swell": true` makes it rise and fall once over the song.
- `lap`: length in seconds. `loop`: false for a song that ends. `overlap`: only for a player that crossfades the loop itself.
- `room`: shared room level (default -15, 0 = off). `human`: looseness (0 = machine, 1 = normal). `tune`: change a sound for this song only, such as `{"low": {"cutoff": 600}}`.
- `finish`: any setting from the top of `finish.py`.
- `like`: in a file with several songs, start from another one.

Sounds are in `sounds/*.txt`, one setting per line, with every setting explained at the top of `synth/synth.hpp`. Knob settings are `knobs/NAMEL.ctl` and `NAMER.ctl`: one file per ear, slightly different, which is what makes a mono pedal stereo. Read the pedal's README in `~/.cache/kc-music-rig/completedfx-*/` before writing new ones. Your own `.txt` and `.ctl` files next to Song.json win over the ones here, so new sounds never need this folder changed.

## When KC says...

| He says | Change |
|---|---|
| not enough bass, thin in the car | `finish.bass` up 2, `finish.bass_warm` up; or `dry.low` up 2 to 3 |
| no bass on the phone | `finish.phantom` up. A phone can't play the low notes, only overtones that suggest them |
| cold, digital, too precise | `finish.tape` up, `finish.body` up, `human` up |
| needs glue, parts sound separate | `finish.glue` 2 -> 2.5, `room` -15 -> -12 |
| squashed, pumping | `finish.glue` down, `finish.duck` down |
| muddy | `finish.bass_warm` and `finish.body` down, pedal `lowcut` up |
| harsh | `finish.air` down, `finish.tape` up |
| percussion too loud | `dry.heartbeat` down; see below |
| melody needs colour | the NESGrainShimmer -> GhostDoppler chain, which adds octaves in grains |

Change one thing he asked for at a time, and keep the last version so he can compare.

## What we learned the hard way

- **Judge the finished file, not the setting.** The last step brings the loudness back up, so turning a loud part down 6 dB may only come out as 3. Measure, then go further. Losing a loud low part also takes bass with it: let another low part cover.
- **"Half the volume" is 6 dB in the finished track.**
- **Phone and car are different problems.** Overtones fix the phone. Real 40 to 140 Hz energy fixes the car. A mix needs both. Good reference from the approved title: car bass about 0 to -1 dB against the mids in `check`.
- **Parts that play rarely come out far too loud** when levelled by average loudness. `new` allows for this; do the same by hand.
- **You can't hear it, KC can.** Say what was measured, send the file and a `compare`, and let him decide.
- Loops are only gapless as WAV. MP3 adds a little silence at the ends.

## Ground rules

The sounds are formulas, the pedals and runner are KC's (MIT), and DaisyDuino is MIT, so the music is his to use anywhere. Keep it that way: no sample packs, soundfonts or other firmware without telling him the license first.
