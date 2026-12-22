# Recovered game design notes

This document is a synthesis of the prior project conversations, not a transcript or new design proposal. The original source archive contains actual in-game prose, including character_bios.txt, authorization.txt, call_box.txt, patient_data.json, items.json and wing_data.py.

## Identity and narrative
The October 10 project brief describes a psychological horror RPG in an impossible hospital known as the Institution. The player is an External Observer accompanying one of three patients. The Institution recasts suffering, resistance, conformity and the erosion of identity into apparently therapeutic language. The core tension: “care without release, recognition without autonomy, and progress without assurance of escape.” The direction is serious, restrained institutional/cosmic horror, not comedy. Progress and adaptation are not synonymous with getting better.

### Earlier concept (October 6; not a completed campaign)
The title was accepted with a palindromic escape plot: reaching the end loops back to the start; a person's self-hatred or perceived flaw powers abilities, and improvements granted to the protagonist are breadcrumbs left by the ultimate antagonist. A proposed route was Chamber → Hospice → Archive → Foundry → Outer Gate → Foundry → Archive → Hospice → Chamber. The entity cultivates voluntary incorporation, offering flaw-specific relief rather than manufacturing a choice. One proposed ending involves cutting the protagonist's connection, losing the gifts, being denied passage, and hearing “There is another way out.” Treat this as earlier Shape planning, not a finalized hospital layout or proof of an implemented ending. The later distinct project Anatomy of Escape is not part of this archive.

### Hospital campaign order (October 10)
1. Protected Difference (playable prototype wing)
2. Interior Recognition (boundary only)
3. Supported Continuance
4. Accommodation Theatre
5. Shared Account
6. Continuity Archive

Ward Adjudicants gate departure. Repeated rooms, loops, conflicting maps, branch routes and shortcuts express impossible spatial logic. Other wing layouts and endings remain open. The six-wing visual sheet is a concept reference, not implemented maps.

## The patients
- **Mara — Persistent Closure Syndrome:** unfinished sequences feel like breaches of bodily integrity. Reflective helmet/enclosure, one eye, sound-damping muffs, restrained arm, shackles and an emergent tentacle/appendage. Completing patterns authorizes the appendage to resolve external inconsistencies. Higher FIT binds her further to containment; mirror art depicts restraint intensifying, with the eye covered at 75% in one requested concept.
- **Daniel — Somatic Remainder Disease:** unresolved quantities become additional cranial burden. Backward-hanging head, limited orientation, wrist-mounted brass plumb bob establishes the recognized downward direction. Correct calculations transfer burden, incorrect ones remain. A proposed late transformation uses inverted orientation and a walker.
- **Morgan — Recursive Testimony Syndrome:** unsupported bodily functions are relinquished; legless movement on a metal plate, long matted hair, secondary mouth in the throat. Correct theological responses authorize protection or removal of an opponent's justification for existing. Contradictory testimony restricts those abilities. Proposed endpoint: a rooted/fruiting plant, head as fruit, growing in a pot.

Early character cards: sparse black-and-gold survey/drafting precision, negative space rather than busy designs. Later hospital gameplay: black, white, rust, red, muted grey/ivory, clinical industrial furnishings. Accurate mathematics, puzzle rules, theological questions and circuits were requested as a design principle. The exact fictional diagnoses and institutional framing are narrative, not medical facts.

## Stats and progression (implemented data in Build 19)
Vitality = health, Focus = ability resource, FIT = adaptation, never synonymous with recovery. Starting values: Vitality 50/100, Focus 30/30, FIT 0%, money 0. Containment/Burden/Doubt: Mara 8/5/6; Daniel 5/8/6; Morgan 6/5/8. The original README specifies actual cost accounting and pause behavior. Proposed visual feedback: red patient bracelets at 25% FIT intervals and increasingly transformed mirror reflections; FIT-stage selection remains reserved pending art.

## Opening and exploration
Title, two EKG sweeps, authorization and aggressive signature, character selection and half-speed biographies, introductory room. No bed: blanket on floor, call box, scratched mirror and instrument trolley. Complete call-box sequence to enable Missing Entry keypad. Unlabeled Pill Cup available once; inspect/use/cancel with real Vitality feedback. A separate Ward Survey and Patient Chart replace ordinary HUD/menu conventions. Sixteen connected Protected Difference areas, a seventeenth development boundary, three branches and loops, independent map discovery, stable door IDs/lock state and bounded generated sequence puzzles. P permanent, R relocking, X resettable, S scripted. First entry into each containment room seals it once; local release, reset of X locks only, preserved progress.
The station acts as an encounter-free hub with clerk sale and receptionist. Optional Ward Directory reveals architecture without treating it as explored; continuity token discovery and delivery hooks. Lighting and ambience adjust mood and encounter probabilities without obstructing paths. Costs are charged once per qualifying session or stationary minute; safe interaction cancellation at zero Vitality.

## First boss: Charge Nurse
Ward Adjudicant. Gaunt, formal ivory nursing uniform, charcoal apron, clinical eye/wire devices, numerical skin markings and white canvas restraint straps (preferred to tubes). Credential panels lead into her development battle. Retained visual hooks: restrained body/animated straps, Line Correction and Position Maintained; defeat sequence Unravel, Collapse, Still. The separate 25%-health special is deliberately None. Explicit developer-only victory, not automatic, authorizes rear office/stairs and elevator to the current implemented floor. Eight ordinary encounter definitions have separate silhouettes and placeholder transitions. Actual combat, rewards, balancing and the treatment minigame are unfinished. Actual stage progression, doors and health systems do exist.

## Art direction refinement (November 26)
The Institution as an interlocking optical illusion: Penrose-like corridors and stairs, contradictory vanishing points, reversible depths, recursion, figure-ground reversal, hidden faces and repeated red doors; clinical industrial deterioration, gritty pixel/CRT treatment, subdued palette. Staircase concept removes interface/text/characters in the architectural reference. Two later art sheets and the title reference are preserved.

## Technical trajectory and audit
The recovered final build is a native NTSC 4 MiB LoROM prototype with SNES controller/graphics/SPC sound. The October 10 asset audit also discussed a separate exploratory EarthBound-based approach and the V17 standalone build as reference. This was an alternate technical direction, not evidence that the original V19 source depends on a commercial ROM. No commercial reference game is included. Audit estimates: 30–40 visual sheets for the first wing, around 105–165 for all six; 4–6 first-wing music cues and 12–20 SFX as planning targets, not verified counts of completed assets. Preserve reliable control, exploration/progression, 256×224 readability, restrained sprites and economical tiles.
Next development hooks recorded in the source: combat including abilities/status/rewards; treatment minigames; save/checkpoint and full defeat behavior; complete Interior Recognition and other wings; distinct additional keypad music, FIT-specific mirror art, and full progression. Consult the original README and source for authoritative details.

## Recovery provenance
- October 6, 2026: original title/plot/characters, character designs and transformation concepts.
- October 7–8: SNES prototype work, opening and UI, room movement, encounter concepts, music, first wing, Charge Nurse and Build 19.
- October 10: “Asset audit: THE SHAPE IT WANTS US IN,” confirmed hospital direction and technical planning.
- November 26: optical-illusion hospital and staircase direction.
- December 4: project retrospective identified the theme of conformity, identity, institutional coercion and weaponized therapeutic language.
Some conversation material was available only as retrieved summaries/excerpts. This is not a verbatim full transcript.
