# The opening (after New Game)

Rebuilt from the SNES ROM, Build 19: heart line, authorization form, signature, patient choice (`opening.js`), first room (`room.js`).
The page is `game/title/`; the opening's code is hand-written in `game/title/opening/opening.js` (values to tweak are at the top) and `opening.css`.

Made by scripts, run from the repo root:
- `make_art.py`: cuts the archive art and copies the ROM's text, unchanged.
- `make_room.py`, after `make_art.py`: mirror, pill cup, open door, keypad, clipboard, patient chart and the room's text.
- `make_sfx.py`: the ROM's sound effect formulas at a higher rate, plus the title's heartbeat.
- `tools/audio/shrub/record_opening.py`, then `mix_opening.py`: the ROM's screen MIDIs on SHRUB, through the Daisy pedals.

First room rules, from the ROM: the call box must be heard before the keypad works. Opening the keypad costs 1 Vitality. The answer is 20.
Standing still for a full minute costs 1. The pill costs 25% of maximum Vitality. At zero: "Participation interrupted" and back to the title.

Past the door, and the map: `ward.js` holds the plan, draws the ward survey, and draws grey stand-in rooms. `make_map.py` cuts the map's pieces from KC's drawing.

Not carried over yet: the real rooms past the door, containment, people, encounters, saving, and the chart's Equipment, Abilities, Save and Settings pages.
