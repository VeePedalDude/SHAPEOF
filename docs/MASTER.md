# Master doc: start here

For any chat (or person) picking this game up cold. Read this first, then `DECISIONS.md`. `STATUS.md` has the full history when you need it.
**Keep this true.** When a piece of work lands, update "Where it stands" and the file map in the same commit. Last updated 2026-12-23.

## The game in a minute
**The Shape It Wants Us In**, by KC (VeePedalDude). A cosmic-horror RPG set in an impossible hospital, played in a browser on a phone or computer. Old-school isometric pixel look with more definition. You pick one of three patients and try to be discharged.
- **Mara** completes patterns; her left arm is a tentacle; she wears a helmet. **Daniel** calculates; a plumb bob hangs from his left wrist. **Morgan** answers theology; travels on a wheeled board, book in the left hand.
- **Six levels.** Each has locked doors, keys, a boss room, a nurses station, an elevator to the next. Only level 1 exists.
- **FIT** is the heart of it: insight and corruption at once, like madness in Bloodborne. It opens hidden rooms and mirrors, and changes the patient. It never goes down. Each level offers about 25%, so it can be full two thirds of the way through; about 10% a level is forced; "other forces" will drag everyone to 100%.
- **Debt:** every action costs, silently. Money buys nothing. Not enough at the end is one of the bad endings.
- **Tone:** calm, polite, clinical words over something very wrong. Dry gags are welcome. Pictures and forms do the horror, not shouting.

## Working with KC
- Story, look, sound, characters and mechanics are his. Ask, or label it PLACEHOLDER. Log a decision only when he has made it; suggestions go under "Open".
- He is not a coder. Plain words, short answers, lead with what changed and what he should look at. He plays on a phone.
- He dislikes generic filler: the biggest flaw he sees in AI-made games is "a lack of specific detail". Specifics come from him.
- New pictures: write him a ChatGPT prompt; he makes them and uploads them. His art is never repainted without being asked.
- He says "tool loaded" while he waits. It means carry on.

## Where it stands
Done and liked by KC: title screen, opening, first room, map, music, level 1 layout, lighting. Done, waiting on his word: fights, items, statuses and numbers; FIT and mirrors; debt; ward sound and movement; character animation; wall and floor detail; moving fights and the new fight music.

**In progress:** level 2, the laboratory: the Lab Director and the treatment work, enemies and items of its own; the Director's assistant as mini boss (`STATUS.md`).
**Not built:** endings, what is behind Ward 03's two closed red doors.
**Suggested, KC to pick:** things found only in one room (needs his ideas), the ward reacting to FIT, fights taking on the room's colour, seeing enemies coming, phone vibration.

## Run it
    sh tools/setup.sh               once per machine (about 3 minutes; makes .work/, not in git)
    sh tools/build.sh               after any change in game/title/opening or tools/title/template.html
    sh tools/build.sh level         after any change in tools/level
    sh tools/build.sh level2        after any change in tools/level2
    python3 tools/tests/lab.py 0                level 2: every room, lever and gas area, and pictures of them
    python3 tools/tests/lab_boss.py 0           level 2: the Lab Director, his ending, the treatment
    python3 tools/tests/lab_foes.py 0           level 2: each enemy's trick, and that walking finds them
    python3 tools/tests/lab_mini.py 0           level 2's mini boss, the Director's assistant
    python3 tools/tests/lab_items.py 0          level 2's items, the elevator both ways, saving both floors
    python3 tools/tests/keepsake.py 1           the special item in a fight, and its cooldown
    python3 tools/tests/balance.py              every fight played on paper, to compare the levels
    python3 tools/tests/look.py         every room on one picture: .work/shots/rooms.png
    python3 tools/tests/fights.py       every enemy and move on one picture: .work/shots/fights.png
    python3 tools/tests/playthrough.py 0 1 2    level 1's main line, checked, for all three patients
    python3 tools/tests/saves.py                saving, Continue and codes
    python3 tools/tests/hunt.py 0 1 2           the other side of the mirror, the bill
    python3 tools/tests/dev.py                  developer mode: notes, jumps, switches
    python3 tools/tests/lab_people.py           the people on level 2
    python3 tools/tests/lab_tank.py [who]       The Applicant: the lever, the room, the fight, saving
    python3 tools/tests/people.py               the people on level 1: talking, being hurt, the intercom
    python3 tools/tests/gags.py                 the call box and its voice, useless items, negative status, standing still
Always build before testing or committing: it stamps file names so phones don't keep old files.

## Where things are

KC's list of things to come back to: `docs/TODO.md`.
| To change | Go to |
|---|---|
| Rooms, halls, doors, keys, mirrors, hidden places | `tools/level/plan.json` |
| Level 2: rooms, halls, gas areas, levers, furniture | `tools/level2/plan.json` |
| Level 2: how it is drawn, brightness, the blue | top of `tools/level2/build_level2.py` |
| Level 2: how much gas hurts, how thick it is, what stands in front of you, its map | `opening/lab.js`; what you can use there: `enter()` in `room.js` |
| Furniture | near the end of `tools/level/build_level.py` |
| What is on a room's walls and floor | the two lists at the top of `tools/level/detail.py` |
| Room light: colours, brightness, how many lamps fail | top of `tools/level/light.py` |
| Which sounds exist, are asked for, or are missing | `docs/SOUNDS.md` |
| Dark corners, beams, red bounce, wet blood | top of `tools/level/air.py` |
| Shadows, dust, how dark, floor shine (live) | top of `opening/light.js` |
| Enemies, items, statuses, numbers, FIT amounts, debt prices, fight lines | `opening/battle/combat.json` |
| How a fight runs | `opening/battle.js` |
| How a fight looks and moves: enemy parts, attacks, hands, effects | top of `opening/stage.js` |
| Walking, doors, station, chart, mirrors, FIT, debt, guard scene, small movements | `opening/room.js` |
| Geometry and the map | `opening/ward.js` |
| Developer mode (notes, jumps, cheats) | `opening/dev.js`, and `dev` near the end of `room.js`. A new fight, scene or place should get a button there |
| What using an item looks like in the chart | `opening/useitem.js`, one small drawing per item. A new usable item needs one |
| Treatment escape (first person) | `opening/challenge.js` |
| The other side of the mirrors (first person, clean) and the bill | `opening/hunt.js`; words and the bill's list in `combat.json` (`hunt`); getting in and the bill screen in `room.js` (`other()`, `invoice()`); The Observer's cutout: `tools/opening/make_hunt.py`. Surfaces are the title screen's (`window.SKINS`) |
| Negative statuses, useless items, the call box notice | `opening/battle/combat.json` (`statuses`, `gives` on an item, `callbox`). The voice: `tools/opening/make_voice.py`, needs `apt-get install flite` |
| Saving: the code, and this browser's copies | `opening/save.js` (what goes in: `written()` and `restore()` in `room.js`; the Continue screen: `files()` in `opening.js`) |
| Screens before the first room, loading, music player | `opening/opening.js` |
| Ward sounds: volumes and timing / the sounds themselves | `opening/ambience.js` / `tools/opening/make_ambience.py` |
| Menu and button sounds | `tools/opening/make_sfx.py` |
| Songs | `tools/audio/songs.json`, played by `tools/music` (see its `SKILL.md`) |
| Drums: kits and patterns | `tools/music/drums.py`, `tools/music/kits/` |
| Characters: poses, turns, motion | `tools/make_sprites.py`, `make_backs.py`, `make_turns.py`, `make_motion.py`, in that order |
| Pictures cut from KC's art | `tools/opening/make_*.py` |
| Title screen | `tools/title/template.html` |

`opening/` means `game/title/opening/`. KC's original art, notes and the old ROM are in `reference/archive_2026-12-21/` (look, but nothing in it is decided). Best notes there: `03_Documentation/Recovered_Design_Notes.md`. Art still unused: "The Exit Opens to Endless Hospitals", the six-wing sheet.

**Made by scripts, never edit by hand:** `game/title/index.html`, everything in `opening/level/` and `opening/level2/`, `opening/turn_*.png`, `ambience.wav/json`, `sfx.wav/json`, and the pictures and music in `opening/`.

## How it fits together
- `plan.json` → `build_level.py` draws the level flat (`level.png`), works out what hides what (`hidden.png`), bakes one light per lamp (`light.webp`) and writes `level/plan.js`. The game, the map and the treatment escape all read that one plan.
- Tiles: `a` runs down-right, `b` runs down-left. One tile is 12 x 6 level pixels. World units are level pixels x `S`. `Ward.at(a, b)` goes from tiles to world, `Ward.tile(x, y)` back.
- Each frame in the ward: level, small movements, light laid over it, people (lit one by one), whatever stands in front of you, dust, dark corners.
- KC's painted Ward 03 is used whole in the middle of the level and is never altered.
- Any person or creature in the ward goes through `lamps.person(...)`, which gives them light and shadows.
- `window.__room` is the way in for tests.

## Traps already paid for
- `kit.py` and `build_level.py` use a fixed random order. An extra `rng` call moves every stain and lamp after it. New random things get their own generator.
- Names on the page are shared: `.go`, `.ask`, `.now` clashed once. Check `opening.css` before adding a class.
- The test browser has no graphics card. New Game takes about 17 seconds there; at double pixel density it times out. That is the machine, not the game.
- `#op .room canvas` in `opening.css` centres every canvas in the ward. A new canvas inside an overlay needs its own rule, or it lands off to one side.
- `combat.json` totals matter: level 1 must hold exactly 25% FIT.
- Reduced-motion phones: every new movement needs a still version (`calm.matches`).
- Nobody has tested on a real phone but KC, and no test can hear.

## More than one chat at a time
1. **Say what you are taking** in the table below, commit and push that line first. One area, one chat.
2. **Work on a branch** named for it (`saving`, `level-2`, `fit-ward`). Pull `main` before starting and before merging.
3. **Clashes in made files** (`index.html`, `opening/level/*`): don't merge them. Take either side, then run `sh tools/build.sh level` and commit what it makes.
4. `room.js`, `combat.json` and `opening.css` are where chats will bump into each other. Keep edits there small, and put new systems in their own file.
5. **Never break an old save code.** The lists at the top of `save.js` only grow at the end. A new item, status, door, room, pickup or debt kind goes there too, or it won't be saved. Bigger changes raise `VERSION` and keep reading the old kind.
6. **Only merge to `main` what builds and passes the playthrough and the save test.** Then update this doc, and `DECISIONS.md` if KC decided something.
6. **The live page** ([private to KC](https://claude.ai/artifact/RUmZwqKwSfkKvqfjCFHWEz)) is updated only from `main`, only the changed files, and only after checking its current version. One chat at a time.

| Taken | By | Branch | Since |
|---|---|---|---|
| nothing right now | | | |

## KC's notes

KC tests with developer mode (tap the title's logo five times) and writes notes inside the game. In his private copy they are saved with the artifact, in the collection `notes`: read them with the artifact tools (`db_list`, slug `c63be02a-a194-4a39-96b5-ebb9e55daeff`, collection `notes`) at the start of a session about the game, and whenever he says he left notes. Each has `text`, `tag`, `when` and `at` (place, patient, FIT, status, position, screen, fps, errors, build, and a save `code` that puts you in the same run). They are KC's own words about the game. When one is dealt with, merge `{"done": true, "answer": "one short line"}` into it; he sees the answer in the List tab. Don't delete them. On GitHub Pages notes stay on the device, and he pastes them with Copy all.
