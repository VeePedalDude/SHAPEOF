# The opening (after New Game)

Rebuilt from the SNES ROM, Build 19: heart line, authorization form, signature, patient choice, first room.
The page is `game/title/`; the opening's code is hand-written in `game/title/opening/opening.js` (values to tweak are at the top) and `opening.css`.

Made by scripts, run from the repo root:
- `make_art.py`: cuts the archive art and copies the ROM's text, unchanged.
- `make_sfx.py`: the ROM's sound effect formulas at a higher rate, plus the title's heartbeat.
- `tools/audio/shrub/record_opening.py`, then `mix_opening.py`: the ROM's three screen MIDIs on SHRUB, through the Daisy pedals.

Not carried over yet: scratched mirror, pill cup, call box dialogue, keypad, and everything past the first room.
