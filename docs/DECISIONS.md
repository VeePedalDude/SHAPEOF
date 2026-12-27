# Decisions

## Decided
| Date | Decision |
|---|---|
| 2026-12-21 | Title is The Shape It Wants Us In |
| 2026-12-21 | Fresh start: nothing carries over from earlier versions unless KC brings it back |
| 2026-12-21 | The game and its tools live together in this repo |
| 2026-12-21 | Title screen is a 3D hospital with impossible geometry and cramped, cinematic angles |
| 2026-12-21 | Title screen walls bleed and pulse, never symmetrically |
| 2026-12-21 | Title screen loops seamlessly; scenes are reused reversed and inverted for variety |
| 2026-12-21 | No character sprites on the title screen |
| 2026-12-21 | New art is made by hand in ChatGPT from prompts written here |
| 2026-12-22 | Title music is KC's intro played on SHRUB and run through his CompletedFX Daisy pedals |
| 2026-12-22 | The opening sequence is the SNES ROM's (Build 19), rebuilt in the title screen's browser format |
| 2026-12-22 | KC approved the rebuilt opening as the right shape for the game |
| 2026-12-22 | Back views of the characters are Claude's interpretation; they need no specific detail |
| 2026-12-22 | We make our own synth so the music tools never depend on someone else's firmware |
| 2026-12-22 | Main melodies get coloured by grain octaves; the music gets a finishing stage made for phones and headphones |
| 2026-12-22 | The mix has to work in a car as well as on a phone: more bass, more warmth, more glue |
| 2026-12-22 | The music rig is one standalone tool, usable for any song |
| 2026-12-22 | The game plays the new mixes, made on our own synth; the SHRUB recordings are retired |
| 2026-12-22 | The map comes before any new rooms |
| 2026-12-22 | KC wants step-by-step guidance through the rest of the level; the first attempt's quality wasn't good enough |
| 2026-12-22 | The ward is one connected place, walked with a following camera, and expansive: travel and discovery like old RPGs |
| 2026-12-22 | Challenge rooms use a modified first-person view |
| 2026-12-22 | Every level has doors, keys and door puzzles. Keys open some doors; some keys are found, others are carried by special enemies |
| 2026-12-22 | Some doors stay open once opened; some lock again at random |
| 2026-12-22 | There is a boss room |
| 2026-12-22 | Challenge room: the character is strapped in for a bizarre procedure (KC's treatment room art), then it cuts to first person. Timed escape through the whole level, no map, seen as ultra-grainy CCTV like KC's dotted reference photo |
| 2026-12-22 | Before a challenge run the map of the level flashes for a few seconds, and there is a special item to find in it |
| 2026-12-22 | A small red dot shows the correct path in the challenge run |
| 2026-12-22 | Escaping is meant to be fairly easy. The hard part is the special item: a whole level-up, hidden off the beaten path |
| 2026-12-22 | The player can only have the procedure twice. After that: "Referral not accepted. Must return to provider." (Which isn't possible) |
| 2026-12-22 | The two procedures are per level. The level-up can only be won once on each level; after that the procedure is locked out with a procedure error message |
| 2026-12-22 | The game will have a whole RPG level system. Not designed yet; KC will get to it |
| 2026-12-22 | Level 1 is filled out as a whole, with an elevator at one edge, a larger boss room, the nurses station and several locked doors |
| 2026-12-22 | The chart's Medications page is Belongings: it holds keys, money and other items |
| 2026-12-22 | Wash basins remove negative status effects (the effects themselves come later) |
| 2026-12-22 | The treatment room shows a different set of images for each character |
| 2026-12-22 | After the boss is beaten, a guard clubs you in the head and you wake at the nurses station (animated) with 10% health and a new elevator key. The key progressively opens the next level |
| 2026-12-22 | The game gets enemies, items, status effects that are unique to it, a couple of gag or useless items per level, XP and levels, and combat specific to each character |
| 2026-12-22 | FIT works like insight (madness) in Bloodborne: as it rises, new passages and portals appear and the character becomes progressively more afflicted. It is raised by boss item drops, special items and special achievements, not by ordinary fights |
| 2026-12-22 | Mirrors are placed through the levels to reinforce FIT. KC's twelve mirror pictures are the stages (25, 50, 75, 100%) |
| 2026-12-22 | Losing a battle costs a minimal amount of XP |
| 2026-12-22 | Money buys nothing; there are no shops. Without enough of it at the end of the game you can't pay your debt, which is one of the bad endings |
| 2026-12-22 | The nurses station gives basic healing. All other health and items have to be found |
| 2026-12-22 | A player should be able to max out FIT about two thirds of the way through the game |
| 2026-12-22 | Every action adds to the debt. The debt is hidden, or buried somewhere difficult to pull up. The real sum gets worked out at the end |
| 2026-12-22 | FIT never goes down. It is meant to happen: the player can refuse in some way, but the form of the game forces it |
| 2026-12-23 | The game has six levels |
| 2026-12-23 | About 10% of FIT a level is forced on everyone. Other forces will drag the player to 100% (what they are is still to come) |
| 2026-12-23 | Next work is detail: lighting and shadows |
| 2026-12-23 | KC liked the lighting. Added next, from a list of suggestions: room sound, things that move, and the small touches (bloody footprints, locked doors that shake, short fades between areas) |
| 2026-12-23 | Next detail work, picked from the list: character animation, and wall and floor detail |
| 2026-12-23 | The repo has a master doc (`docs/MASTER.md`) that works as memory for Claude. KC plans to split the work into several chats |
| 2026-12-23 | Fights need a lot more movement; the fight music needs more aggressive synth sounds; the music rig gets a drum machine for the missing drums |
| 2026-12-23 | The fight drums should be crunchier (`bus.crunch` in the metal kit) |
- Saving is old school (KC, 2026-12-23, from a list of options): at the nurses station, with a code to write down
- The long save code stays, and the slip doesn't mention that Continue has the file anyway: some players will write it all down (KC, 2026-12-23). If the browser can't keep the file, the slip still says so plainly
- Little gags like that one get added through the game (KC, 2026-12-23)
- The call box takes 1 health for each further press; ten in a row and a robot voice reads an overly wordy administrative warning, then it takes 10 (KC, 2026-12-23)
- Every useless item has a negative status; whoever has a negative status pulses with a coloured aura (KC, 2026-12-23)
- Standing still randomly gives or takes health (KC, 2026-12-23)
- The fight music has a second version with its notes in reverse order; some fights play one, some the other (KC, 2026-12-23)
- Developer mode, with notes KC can leave from inside the game (KC, 2026-12-23)
- Level 1's fights are right as they are: how often they come, and how hard they are. Leave those numbers alone (KC, 2026-12-24, after playing Morgan)
- Level 2 has a different look, and toxic decontamination areas that have to be switched off take the place of locked doors (KC, 2026-12-24)
- Level 2 starts fresh with a very clean look, not one of the old wing paintings. Its boss is the Lab Director (KC, 2026-12-24)
- Level 2's main room is KC's picture `assets/source/level2/main room.png` (2:1 isometric, checked against the patients; a person is about 100 pixels tall in it). `arrival, straight on.png` is an earlier try at the wrong angle, kept as a possible arrival shot (KC, 2026-12-24)
- Level 2: neon blue traces along the frames and seams (KC, 2026-12-24). To be drawn in code, not in the art, so they can pulse and change
- Level 2's gas gear is KC's sheet `assets/source/level2/decontamination gear.png`: nine objects, each cuts out cleanly (KC, 2026-12-24)
- Level 2's walls, doors, elevator and floor are KC's sheet `assets/source/level2/walls and floor.png` (KC, 2026-12-24). They join up: trim the end cap off a wall and the front rim off a floor piece where another follows
- Level 2's furniture is KC's sheet `assets/source/level2/furniture.png`, twelve pieces (KC, 2026-12-24)
- The Lab Director standing and dead is KC's `assets/source/level2/lab director, in the room.png` (KC, 2026-12-24). No blood in the art: it is added in the game
- The Lab Director in a fight is KC's `assets/source/level2/lab director, fight.png` (KC, 2026-12-24). His face's halves match about the middle line, x = 512, so he can come apart down it
- The Lab Director's two attacks and three-step defeat are KC's `assets/source/level2/lab director, attacks and defeat.png` (KC, 2026-12-24)
- Mara's treatment on level 2 is KC's `assets/source/level2/treatment, mara.png`, four panels (KC, 2026-12-24)
- Daniel's treatment on level 2 is KC's `assets/source/level2/treatment, daniel.png`, four panels; the last two match, so the plumb bob can swing straight (KC, 2026-12-24)
- Morgan's treatment on level 2 is KC's `assets/source/level2/treatment, morgan.png`, four panels; the last two match, so the film can be laid over the mouth (KC, 2026-12-24)
- Level 2's map "seems fine", so it is built from the draft; KC gives his final word once he has walked it (KC, 2026-12-24). Keep it easy to move
- Level 2's fight background is KC's `assets/source/level2/fight background.png` (KC, 2026-12-24)
- Level 2 has its own, stronger enemies, added to the pool (KC, 2026-12-24)
- The laboratory's own enemies are KC's sheet `assets/source/level2/enemies.png`, all but the one with the gas handle for a head, which he left out (KC, 2026-12-24)
- The Lab Director leaves the elevator key. It opens the next floor and also goes back to the first (KC, 2026-12-24). The elevator's inside is KC's picture, `assets/source/elevator.png` (doors closed and open; KC, 2026-12-24)
- Level 2's mini boss is the Director's assistant: super overworked, with an overly complicated title (KC, 2026-12-24)
- Level 2's music is scrapped, walking and fights. KC is rewriting it (KC, 2026-12-24). What he asked for on the scrapped fight track: the slower version was better, and a lead more square or saw, with delay and reverb
- A hidden room on level 2 is a perfect copy of the first room, in lab white, with someone already under the blanket and a labeled pill. The label says PLACEBO, and it is the strongest item in the game (KC, 2026-12-24)
- Level 2's second hidden room (FIT 40) is a storeroom of your own samples: shelves of labeled jars going back years before you arrived (KC, 2026-12-24)
- High level rewards belong in between the nonsense, so it always feels like a gamble (KC, 2026-12-24)
- Every item can be inspected: nonsensical lore for the universe, and its own picture (KC, 2026-12-24)
- The Inspect pictures are animated, with as many layers of treatment as they can take (KC, 2026-12-25)
- Inspecting all of the first 27 things gives a little FIT, and from then on a little gold star shows in the bottom left corner of the battle screen (KC, 2026-12-25)
- The furniture can be looked at up close too, with moving pictures like Inspect. Levels 1 and 2 have nine each, from KC's sheets (KC, 2026-12-25)
- Level 2's levers are a logic gate switch game: three rows of switches, a light at the end of each row, and when all the lights are on the big switch gets turned. The number of flips in each attempt is limited (KC, 2026-12-25)
- The lever circuits need to be more complex than plain rows (KC, 2026-12-25): rows are wired into each other, with inverters
- Level 2 walks to KC's The Returning Quiet, and its own enemies, the Director's assistant and the Lab Director all fight to The Weight of Return, with fast drums and a tonally complex lead. Level 1's enemies keep level 1's battle music when they turn up there (KC, 2026-12-25)
- People to talk to, two kinds: ones that explain game mechanics and ones that explain lore. They are staff and patients. They all hurt you, and going on and on at the same one sets off the intercom, in the call box's radio voice (KC, 2026-12-25)
- The people are never seen moving: when one is out of view, they are moved somewhere else on the map (KC, 2026-12-25)
- At high FIT, everyone you have spoken to moves to the Elevator Landing (KC, 2026-12-25). Claude's until KC says: high means 20 (the most you can have before the Charge Nurse), one by one while out of view, they stay there, and it is saved
- Once you have spoken to all six, they say "Leaving so soon?" when you speak to them at the landing (KC, 2026-12-25)
- Level 2 has its own six people to talk to, in the laboratory's look (KC, 2026-12-25)
- Hide tons of little rewards and ornamentation, like Symphony of the Night: things people are still finding and making "did you know" videos about years later (KC, 2026-12-25)
- The elevator gag happens on every floor. Do it on all of them and you get a Public Speaking Badge, which can disable the final boss (KC, 2026-12-25)
- Level 2 has a unique creature boss, like level 1's Examiner: something folded into a glass tank too small for it (KC, 2026-12-25)
- Area 4's gas stays as it is: a frustrated player can muscle through it and never meet The Applicant (KC, 2026-12-25)
- A red mirror always steps through to the other side, on every floor, before and after the bill. It has to be consistent because the side quest isn't obvious (KC, 2026-12-26). Claude's until KC says: you always come out of the next mirror along; the place remembers where you looked and stays dark once you have the bill; a mirror that isn't red (below FIT 10, and the first room's) never opens
- The last thing the other side gives, on floor 6, is a special boss battle and a cutscene: The Observer turns out to be an indifferent employee, unmoved by the characters' plight despite being by their side the whole journey (KC, 2026-12-26)
- The player is The Observer (KC, 2026-12-26). They sign in as the External Observer at the start, and the name they type is kept in the save. Claude's plan until KC says: the screen is folded back on a tired person at a desk; they read out the log of your run; they never attack, but what they write down happens to you; you win by making them look up; the log is signed with the player's name
- The other side gives one find for each floor you finish, in order: the bill, Portable File, Visitor List, Staff Elevator Pass, Itemized Dispute, then The Observer. From Claude's plan; KC answered it with the ending and no changes to the rest (2026-12-26). Claude's until KC says: what each does and costs. Portable File: save anywhere, Vitality -5 and the usual charge. Visitor List: shows the wandering people on the map, who come closer while it is open (KC agreed to build it, 2026-12-26). Claude's in it: about a third nearer at each hop, one every 1.8 seconds; when one has arrived you get 2 seconds to put it away, or they have you, which costs what talking costs, and then the lights blink and they are gone; names you have already spoken to are crossed out; every word. Pass: ride to any floor you have reached, patients won't talk to you while you carry it. Dispute: strike one kind of charge off the bill for good, one only, for a fee
- Level 3 is interventional radiology, basically the hospital's imaging floor. KC is thinking of the whole level as little islands you teleport between to make progress (KC, 2026-12-26). First picture: `assets/source/level3/first island.png`, from Claude's prompt: procedure rooms torn loose, hanging inside a giant angiogram; you get about by being injected with contrast dye and carried along a vessel. KC kept going with it: an equipment sheet and four empty islands followed the same day (`assets/source/level3`)
- Level 3 should be more cosmic. The bosses are saved for last, after the treatment art (KC, 2026-12-26)
- Level 3's mini boss is a heavily shielded person peering out from a blast shield, with one hand on a button control like the trigger of an old X-ray machine (KC, 2026-12-26)
- Some patients reappear on other levels. After each level they are scrambled to different levels (KC, 2026-12-26). To build with level 3. The Leaving so soon? gag counts six people per floor, so it must be made to count by person first
- Level 3's main boss has a second phase: he transforms into an MRI machine with a mouth where the tunnel would be, with a little transition scene between (KC, 2026-12-26)
- The first ride through each vessel on level 3 always costs 1 Vitality, and going back is free. Things costing 1 the first time is an ongoing gag in the game (KC, 2026-12-26)
- The lore people contradict each other: "It will come across as absurd or deep based on the person" (KC, 2026-12-25)
- Everything should hurt (KC, 2026-12-25). A mistake costs something, as a rule for new things too. So running out of flips takes Vitality
- On level 2, once a gas valve is shut off it stays off (KC, 2026-12-25). Areas 2 and 3 used to come back
- If everything has been looked at by the end of level 3, a guard comes in and knocks you out. After that a post-it in the bottom corner of the patient chart has a rude note about following hospital rules (KC, 2026-12-25). The note reads: "We saw you touching things. Everything you touched has filed a complaint. Sit down. — Mgmt." (KC, 2026-12-25). NOT BUILT: it needs level 3. What you have looked at is already counted and saved (`my.peeked`, `PEEKS` in `room.js`)
- The patient you're playing, already treated, is saved for the boss at the midpoint of the game (KC, 2026-12-24)
- Every boss also adds to one special item per patient, which develops through the game. Daniel: a chalkboard with a schizophrenic mathematical proof that looks sophisticated at first and gets more nonsensical with each addition. Mara: an unhinged children's puzzle. Morgan: an altar that starts serious and quasi Christian and ends as a mix of pseudo-spiritual icons (KC, 2026-12-24). Six floors, so six stages
- More helpful items (full health, stimulants for Focus and so on) and a few new nonsensical ones (KC, 2026-12-24)
- The special item is also a strong attack in a fight, with a serious cooldown, and you see it when it is used (KC, 2026-12-24)
- The special item's strength and cooldown stay as they are for now. How they feel depends on the player, and all the numbers may be scaled together at the end (KC, 2026-12-24)
- Morgan's altar is KC's `assets/source/keepsakes/altar, morgan.png`, six stages (KC, 2026-12-24)
- Mara's puzzle is KC's `assets/source/keepsakes/puzzle, mara.png`, six stages. The missing piece at the end is the girl who was in the picture from the start (KC, 2026-12-24)
- Daniel's chalkboard is KC's `assets/source/keepsakes/chalkboard, daniel.png`, six stages (KC, 2026-12-24)
- The same guard appears on every level, in the same white uniform, to tie the hospital together. He is KC's `assets/source/characters/guard.png` (KC, 2026-12-24)
- A first-person side quest is wanted: a scavenger hunt with rewards that change how the game plays. The first find is the viewable bill, and the bill lists the other rewards. It is not grainy: the grain belongs to the treatment room (KC, 2026-12-23)

## Open
- The level-up: what the object looks like, and the words under "Procedure error" ("Improvement already on file" is Claude's stand-in). Stand-in rule in the sample: you lose it if you don't get out
- Challenge rooms: how long the timer is, where the way out is, what failing costs, what winning gives, whether anything hunts you
- Different styles and themes for the different layers: KC is leaning yes ("we could probably"). Are the layers the six wings in his picture?
- One boss room for the game, or one per level? Is the first the Charge Nurse?
- Suggested by Claude, not decided: a door never locks at random if that would leave the player with no way on
- Level 1's floor plan, which key opens what and where the keys lie are Claude's layout, waiting on KC
- Everything in `game/title/opening/battle/combat.json` except the enemy names is Claude's first draft, waiting on KC: the numbers, the 8 statuses, the items, the lines, the questions
- What the other forces are that drag the player to 100% FIT
- Suggested, not picked yet: things found only in one room (needs KC's ideas), the ward reacting to FIT, fights taking on the colour of the room you are in
- What is on each room's walls and floors (`tools/level/detail.py`) is Claude's pick, waiting on KC. The worn red line in the halls leads nowhere in particular yet
- The light in level 1 (room colours, which lamps fail, how dark it is) is Claude's first pass, waiting on KC
- After losing, you wake in the first room at half health with your items (Claude's choice, using KC's call box words)
- Debt prices, set at the end (`debt` in `combat.json`; draft numbers). Where the statement is buried and its wording are Claude's
- How refusing FIT works. Built (Claude's choice): found items can be left, but what the Examiner and the Charge Nurse leave can't be, and both have to be beaten
- Whether the elevator key is one key that gains a level each time (built that way) or a new key per level
- What the two closed red doors in Ward 03 lead to
- What kind of game is it?
- Does the finished game stay in the browser?
- Which engine? (Depends on the two above.)
- Saving: the words on the slip and the Continue screen, one file per patient, and saves costing debt are Claude's, waiting on KC
- Negative status list: which useless item gives what, the five new statuses, the colours, and that you get one by picking the item up (not by using it) are Claude's, waiting on KC. So are the call box notice's words
- Standing still: 1 to 3 either way, even odds, once a minute (Claude's numbers)
- The first-person hunt. KC said go ahead with the mirror as the way in (2026-12-23). Still Claude's, waiting on KC: the last two rewards on the bill (staff elevator pass, itemized dispute; not built), every word in it, the bill always being in the last place you look, the lights failing and The Observer following once you have it (it does no harm), and needing FIT 10
- Level 2: KC has new image prompts for the clean look (main scene, walls and floor, decontamination gear, furniture, fight backdrop, guard, the Lab Director). What the Lab Director looks like is Claude's draft (a face with two identical halves), waiting on KC. Still open: whether you can run through the gas and lose health, and whether areas switch back on
- Level 2 gas, unless KC says otherwise: you can run through it and lose health, and a few areas switch back on by themselves (Claude's defaults)
- Level 2's map: Claude's draft is `docs/level2_map_draft.png` (rooms, five gas areas with their levers, two hidden rooms at FIT 30 and 40). Built 2026-12-24 without the hidden rooms, waiting on KC's walk through it
- The Lab Director's fight, Claude's until KC says: he comes apart down the middle as he loses health, with light in the gap that turns from blue to gas green; health 228, hits 17 to 24; the names Open Hand, Closer Look and Both Halves Agree and his lines; closing up again halves your next hit; he can leave you Measured, Clean Hands or Under Review; he leaves no item
- The elevator ride, Claude's until KC says: a panel of six (1 at the bottom, matching the six planned levels), about 1.5 seconds a floor, warm light behind the doors on level 1 and blue-white on level 2, the motor hum and two-note bell
- Level 2's ending and treatment, Claude's until KC says: the same guard scene as level 1, waking at Reception with the key to level 3; the escape starts in Treatment and ends at the elevator you arrived in, and gas fills the ways instead of doors locking; the same time, level-up and FIT 5 as level 1
- Level 2's seven enemies come from KC's "Ward Encounters II" (The Observer stays behind the mirrors). Claude's until KC says: their numbers, move names, lines and tricks (`trait` in `combat.json`), and that level 1's enemies still turn up there a quarter as often. Level 2's never come down to level 1
- The laboratory's seven, Claude's until KC says: their names (One Size, The Specimen, The Close Study, Both Hands, The Cross Section, The Peer Review, Best Before), numbers, lines and tricks. The rusty seven still turn up about a third as often (`floor2` in `combat.json`)
- Level 2's items, Claude's until KC says: Whole Blood, Stimulant Ampoule, Adrenaline Pen, Broad Spectrum, Fresh Filter; the useless Jar of Air, Third Glove, Control Group, Used Hairnet; the new statuses Control Group (medicine fails half the time) and Lightheaded (gas hurts twice as much); where they lie and who drops them
- The names Children's Puzzle, Chalkboard and Altar. The attack: 44 damage plus 14 for every stage after the first, nothing softens it, it takes a turn, and then six fights have to be won before it works again (`keepsakes` in `combat.json`); its three lines
- The white room, Claude's until KC says: FIT 30 opens it; the pill gives two levels, everything full and no negative statuses; all the words in it (`twin` in `battle/combat.json`)
- The gamble, Claude's until KC says: the first time each useless item is used from the chart it pays out 30% of the time: a whole level (2 in 10), XP worth 60% of the next level (4 in 10) or everything full and cured (4 in 10). One chance each. Nothing in the game says so (`gamble` in `combat.json`)
- The sample storeroom, Claude's rules until KC says (all in `store` in `battle/combat.json`): its door is in the South Hall at FIT 40; three jars, ever, then the door locks for good; a jar's label hints at what is in it; the older the shelf, the worse the odds and the better the chance of a whole level; each jar opened gives FIT 1; the empty jar takes 25 Vitality and gives back half of all your Vitality, once, when it runs out
- Where level 2's 25 FIT comes from, Claude's until KC says: Director 5 and assistant 5, treatment 5, the labeled pill 5, every room seen 2, the three jars 3 (`fit2` in `combat.json`). Level 1 gives 25, so 30 and 40 can both be reached
- All 27 pieces of item lore are Claude's drafts, waiting on KC (`lore` in `battle/combat.json`)
- The Director's assistant, Claude's until KC says: she stands in Quarantine, behind gas area 5, and nobody has to fight her; her title gains a piece every turn and she hits 5% harder with each; her moves (Sign Here, Per My Last Memo, Please Hold); she leaves a Stimulant Ampoule; beaten, she isn't dead, she sleeps. All her lines and titles are in `battle/combat.json`
- Level 2, Claude's until KC says: which furniture stands in which room; gas takes 2 Vitality about three times a second, so running through one area costs about 20; running out of Vitality in the gas wakes you at the elevator with the same share of health as losing a fight; a lever shows you what it did; there is no way back down to level 1
- Inspect, Claude's until KC says: what each of the 27 pictures does (`ITEMS` in `opening/inspect.js`); the gold star is worth 2 FIT, and its words (`gold` in `battle/combat.json`). It does nothing else in a fight
- Looking closer, Claude's until KC says: what each of the eighteen pictures does, their words (`closer` in `battle/combat.json`), and that a level 2 basin shows its drain only when there is nothing to wash off. Mirrors, the treatment chair and the bottle carts have no close-up
- A new layer of sound, made in a separate ChatGPT conversation from requests written here (KC, 2026-12-26). Rules and registry: `docs/SOUNDS.md`
- The look stays exactly as it is; polish is for subtle things such as light in the air, corner shading and light from things in the world (KC, 2026-12-26)
- Light comes from things in the world, on every floor (KC: "Nice idea", 2026-12-26). Level 1 done: corners, beams and drifting haze, red thrown by blood, wet blood shining, small lights colouring people, failing tubes warming up orange, no made-up glow round items and keys. KC on the softer edges: "it looks fine", leave it. Levels 2 and 3 done the same day: corners in both; the seams light people from the feet up, gas stains them green and its light drains away with it; lit vessels light their side of an island, blocked ones leave it dark; lamps, warning signs and scan screens light people. Values: top of `tools/level/air.py`, `tools/level2/build_level2.py` (CORNER), `tools/level3/build_level3.py` (CORNER), `opening/light.js`, `opening/lab.js`, `opening/isles.js`
- No flat oval under anybody: it looked like a plate (KC, 2026-12-26). The dark under people is made from their own feet (`Touch` in `opening/light.js`)
- What you find in the mirror world pops up and floats in the middle of the screen (KC, 2026-12-26). Claude's until KC says: it stays until you press Take it. The five pictures are KC's (`assets/source/inspect/mirror finds.png`, cut out by `tools/opening/make_finds.py`)
- Level 3 fights to KC's The Orders That Remain, with lots of echo; he heard the mix and it works. The first mix of his walking song, The Echo of Absent Things (glass bells, pads, wash), is out: it needs a totally different approach (KC, 2026-12-27)
- The other side needed far more detail, texture and light, and a better Observer (KC, 2026-12-26). Claude's until KC says: how the item is pointed out (glints, five boxes, the item showing at the last place, the three new lines `seek`, `last`, `empty`), that it is still always in the last place, and that The Observer turns while you aren't looking
- One bed is gone from the Office of the Ward Adjudicant, because it clipped (KC's DEV note, 2026-12-26)
- The Observer is in all of the mirror rooms (KC, 2026-12-26): at the far end from the moment you step through. Claude's until KC says: it stands still until you have what you came for, and only then comes closer while you look away; you can't walk through it
- Level 3's close-ups, Claude's until KC says: what each of KC's nine pictures does and its words (`closer`), that the MRI shares the scanner's picture, and that the catheter cabinet has words only (no picture for it yet)
- Level 3's mirrors (KC asked for them, 2026-12-26), Claude's until KC says: four, in Arrivals, Contrast Storage, the Scrub Room and Exposure Control; you come out of the next one on an island you have already visited, so they never skip a blockage; the other side (`hunt3.js`) is the imaging floor broken open to space, and everything in it. Its find is the next on the list
- Level 3's bosses. KC's: the technician peering round a blast shield with a hand on the button; the Radiologist becoming an MRI machine whose tunnel is a mouth, with a transition. Claude's until KC says: the technician is hit when he leans out, hardly when he ducks, and the next one from him is the big one; the Radiologist circles ribs, skull or hand and hits there next; the table slides you one step in every turn, a right answer pushes it back one (a hard one two), all the way in is a bite; the magnet takes metal, someone's wedding ring first, and you get it all back when the fight ends; "Metal on Your Person" makes the table faster; losing puts you back in Procedure Room 1; you come to in the Control Room; FIT 5 each; every number and line
- Level 3's nine items, Claude's until KC says: names, words, lore and effects (`items` in `combat.json`), and where the 16 lie (`floor3.found`). Useful: Contrast Dye (next blockage stays lit 2.5 times as long), Lead Collar (30 shelter), Barium Swallow (75), Film Badge (Focus 30), Ear Plugs (nobody finds you for 40 seconds of walking). Useless: Call Bulb, Someone's Wedding Ring (new status, Metal on Your Person: every ride costs 1), Your X-Ray, Cut Wristband. They don't count toward the gold star, which stays the first 27
- Level 3's islands, Claude's until KC says: the twelve names and how they connect, the blockage puzzle (contrast shows the way for a moment, then you steer the wire from memory; 1 Vitality an injection, 8 to 13 for a wrong turn, easy to hard), and every word (`floor3` in `battle/combat.json`). Losing on level 3 wakes you on the table in Procedure Room 1. The Control Room is its station
- The guard and the post-it: Claude reads "everything" as every close-up on levels 1 to 3, not the 27 items.
- KC expected to go into the mirrors on level 2 as well (2026-12-25), so they follow level 1's rules: open from FIT 10, the first trip leads to the bill. Claude's until KC says: the order they lead in (Observation, Wash Station, East Hall, Gowning, and round again)
- The other side of level 2's mirrors is the lab (KC, 2026-12-25: "It needs to be the lab"). Claude's until KC says: the five places and their words (`hunt2` in `battle/combat.json`); gas instead of blood once you have the bill; and that a patient who already has the bill still gets one trip there, where the bill has been revised. That last find is a good place for one of the four rewards the bill promises
- The lever boards, Claude's until KC says: how hard each is (`TIERS` in `opening/levers.js`); harder in the order you do them, whichever lever you start with; from the third on, lettered switches in different rows move together; running out of flips takes 10 to 18 Vitality with a puff of gas, and gives the same board back; walking away keeps the board as you left it, so it can't be used to dodge that; if it knocks you out you wake at the elevator; a wrong code on any keypad takes 5 Vitality too; the key to the gates is always shown
- Level 2's music, Claude's until KC says: the boss song takes over from the walking song mid-bar, on the beat, because they are the same song; the violin stays clean in the fight; no backwards version of the boss song
- The people to talk to, Claude's until KC says: who the six are (KC drew them from Claude's prompt), that staff explain and patients tell lore, where they stand, every word they and the intercom say (`people` in `combat.json`), 2 Vitality a talk, 4 for a repeat, the intercom and 10 on the fifth in a row, and 2 on the bill for each talk. On level 2 too: the six (valve technician, sample courier, measurement nurse, healthy man, woman in the dome, two patients in one gown), their words, places and their own two intercom notices. High FIT up there is 40; a floor counts once you have heard "Leaving so soon?" from anyone at its elevator
- How the people move, Claude's until KC says: only after you have seen them once in their first place, only to places you have been, after 6 to 20 seconds out of view, and more often somewhere near you
- The creature in the tank, Claude's until KC says: the name (The Applicant); that it does whatever you did last (`copied()` in `battle.js`: a right answer comes back as hard as it was, a wrong one it gets wrong too, guard, heal and special item are copied); that it holds the handle of Area 4's lever, in Specimen Storage; that it leaves Whole Blood and no FIT, since level 2's 25 is all given out; every word.
- Level 3's enemies and creature, drawn by KC from Claude's prompts (2026-12-26). Claude's until KC says: the names and tricks: The Protection (first hit each turn barely gets through), The Double Exposure (attacks twice), The Negative (healing hurts), The Guide Wire (tighter every turn), The Contrast (everything you do burns a little), The Positioning (you can't run or guard), The Retake (hits can miss unless the answer was quick); The Outpatient, too long for the scanner, further out every turn: win before the face comes out, or wake on the first island
