# Where things stand (2026-12-23)

**Done, waiting on KC's final look:** title screen. 12 versions of 3 scenes (corridor, stairwell, maze), 2:24 loop matched
to KC's intro music, played on our own synth through his Daisy pedals (`tools/audio`, `tools/music`). Live page: https://claude.ai/artifact/RUmZwqKwSfkKvqfjCFHWEz (private to KC).

**Built, waiting on KC's look and listen:** the first room (call box, keypad, mirror, pill cup, patient chart, door) and the keypad music. The opening after New Game, from the ROM (`tools/opening/README.md`). Music for its three screens uses the title's
sounds and pedals; the plucked sound in the first room is new and KC has not heard it.

**Usable:** Mara, Daniel and Morgan sprites, 3 drawn poses each (`assets/art/characters`, made by `tools/make_sprites.py`).
Isometric walk test in `tools/walk_test`.

**Placeholders and things Claude added that KC has not approved:**
- Continue only shows a message.
- **The floor plan of level 1** and what is in each room (`tools/level/plan.json`), the names of the halls, and the pieces drawn in code (walls, floors, elevator).
- Which furniture the map shows in which room, tapping a map room for its name.
- The pill cup, wall mirror and open door in the room picture were drawn by Claude to match the art.
- Lit door windows with shadows passing behind them.

**Back views:** painted by Claude from the front sprites at KC's request (`tools/make_backs.py`). `tools/make_turns.py` builds the sheets the game uses: four true directions, never mirrored, because the
characters are lopsided. Mara's tentacle is her left arm; Morgan drags with the right and holds the book in the left; Daniel's plumb bob is on his left wrist.

**The map (ward survey), built 2026-12-22:** button at top right, or M. Rules from the ROM: one lone room and "There is nothing beyond the room" until you leave it; then rooms fill in as you walk, locked doors show red, and the drawer in Supply Record holds a directory that
reveals the plan but not the rooms or locks. Look from KC's ward survey drawing (`tools/opening/make_map.py`). The map is drawn from `tools/level/plan.json`; change that and it follows.
Not carried over from the ROM: containment sealing, light switches, people, encounters, saving. The office's far doors stay shut until the Ward Adjudicant exists, so the staircase can't be reached.

**Layout, KC's pick 2026-12-22:** samples 1 and 3 from `tools/layout_samples`. The ward is one connected place the patient walks, but much bigger than the sample, for a sense of travel and discovery like old RPGs. Challenge rooms use a modified version of the first-person view; KC described them on 2026-12-22 (see DECISIONS); `tools/challenge_sample` is a playable sample waiting for his look. Its 2:00 timer, exit in the first room, shut doors random locking, the 3.5 second map (shows shut doors and the exit, not the item) and the diamond-shaped optional item are Claude's stand-ins, and the end lines come from his Pattern Reconciliation storyboard. 

**The whole level, 2026-12-22 (KC: "fill out the whole level, include a elevator at one edge, a larger boss room and the nurses station. Include several locked doors"):** one connected place, no loading between rooms except the first cell. KC's painted Ward 03 is the middle.
`tools/level/plan.json` is the floor plan (rooms, halls, doors, keys). `python3 tools/level/build_level.py` cuts furniture, doors and lamps out of KC's paintings (`tools/level/kit.py`), draws the level at the paintings' own pixel size and writes `game/title/opening/level/`. Then rebuild the title page. The game, the map and the treatment escape all read the same plan.
- 13 named rooms, 8 halls. Elevator Landing on the far west edge. Boss room 18 x 17 tiles, twice any other, with the Charge Nurse standing in it at full height (from her sheet).
- 11 locked doors. Three keys in a chain: Supply key (Assessment), Medication key (Supply Record), Office key (Medication Store). Keypads on the rest. The elevator hall door locks behind you every time. Containment A and B, Maintenance and the Outer Hall lock again at random, never within 9 tiles of you, and keypads work from both sides, so nobody gets trapped.
- Two painted red doors in Ward 03 open nothing yet ("This door needs a key."). Kept for the special-enemy keys KC wants.
- The stairs always refuse (ROM text). The elevator refuses until you have its key. The escape's way out is now the elevator.
- Two procedures a level, one level-up a level; Level shows in the chart but does nothing yet. The nurse shows KC's credentials picture and "The fight is not built yet." Nothing is saved between visits.
- Checked: every room, key and door reachable; each locked door really seals its room; a full playthrough at phone size, plus desktop and sideways; 300 escape deals and about 1,000 random locks with a way out every time; item-first escapes take 61 to 86 of the 120 seconds for a perfect walker. Not checked: a real phone.
`tools/layout_samples` and `tools/challenge_sample` are the earlier test pages.

**Belongings, basins, treatment pictures and the guard, 2026-12-22 (all asked for by KC):**
- Chart page "Belongings" lists money, keys and items; tap one to see what it is. Status shows "Status effects: None".
- Six wash basins work (Ward 03's sink plus five). They empty `my.status` in `room.js`; nothing adds to it yet.
- Treatment pictures per patient, from KC's sheets: Mara and Morgan from "treatment records", Daniel from "Restraints and Wires" (`tools/opening/make_scenes.py`, shots at the top of `challenge.js`).
- After the boss (`beaten()` in `room.js`): KC's "Duty Concluded" pictures, the guard, the blow, waking at the nurses station with 10% of maximum health (`WAKE`), the elevator key. Her body stays in the office. The guard (`guard.png`) is a PLACEHOLDER.
- "Skip the fight" on the nurse's card stands in for winning. With the key the elevator opens, then says Level 2 is not built yet.

**Fights, enemies, items, statuses and levels, 2026-12-22 (KC asked for all of these):** `battle.js` runs a fight; `battle/combat.json` holds every name, number, line and question. Built from KC's battle pictures, the patients' biographies and the October design notes.
- Act, Guard, Item, Flee. Act has three difficulties (Routine, Advanced, Unreasonable): harder costs Focus and hits harder, on a clock.
- Mara completes patterns (three in a row and the appendage strikes; a miss hurts her). Daniel calculates (misses are carried and handed over with the next right answer). Morgan answers theology (harm, which also weakens the next hit, or shelter; a contradiction suspends her).
- The eight enemies on KC's first "Ward Encounters" sheet. Seven find you while you walk, never at the nurses station. The Examiner stands in the Medication Store and carries the Office key. "Ward Encounters II" is unused, ready for level 2.
- The Charge Nurse: Line Correction, Recount, Position Maintained. Her 25% special is left out, as KC's later notes say. Beating her leads to the guard scene; the skip button is gone.
- Eight statuses, one per enemy; wash basins clear them. Eleven items, 12 lying around the level, plus drops. Gag items: Left Slipper, Complaint Form, Participation Sticker.
- XP levels raise Vitality, Focus and the three numbers. Containment softens hits, Burden adds power, Doubt adds seconds. The treatment level-up is a real level now.
- Battle music: KC's Encounter Metal V2 through the music rig (`tools/audio/songs.json`, `battle`). Its snare and hats are silent; the rig has no sounds for them yet.
- Checked: 24,000 generated questions; computer-played fights for balance (75% right answers, starting at half health, wins about 83 to 100% of first fights; the boss at level 4 with 80% right is about 75 to 90%); full runs with all three patients. Not checked: a real phone, or how it feels to a person.

**FIT, mirrors, portals, debt, 2026-12-22 (KC: "Fit works like bloodbores madness"):**
- `fit()` in `room.js`; numbers under `fit` in `battle/combat.json`. Level 1 holds 25%: Red Block 5 (The Examiner), Labeled Tooth 5 (Unlisted Room), treatment level-up 5, Piece of Mirror 3 (Behind the Glass), every room visited 2, Her Shift Badge 5 (the Charge Nurse). Later levels need about 25% each to fill it after level 4 of 6.
- It works the moment you take it. Found items ask "Take it / Leave it"; the Examiner's and the Charge Nurse's can't be refused, and both stand on the only way out.
- Hidden places are `secrets` in `tools/level/plan.json`. At 5% a passage and the Unlisted Room appear off the East Hall. At 10% mirrors open: "Step through" goes to another mirror, and one leads to a room with no door, Behind the Glass.
- The debt: `my.bill(kind)` counts every action; prices and names are under `debt` in `combat.json`, so the sum can be reworked without touching code. `owed()` is what an ending should ask for. To read it: tap the plain words "Due at discharge" in Belongings, then ask at the nurses station. One charge a page, total last, and asking costs too. You have to do both again for the next one.
- Nine mirrors: the first room, six rooms of the level, and the two hidden rooms. 0% uses KC's earlier, untouched mirror sheet; 25 to 100% use "Mara's Escalating Restraint in the Mirror". The chart photo changes with them.
- Affliction: each 25% makes statuses 8 points likelier and the patient's own hits 6% stronger (Claude's numbers).
- Losing takes 10% of the next level's XP, never a level. The station heals to half of maximum.
- Fixed: walls no longer cut off furniture standing near them.
- Checked: the FIT route start to finish and the debt sum for all three patients, every portal both ways, hidden rooms sealed until their FIT, full fight run. Not checked: a real phone.

**Light and shadow, 2026-12-23 (KC: "Lets work on some detail. Lighting, shadows ect."):**
- `tools/level/light.py` works out each of the 62 lamps on its own (fall-off, what walls and furniture block, corners) into `level/light.webp` and `glow.webp`. Room colours, brightness and the shares of steady, buzzing and failing lamps are at the top. KC's painted Ward 03 is not changed; the light is laid over it. `level.png` no longer has light painted in.
- `opening/light.js` adds the lamps up every frame, so a failing lamp takes its shadows with it. People are lit from the side the lamp is on, throw a shadow per lamp, and show faintly in the floor. Dust, dark screen corners, door lamps, the treatment monitor, the elevator, the stair sign, open mirrors, keys and items also give light. Values to tweak are at the top.
- First room: `cell()` in `room.js`, one tube, with the call box and keypad glowing red.
- Phones set to reduce motion get steady light and still dust.
- Checked: every room, both hidden rooms, the elevator, the Examiner and guard scenes, one full run with Daniel. About 60 frames a second in a test browser. Not checked: a real phone.
**Sound, movement and small touches, 2026-12-23 (KC: "Lets add 2,3 and 7"):**
- `tools/opening/make_ambience.py` makes 19 sounds from tones and noise (`ambience.wav`); `opening/ambience.js` places them left/right, near/far, dull through walls. Volumes are at the top. Lamp hum follows the nearest lamps, failing lamps click and strike, taps and IV lines drip, floors change the footstep, and every 14 to 34 seconds something is heard in another room. Half as loud in menus, silent in fights and the treatment.
- `room.js`, "small movement": curtains, IV drips, taps, the Treatment monitor (it shows the player's own heartbeat), the Charge Nurse breathing and turning her head, The Examiner leaning. The Charge Nurse is no longer painted into `level.png`; she is `nurse.png`, drawn live.
- Footprints after stepping in a stain (they fade over about 2.5 minutes; Morgan leaves drag marks), locked doors rattle, and the light dips for a moment when you enter another area.
- Reduced motion stops the movement and the dip.
- Checked: every sound starts where it should, ward sound sits about 12 dB under the music, prints for all three, a full run with Mara. Not checked: a real phone, or by ear.
**Character animation, wall and floor detail, 2026-12-23 (KC: "Lets go with 2. 5"):**
- `tools/make_motion.py` turns the three drawn poses into 12 standing and 8 walking frames for each of four directions, with no repainting. Breathing; Mara's tentacle, Daniel's plumb bob and Morgan's hair move on their own.
- `tools/level/detail.py` paints walls and floors by room kind: pipes and valves in Maintenance, steel plates, scratches and tallies in Containment, tile and a floor drain in Treatment, wallpaper, panelling and an eye laid in the floor in the office, a ring round the chair in Assessment, loose sheets in Supply, a handrail and a worn red line in the halls, and so on. Pictures only, no words. Ward 03's painting is untouched.
- Tests and setup moved into the repo (`tools/setup.sh`, `tools/build.sh`, `tools/tests/`).
- Checked: every room by eye, the playthrough for all three patients. Not checked: a real phone.
**Moving fights, aggressive music, drum machine, 2026-12-23 (KC: "the battle scenes are too static"):**
- `opening/stage.js` shows the fight on one canvas. Each enemy picture has moving parts, its own two attacks and a death (lists at the top). Patients attack in their own way: Mara lashes, Daniel throws figures and drops the plumb bob, Morgan calls down light. Shake, sparks, a slipping picture when afflicted, a red heartbeat when Vitality is low, and the room leans on the music's beat. No art was redrawn. Reduced motion keeps only fades.
- The fight song now uses the sounds KC's MIDI asks for by name: square lead, picked bass, palm-muted guitar, orchestra hits, driven strings, pulse. The synth has an amp (`tools/music/synth/shape.py`), and his NeuronFuzz and ParasiteDistortion are in the mix.
- Drum machine: `tools/music/drums.py`, three kits, step patterns.
- Checked: all nine enemies, real fights in three screen shapes, the playthrough, and the mix by measurement (close to KC's own demo of the song). Not checked: a real phone, or by ear.
## Saving (2026-12-23)
- Only at the nurses station: Save file. She hands over a code of about 45 to 110 letters and numbers, and the browser keeps one file per patient. Continue on the title lists those files and takes a typed or pasted code. You come back at the desk.
- Kept: everything about the patient, items, keys, doors, rooms seen, pickups, the Charge Nurse, FIT, the hidden debt. Not kept: the dotted line on the survey that shows the way you came.
- Works with browser storage switched off (the code is all there is), and says so. Codes work across browsers and web addresses; the browser's own copies don't.
- Each save adds to the debt ("Records kept", 5, draft price). Return to title warns if anything happened since the last save.
- Fixed on the way: after beating the Charge Nurse, a new game without reloading let you walk through her.
- Checked: `tools/tests/saves.py` for all three patients, 40,000 random runs through the code and back, the playthrough. Not checked: a real phone.
- `index.html` and `.nojekyll` at the top of the repo are for GitHub Pages, which KC has to switch on (Settings, Pages, branch main, root). The game would then be at veepedaldude.github.io/SHAPEOF.

## Gags and the negative status list (2026-12-23)
| Status | From | What it does | Aura |
|---|---|---|---|
| Uneven Footing | Left Slipper | You walk slower | orange |
| Unfiled | Discarded Clip | Fights give half the XP | bone |
| On Hold | Continuity Token | They go first in every fight | blue |
| Complaint on File | Complaint Form | They find you twice as often | pink |
| Very Brave | Participation Sticker | You can't guard | yellow |
| Carried Over, Visiting Hours, Incomplete, Clean Hands, Measured, Outvoted, Pending Discharge, Under Review | enemies, in fights | as before | a colour each |

- Names are listed under the Vitality bar too. Wash basins clear them all, a Sanitizing Wipe clears one, losing a fight clears them.
- Save codes are version 2, so their lists can grow. Codes from version 1 still load (tested).
- Checked: `tools/tests/gags.py`, the save test, the playthrough. A speech recogniser made out most of the notice. Not checked: by ear, or a real phone.

## The other side of the mirror (2026-12-23)
- Level 2 has its own: the lab, `opening/hunt2.js` (surfaces, furniture, where the five searches are), run by `hunt.js` with `floor: 2`. The bill part happens once, kept as `my.revised`. Developer mode: "Mirror hunt, level 2". Test: `tools/tests/hunt2.py`.
- From FIT 10, stepping through any mirror leads first to a small first-person piece of the ward, reversed: a hall, a patient room, a records room. Five places to search; the bill is in the last one. Then the lights go, the walls bleed, and The Observer comes closer whenever you look away. You leave by the mirror you see behind you and come out of the next one along. You can leave early and come back, and it remembers where you looked. Since 2026-12-26 a red mirror leads here every time, also once you have the bill: it is still dark, and The Observer is still there.
- The bill (Belongings, Itemized Bill) lists every charge so far, the total, and four things billed but not received. Those four are names only.
- Real modelled furniture, light and shadow worked out when the place loads (about 1 second here). The picture softens itself on slow machines.
- Checked: `tools/tests/hunt.py` for all three patients at phone size, a sideways phone, and the other tests. Not checked: speed on a real phone, or by ear.
- Art still wanted from KC: pictures of the four rewards.

**Fight music, two ways (2026-12-23):** `battle.mp3` and `battle_back.mp3`, the same notes last to first (`tools/audio/backwards.py`, song `battle_back` in `songs.json`). Each fight picks one by luck, never the same one three times running (`tune()` in `battle.js`).

**Developer mode (2026-12-23):** five taps on the title's logo. Notes, jumps to every place, fight and scene, and cheats (`tools/tests/dev.py`). The game waits while the panel is open. How to read KC's notes: end of `MASTER.md`. The plan with KC: he plays level 1 in short passes and leaves notes, then level 1 is locked before level 2 starts.

**KC's notes, first batch (2026-12-24), done:** Morgan has 120 questions (was 36), 40 a tier, across several faiths; each comes up once before any repeats. Using an item in the chart plays a small animation and fills the bar. The chart lists each status effect on its own with what it does; tapping the names under the Vitality bar opens it. The beaten Charge Nurse is solid, smaller, darker, with a shadow and a pool under her. His phone ran the ward at 31 to 40 frames a second.

**The Applicant, level 2 (2026-12-25):** the creature in the tank in Specimen Storage. `applicant()` and `tank2()` in `room.js`, `applicant` and `enemies.applicant` in `combat.json`, `copied()` in `battle.js`, `FOES.applicant` in `stage.js` (its face comes in over seven turns). Pictures: `tools/opening/make_applicant.py`. Beaten = flag `hired`. Until then Area 4's lever has no handle (`q.bare`). Test: `tools/tests/lab_tank.py`.

**People to talk to, level 1 (2026-12-25):** three staff who explain the game, three patients whose lore doesn't agree. `chat()` in `room.js`; words, places and costs in `combat.json` (`people`); pictures cut by `tools/opening/make_people.py`; intercom voices by `make_voice.py`. They move when out of view: `drift()` in `room.js`, `moves` and `spots` in `combat.json`. At FIT 20 everyone you have spoken to (`my.spoke`, saved) gathers at the Elevator Landing (`gather`). What you've heard isn't saved. Test: `tools/tests/people.py`.

**People to talk to, level 2 (2026-12-25):** six more, `people2` in `combat.json`, the same code (`PEOPLE`, `folks()` in `room.js`), drawn by `people2()`. Picture: `opening/level2/people.webp`. They gather at the elevator to level 3 at FIT 40. `my.gathered` (saved) counts the floors, for the badge. Test: `tools/tests/lab_people.py`.

**The guard (2026-12-24):** KC's own art is in, cut by `tools/opening/make_guard.py`; Claude's dark stand-in is gone.

**Level 2 (2026-12-24): playable from the elevator to its boss, waiting on KC.** After the Charge Nurse, the elevator goes up. All of the draft map except the two hidden rooms, built from KC's sheets: `tools/level2/plan.json` is the plan, `tools/level2/build_level2.py` draws it, `opening/lab.js` runs it.
- Levers open a board of logic gates (`opening/levers.js`, `lever()` in `room.js`). Every board is invented on the spot and checked by trying every answer. Developer mode: "Lever boards". Tests: `tools/tests/levers.py`, `keypad.py`; `g.board()` in the tests solves one.
- Works: walking and standing behind things, glass you show through, five gas areas with levers (they stay off), blue seams that turn yellow-green where the gas is on, wash basins, mirrors you can step through (`LOOP2` in `room.js`, test `lab_mirror.py`), saving at Reception, its own map, developer mode jumps and gas on/off.
- The Lab Director: `director` in `combat.json`, `FOES.director` and `halves()` in `stage.js`; the ending is `ENDS` and `beaten()` in `room.js`. His pictures and the treatment's come from `tools/opening/make_lab.py`.
- The treatment escape runs on level 2's own floor plan (`escape` in `tools/level2/plan.json`). Daniel's plumb bob swings; Mara's and Morgan's last two pictures melt into each other.
- The laboratory's own seven, from KC's sheet `enemies.png` (`lab: true` in `combat.json`), each with a trick; `lab_foes.py`, `fights.py lab`.
- Seven more, rarer, from Ward Encounters II (`floor: 2` in `combat.json`), each with a trick; a computer player loses about twice as much Vitality to them as to level 1's (`tools/tests/balance.py`). They never come at Reception, Treatment, the elevators, the Director's Office, or in the gas. Tests: `lab_foes.py 0 rust`, pictures: `fights.py rust`.
- 16 things to pick up (`floor2.found` in `combat.json`), nine of them new kinds; drawings for using them in `useitem.js`. New enemies drop some of them.
- The elevator is a ride (`cabin.js`, cut by `tools/opening/make_elevator.py`): the doors close on KC's picture, you press a lit floor on the wall, it shakes its way there, the display counts, a bell, the doors open. Dark floors refuse; Level 3 says it is not built yet (PLACEHOLDER). DEV > Scenes > Elevator. The motor and bell are made in code, and nobody has heard them yet. Both floors are remembered, also by the save code (`save.js`, VERSION 3; older codes still load).
- The special item each patient carries from boss to boss is in Belongings, shown changing right after a boss, and full size when tapped (`behold()` in `room.js`). All three patients' six stages are in (`tools/opening/make_keepsakes.py`, then add the name to `drawn` in `combat.json`).
- In a fight the special item is a fifth button: `unleash()` in `battle.js`, `keepsake()` in `stage.js`, numbers in `keepsakes`. The cooldown is saved. Test: `keepsake.py`.
- `tools/tests/lab_items.py` picks up and uses everything and rides the elevator both ways.
- The mini boss, the Director's assistant, waits in Quarantine (KC's sheet `level2/directors assistant.png`; the fight's `duties` trait). `tools/tests/lab_mini.py` plays her.
- Music: `returning.mp3` for walking (`WALK` in `room.js`) and `weight.mp3` for every enemy that belongs to level 2 (`tune` in `battle.js`), both in `tools/audio/songs.json`. They have the same length and chords, so `PAIR` in `opening.js` keeps them on one clock. The boss song's drums are written by `tools/audio/weight_drums.py`. Level 1's enemies keep level 1's. A new song needs its length in `LAP` and, for a fight, its tempo in `BEATS` (`opening.js`). Test: `tools/tests/songs.py`. The scrapped MIDI files (Hold Protocol, Please Remain on the Line) are still in `assets/source/music`.
- The white room: at FIT 30 a door appears in the North Hall. KC's picture `level2/white room.png`, cut by `tools/opening/make_white.py`; the code is `COPY` in `room.js`. No music in there, and the blanket breathes. `tools/tests/lab_white.py` plays it and checks the gamble.
- The sample storeroom: KC's picture `level2/sample storeroom.png`; the code is `JARS`, `shelf`, `samples` and `empty` in `room.js`. `tools/tests/lab_store.py` plays it.
- Inspect: a button on every item, the pill cup and the elevator key (`inspect` in `room.js`, words in `lore` in `combat.json`). Pictures come in three sheets of nine from KC (`assets/source/inspect`), cut by `tools/opening/make_inspect.py`; all three are in. A new item needs its name in `PICTURES`, its words in `lore`, and a cell on a new sheet.
- The light table (`opening/inspect.js`): every picture is a canvas with a lamp that clicks on, dust, a gleam and a tilt under the finger, plus its own movement and one rare event (first after 2.6 s, then every 6.5 to 11 s; a tap brings it on). `ITEMS` has one entry per picture. With reduced motion it is one still frame.
- The gold star: `LOOKS` and `looked()` in `room.js`. `my.looked` is one bit per thing, saved with the file; the first 27 only, so later items never take the star away. `my.gold` puts `inspect/star.webp` (cut from KC's sticker sheet by `make_inspect.py`) on the fight screen. Test: `tools/tests/inspect_items.py`.
- Looking closer: `closer(kind)` in `room.js`; which furniture shows which picture is `KINDS`, placed from `props` in level 2's `plan.js` and `looks` in level 1's (`LOOK` in `build_level.py`); pictures cut by `make_inspect.py` from `assets/source/level2/closeups.png` and `closeups, level 1.png`; movement in `ITEMS` in `inspect.js` (`near: true` leaves out the lamp and dust). Tests: `ward_close.py`, `lab_close.py`.
- Not there yet: level 3.
- KC's art for level 2 is all in. The ceiling nozzle and the two wall panels from his gear sheet are not used yet.
- `tools/tests/lab_boss.py` plays the fight, the ending, the key and the treatment. His difficulty has not been played by a person.
- Checked: `tools/tests/lab.py` (every room reachable, all five levers reachable without touching gas, 1, 3 and 4 alone open the way to the Director, the gas, saving and coming back by code), pictures of every room at phone size, level 1's playthrough and save tests. Not checked: a real phone, or by ear (the gas hisses).

**Next:** KC's notes on level 1, the other hunts, the endings, the guard's art, level 2, and marking up `combat.json`.

**Menus:** every one closes with the X at top right, Escape, or its own button. KC was stuck in them on 2026-12-22 and confirmed the X shows up after the fix; the cause was never reproduced, stale cached files suspected,
so `build.py` now stamps every file name. Always rebuild with it after changing anything in `opening/`.

**Our own synth** (`tools/music/synth`, KC's idea 2026-12-22, to stop depending on SHRUB): built, and all five songs remade with it by one command (`tools/audio/README.md`).
KC asked for grain octaves on the main melodies (NES Grain Shimmer into Ghost Doppler) and a finishing stage for phones (`tools/music/finish.py`); both built 2026-12-22. KC played it in his car: not enough bass, too precise, needs glue. Remixed the same day with real low end, a longer heartbeat, looser playing, tape warmth, a whole-mix compressor and one shared room (Grandfather). He then asked for the percussion at about half volume (done, measured in the finished title). KC asked for the whole rig as a single tool: `tools/music`, which also packs into one file with his pedals inside (`pack.py`).
KC said yes to switching on 2026-12-22: the game now plays all five new songs. The SHRUB recordings are no longer used.

**How KC wants to work:** the biggest risk is generic filler. KC supplies the specific details; ask for them rather than inventing.

## Level 3 art (2026-12-26)
All in: `assets/source/level3/` (islands, equipment, seven enemies, The Outpatient, people, fight background, three treatments, the technician, the radiologist's two phases and transition, close-ups) and `assets/source/inspect/items sheet 4.png`. Still to come: two songs. Built so far:

**The other side of the mirrors, second pass (2026-12-27; KC: "serious attention to detail, texture lighting, maybe a higher quality observer", and he couldn't find the item).** `opening/hunt_kit.js` is new: relief read off the painted surfaces, fine wear, print, monitors, and The Observer as a solid thing built from KC's own sheet (`assets/source/level6/the observer.png`, cut by `tools/opening/make_hunt.py`). It turns only slowly while you look, whoever is inside follows you, and its lamps light the hall. `hunt.js`: light hanging in the air, dust, dirt in the corners, and a floor that mirrors the room (drawn again upside down, small; off on slow machines). Values at the top: AIR, SHEEN, DIRT, WEAR, STARE, SNEAK. Finding things: every place glints, five boxes count them, and the last place shines with the item already sticking out of it, with a rustle. A floor you have finished says so.

**Level 3's battle song (2026-12-27).** KC's The Orders That Remain, `orders.mp3`, for every enemy with `floor: 3` (`tune` in `battle.js`). Song `orders` in `tools/audio/songs.json`. The walking song is not decided: KC wants a completely different approach from the first mix; until then level 3 walks to level 2's.

**Level 3's two bosses (2026-12-26).** Both are in the world: `HERE` in `isles.js`, `technician()` and `radiologist()` in `room.js`. The fights: `shielded()`, `film()`, `turning()`, `bore()` in `battle.js`; numbers and words in `combat.json`; poses, table, bite, pencil and x-ray flash in `stage.js` (`FOES.technician`, `FOES.radiologist`, `FOES.bore`). Art cut by `tools/level3/make_fights.py`, which also puts together the three ending pictures from KC's art. Winning gives FIT 5 each, the third stage of the keepsake, and a key for level 4 (not built). Tests: `tools/tests/isles_boss.py [who] [looks]`, and `balance3.py` for how often each patient wins on paper. They fight to `orders`.

**Level 3, part 1: the islands (2026-12-26).** `opening/isles.js` (place, vessels, survey), `opening/wire.js` (blockages), `tools/level3/plan.json` and `build_level3.py` (cuts the art; `show` draws the floors). Twelve islands, fourteen vessels, eight blocked. The Lab Director's key now goes up to it. Works: riding, clearing, the elevator, the Control Room (care and saving), the wash basin, the map, save codes, developer mode (places and every blockage).
**Part 2: items (2026-12-26).** 16 on the islands, nine new kinds with close-ups, use drawings and lore. Test: `tools/tests/isles_items.py`. The rare thing each Inspect picture does never used to play (progress was reset to 0 every frame); fixed for all of them.
**Part 3: close-ups and mirrors (2026-12-26).** Every machine can be looked at (the nine count toward the guard and the post-it, 27 in all now). Mirrors lead to `hunt3.js`. Flag `imaged` = that floor's other side is finished. Test: `tools/tests/isles_look.py`.
The Visitor List works on levels 1 and 2 (`visitors()` in `room.js`, test `tools/tests/visitors.py`); level 3 has no people yet, so it is empty there. Not built yet: the guard and post-it, treatment there, people, level 3's own enemies and fight background (levels 1 and 2's enemies turn up meanwhile), the technician, the radiologist, the patient scramble. Exposure Control and the Reading Room are empty. Music is level 2's. Test: `tools/tests/isles.py`. Not checked: a real phone, or by ear.
