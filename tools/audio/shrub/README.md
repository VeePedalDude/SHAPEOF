# Intro music played on SHRUB, then through KC's Daisy pedals (approved 2026-12-22, used on the title screen)

SHRUB (Xfer Inc., all rights reserved) is used only as an instrument to make recordings. Its firmware is **not** in this
repo or the game. Bring your own copy. It runs in fm1-emu (MIT, github.com/joakimeriksson/fm1-emu), `fm1-live --bench`.

1. `patches.py`: the six sounds, as panel moves and SHRUB's MIDI controls. Made by Claude, approved by KC by ear.
2. `record.py`: plays each MIDI part and records it. `audition.py NAME` tries one sound quickly.
3. `../../music/heart.py`: makes the heartbeat from pure math (no samples). `prep.py`: corrects the synth's clock (0.04% fast) and builds the loop. 4. Pedals: `jobs.txt`, settings in `../*.ctl`. 5. `mix.py`.

Paths point at the original working folder. Do not set FM1_BENCH_NOKEYS: it switches off the script's notes too.

`title_shrub.mp3` from `mix.py` is what ships as `game/title/title.mp3`.
