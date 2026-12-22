# Intro music through KC's Daisy pedals (first experiment, replaced by `shrub/`)

1. `stems.py` renders each MIDI part on its own (tinysoundfont, TimGM6mb.sf2).
2. EARTHLING's `daisyrig build` compiles the sketches from CompletedFX; `daisyrig run` plays the parts through them
   (`jobs.txt` lists sketch, part, settings file and output). Settings are the `.ctl` files, one for each ear.
3. `mix.py` balances the parts and makes the 144s loop.

Paths in the scripts point at the original working folder and need changing before a re-run.

TimGM6mb.sf2 is GPL-2. Nothing made with it is used in the game.
