THE SHAPE IT WANTS US IN — SNES prototype v19
PROTECTED DIFFERENCE

Open hospital_protected_difference_v19.sfc (or hospital_title.sfc) in an SNES
emulator. The title shows BUILD 19. Start from the title rather than loading a
save state from an older ROM. NTSC, real 4 MiB LoROM, native controller and SPC
music/effects. SAVE is intentionally disabled; progress persists throughout a
playthrough, including room returns, menus, mirrors and the descending landing.
Power cycling starts a new playthrough. Future saving/checkpoints are hooks.

CONTROLS
D-pad: move across the fixed isometric floor; diagonals are supported.
A: interact with nearby objects/doors/NPCs; confirm or advance dialogue.
B: return/cancel. START: PATIENT CHART. SELECT: WARD SURVEY.
Menus and scripted interfaces pause world simulation. Fresh presses are required
across transitions. L/R patient switching remains disabled. Patient Chart shows
only the active character's archived intake portrait, name and record.

The existing title, two EKG sweeps, authorization document, aggressive signature,
character selection, immediate half-speed biographies, movement designs and
sound/music systems are retained. Mara's shuffle preserves her anchored shape;
Daniel's head remains back; Morgan travels on her plate.

FIRST ROOM
The blanket, call box, scratched mirror and instrument trolley remain in place.
There is no bed. Complete the call-box dialogue to enable the first keypad.
A opens the Missing Entry keypad. D-pad navigates 1–9 / CLR,0,OK. A enters digits
or submits; B closes without unlocking. The two-digit field also accepts a
single-digit answer. Retries never charge additional health within that session.
The unlocked first door leads into Protected Difference's south corridor.

The trolley's Unlabeled Pill Cup can be collected once. In MEDICATIONS, select
EXAMINE, USE or RETURN. Examination and cancellation do not consume it. USE
requires confirmation, decrements once, closes the chart and shows the existing
red pulse/floating actual loss in the room before the administration response.
Its maximum-based effect, contents and concealed clinical label are retained.
Focus, FIT and attributes are not altered by it.

WING
Sixteen connected Protected Difference areas: the introductory room, south
corridor, central nurses' station, waiting, assessment, supply, medication store,
two patient rooms, maintenance passage, two containment rooms, treatment, Office
of the Ward Adjudicant, descending staircase and elevator landing. A seventeenth
screen marks the unfinished Interior Recognition boundary and provides return.
Three exploration branches, several loops, an optional patient-room dead end,
supply drawer discovery and unlockable shortcuts lead back toward the station.
Repeated patient-room numbers are intentional. Clinical room proportions vary.

Door markings:
P — PERMANENT: stays unlocked after solution.
R — RELOCKING: locks after a completed crossing, with keypad access on both sides.
X — RESETTABLE: remains open until a containment reset.
S — SCRIPTED: controlled by progression, never by an ordinary sequence answer.
Crossings place the patient safely inside the destination before fresh input.
Each door has a stable ID, persisted lock state and persisted generated puzzle.
Prevalidated constant-addition, increasing-difference and alternating-addition
rules choose small starting values/increments. All terms and answers fit 0–99.
Canceling never rerolls. Three session music slots currently share ONE supplied
keypad composition; there are not three distinct compositions yet.

Both containment rooms seal once on first entry, charge one Vitality, deliver an
intercom message and reset only resettable locks. Approach the local A release
panel and press A. No external item is needed. Permanent progress, the intro
exit, exploration, pickups, patient data, treatment flags and boss authorizations
survive. Reentering cannot repeat that room's reset or entry charge.

NURSES' STATION
This hub is encounter-free. The receptionist provides clinical guidance. The
clerk buys the Discarded Clip, showing quantity 1 and proceeds 4 before A confirms
or B cancels. The quantity and patient money update once. Quest records/tokens
are protected. Hospital dispensing/recovery positions cost no money and display
Not available while unfinished. The ending-money calculation is unimplemented.
NPCs are currently stationary, with accessible floor interaction anchors. The
placement schema reserves appearance conditions, waypoint and bounded-wandering
movement. NPC/world updates are gated off behind every interface.

WARD SURVEY
Before physically leaving the introductory room, the special single-square map
asserts THERE IS NOTHING BEYOND THE ROOM, even after its keypad is solved.
After leaving, the survey is generated from the same room rectangles, floor
proportions and door graph as the playable level. D-pad pans; B/SELECT returns.
The player marker projects the actual foot position into the top-down plan.
Explored rooms are ivory. Unknown interiors remain gray/hatched. Known locks
show # or =; architectural doors with unknown live state show ?. P/R/X/S mark
their categories. M/N/T/A/V/E identify mirrors, station, treatment, authority,
stairs and elevator. The cart/paperwork presentation appears only in menus.

The optional supply drawer contains a WARD DIRECTORY. It reveals this wing's
architecture, including shortcuts, without marking rooms visited, exposing
hidden pickups, revealing unknown live lock states or showing a future wing.
visited, layoutKnown and doorStateKnown are separate persistent arrays.

PATIENT DATA AND INVENTORY
Stable IDs: mara=0, daniel=1, morgan=2. Each starts at Vitality 50/100,
Focus 30/30, FIT 0%, money 0. Containment/Burden/Doubt are respectively
Mara 8/5/6, Daniel 5/8/6, Morgan 6/5/8. Combat effects are not invented.
The shared vitality_apply function clamps changes and uses the actual amount
for bar updates, red/green palette pulses, rising -X/+X and distinct sounds.
The silent heartbeat trace is independent of movement, and becomes a flatline
at zero. Focus and FIT have separate clamped setters.

MEDICATIONS retains the pill-label examination and confirmation flow. EQUIPMENT
shows that tools are absent and lists carried directory, salvage and quest
records; Up/Down selects a record and A examines it without consuming it.
items.json separates definitions from character quantities and pickup flags.
The Continuity Token has discovery, collection and reserved delivery flags for
the stable continuity_token hunt. Required objects cannot be sold. All quantities
and discoveries survive room returns and containment resets.

MIRRORS, TREATMENT AND AUTHORITY
Three rooms have the existing active-character mirror inspection. Left/Right
select the restrained LEFT/CENTER/RIGHT views, and B returns. The supplied current
reflection stage is retained; FIT-stage selection is reserved for additional
approved art. Frames/scratches stay fixed; the reflection remains clipped.
The overworld score continues through mirrors, menus and clinical screens.

Treatment displays the active character's reference-derived positioning,
monitoring, probe and response frames, followed by Treatment minigame pending.
It returns safely without charging a minigame cost, rewarding or completing
unfinished treatment. Success/damage/death hooks are reserved.

The office is labeled OFFICE OF THE WARD ADJUDICANT. Its preliminary entrance
prerequisite list is empty and configurable through named progression flags.
First entry seals provisionally, charges one Vitality, then charges the separate
NPC conversation cost. Dialogue leads into the wired-eye credential panels and
THE CHARGE NURSE development battle. The serious original ivory uniform,
charcoal apron, cosmetic skin numbers and white canvas straps are retained.
The idle cycle changes the straps while the body stays fixed. LINE CORRECTION
and POSITION MAINTAINED have reserved windup/strike/recovery asset hooks.
The separate 25%-health special is explicitly None. Defeat uses UNRAVEL,
COLLAPSE and STILL; it is not reused as a special attack.

COMBAT IS NOT IMPLEMENTED. Normal battle placeholders offer B: safe return /
escape and award no victory, damage, money, drops or progression. Ordinary
encounters have eight distinct stable definitions and silhouettes, configured
weights and future initiative/ability/focus/status/victory/escape/defeat/reward
hooks. A short restrained flash precedes their placeholder. Rolls occur only
during actual eligible wing movement, never at the station or behind screens.
Returning gives a movement cooldown and preserves the originating position.
An ordinary encounter cannot release a sealed containment room.

Development-only victory is explicit, never automatic. It permanently records
the Charge Nurse's defeat, opens the rear office exit and descending stairs,
and authorizes this floor's elevator. Escape/defeat cannot award these flags.
Returning to the office cannot restart a defeated boss. Resets cannot reverse
victory. The descending landing introduces Interior Recognition, then stops at
its marked development boundary with a usable return. The elevator offers only
authorized, implemented destinations; currently Protected Difference is the
only implemented destination. Its arrival is safely outside the lift. Travel
and destination selection add no health cost.

LIGHTS, AMBIENCE AND PARTICIPATION
Selected rooms have persistent switches. On/off changes appearance and applies
base encounter probability times 1.15 / 0.85, not percentage-point additions.
Switching does not roll an encounter. Paths, objects and exits remain readable.
Entry announcements and movement-based distant impacts, clicks, footsteps,
brief dimming and cosmetic wall changes have configured cooldown/probability
hooks. Cosmetic tile changes are queued for vblank and never change collision.
Reduced-flash state is reserved and can be inspected/toggled in developer mode.

Shared health costs:
1 Vitality per implemented minigame session (not per retry).
1 per NPC/service session (not per dialogue page or service panel).
1 per first entry to a containment room which seals the patient inside.
1 after every full stationary world minute, reset by actual movement.
The timer pauses in menus, dialogue, mirrors, puzzles, procedures, battles and
transitions. Interaction damage feedback occurs before its interface opens.
Costs can reach zero: the pending action aborts immediately, Participation
interrupted appears, and B returns to the title. Full defeat/checkpoint design
remains a development hook. Separate qualifying events may each incur a cost.

DEVELOPER CONTROLS (OPT-IN)
In the overworld, hold L+R and press SELECT to enable/show the inspector. It shows
room ID, last door/category/lock, visit/layout flags, boss/lift flags and lighting
modifiers. A toggles reduced flashes; B returns. Normal menus contain no debug
information. In an opted-in Charge Nurse placeholder, A grants DEVELOPMENT
VICTORY and shows its defeat sequence; X tests defeat; B escapes. These controls
exist for authoring/testing and are not a finished combat system.

SOURCE / FUTURE WORK
build.py builds the ROM. wing_data.py is the authoritative graph, stable IDs,
placements, rules, palettes and configurable progression/combat/drain hooks.
wing.py assembles the bank-$44/$68 runtime and tile assets. protected_difference.json
and wing_assets.json expose the generated geometry, persistent schemas and ROM
animation hooks. patient_data.json / items.json remain separate definitions.
Code banks were expanded without changing ROM size or the existing SPC scores.
The 4 MiB ROM includes native SNES graphics and audio; no browser runtime is used.

Build requirements: Python 3, Pillow, NumPy, SciPy; mido to regenerate the supplied
MIDI scores. If mido is unavailable, the builder reuses included, unchanged
spc.bin. Unzip the source with hospital_title/, upload/ and wing_refs/ as sibling
folders, then run python3 hospital_title/build.py. A private asset cache is
optional and can be removed; it is not required in the delivered source.

Verification uses Snes9x 1.61 controller/video/SPC tests. Reports cover all three
patients' wing routes, independent discovery, puzzles, both resets, exactly-once
sales and costs, mirrors, procedures, all enemy transitions, explicit boss
victory and safe boundary return. verify_wing_systems.py additionally checks
paused timers/audio, carried-item examination, zero-health interruption,
connected ROM collision rasters, reachable thresholds and 3,000 bounded puzzle
samples. Existing intro, pill/health and mirror regressions are retained.
