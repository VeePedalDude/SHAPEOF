# Sound registry

KC's protocol (2026-12-26): a separate ChatGPT conversation makes the sounds; this one decides what is needed, writes the requests, puts the sounds in and keeps this list. KC carries files between them.

- **Names:** `TSIWUI_[CATEGORY]_[LOCATION]_[SOURCE]_[ACTION]_[VARIANT]_[VERSION].wav`. A new take of the same sound raises the variant; a remake raises the version. Never rename one without changing where the game uses it.
- **Categories:** AMB ambience, SFX general, FOL footsteps and movement, UI interface, CBT combat, ENT enemies, MEC machines, ANM supernatural, CIN cinematic, MUS music, TRN transitions.
- **Status:** REQUESTED, GENERATED, REVIEWED, APPROVED, INTEGRATED, REVISION_REQUIRED. Only KC can make something APPROVED: Claude can measure a sound but not hear it.
- **Files:** originals go in `assets/source/sound/` and are never changed. A script in `tools/` makes the small copies the game loads.
- **Requests sent:** `docs/sound/`.

## Requested

| Asset ID | Description | Trigger | Location | Category | Length | Loop | Priority | Version | Status | File |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TSIWUI_AMB_RADIOLOGY_VOID_LOOP_01_V01.wav` | Supernatural | Plays the whole time the player walks on level 3, underneath everything else | Level 3 | AMB | 32 seconds | Yes | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_AMB_RADIOLOGY_VOID_LOOP_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_VESSEL_FLOW_LOOP_01_V01.wav` | Organic and mechanical at once: glowing contrast dye running through a blood vessel as thick as a corridor | Loops at the mouth of every lit vessel and gets louder as the player walks up to it | Level 3 | MEC | 8 seconds | Yes | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_VESSEL_FLOW_LOOP_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_MRI_IDLE_LOOP_01_V01.wav` | Mechanical: the cold pump and coils of an MRI scanner at rest | Loops at the MRI machine and gets louder as the player comes near | Level 3 | MEC | 6 seconds | Yes | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_MRI_IDLE_LOOP_01_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_01_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_01_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_02_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_02_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_03_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_03_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_04_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_04_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_05_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_05_V01.wav` |
| `TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_06_V01.wav` | Physical: cracked hospital tile on a slab of concrete, hanging in space | Each time a foot lands on level 3 | Level 3 | FOL | 0.15 to 0.22 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_FOL_RADIOLOGY_STONETILE_STEP_06_V01.wav` |
| `TSIWUI_ANM_RADIOLOGY_VESSEL_ENTER_01_V01.wav` | Supernatural and organic: a person drawn into a vein | The moment the player steps into an open vessel, just before the ride starts | Level 3 | ANM | 0.7 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_ANM_RADIOLOGY_VESSEL_ENTER_01_V01.wav` |
| `TSIWUI_ANM_RADIOLOGY_VESSEL_RIDE_LOOP_01_V01.wav` | Organic: blood and dye moving past the ears at high speed | Loops during the ride, which lasts 1.5 to 3 seconds | Level 3 | ANM | 4 seconds | Yes | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_ANM_RADIOLOGY_VESSEL_RIDE_LOOP_01_V01.wav` |
| `TSIWUI_ANM_RADIOLOGY_VESSEL_EXIT_01_V01.wav` | Organic and physical: pushed out of a vein onto cold tile | The moment the player steps out at the far end | Level 3 | ANM | 0.9 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_ANM_RADIOLOGY_VESSEL_EXIT_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_CONTRAST_INJECT_01_V01.wav` | Mechanical, then organic: a power injector pushing dye into an arm | When the player presses Inject | Level 3 | MEC | 2.2 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_CONTRAST_INJECT_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_01_V01.wav` | Mechanical: a coiled steel wire sliding inside a vessel wall | Each correct turn left or right | Level 3 | MEC | 0.35 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_02_V01.wav` | Mechanical: a coiled steel wire sliding inside a vessel wall | Each correct turn left or right | Level 3 | MEC | 0.35 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_02_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_03_V01.wav` | Mechanical: a coiled steel wire sliding inside a vessel wall | Each correct turn left or right | Level 3 | MEC | 0.35 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_03_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_WRONGTURN_01_V01.wav` | Physical: a wire tip pressing into a vessel wall that gives slightly | When the player picks the wrong branch and loses health | Level 3 | MEC | 0.8 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_WRONGTURN_01_V01.wav` |
| `TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_WRONGTURN_02_V01.wav` | Physical: a wire tip pressing into a vessel wall that gives slightly | When the player picks the wrong branch and loses health | Level 3 | MEC | 0.8 seconds | No | Medium | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_MEC_RADIOLOGY_GUIDEWIRE_WRONGTURN_02_V01.wav` |
| `TSIWUI_ANM_RADIOLOGY_BLOCKAGE_CLEAR_01_V01.wav` | Organic, then supernatural: a plug giving way and a long dark tube filling with light | When the puzzle is solved | Level 3 | ANM | 3.1 seconds | No | High | V01 | REVIEWED | `assets/source/sound/batch 01/TSIWUI_ANM_RADIOLOGY_BLOCKAGE_CLEAR_01_V01.wav` |

Batch 01 came back 2026-12-26: all 19 files measured and right (names, lengths, levels, seams, the light arriving at 2.2 s). All are playing in the game so KC can judge them there; they become INTEGRATED once he approves. In the game: `opening/sounds.js`, made small by `tools/sound/make_sounds.py`, test `tools/tests/sounds.py`. To watch: the void is mostly below 200 Hz, so phones will only play its upper part, and it is close to mono.

## Next batches (Claude's plan until KC says; no IDs yet)

- **Batch 2, the lab and the mirrors:** the lab's own air; the blue seams' hum; gas shutting off and draining; steps on polished floor; stepping through a mirror; the thing you find rising; The Observer having moved; the Visitor List's hops and arrival; a failing tube warming up on level 1.
- **Batch 3, fights:** a voice or signature for each enemy and boss. Today they share the same few hits.
- **Batch 4, people and pictures:** the talking people taking hold of you, doors by type, the elevator, treatments and boss endings.

## In the game already, from before the protocol

Made in code. They keep their old names.

| Sounds | Where | Made by |
| --- | --- | --- |
| 17 short effects: cursor_click, button_press, rejection, mara_shuffle, daniel_step, morgan_plate, paper_turn, pen_scratch, success, mechanical_unlock, tray, plastic, admin, damage, restore, lub, dub | `opening/sfx.wav` | `tools/opening/make_sfx.py` |
| 19 ward sounds: hum, vent, tile, soft, grit, wet, tink, strike, drip, drip2, iv, door_far, drag, knock, pace, breath, rattle, cloth, bolt | `opening/ambience.wav` | `tools/opening/make_ambience.py` |
| Gas hiss; the rush of a vessel ride | made live | `opening/lab.js`, `rush()` in `opening/room.js` |
| 16 intercom voices | `opening/voice*.mp3` | `tools/opening/make_voice.py` |

**Gaps found, 2026-12-26:** levels 2 and 3 play level 1's vents, footsteps and far-off noises. `mechanical_unlock` is used for doors, levers, the elevator, the start of a fight and clearing a vessel. The lever board asks for a sound called `vent` that isn't in `sfx.wav`, so it plays nothing.
