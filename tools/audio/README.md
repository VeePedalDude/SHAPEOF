# The game's music

    python3 tools/music/music.py make tools/audio/songs.json --out build/music          # every song
    python3 tools/music/music.py make tools/audio/songs.json keypad --out build/music   # one song

`songs.json` holds every song: which MIDI, which sound plays each part, how loud, through which pedal. The tool itself is in `tools/music` and works for any song; `SKILL.md` there explains it.

- `shrub/`: the older way, played on the SHRUB firmware (not included). Kept for reference. The `.ctl` files its scripts mention are now in `tools/music/knobs`, and `heart.py` is in `tools/music`.

---

# Intro music through KC's Daisy pedals (first experiment, replaced by `shrub/`)

1. `stems.py` renders each MIDI part on its own (tinysoundfont, TimGM6mb.sf2).
2. EARTHLING's `daisyrig build` compiles the sketches from CompletedFX; `daisyrig run` plays the parts through them
   (`jobs.txt` lists sketch, part, settings file and output). Settings are the `.ctl` files, one for each ear.
3. `mix.py` balances the parts and makes the 144s loop.

Paths in the scripts point at the original working folder and need changing before a re-run.

TimGM6mb.sf2 is GPL-2. Nothing made with it is used in the game.
