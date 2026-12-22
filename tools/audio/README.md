# Making the game's music

    python3 tools/audio/make_music.py setup      # once: fetches KC's pedals and daisyrig at pinned versions and builds them
    python3 tools/audio/make_music.py keypad     # MIDI -> our synth -> the Daisy pedals -> finished loop in build/music

Needs python3 with numpy, scipy and mido, plus g++, git and ffmpeg. Leave the song name off to see the list. `--dry` skips the pedals.

- `songs.json`: every song. Which MIDI, which sound plays each part, how loud, through which pedal.
- `finish.py`: the last step, for phones, headphones and cars. Real low end plus overtones that stand in for it on a phone, tape warmth, one compressor over the whole mix, width, loudness. Every setting is explained at the top of the file. `--plain` skips it.
- `../synth/`: our synth and its sounds. `*.ctl`: pedal knob settings, one file for each ear.
- `shrub/`: the older way, played on the SHRUB firmware (not included). `shrub/heart.py` makes the heartbeat and is still used.

---

# Intro music through KC's Daisy pedals (first experiment, replaced by `shrub/`)

1. `stems.py` renders each MIDI part on its own (tinysoundfont, TimGM6mb.sf2).
2. EARTHLING's `daisyrig build` compiles the sketches from CompletedFX; `daisyrig run` plays the parts through them
   (`jobs.txt` lists sketch, part, settings file and output). Settings are the `.ctl` files, one for each ear.
3. `mix.py` balances the parts and makes the 144s loop.

Paths in the scripts point at the original working folder and need changing before a re-run.

TimGM6mb.sf2 is GPL-2. Nothing made with it is used in the game.
