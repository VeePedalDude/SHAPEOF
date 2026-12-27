// Walking the ward, from the SNES ROM (Build 19). The first room is finished: call box, keypad, mirror, pill cup, door. Past it is the whole level, walked as one connected place around KC's painted Ward 03 (plan: tools/level/plan.json, code: ward.js).
// The patient chart and the ward survey (map) open from anywhere.
// opening.js hands this its tools (sound, screens, art). Words and numbers come from text.json.
window.FirstRoom = ({el, show, run, wait, sfx, music: play, art, text, calm, beat, sound, escape, hunt}) => async function room(sig, chosen, file = null, signature = '') {
// ---- values to tweak ----
const PROCEDURES = 2                          // treatments the patient can have on each level
const LOCK_EVERY = [35, 80]                   // seconds between doors locking on their own (only the X doors in plan.json)
const SPEED = 62, STRIDE = 11, UNEVEN = .62, AURA = 1.7          // UNEVEN: how fast you still are in one slipper. AURA: seconds a pulse of the status aura lasts. The rest is from the walk test
const KEYPAD_COST = 1, KEYPAD_WRONG = 5, IDLE_MOST = 3          // Vitality: each time the keypad is opened; each wrong code; and standing still gives or takes 1 to this much, by luck
const IDLE_SECONDS = 60, PULSE = .8           // how long a health change shows
// Where things are, on the room's 512 x 453 grid: hit = what you tap, near = where it can be used from, go = where a tap walks to
const FIRST = {
  cup:    {label: 'Unlabeled pill cup', hit: [196,150,268,234], near: [220,262,296,323], go: [250,284], on: () => my.cup},
  mirror: {label: 'Mirror',   hit: [148,146,190,246], near: [158,262,219,323], go: [190,288], on: () => true},
  call:   {label: 'Call box', hit: [86,122,134,196],  near: [80,258,157,319],  go: [120,288], on: () => true},
  keypad: {label: 'Keypad',   hit: [372,86,476,276],  near: [386,283,466,347], go: [418,308], on: () => my.lamp && !my.open},
  door:   {label: 'Door',     hit: [372,86,476,276],  near: [386,283,466,347], go: [424,306], on: () => my.open},
}
// -------------------------
const FOOT = [[78,111],[80,111],[92,111]], ROOM = [512, 453], K = 512/1333, NAME = ['Mara', 'Daniel', 'Morgan'][chosen], low = NAME.toLowerCase()
const FLOOR1 = [[256,204],[474,302],[256,414],[38,291]], BLOCK1 = [{x:229,y:215,rx:46,ry:23},{x:290,y:217,rx:28,ry:14}], ARRIVE1 = [420, 306]
const w = Ward.start(), L = Ward.L, V = Ward.PAINTED, S = Ward.S, cam = {x: 0, y: 0, k: 1, ox: 0, oy: 0}     // where you are, what you've seen, every door
let THINGS = FIRST, FLOOR = FLOOR1, BLOCK = BLOCK1, twin = false, ward = false, lockIn = 60, mark = null
const inside = (x, y) => FLOOR.every((a, i) => { const b = FLOOR[(i+1)%4]; return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]) >= 0 })
const free = (x, y) => F === 3 && ward ? isles.free(x, y) && !standing(...isles.tile(x, y)) : F === 2 && ward ? lab.free(x, y) && !tanked(x, y) && !standing(...lab.tile(x, y)) : ward ? Ward.free(x, y, w.doors) && !standing(...Ward.tile(x, y)) : inside(x, y) && BLOCK.every(b => ((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2 >= 1)
const within = ([a, b, c, d], x, y) => x >= a && x < c && y >= b && y < d
const my = {...text.stats[chosen], called: false, lamp: false, open: false, cup: true, pills: 0, keys: [], level: 1, treated: 0, improved: false, spent: 0, jars: 0, deposit: 0, looked: 0, peeked: 0, spoke: 0, gathered: 0, gold: false, revised: false, hired: false, cleared: false, imaged: false, exposed: false, read: false, dosed: false, rooms2: false, status: [], beaten: false, lift: 0, items: {}, xp: 0, mask: 0, cool: 0, found: new Set(), met: false, itemized: false, split: false, asleep: false, gift: ['containment', 'burden', 'doubt'][chosen]}          // this visit; record() writes it to a file. status = negative effects, items = how many of each, gift = the number that grows fastest, lift = the level the elevator key opens (0 = no key)
my.run = Math.random().toString(36).slice(2); my.log = {}; my.bill = (k, n = 1) => { my.log[k] = (my.log[k] || 0)+n }          // the hidden debt: how often you did each thing. Prices are in combat.json, so the sum can change without touching this
const me = {x: 256, y: 320, right: false, back: false}, keys = new Set()
let route = [], held = null, target, want, dist = 0, stride = 0, z = 1, size = '', busy = 0, idle = 0, near = null, hit = null, clock = 0, leave
const WALK = {1: 'room', 2: 'returning', 3: 'returning'}          // the walking song on each floor
let hall = 'room'; const music = n => play(n === 'room' ? hall : n)          // each floor walks to its own song
const hz = {signal: sig}, C = text.combat, B = Battle({el, wait, sfx, music, art, calm, beat: sound.beat, star: () => star()}); let roam = 0, rolled = 0
const charges = () => Object.keys(C.debt.prices).filter(k => my.log[k] >= 1).map(k => { const [name, price] = C.debt.prices[k], n = Math.floor(my.log[k]); return {name, n, sum: Math.ceil(n*price)} }), owed = () => charges().reduce((a, q) => a+q.sum, 0)          // owed() is what the ending will ask for

const cv = el('canvas', {tabIndex: 0, 'aria-label': 'Hospital ward. Arrow keys walk, Enter uses what is nearby, C opens the patient chart, M opens the ward survey.'}), pulse = el('canvas', {width: 264, height: 52})
const bar = el('div', {className: 'bar'}), num = el('span'), vit = el('div', {className: 'vit', role: 'img'}, pulse, bar, num), act = el('button', {className: 'act'}), hint = el('p', {className: 'foot', textContent: 'Hold a finger on the floor or use the arrow keys to walk'})
const back = el('button', {className: 'back', textContent: 'Return to title'}), chartB = el('button', {className: 'open-chart', textContent: 'Patient chart'}), mapB = el('button', {className: 'open-chart open-map', textContent: 'Ward survey'}), sign = el('p', {className: 'where', role: 'status'}), ills = el('button', {className: 'ills', 'aria-label': 'Negative status. Open the patient chart', hidden: true})
const table = Inspect({el, file: sound.file, calm, sfx})          // the light table for Inspect: inspect.js
// The first 27 things there were to inspect. Look at all of them and you are given a gold star (KC). my.looked is one bit for each, in this order: never change it, and never add to it
const LOOKS = ['broth', 'saline', 'salts', 'wipe', 'opinion', 'slip', 'block', 'badge', 'tooth', 'shard', 'clip', 'token', 'slipper', 'form', 'sticker', 'transfusion', 'ampoule', 'adrenaline', 'broad', 'filter', 'airjar', 'glove', 'control', 'hairnet', 'placebo', 'pill', 'lift'], count = v => { let n = 0; while (v) { n += v&1; v >>>= 1 } return n }
let starred = false; const star = () => el('img', {className: 'goldstar', src: sound.file('inspect/star.webp'), alt: 'Gold star'})
function looked(k) {                                     // marks it, and says how far along you are
  const i = LOOKS.indexOf(k); if (i < 0) return []; const n = LOOKS.length, was = count(my.looked); if (!my.gold) my.looked |= 1 << i; const now = my.gold ? n : count(my.looked)
  if (now === n && !my.gold) { my.gold = starred = true; my.looked = 0; setTimeout(() => sfx('success', 1.4), 900); return [star(), ...C.gold.lines.map(t => el('p', {className: 'lore', textContent: t}))] } return [el('p', {className: 'looked', textContent: my.gold ? 'Inspected. All of them.' : `Inspected: ${now} of ${n}`})]
}
// Looking closer at the furniture. my.peeked is one bit for each, in this order: only add to the END. Once levels 1 to 3 are all in here, seeing every one of them by the end of level 3 brings the guard (KC; see docs/DECISIONS.md)
const PEEKS = ['scope', 'tank', 'box', 'suits', 'drain', 'fridge', 'screen', 'hollow', 'drawer', 'under', 'drip', 'curtain', 'jars', 'fingers', 'tools', 'crate', 'stool', 'papers', 'tunnel', 'lightbox', 'sono', 'glass', 'eye', 'syringe', 'aprons', 'sheet', 'hand'], KINDS3 = {ct: 'tunnel', mri: 'tunnel', films: 'lightbox', echo: 'sono', desk: 'glass', xray: 'eye', injector: 'syringe', stretcher: 'sheet', files: 'hand', shield: 'aprons'}, KINDS = {bench: 'scope', tank: 'tank', glove: 'box', rack: 'suits', fridge: 'fridge', desk: 'screen', bed: 'hollow', files: 'drawer'}
const closer = k => layer('chart closer', (o, ok) => {
  my.peeked |= 1 << PEEKS.indexOf(k); const q = C.closer[k], done = el('button', {textContent: 'Step back', onclick: () => { sfx('cursor_click'); ok() }}); o.style.setProperty('--tray', `url(${art.tray.src})`)
  o.append(el('div', {className: 'paper', style: `background-image:url(${art.paper.src})`}, el('div', {className: 'page'}, el('h3', {textContent: q.name}), Object.assign(table.show(k), {ariaLabel: q.name}), ...q.lore.map(t => el('p', {className: 'lore', textContent: t})), done))); done.focus({preventScroll: true}); return () => done.click()
})
const cabin = Cabin({el, file: sound.file, calm, sfx, sound, wait, sig})          // the elevator, from the inside: cabin.js
let F = 1; const lab = Lab({el, art, calm, file: sound.file, sound, sfx, sig}), isles = Isles({el, art, calm, file: sound.file, sig}), up = () => F === 3 ? isles : lab          // F: which floor of the hospital you are on. Floor 2 is lab.js, floor 3 is isles.js; up() is the one you are on
// the people you can talk to, by floor. bit: their place in my.spoke
const PEOPLE = {1: text.combat.people, 2: text.combat.people2, 3: {list: [], spots: [], moves: [9, 9]}}, place3 = {1: (...p) => Ward.at(...p), 2: (...p) => lab.at(...p), 3: (...p) => isles.at(...p)}, everyone = {}; for (const n of [1, 2, 3]) everyone[n] = PEOPLE[n].list.map((q, i) => { const [x, y] = place3[n](...q.at); return {...q, x, y, bit: i+(n-1)*6, home: q.at, met: false, away: 0, wait: 0} })
const TANK = text.combat.applicant, tanked = (x, y) => { const [a, b] = lab.tile(x, y); return Math.hypot(a-TANK.at[0], b-TANK.at[1]) < 1.15 }          // the creature in the tank on level 2
const folks = () => everyone[F], spotted = p => place3[F](...p), standing = (a, b) => folks().some(q => Math.hypot(a-q.at[0], b-q.at[1]) < (q.id === 'oldman' ? .85 : .6))
let g = cv.getContext('2d'); const lamps = Light(L, art, S, calm, el); let glows = []; const amb = Ambience({...sound, sig}), own = Sounds({...sound, sig}), snd = (k, old, v = 1) => { if (!own.play(k, v) && old) sfx(...old) };          // snd: KC's sound if it is there, the old one if not
 let away = false, beyond = false
music('room')
const s = await show('room', sig, cv, vit, ills, hint, act, back, chartB, mapB, sign), p = pulse.getContext('2d')

// ---- health ----
function readout() { const f = my.current_vitality/my.maximum_vitality; bar.style.backgroundSize = f*100+'% 100%'; vit.classList.toggle('low', f < .26); num.textContent = `${my.current_vitality}/${my.maximum_vitality}`; vit.setAttribute('aria-label', `Vitality ${my.current_vitality} of ${my.maximum_vitality}`) }
let listed = null; function symptoms() { const q = my.status.join(); if (q === listed) return; listed = q; ills.hidden = !q; ills.replaceChildren(...my.status.map(k => el('span', {textContent: C.statuses[k].name, style: `--ill:${C.statuses[k].color}`}))) }          // the list under the bar
async function health(change) {                       // returns false when it runs out
  const was = my.current_vitality; my.current_vitality = Math.max(0, Math.min(my.maximum_vitality, was+change)); const real = my.current_vitality-was; readout()
  if (real) { sfx(real < 0 ? 'damage' : 'restore', 1.5); hit = {n: real, t: clock}; await wait(PULSE, sig); hit = null }
  if (B.returned(my, C)) { sfx('restore', 1.6); readout(); await say('Continuity', C.store.back) }
  return my.current_vitality > 0
}
async function interrupted() { await say('Continuity / Interruption', ['Participation interrupted.']); leave() }

// ---- overlays: the world waits while one is open ----
async function layer(cls, build) {
  busy++; keys.clear(); target = want = null; const old = document.activeElement
  const o = el('div', {className: 'over '+cls, role: 'dialog', 'aria-modal': 'true'}); s.append(o); [...s.children].forEach(c => c !== o && (c.inert = true))
  const gone = new AbortController()
  try { return await new Promise((ok, no) => {
    sig.addEventListener('abort', () => no(sig.reason), {once: true}); const close = build(o, ok)                 // build gives back what the X should do
    o.append(el('button', {className: 'shut', 'aria-label': 'Close', textContent: '\u2715', onclick: close}))
    if (cls !== 'talk') o.addEventListener('click', e => { if (e.target === o) close() })                         // a tap beside the menu closes it too
    addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); close() } }, {signal: gone.signal})
  }) }
  finally { gone.abort(); o.remove(); const top = s.querySelector('.over:last-of-type'); [...s.children].forEach(c => c.inert = top ? c !== top : false); busy--; idle = 0; (old?.isConnected && !old.inert ? old : cv).focus({preventScroll: true}) }
}
const sheet = (...kids) => el('div', {className: 'clipboard'}, el('img', {src: art.clip.src, alt: ''}), ...kids)
const say = (title, pages, turn) => layer('talk', (o, ok) => {
  let i = 0; const head = el('strong', {textContent: title}), body = el('p'), count = el('small'), b = el('button', {}, sheet(head, body, count))
  const put = () => { count.textContent = pages.length > 1 ? `${i+1}/${pages.length}` : ''; body.textContent = pages[i]; turn?.(i) }
  b.onclick = () => { sfx('paper_turn', .8); if (++i < pages.length) put(); else ok(true) }
  o.append(b); put(); b.setAttribute('aria-live', 'polite'); b.focus({preventScroll: true})
  return () => { sfx('paper_turn', .8); ok(false) }
})

// ---- the call box, after it has said its piece: each press costs, and ten in a row is an incident ----
let nags = 0, spoke = 0
async function nag() {
  const Q = C.callbox; my.bill('call'); sfx('button_press'); nags++; Speech.ready('', Q.pages.length)
  if (nags < Q.presses) { if (!await health(-Q.cost)) await interrupted(); return }
  nags = 0; music(''); sfx('rejection', 1.6); try { await say(Q.title, Q.pages, i => Speech.say(i)) } finally { Speech.stop() }
  music('room'); if (!await health(-Q.penalty)) await interrupted()
}
// ---- nobody is ever seen walking (KC): once you have met someone and looked away, they are somewhere else ----
const inSight = (x, y) => Math.abs(x-cam.x)*cam.k < innerWidth/2+110*cam.k && y-cam.y > -innerHeight/2/cam.k-90 && y-cam.y < innerHeight/2/cam.k+190          // a little more than the screen shows, for shadows and reflections
function drift(dt) {
  const P = PEOPLE[F], all = P.gather, high = all && my.fit >= all.fit, room = F === 2 ? lab.space : Ward.space, mine = folks(); for (const [i, q] of mine.entries()) {
    const spot = all?.at[i], due = high && my.spoke>>q.bit&1; if (due && q.at === spot) { q.met = true; continue }          // at high FIT, everyone you have spoken to goes to the Elevator Landing and waits there (KC)
    if (inSight(q.x, q.y)) { q.met = true; q.away = 0; q.wait = P.moves[0]+Math.random()*(P.moves[1]-P.moves[0]); continue }
    if ((!q.met && !due) || (q.away += dt) < q.wait) continue
    if (due) { if (!inSight(...spotted(spot))) { q.at = spot; [q.x, q.y] = spotted(spot) } continue }
    const can = [...P.spots, q.home].filter(([a, b]) => (a !== q.at[0] || b !== q.at[1]) && w.seen.has(room(a, b)) && !inSight(...spotted([a, b])) && mine.every(o => o === q || Math.hypot(o.at[0]-a, o.at[1]-b) > 5)), far = p => { const [x, y] = spotted(p); return Math.hypot(x-me.x, (y-me.y)*2) }
    q.away = 0; if (!can.length) continue; const one = can[Math.floor(Math.random()*can.length)], two = can[Math.floor(Math.random()*can.length)]; q.at = far(one) < far(two) ? one : two; [q.x, q.y] = spotted(q.at)          // the nearer of two: you should run into them again
  }
}
// ---- people to talk to (KC): staff explain the game, patients explain the rest and don't agree. They all hurt you, and going on at the same one brings the intercom, in the call box's voice ----
let row = 0, whom = '', reaching = ''; const heard = {}
function meetable() { for (const q of folks()) THINGS['who_'+q.id] = {label: 'Talk', get hit() { return around(q.x, q.y, 34, 120, 34, 16) }, get go() { return spotted([q.at[0]-.2, q.at[1]+1.25]) }, near: (u, v) => close(THINGS['who_'+q.id].go, 62)(u, v), on: () => true, use: () => chat(q)} }          // worked out each time: they don't stay put
const leaning = q => reaching === q.id && me.x > q.x+6, figure = (q, i, T) => c => {          // they breathe, and lean in when they have hold of you
  const u = Math.sin(T*(1.1+i*.07)+i*2)*.8+(q.kind.endsWith('patient') && Math.sin(T*.43+i*2.1) > .99 ? Math.sin(T*46) : 0); c.save(); if (leaning(q)) { c.translate(130, 0); c.scale(-1, 1) } c.drawImage(F === 2 ? art.lab_people : art.people, q.frame*130, (reaching === q.id)*150, 130, 141, 0, -u, 130, 141+u); c.restore()
}
const POSE = el('canvas', {width: 130, height: 150}), pose = (q, i) => { const c = POSE.getContext('2d'); c.clearRect(0, 0, 130, 150); figure(q, i, 0)(c); return POSE }          // one of them, by themselves, to see where their feet are
const people2 = () => folks().flatMap((q, i) => !inSight(q.x, q.y) ? [] : [{r: [q.at[0]-.35, q.at[1]-.35, q.at[0]+.35, q.at[1]+.35], draw(g) { const T = calm.matches ? 0 : clock, X = q.x-(leaning(q) ? 58 : 72), Y = q.y-140; g.save(); { const turn = leaning(q), low = reaching === q.id; Touch(g, q.id+(low ? turn ? 'l' : 'r' : ''), pose(q, i), [0, 0, 130, 150], 130, 150, X, Y, .85) } Glow.person(g, 130, 150, X, Y, figure(q, i, T), up().tints(q.x, q.y)); g.restore() }}])          // on level 2, lit by the seams and the gas
async function chat(q) {
  const P = PEOPLE[F], N = P.notices[q.kind], down = async n => await health(-n) || (await wake(), false); if (whom !== q.id) { whom = q.id; row = 0 }
  my.bill('talk'); my.spoke |= 1 << q.bit; row++; Speech.ready('_'+q.kind, N.pages.length); reaching = q.id; me.right = q.x > me.x; me.back = q.y < me.y; sfx('daniel_step', .5)
  try {
    await wait(.35, sig)
    if (row >= P.presses) { row = 0; music(''); sfx('rejection', 1.6); try { await say(N.title, N.pages, i => Speech.say('_'+q.kind+i)) } finally { Speech.stop() } music('room'); await down(P.penalty); return }
    const over = row > q.says.length; if (!await down(over ? P.again : P.touch)) return
    if (P.gather?.at.includes(q.at) && folks().every(o => my.spoke>>o.bit&1)) { my.gathered |= 1 << F-1; return await say(q.name, [P.gather.says]) }          // you have spoken to all of them, and here they all are (KC). gathered: one bit for each floor where you have heard it. All six floors will earn the Public Speaking Badge, for the final boss (KC); not built, floors 3 to 6 don't exist yet
    if (over) return await say(q.name, [q.again]); const n = heard[q.id] || 0; heard[q.id] = (n+1)%q.says.length; await say(q.name, q.says[n])
  } finally { reaching = '' }
}
const Speech = (() => {                                  // the robot voice, one file to a page: voice0, voice_staff0, voice_patient0 and so on (tools/opening/make_voice.py). Only with sound on; the words are always on screen
  const got = {}; let src = null, turn = 0, watch
  const load = i => got[i] ||= fetch(sound.file(`voice${i}.mp3`)).then(q => q.arrayBuffer()).then(q => sound.ctx().decodeAudioData(q)).catch(e => { delete got[i]; console.warn(e) })
  const stop = () => { turn++; clearInterval(watch); try { src?.stop() } catch {} src = null }
  return {stop, ready: (kind, n) => { if (sound.isOn()) for (let i = 0; i < n; i++) load(kind+i) }, async say(i) { stop(); if (!sound.isOn()) return; const mine = turn, buf = await load(i); if (!buf || mine !== turn || !sound.isOn()) return; const c = sound.ctx(); src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start(); spoke++; watch = setInterval(() => sound.isOn() || stop(), 200) }}
})()
sig.addEventListener('abort', () => Speech.stop())

// ---- things in the room ----
const use = {
  async call() {
    if (my.called) return nag()
    my.bill('call'); sfx('button_press'); await say(text.call.title, text.call.pages, i => { if (i === text.call.pages.length-1) { my.lamp = true; sfx('success') } })
    if (my.lamp) my.called = true                      // closed early: it can be picked up again
  },
  async cup() {
    my.bill('pickup'); my.cup = false; my.pills = 1; sfx('plastic', 1.4); await say('Belongings / Receipt', [`${text.pill.name} added to Belongings.`])
  },
  mirror: () => mirror(),
  keypad: () => keypad(text.puzzle, () => { my.open = true }),
  door: () => travel(true),
}
// ---- FIT: insight. It shows more of the hospital, and more of what the hospital has done to you ----
const stage = () => Math.floor(my.fit/25), fading = {}
const mirror = to => layer('mirror', (o, ok) => {        // the reflection follows FIT: KC's twelve pictures. Gives back true for stepping through
    my.bill('mirror'); sfx('cursor_click'); let lean = 0; const n = stage(), face = el('img', {src: art['mirror_'+low+(n || '')].src, alt: `${NAME}'s reflection`+['', ', changing', ', changed', ', barely recognizable', ', finished'][n]}), frame = el('div', {className: 'frame'+(n ? ' staged' : '')}, el('div', {}, face), el('img', {src: (n ? art.mirror_frame : art['glass_'+low]).src, alt: ''}))
    const go = d => { const n = Math.max(-1, Math.min(1, lean+d)); if (n !== lean) { lean = n; sfx('cursor_click') } face.style.transform = `translateX(${-lean*2.6}%)`; frame.style.setProperty('--shine', [.72, 1, .86][lean+1]) }
    const L = el('button', {textContent: 'Lean left', onclick: () => go(-1)}), R = el('button', {textContent: 'Lean right', onclick: () => go(1)}), B = el('button', {textContent: 'Return', onclick: () => { sfx('cursor_click'); ok() }})
    const T = to && my.fit >= C.fit.portal ? el('button', {className: 'through', textContent: 'Step through', onclick: () => { sfx('restore', 1.4); ok(true) }}) : null; o.append(frame, el('div', {className: 'row'}, L, B, R, ...(T ? [T] : []))); (T || B).focus()
    o.onkeydown = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); if (e.key === 'b') B.click() }
    return () => B.click()
})
// ---- the other side (hunt.js): a red mirror takes you there, every time (KC). Coming back, you step out of the next mirror ----
const searched = {1: new Set(), 2: new Set(), 3: new Set()}            // where you have already looked in there, if you left before you were done
const DONE = {1: 'cleared', 2: 'revised', 3: 'imaged'}, emptied = n => n > 1 ? !!my[DONE[n]] : !!(my.cleared || (my.itemized && !my.revised && !my.imaged)), finished = () => [1, 2, 3].filter(emptied).length, holds = id => finished() > 1+C.finds.list.findIndex(q => q.id === id)          // floors whose other side is finished: the first gives the bill, each one after it the next of the finds, whatever order you do the floors in. (files from before 2026-12-26 have no 'cleared')
async function other() {
  const was = document.activeElement; busy++; keys.clear(); target = want = null; route = []; music(''); s.classList.add('dark'); await wait(.45, sig); beyond = away = true
  try { const here = F; await hunt({parent: s, floor: F, seen: searched[F], words: {...C.hunt, ...(C['hunt'+here] || {}), ...(finished() ? {found: C.finds.another} : {})}, done: emptied(F), find: (n => n ? C.finds.list[n-1] || null : {id: 'bill', name: C.hunt.bill.item})(finished()), taken: async () => { const n = finished(); my.bill('pickup'); my.cleared = emptied(1); my[DONE[here]] = true; if (n) { const q = C.finds.list[n-1]; await say(q.name, q.lines || ['PLACEHOLDER. Still to come.']) } else { my.itemized = true; await invoice() } }}) } finally { beyond = away = false; busy--; s.classList.remove('dark'); if (!sig.aborted) music('room'); if (was?.isConnected) was.focus({preventScroll: true}) }
}
const invoice = () => layer('invoice', (o, ok) => {      // the bill: every charge so far, and what you have been charged for but never got
  const Q = C.hunt.bill, row = (a, b, c = '') => el('li', {className: c}, el('span', {textContent: a}), el('i'), el('b', {textContent: b})), rows = charges(), done = el('button', {textContent: 'Fold', onclick: () => { sfx('paper_turn', .8); ok() }}); sfx('paper_turn')
  o.style.setProperty('--paper', `url(${art.paper.src})`); o.append(el('div', {className: 'slip-long', tabIndex: 0}, el('h2', {textContent: Q.title}), el('p', {textContent: `${NAME.toUpperCase()} / ${Q.head}`}), el('ul', {}, ...rows.map(q => row(`${q.name}, ${q.n}`, q.sum)), row(Q.total, owed(), 'sum')), el('h3', {textContent: Q.also}), el('ul', {}, ...Q.unreceived.map((k, i) => finished() > i+1 ? row(k, Q.got) : row(k, Q.not, 'missing'))), el('p', {textContent: Q.foot})), done); done.focus(); return () => done.click()
})
const look = m => through(m.to, () => { const t = L.mirrors.find(q => q.id === m.to); return Ward.at(t.a, t.b+1.2) })
const LOOP2 = [2, 0, 3, 1], look2 = i => through(true, () => THINGS['glass'+LOOP2[i]].go)          // level 2: Observation > Wash Station > East Hall > Gowning > Observation
async function through(to, out) {
  if (await mirror(to) !== true) return; await other(); s.classList.add('dark'); sfx('dub', 1.6); await wait(.45, sig)
  ;[me.x, me.y] = out(); cam.x = me.x; cam.y = me.y; me.back = false; me.right = true; near = null; await wait(.2, sig); s.classList.remove('dark')
}
async function fit(n, why) {
  const was = stage(), before = my.fit; my.fit = Math.min(100, my.fit+n); sfx('mechanical_unlock', 1.4); const lines = [why, `FIT ${my.fit}%.`]
  const doors2 = F === 2 ? ['twin', 'store'].filter(k => before < C[k].fit && my.fit >= C[k].fit) : []; if (doors2.length) { doors2.forEach(k => fading[k] = 1); lines.push('The ward has made room for you.') }
  const fresh = F > 1 ? [] : L.secrets.filter(q => q.fit > before && q.fit <= my.fit); if (fresh.length) lines.push('The ward has made room for you.'); if (before < C.fit.portal && my.fit >= C.fit.portal) lines.push('The mirrors are open.'); if (stage() > was) lines.push('A red wristband has been issued.')
  await say('Adaptation', lines); for (const q of fresh) { Ward.shown.add(q.id); fading[q.id] = 1 } if (stage() > was) await mirror()
}
const ask = (title, words, options) => layer('talk care', (o, ok) => { const b = options.map((t, i) => el('button', {textContent: t, onclick: () => { sfx('button_press'); ok(i) }})); o.append(el('div', {className: 'note'}, sheet(el('strong', {textContent: title}), el('p', {textContent: words})), el('div', {className: 'row'}, ...b))); b[0].focus(); return () => ok(-1) })
async function station(at = 'Nurses Station') {                               // basic care only: everything past this share has to be found
  sfx('button_press'); const offers = ['Request care', 'Save file', ...(my.asked ? ['Request statement'] : []), 'Step back'], pick = offers[await ask(at, 'Your continued presence has been recognized. Consult the directory before interpreting absence as an exit.', offers)]
  if (pick === 'Save file') return record(); if (pick === 'Request statement') return statement(); if (pick !== 'Request care') return; my.bill('care')
  const n = Math.round(my.maximum_vitality*C.station.care)-my.current_vitality; if (n <= 0) return say(at, ['You are well enough to continue.', 'Further care must be found.'])
  busy++; try { await health(n) } finally { busy-- } await say(at, ['Basic care has been provided.', 'Further care must be found.'])
}
// ---- the file: the only place a run is kept. save.js turns it into a code ----
const FLAGS = ['met', 'beaten', 'improved', 'asked', 'rooms', 'directory', 'cup', 'itemized', 'split', 'asleep', 'dosed', 'rooms2', 'gold', 'revised', 'hired', 'cleared', 'imaged', 'exposed', 'read'], doings = () => Object.entries(my.log).reduce((a, [k, n]) => a+(k === 'step' ? 0 : n), 0); let filed = 0          // filed = how much had been done at the last save
const doorsOf = (n, q) => n === 3 ? {locked: isles.vessels.filter(v => !v.open).map(v => v.id), known: isles.vessels.filter(v => v.ridden).map(v => v.id)} : n === 2 ? {locked: lab.gas.filter(q => q.on).map(q => q.id), known: lab.gas.filter(q => q.known).map(q => q.id)} : {locked: q.doors.filter(d => d.locked).map(d => d.id), known: q.doors.filter(d => d.known).map(d => d.id)}
const others = () => [1, 2, 3].filter(n => n !== F && kept[n]).map(n => { const k = kept[n]; return {ward: n, keys: k.keys, treated: k.treated, improved: k.improved, seen: [...k.w.seen], found: [...k.found], ...doorsOf(n, k.w)} })
const written = () => Files.pack({others: others(), who: chosen, ward: F, name: signature, level: my.level, xp: my.xp, vitality: my.current_vitality, focus: my.current_focus, money: my.money, fit: my.fit, pills: my.pills, treated: my.treated, lift: my.lift, flags: FLAGS.filter(k => my[k]), status: my.status, keys: my.keys, ...doorsOf(F, w), seen: [...w.seen], found: [...my.found], items: {...my.items, cooldown: my.cool, spent: my.spent, jars: my.jars, deposit: my.deposit, looked: my.looked, peeked: my.peeked, spoke: my.spoke, gathered: my.gathered}, log: my.log})
async function record() {
  const old = Files.read(chosen); let keep = true; if (old && old.run !== my.run) { const n = await ask('Another file', `${NAME} already has a file here: Level ${old.file.level}, FIT ${old.file.fit}%. Replace it?`, ['Replace it', 'Keep it']); if (n < 0) return; keep = n === 0 }
  my.bill('save'); const code = written(), kept = keep && Files.keep(chosen, code, my.run); filed = doings(); sfx('pen_scratch', 1.2)
  await layer('talk care slip', (o, ok) => {
    const words = el('p', {role: 'status', textContent: kept ? 'Your file is current. Retain this code for your records.' : 'Your file is current. It is not kept on this device. Write this code down to continue.'}), out = el('output', {className: 'code', tabIndex: 0, 'aria-label': 'Code', textContent: Files.pretty(code)}), done = el('button', {textContent: 'Done', onclick: () => { sfx('button_press'); ok() }})
    const copy = el('button', {textContent: 'Copy code', onclick: async () => { let fine = false; try { await navigator.clipboard.writeText(Files.pretty(code)); fine = true } catch { const q = getSelection(), a = document.createRange(); a.selectNodeContents(out); q.removeAllRanges(); q.addRange(a); try { fine = document.execCommand('copy') } catch {} } sfx(fine ? 'success' : 'rejection', .7); copy.textContent = fine ? 'Copied' : 'Select and copy' }})
    o.append(el('div', {className: 'note'}, sheet(el('strong', {textContent: 'Continuity record'+(signature.trim() ? ' / '+signature.trim() : '')}), words, out), el('div', {className: 'row'}, copy, done))); done.focus(); return () => done.click()
  })
}
function restore(f) {                                    // a file, back into the run. You wake where you left it: at the nurses station
  const T = C.tuning, base = text.stats[chosen], up = f.level-1; Object.assign(my, {level: f.level, xp: f.xp, maximum_vitality: base.maximum_vitality+up*T.level_vitality, maximum_focus: base.maximum_focus+up*T.level_focus, money: f.money, fit: Math.min(100, f.fit), pills: f.pills, treated: f.treated, lift: f.lift, status: [...f.status], keys: [...f.keys], items: {...f.items}, cool: f.items.cooldown || 0, spent: f.items.spent || 0, jars: f.items.jars || 0, deposit: f.items.deposit || 0, looked: f.items.looked || 0, peeked: f.items.peeked || 0, spoke: f.items.spoke || 0, gathered: f.items.gathered || 0, found: new Set(f.found), called: true, lamp: true, open: true}); my.current_vitality = Math.max(1, Math.min(my.maximum_vitality, f.vitality)); my.current_focus = Math.min(my.maximum_focus, f.focus)
  for (const k of ['containment', 'burden', 'doubt']) my[k] = base[k]+up*(k === my.gift ? 2 : 1); for (const k of FLAGS) my[k] = f.flags.includes(k); Object.assign(my.log, f.log)
  const one = f.ward === 1 ? f : f.others.find(q => q.ward === 1), two = f.ward === 2 ? f : f.others.find(q => q.ward === 2), three = f.ward === 3 ? f : f.others.find(q => q.ward === 3); w.left = true; w.plan = my.directory; lab.down = my.split; isles.here.technician.down = my.exposed; isles.here.radiologist.down = my.read; lab.napping = my.asleep
  if (one) { one.seen.forEach(q => w.seen.add(q)); for (const d of w.doors) { d.locked = one.locked.includes(d.id); d.known = one.known.includes(d.id) } } for (const q of L.secrets) if (q.fit <= my.fit) Ward.shown.add(q.id)
  if (my.beaten) absent(); const own = o => ({keys: [...o?.keys || []], found: new Set(o?.found), treated: o?.treated || 0, improved: o === f ? my.improved : !!o?.improved}), mine = own(f)
  if (two) for (const q of lab.gas) { q.on = two.locked.includes(q.id); q.k = q.on ? 1 : 0; q.known = two.known.includes(q.id); q.board = null }
  if (three) for (const v of isles.vessels) { v.open = !three.locked.includes(v.id); v.k = v.open ? 1 : 0; v.ridden = three.known.includes(v.id); v.board = null }
  for (const [n, q] of [[2, two], [3, three]]) if (q && n !== f.ward) kept[n] = {w: {here: '', seen: new Set(q.seen), plan: false, trail: new Set(), doors: []}, ...own(q)}
  if (f.ward > 1) { Object.assign(my, own(one)); floor(f.ward); f.seen.forEach(q => w.seen.add(q)); Object.assign(my, mine); if (f.ward === 3) enter3('desk'); else enter(...DESK2) }
  else { place(true); [me.x, me.y] = Ward.pt(V.desk.go); cam.x = me.x; cam.y = me.y }
  delete my.items.cooldown; for (const k of ['spent', 'jars', 'deposit', 'looked', 'peeked', 'spoke', 'gathered']) delete my.items[k]; me.back = true; filed = doings()
}
const absent = () => { L.planes[L.nurse_i[0]] = ['p', -1e9]; L.blocks[L.nurse_i[1]] = [1e9, 1e9, 0, 0]; L.blocks.push(...L.lying) }          // the Charge Nurse no longer stands in the way. She lies in it
async function statement() {                             // the only place the debt can be read. One charge to a page, the total last, and asking is a charge too. Then you have to ask all over again
  my.asked = false; my.bill('statement'); await say('Statement of account', [...charges().map(q => `${q.name}, ${q.n}: ${q.sum}`), `Amount owed: ${owed()}.`, C.debt.end])
}
async function keypad(q, opened) {
  my.bill('keypad')
  if (!await health(-KEYPAD_COST)) return interrupted()
  music('keypad'); sfx('button_press')
  const got = await layer('keypad', (o, ok) => {
    let typed = '', stale = false, done = false
    const entry = el('span'), words = el('p', {textContent: q.introduction, role: 'status'}), lamp = el('img', {className: 'lamp', src: art.unlocked.src, alt: '', hidden: true}), open = el('b', {className: 'lamp', textContent: 'OPEN', hidden: true})
    const draw = () => { entry.textContent = 'ENTRY: '+typed.padEnd(2, '_') }
    const press = k => {
      if (done) return
      if (k === 'CLR') { typed = ''; sfx('rejection') }
      else if (k === 'OK') {
        if (Number(typed) === Number(q.answer) && typed) { done = true; opened(); words.textContent = q.success; lamp.hidden = open.hidden = false; sfx('success'); setTimeout(() => sfx('mechanical_unlock', 1.4), 270); quit.textContent = 'Continue'; quit.focus() }
        else { stale = true; words.textContent = q.rejection; sfx('rejection'); if (typed) { sfx('damage', 1.3); if (!sting(KEYPAD_WRONG)) { done = true; ok('down') } } }
      } else { if (stale) typed = ''; if (typed.length < 2) { typed += k; sfx('button_press') } }
      if (k !== 'OK') stale = false; draw()
    }
    const plate = el('div', {className: 'plate'}, el('img', {src: art.plate.src, alt: ''}), el('div', {className: 'glass'}, el('i', {textContent: q.title}), el('em', {textContent: q.sequence}), entry),
      ...['1','2','3','4','5','6','7','8','9','CLR','0','OK'].map((k, i) => el('button', {'aria-label': k, style: `left:${(137+i%3*145)/6.84}%;top:${(350+Math.floor(i/3)*110)/8.1}%`, onclick: () => press(k)})), lamp, open)
    const quit = el('button', {textContent: 'Step back', onclick: () => { if (!done) sfx('rejection'); ok(done) }})
    o.style.setProperty('--wall', `url(${art.wall.src})`); o.append(plate, el('div', {className: 'note'}, sheet(words), quit)); draw(); const k = [...plate.querySelectorAll('button')]; k[4].focus()
    o.onkeydown = e => {
      if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('CLR') } else if (e.key === 'b') quit.click()
      const i = k.indexOf(document.activeElement), d = {ArrowLeft: i%3 ? -1 : 2, ArrowRight: i%3 < 2 ? 1 : -2, ArrowUp: -3, ArrowDown: 3}[e.key]
      if (d && i >= 0) { e.preventDefault(); sfx('cursor_click', .6); k[(i+d+12)%12].focus() }
    }
    return () => quit.click()
  })
  if (got === 'down') return wake()
  music('room')
}

// ---- the level ----
const close = (go, r) => (x, y) => Math.hypot(x-go[0], (y-go[1])*2) < r, around = (x, y, l, t, r, b) => [x-l, y-t, x+r, y+b]
function place(out) {                                    // false = the first room, true = the level
  s.classList.toggle('wide', out); s.classList.remove('lab'); size = ''; ward = out; keys.clear(); target = want = near = null; route = []; mark = null
  twin = false; BLOCK = BLOCK1; FLOOR = FLOOR1; if (!out) { THINGS = FIRST; w.here = 'cell'; [me.x, me.y] = ARRIVE1; me.back = me.right = false; return }
  [me.x, me.y] = Ward.pt(V.cell.go); me.right = true; me.back = false; cam.x = me.x; cam.y = me.y; THINGS = {}; const box = h => [...Ward.pt(h.slice(0, 2)), ...Ward.pt(h.slice(2))], thing = (id, label, hit, go, r, use, on = () => true) => { THINGS[id] = {label, hit, go, near: close(go, r), on, use} }
  for (const d of w.doors) { const [a, b] = d.at, [x, y] = Ward.at(a, b), side = () => { const [p, q] = Ward.tile(me.x, me.y), back = d.wall === 'a' ? p < a : q < b; return Ward.at(...(d.wall === 'a' ? [a+(back ? -1 : 1), b] : [a, b+(back ? -1 : 1)])) }
    THINGS['door_'+d.id] = {label: d.lock === 'key' ? 'Locked door' : 'Keypad', hit: around(x, y, 46, 125, 46, 26), get go() { return side() }, near: (u, v) => close(side(), 52)(u, v), on: () => d.locked, use: () => unlock(d)} }
  thing('cell', 'To Protected Difference', box(V.cell.hit), Ward.pt(V.cell.go), 40, () => travel(false))
  V.shut.forEach((q, i) => thing('shut'+i, 'Locked door', box(q.hit), Ward.pt(q.go), 40, async () => { await rattle(q, ...Ward.pt(q.lamp)); return say('Locked', ['This door needs a key.']) }))
  thing('desk', 'Nurses Station', box(V.desk.hit), Ward.pt(V.desk.go), 60, () => station())
  for (const m of L.mirrors) { const [x, y] = Ward.at(m.a, m.b); thing('mirror_'+m.id, 'Mirror', around(x, y, 34, 105, 34, 10), Ward.at(m.a, m.b+1.1), 58, () => look(m), () => !Ward.veil(m.a, m.b+1)) }
  thing('stairs', 'Stairs', box(V.stairs.hit), Ward.pt(V.stairs.go), 44, () => { sfx('rejection'); return say('Scripted access', ['Discharge requires the Ward Adjudicant consent.']) })
  { const [x, y] = Ward.at(...L.lift); thing('lift', 'Elevator', around(x, y, 110, 180, 110, 60), Ward.at(L.lift[0]+1, L.lift[1]), 90, elevator) }
  const basin = (id, hit, go) => thing(id, 'Wash basin', hit, go, 62, wash); basin('sink', box(V.sink.hit), Ward.pt(V.sink.go)); L.basins.forEach(([a, b], i) => { const [x, y] = Ward.at(a, b); basin('basin'+i, around(x, y, 40, 80, 40, 24), Ward.at(a, b+1.1)) })
  { const [x, y] = Ward.at(...L.chair); thing('chair', 'Treatment', around(x, y, 60, 90, 60, 40), Ward.at(L.chair[0]+1.4, L.chair[1]+.6), 120, treatment) }
  { const [x, y] = Ward.at(...L.nurse); thing('nurse', 'The Charge Nurse', around(x, y, 70, 230, 70, 30), Ward.at(L.nurse[0]+1.3, L.nurse[1]+1.5), 150, nurse, () => !my.beaten) }
  { const [x, y] = Ward.at(...L.directory); thing('directory', 'Drawer', around(x, y, 45, 90, 45, 30), Ward.at(L.directory[0]+1, L.directory[1]), 80, directory, () => !my.directory) }
  for (const k of L.keys) { const [x, y] = Ward.at(...k.at); thing('key_'+k.id, 'Key', around(x, y, 34, 40, 34, 24), [x, y], 46, () => key(k), () => !my.keys.includes(k.id) && !guarded(k)) }
  C.found.forEach(([k, a, b], i) => { const [x, y] = Ward.at(a, b); thing('item'+i, 'Pick up', around(x, y, 34, 40, 34, 24), [x, y], 46, () => pick(k, i), () => !my.found.has(i) && !Ward.veil(a, b)) })
  { const [x, y] = Ward.at(...C.special.at); thing('special', C.enemies[C.special.enemy].name, around(x, y, 60, 170, 60, 30), Ward.at(C.special.at[0]+1, C.special.at[1]+1), 80, special, () => !my.met) }
  meetable()
  L.looks.forEach(([k, a, b], i) => {                     // everything you can lean in to. Last, so nothing you need is ever hidden behind one
    const home = Ward.space(a, b), [x, y] = Ward.at(a, b); let spot = null; const find = () => spot ||= (q => q && Ward.at(...q))(k === 'papers' ? [a, b] : [[0, 1], [1, 0], [0, -1], [-1, 0], [.7, .7]].flatMap(([p, q]) => [.9, 1.2, 1.5, 1.9, 2.3].map(d => [a+p*d, b+q*d])).find(p => Ward.space(...p) === home && Ward.free(...Ward.at(...p), [])))
    THINGS['look'+i] = {label: 'Look closer', hit: around(x, y, 40, 80, 40, 22), get go() { return find() }, near: (u, v) => !!find() && close(find(), 48)(u, v), on: () => !Ward.veil(a, b) && !!find(), use: () => closer(k)}          // worked out when first needed: a hidden room has no floor until it appears
  })
}
function zone() {
  if (F > 1) { const Q = up(), [a, b] = Q.tile(me.x, me.y), n = riding ? '' : Q.name(me.x, me.y), here = riding ? '' : Q.space(a, b); if (here) { w.here = here; w.seen.add(here) } if (F === 2 && !my.rooms2 && NAMED2.every(q => w.seen.has(q))) trying(() => { my.rooms2 = true; return fit(...C.fit2.rooms) }); w.trail.add(Math.round(a/2)*2+','+Math.round(b/2)*2); if (n && n !== mark && !eye) { mark = n; sign.textContent = n; if (!calm.matches) sign.animate([{opacity: 0}, {opacity: 1}], {duration: 700}) } return }
                                        // where in the level this is
  const [a, b] = Ward.tile(me.x, me.y), id = Ward.space(a, b); w.seen.add(id); w.here = id; if (!my.rooms && NAMED.every(q => w.seen.has(q))) trying(() => { my.rooms = true; return fit(C.fit.rooms, 'Every room has been seen.') }); const n = Ward.name(me.x, me.y); if (n && n !== mark) { if (mark) gloom = 1; mark = n; sign.textContent = n; if (!calm.matches) sign.animate([{opacity: 0}, {opacity: 1}], {duration: 700}) }
  if (STAIN.some(q => Math.hypot(q[0]-a, q[1]-b) < q[2])) wetFeet = 1;
  w.trail.add(Math.round(a/2)*2+','+Math.round(b/2)*2); for (const d of w.doors) if (!d.known && Math.hypot(d.at[0]-a, d.at[1]-b) < 7) d.known = true
}
const NAMED2 = lab.L.spaces.filter(q => q.name && !q.id.endsWith('_in')).map(q => q.id), NAMED = L.spaces.filter(q => q.name && !q.secret).map(q => q.id)
function swing(dt) {                                     // unlocked doors slide open for you, and shut behind you. An R door locks again when it shuts
  const [a, b] = Ward.tile(me.x, me.y); for (const d of w.doors) { const far = Math.hypot(d.at[0]-a, d.at[1]-b), to = !d.locked && far < 2.6 ? 1 : 0; if (to && !d.was) { d.was = true; d.from = d.wall === 'a' ? a > d.at[0] : b > d.at[1]; sfx('tray', .7) } if (!to && d.was) { d.was = false; if (d.kind === 'R' && !d.locked && d.from !== (d.wall === 'a' ? a > d.at[0] : b > d.at[1])) { d.locked = true; sfx('mechanical_unlock', .9) } } d.open += Math.max(-dt*4, Math.min(dt*4, to-d.open)) }
}
const guarded = k => k.id === C.special.key && !my.met          // a special enemy carries this key
const keepPicture = async () => { const src = stages() && stageOf(stages()); if (!src) return null; const im = el('img', {src}); try { await im.decode(); return im } catch { return null } }
async function battle(id) {                              // a fight; what happens after losing one is here
  keys.clear(); target = want = held = null; route = []; s.classList.add('flash'); sfx('mechanical_unlock', 1.2); busy++; try { await wait(.45, sig) } finally { busy--; s.classList.remove('flash') }
  const end = await B.fight({s, sig, my, who: NAME, id, layer, C, room: ['', '', 'lab', 'isles'][F], keep: stages(), picture: await keepPicture()}); readout(); roam = 0; idle = 0
  my.bill(end); if (end === 'lost') {                                  // back to the first room, with KC's own words from the call box
    s.classList.add('dark'); await wait(.4, sig); my.current_vitality = Math.round(my.maximum_vitality*C.tuning.wake_share); my.status.splice(0); readout(); if (F === 3) enter3('proc'); else if (F === 2) enter(...lab.L.start); else { place(false); me.x = 256; me.y = 330; sign.textContent = 'Protected Difference' } await wait(.5, sig); s.classList.remove('dark')
    const lost = Math.min(my.xp, Math.ceil(B.next(my, C)*C.tuning.lost_xp)); my.xp -= lost
    await say('Call box', ['If you find yourself here again, you will not have failed.', 'We will simply understand you better.', ...(lost ? [`XP -${lost}.`] : [])])
  }
  return end
}
async function special() { if (await battle(C.special.enemy) !== 'won') return; my.met = true; await key(L.keys.find(k => k.id === C.special.key)); await given(C.special.enemy) }
const given = id => { const q = C.items[C.enemies[id].drop[0]]; return fit(q.fit, q.taken) }          // what the special enemy and the boss leave can't be refused, and you can't get out without beating them
const hushed = step => { if (!(my.hush > 0)) return false; my.hush -= step/V.speed; if (my.hush <= 0) { my.hush = 0; sign.textContent = 'The ear plugs fall out'; mark = null; sfx('plastic') } return true }          // ear plugs: nothing finds you while they are in
let quiet = false; function wander(step) {                                  // ordinary enemies find you while you walk; never at the nurses station
  if (quiet || !ward || (F === 3 ? C.floor3.quiet.includes(w.here) : F === 2 ? lab.clouded || C.floor2.quiet.includes(w.here) : C.quiet.includes(w.here)) || hushed(step) || (roam += step) < C.tuning.walk_before || (rolled += step) < C.tuning.walk_step) return
  rolled = 0; if (Math.random() > C.tuning.walk_chance*(my.status.includes('complaint') ? 2 : 1)) return; const pool = Object.entries(C.enemies).map(([k, e]) => [k, {weight: (e.weight || 0)*((e.floor || 1) > F ? 0 : F > 1 ? !e.floor ? C.floor2.old : e.lab ? 1 : C.floor2.rust : 1)}]).filter(([, e]) => e.weight); let n = Math.random()*pool.reduce((a, [, e]) => a+e.weight, 0); trying(() => battle(pool.find(([, e]) => (n -= e.weight) < 0)[0]))
}
async function pick(k, i) { const f = C.items[k].fit; if (f && await ask(C.items[k].name, C.items[k].text, ['Take it', 'Leave it']) !== 0) return; my.bill('pickup'); my.found.add(i); my.items[k] = (my.items[k] || 0)+1; sfx('plastic', 1.4); await say('Belongings / Receipt', [C.items[k].name+' added to Belongings.', ...(f ? [] : [C.items[k].text]), ...B.afflict(my, C, k)]); if (f) await fit(f, C.items[k].taken) }
async function key(k) { my.bill('pickup'); my.keys.push(k.id); sfx('success'); await say('Belongings / Receipt', [k.name+' added to Belongings.']) }
async function treatment() {                             // two procedures a level; once the level-up is won, or both are used, that's all
  if (my.improved) { sfx('rejection'); return say('Procedure error', ['Improvement already on file.']) }
  if (my.treated >= PROCEDURES) { sfx('rejection'); return say('Referral not accepted', ['Must return to provider.']) }
  const was = document.activeElement; busy++; keys.clear(); music(''); let end; away = true; try { end = await escape(s, F) } finally { away = false; busy--; music('room'); if (was?.isConnected) was.focus({preventScroll: true}) }
  if (!end) return; my.bill('treatment'); my.treated++; if (end.level) { my.improved = true; B.levelUp(my, C); readout(); sfx('success'); await say('Treatment / Response', [`Level ${my.level}.`]); await fit(C.fit.treatment, 'The improvement has taken.') }
}
async function wash() {                                  // every wash basin takes away negative status effects, once there are some
  my.bill('wash'); sfx('plastic', 1.2); const had = my.status.splice(0); if (had.length) sfx('restore'); await say('Wash basin', [had.length ? had.map(k => C.statuses[k]?.name || k).join(', ')+' removed.' : 'No negative status to remove.'])
}
async function elevator() {
  if (!my.lift) { sfx('rejection'); return say('Elevator', ['This floor is not authorized for travel.', 'Discharge requires the Ward Adjudicant consent.']) }
  my.bill('lift'); sfx('mechanical_unlock', 1.4); cab.to = 1; await wait(1.3, sig); await ride(); cab.to = 0
}
// ---- level 2, the laboratory (lab.js) ----
const DESK2 = [15.4, 13.4], kept = {}                     // where you stand at Reception; what the other floor was like when you left it
function floor(n) {                                      // changes floors. Keys, finds and treatments belong to a floor
  if (F === n) return; my.mask = 0; kept[F] = {w: {...w}, keys: my.keys, found: my.found, treated: my.treated, improved: my.improved}; const q = kept[n] || {w: {here: '', seen: new Set(), plan: false, trail: new Set(), doors: []}, keys: [], found: new Set(), treated: 0, improved: false}
  Object.assign(w, q.w, {left: true}); Object.assign(my, {keys: q.keys, found: q.found, treated: q.treated, improved: q.improved}); F = n; mark = null; hall = WALK[n]; music('room')
}
function enter(a, b) {                                   // stands you somewhere on level 2
  s.classList.add('wide', 'lab'); s.classList.remove('twin'); size = ''; ward = true; twin = false; BLOCK = BLOCK1; FLOOR = FLOOR1; keys.clear(); target = want = near = null; route = []; mark = null; [me.x, me.y] = lab.at(a, b); cam.x = me.x; cam.y = me.y-24; THINGS = {}; const last = []
  const thing = (id, label, a, b, [l, t, r, d], go, reach, use, on = () => true) => { const [x, y] = lab.at(a, b), p = lab.at(...go); THINGS[id] = {label, hit: around(x, y, l, t, r, d), go: p, near: close(p, reach), on, use} }, P = lab.L
  for (const q of lab.gas) { const [a, b] = q.lever, side = [[1.1, 0], [0, 1.1], [-1.1, 0], [0, -1.1]].map(([i, j]) => [a+i, b+j]).find(p => lab.free(...lab.at(...p))); thing('lever_'+q.id, 'Lever', a, b, [34, 80, 34, 16], side, 58, () => lever(q), () => q.on) }
  P.sinks.forEach(([a, b, m], i) => thing('sink'+i, 'Wash basin', a, b, [50, 80, 50, 24], m ? [a, b+1.2] : [a+1.2, b], 52, () => my.status.length ? wash() : closer('drain')));          // a basin still washes first; with nothing to wash off, you look down the drain
  P.mirrors.forEach(([a, b, m], i) => thing('glass'+i, 'Mirror', a, b, [36, 130, 36, 20], m ? [a, b+1.1] : [a+1.1, b], 52, () => look2(i)))
  C.floor2.found.forEach(([k, a, b], i) => thing('item'+i, 'Pick up', a, b, [34, 44, 34, 24], [a, b], 46, () => pick(k, i), () => !my.found.has(i)))
  thing('desk2', 'Reception', 12.4, 10.8, [230, 110, 190, 70], DESK2, 64, () => station('Reception'))
  thing('chair2', 'Treatment', ...P.chair, [60, 130, 60, 30], [P.chair[0]+1.6, P.chair[1]], 80, treatment)
  thing('director', 'The Lab Director', ...P.director, [60, 200, 60, 20], [P.director[0], P.director[1]+1.7], 90, director, () => !my.split)
  thing('assistant', C.enemies.assistant.name, ...P.assistant, [70, 180, 70, 20], [P.assistant[0], P.assistant[1]+1.6], 90, () => assistant())
  thing('applicant', C.enemies.applicant.name, ...TANK.at, [56, 240, 56, 26], [TANK.at[0]-.15, TANK.at[1]+1.5], 84, () => applicant()); lab.gas.forEach(q => { q.bare = q.id === TANK.area && q.on && !my.hired })
  thing('twin', 'Door', ...P.twin, [66, 150, 66, 40], [P.twin[0], P.twin[1]+1], 58, () => copy('twin'), () => my.fit >= C.twin.fit)
  thing('store', 'Door', ...P.store, [66, 150, 66, 40], [P.store[0], P.store[1]+1], 58, () => my.jars >= C.store.jars ? (sfx('rejection'), say('Locked', C.store.locked)) : copy('store'), () => my.fit >= C.store.fit)
  meetable()
  for (const [i, [k, a, b, m]] of P.props.entries()) {          // everything else you can lean in to. Last, so nothing you need is ever hidden behind one
    const front = k === 'desk' ? !m : m, ways = front ? [[0, 1], [1, 0], [0, -1], [-1, 0]] : [[1, 0], [0, 1], [-1, 0], [0, -1]], go = ways.flatMap(([x, y]) => [1.1, 1.4, 1.8, 2.2].map(d => [a+x*d, b+y*d])).find(p => lab.free(...lab.at(...p))); if (go) last.push(() => thing('look'+i, 'Look closer', a, b, [46, 110, 46, 22], go, 50, () => closer(KINDS[k])))
  }
  for (const q of P.lifts) { const [a, b] = q.at; thing('lift_'+q.id, 'Elevator', a, b, [80, 160, 80, 40], q.wall === 'a' ? [a+1, b] : [a, b+1], 70, async () => { if (my.lift < 3) { sfx('rejection'); return say('Elevator', ['This floor is not authorized for travel.']) } sfx('mechanical_unlock', 1.4); await over(1.2, k => { lab.lifts[q.id] = k }); await ride(); lab.lifts[q.id] = 0 }) }
  last.forEach(f => f())
}
async function applicant(now) {                             // the creature in the tank. It does whatever you do (battle.js, 'copy'), and it has the handle of the last lever you need
  const N = C.enemies.applicant.name; if (my.hired) return say(N, TANK.after)
  if ((now || await ask(N, TANK.ask, TANK.choices) === 0) && await battle('applicant') === 'won') { my.hired = true; mark = null; sfx('tray', 1.3); await say(N, TANK.won) }
}
const tank2 = () => { const [a, b] = TANK.at, [x, y] = lab.at(a, b), im = art[my.hired ? 'applicant_out' : 'applicant_room']; return !im || Math.abs(x-cam.x)*cam.k > innerWidth/2+90 || Math.abs(y-110-cam.y)*cam.k > innerHeight/2+190 ? [] : [{r: [a-.95, b-.95, a+.95, b+.95], draw(g) {
  const u = calm.matches ? .6 : .55+.45*Math.sin(clock*(my.hired ? .9 : 1.7)), X = x-49, Y = y+24-im.height; Soft(g, x, y+2, 70, 31, .6); g.drawImage(im, X, Y)
  g.save(); g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(x, y-95, 0, x, y-95, 105); G.addColorStop(0, `rgba(110,215,200,${my.hired ? .05 : .10+.07*u})`); G.addColorStop(1, 'rgba(110,215,200,0)'); g.fillStyle = G; g.fillRect(x-105, y-200, 210, 210); g.restore() }}] }
async function assistant(now) {                             // the mini boss. Nobody has to fight her
  const E = C.enemies.assistant; if (my.asleep) return say(E.name, ['She is asleep. It is the first time since she was hired.', 'You do not wake her.'])
  if ((now || await ask(E.name, E.start, ['Interrupt', 'Let her work']) === 0) && await battle('assistant') === 'won') { my.asleep = lab.napping = true; mark = null; await say(E.name, ['Her badge has stopped growing.', 'The phone is still ringing. You leave it.']); await fit(...C.fit2.assistant) }
}
// ---- the first room again, in white (KC). Its door is not in the wall until your FIT is high enough ----
const COPY = {
  cup:     {label: C.twin.cup, hit: [196,150,268,234], near: [220,262,296,323], go: [250,284], on: () => !my.dosed, async use() { my.bill('pickup'); my.dosed = true; my.items.placebo = (my.items.placebo || 0)+1; sfx('plastic', 1.4); await say('Belongings / Receipt', C.twin.taken); await fit(...C.fit2.pill) }},
  mirror:  {label: 'Mirror',   hit: [148,146,190,246], near: [158,262,219,323], go: [190,288], on: () => true, use: () => { sfx('cursor_click'); return say('Mirror', C.twin.mirror) }},
  call:    {label: 'Call box', hit: [86,122,134,196],  near: [120,258,157,300], go: [146,292], on: () => true, use: () => { my.bill('call'); sfx('button_press'); return say('Call box', C.twin.call) }},
  blanket: {label: 'Blanket',  hit: [22,236,152,312],  near: [100,300,176,352], go: [146,316], on: () => true, async use() { if (await ask('Blanket', C.twin.blanket, C.twin.choices) !== 0) return; sfx('damage', .7); held2 = clock; await say('Blanket', C.twin.lift) }},
  keypad:  {label: 'Keypad',   hit: [447,150,476,212], near: [447,283,476,316], go: [456,302], on: () => true, use: () => { my.bill('keypad'); sfx('success', .7); return say('Keypad', C.twin.keypad) }},
  door:    {label: 'Door',     hit: [372,86,446,276],  near: [386,283,447,347], go: [424,306], on: () => true, use: () => copy(false)},
}
// ---- your samples (KC): shelves of jars. Three of them may be opened, ever ----
const FLOOR2 = [[262,232],[474,302],[256,414],[50,306]], BLOCK2 = [{x: 224, y: 224, rx: 50, ry: 24}, {x: 318, y: 230, rx: 56, ry: 20}]          // in front of the shelves
const JARS = (() => {                                    // every jar on KC's picture (1333 x 1180): where it is, and which shelf it is on. First jar, step to the next, how many
  const all = [], row = (x, y, dx, dy, n, skip = []) => { for (let i = 0; i < n; i++) if (!skip.includes(i)) all.push([x+dx*i, y+dy*i]) }
  row(102, 385, 33.2, -14.6, 16); row(102, 465, 33.2, -14.7, 16); row(102, 545, 33.2, -14.8, 16, [3, 4]); row(102, 627, 33.2, -15.2, 16); row(100, 712, 36.5, -17.8, 11); const out = all.map(([x, y]) => ({x, y, at: x < 335 ? 'old' : 'mid'})); all.length = 0
  row(740, 247, 32.2, 12.2, 7); row(740, 319, 32.2, 12.2, 7); row(740, 389, 32.2, 12.2, 7, [3, 4]); row(740, 455, 32.2, 12.2, 7); row(740, 520, 32.2, 12.2, 7); out.push(...all.map(([x, y]) => ({x, y, at: 'new'})), {x: 850, y: 435, at: 'new', shoe: true}, ...[[506, 527], [546, 512], [585, 497]].map(([x, y]) => ({x, y, at: 'table'}))); return out.map((q, i) => ({...q, i}))
})(), VIEW = {old: [40, 270, 350, 790], mid: [325, 100, 645, 610], new: [700, 180, 975, 660], table: [455, 400, 705, 660]}, opened = new Set()
const CLEAR = [[500,210,0],[533,430,0],[740,247,0],[804,271,0],[837,284,0],[740,319,0],[546,512,0],[367,505,1],[740,389,1],[772,401,1],[585,497,1],[434,239,2],[368,347,2],[500,289,2],[301,456,2],[533,353,2],[500,444,2],[804,343,2],[804,479,2],[869,504,2],[772,532,2]]          // jars where you can see what it is: 0 a tooth, 1 blood, 2 hair
const labelOf = q => { const S = C.store, n = (q.i*7919+chosen*31+13)%997, seen = CLEAR.find(([x, y]) => Math.hypot(x-q.x, y-q.y) < 15), w = S.what[seen ? seen[2] : 3+(n*5+q.i)%(S.what.length-3)], t = S.when[q.at]; return {when: t[q.at === 'table' ? q.i%t.length : n%t.length], what: q.shoe ? S.shoe : w[0], kind: q.shoe ? 'xp' : w[1]} }
const shelf = at => layer('jars', (o, ok) => {           // a closer look. Tap a jar to read its label
  const [x0, y0, x1, y1] = VIEW[at], mine = JARS.filter(q => q.at === at), box = el('div', {className: 'close', role: 'group', 'aria-label': C.store.shelves[at][0]}), im = el('img', {src: art.store.src, alt: ''}), ring = el('i', {hidden: true}), card = el('p', {className: 'tag', role: 'status', textContent: 'Read a label.'}), take = el('button', {textContent: 'Open it', disabled: true}), out = el('button', {textContent: 'Step back', onclick: () => { sfx('cursor_click'); ok(null) }}); let k = 1, now = null
  const fit = () => { k = Math.min(o.clientWidth/(x1-x0), (o.clientHeight-206)/(y1-y0), 2.4); box.style.width = (x1-x0)*k+'px'; box.style.height = (y1-y0)*k+'px'; im.style.width = 1333*k+'px'; im.style.left = -x0*k+'px'; im.style.top = -y0*k+'px'; if (now) mark() }
  const mark = () => { ring.hidden = false; Object.assign(ring.style, {left: (now.x-x0)*k+'px', top: (now.y-y0)*k+'px', width: 40*k+'px', height: 54*k+'px'}) }
  const pickOne = q => { now = q; mark(); const l = labelOf(q), gone = opened.has(q.i); sfx('plastic', .7); card.replaceChildren(...(gone ? ['Empty.'] : [el('b', {textContent: l.when}), ' '+l.what])); take.disabled = gone }
  box.onclick = e => { const b = box.getBoundingClientRect(), x = (e.clientX-b.left)/k+x0, y = (e.clientY-b.top)/k+y0, q = mine.map(q => [Math.hypot(q.x-x, (q.y-y)*.75), q]).sort((a, b) => a[0]-b[0])[0]; if (q[0] < 34) pickOne(q[1]) }
  o.addEventListener('keydown', e => { const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (!d) return; e.preventDefault(); if (!now) return pickOne(mine[0]); const next = mine.filter(q => q !== now).map(q => { const x = q.x-now.x, y = q.y-now.y, along = x*d[0]+y*d[1]; return [along > 12 ? along+3*Math.abs(d[0] ? y+x*.44*(at === 'new' ? -1 : 1) : x) : 1e9, q] }).sort((a, b) => a[0]-b[0])[0]; if (next && next[0] < 1e9) pickOne(next[1]) })
  take.onclick = () => ok(now); box.append(im, ring); o.append(box, card, el('div', {className: 'row'}, take, out)); requestAnimationFrame(fit); addEventListener('resize', fit, {signal: sig}); out.focus(); return () => out.click()
})
async function samples(at) {
  const S = C.store; if (my.jars >= S.jars) { sfx('rejection'); return say(S.shelves[at][0], S.done) }
  const q = await shelf(at); if (!q) return; const [, luck, big] = S.shelves[at], l = labelOf(q); my.bill('pickup'); my.jars++; opened.add(q.i); sfx('tray', 1.3); await wait(.5, sig); const lines = []
  if (Math.random() < luck) {
    let kind = Math.random() < big ? 'level' : l.kind; if (kind === 'any') kind = ['item', 'xp', 'vitality', 'focus'][Math.floor(Math.random()*4)]; if ((kind === 'vitality' && my.current_vitality >= my.maximum_vitality) || (kind === 'focus' && my.current_focus >= my.maximum_focus)) kind = 'item'          // nothing good is wasted on you
    if (kind === 'level') { B.levelUp(my, C); lines.push(...S.level, `Level ${my.level}.`) }
    else { lines.push(S.good[Math.floor(Math.random()*S.good.length)]); if (kind === 'item') { const k = S.items[Math.floor(Math.random()*S.items.length)]; my.items[k] = (my.items[k] || 0)+1; lines.push(C.items[k].name+' added to Belongings.') } else if (kind === 'xp') { const n = Math.ceil(B.next(my, C)*.6); lines.push(`XP +${n}.`); if (B.gain(my, C, n)) lines.push(`Level ${my.level}.`) } else { my['current_'+kind] = my['maximum_'+kind]; lines.push(kind === 'focus' ? 'All of your Focus.' : 'All of your Vitality.') } }
    sfx('success')
  } else { const all = S.ills.filter(k => !my.status.includes(k)), k = all[Math.floor(Math.random()*all.length)]; if (k && Math.random() < .6) { my.status.push(k); lines.push(...S.bad, `${C.statuses[k].name}. ${C.statuses[k].text}`); sfx('rejection', 1.2) } else lines.push(...S.nothing) }
  readout(); await say(`${l.when} ${l.what}`, lines); await fit(S.each, S.why); const n = S.jars-my.jars; await say('Storage', n ? [S.left.replace('{n}', n)] : S.done)
}
async function empty() {                                 // some of you, left in a jar. It comes back once, when you run out (battle.js: returned)
  const S = C.store; if (my.deposit) return say(S.empty[0], my.deposit === 1 ? S.full : S.spent); if (await ask(S.empty[0], S.empty[1], [S.empty[2]+` (${S.cost})`, S.empty[3]]) !== 0) return
  if (my.current_vitality <= S.cost) { sfx('rejection'); return say(S.empty[0], S.weak) } await health(-S.cost); my.deposit = 1; sfx('tray', 1.2); await say(S.empty[0], S.given)
}
const at2 = (label, at, hit, near, go) => ({label, hit, near, go, on: () => true, use: () => samples(at)}), STORE = {
  jar:    {label: 'Empty jar', hit: [234,170,266,200], near: [246,246,288,300], go: [268,268], on: () => true, use: empty},
  table:  at2('Set aside', 'table', [180,180,234,246], [196,250,246,300], [226,268]),
  old:    at2('Oldest samples', 'old', [15,120,128,302], [60,262,146,350], [112,304]),
  mid:    at2('Samples', 'mid', [128,40,245,240], [146,230,196,320], [168,282]),
  new:    at2('Newest samples', 'new', [268,70,374,250], [288,240,380,300], [330,268]),
  keypad: {...COPY.keypad, use: () => { my.bill('keypad'); sfx('success', .7); return say('Keypad', C.twin.keypad) }}, door: COPY.door,
}
let held2 = -9; async function copy(which) {             // goes into a hidden room ('twin' or 'store'), or comes out again. No music in there
  const from = twin; sfx('button_press', 1.2); s.classList.add('dark'); if (which) music(''); await wait(.42, sig)
  if (which) { s.classList.remove('wide', 'lab'); s.classList.add('twin'); size = ''; ward = false; twin = which; keys.clear(); target = want = near = null; route = []; const one = which === 'twin'; THINGS = one ? COPY : STORE; FLOOR = one ? FLOOR1 : FLOOR2; BLOCK = one ? [...BLOCK1, {x: 82, y: 277, rx: 52, ry: 24}] : BLOCK2; [me.x, me.y] = ARRIVE1; me.back = me.right = false; sign.textContent = C[which].name } else { enter(lab.L[from][0], lab.L[from][1]+1.4); me.back = false; me.right = false; music('room') }
  sfx('tray', .9); await wait(.16, sig); s.classList.remove('dark')
}
async function director() { if (await ask('The Lab Director', C.enemies.director.start, ['Begin', 'Step back']) === 0 && await battle('director') === 'won') { await beaten(); await fit(...C.fit2.director) } }
async function ride() {                                  // where to. The Lab Director's key goes both ways (KC)
  await cabin.load(); music(''); const to = await layer('cabin', cabin.show({here: F, top: my.lift, built: 3})); if (!to) { music('room'); return }
  if (to > 1) return ascend(to); s.classList.add('dark'); music(''); my.bill('lift'); await wait(.4, sig); floor(1); place(true); [me.x, me.y] = THINGS.lift.go; cam.x = me.x; cam.y = me.y-24; me.right = true; me.back = false; cab.open = 1; cab.to = 0; sfx('tray', 1.2); music('room'); await wait(.3, sig); s.classList.remove('dark')
}
async function ascend(to = 2) {                          // the ride up
  s.classList.add('dark'); music(''); await lab.load(); if (to === 3) await isles.load(); floor(to); my.bill('lift'); await wait(.4, sig); if (to === 3) { enter3('arrive'); isles.lift.open = 1; sfx('tray', 1.2); music('room'); await wait(.3, sig); s.classList.remove('dark'); over(1.6, k => { isles.lift.open = 1-k }).catch(() => {}); return } enter(...lab.L.start); me.right = true; me.back = false; sfx('tray', 1.2); lab.lifts.up = 1; music('room'); await wait(.3, sig); s.classList.remove('dark'); over(1.2, k => { lab.lifts.up = 1-k }).catch(() => {})
}
let eye = null                                           // somewhere else the camera is looking
// ---- level 3, imaging (isles.js): islands, and the vessels between them ----
// the mirrors on level 3: on the bare stretch of a left-hand wall. You come out of the next one along, on an island you have already been to, so a mirror never gets you past a blockage
const glasses = [['arrive', 252, 220], ['store', 205, 158], ['scrub', 205, 158], ['shield', 205, 158]].map(([id, x, y]) => { const q = isles.byId[id], [X, Y] = q.put([x, y]); return {isle: id, x: X, y: Y, flip: !!q.flip} })
const look3 = i => through(true, () => { for (let k = 1; k <= glasses.length; k++) { const q = glasses[(i+k)%glasses.length]; if (w.seen.has(q.isle)) return q.go } return glasses[i].go })
let riding = null                                        // the vessel you are in
const HOME3 = {arrive: q => [q.door[0]-46, q.door[1]+52], desk: q => [q.at[0]+255, q.at[1]+250], proc: q => [q.at[0]+375, q.at[1]+430]}          // where you stand after the elevator, after loading a file, and after losing
function enter3(id, spot) {                              // stands you on an island
  s.classList.add('wide', 'lab'); s.classList.remove('twin'); size = ''; ward = true; twin = false; BLOCK = BLOCK1; FLOOR = FLOOR1; keys.clear(); target = want = near = null; route = []; mark = null; riding = null; eye = null; THINGS = {}; const Q = isles.byId[id], near3 = ([x, y]) => { for (let r = 0; r < 260; r += 8) for (let a = 0; a < 6.28; a += .5) { const u = x+Math.cos(a)*r, v = y+Math.sin(a)*r/2; if (isles.free(u, v)) return [u, v] } return Q.mid }
  ;[me.x, me.y] = near3(spot || HOME3[id]?.(Q) || Q.mid); me.right = false; me.back = false; cam.x = me.x; cam.y = me.y-24; const thing = (key, label, hit, go, reach, use, on = () => true) => { THINGS[key] = {label, hit, go, near: close(go, reach), on, use} }
  for (const v of isles.vessels) v.ends.forEach((e, i) => { const [x, y] = [(e.p[0]+e.go[0])/2, (e.p[1]+e.go[1])/2]; thing(`vein_${v.id}_${i}`, '', around(x, y, 46, 44, 46, 46), e.go, 44, () => vein(v, i)); Object.defineProperty(THINGS[`vein_${v.id}_${i}`], 'label', {get: () => v.open ? C.floor3.ride : C.floor3.dark}) })
  const beside = p => near3([p.x, p.y+26]), of = (k, i) => isles.byId[i].props.find(p => p.k === k), box = p => around(p.x, p.y, 60, 130, 60, 14)
  { const p = of('desk', 'desk'); thing('desk3', 'Control Room', box(p), beside(p), 60, () => station('Control Room')) } { const p = of('sink', 'scrub'); thing('sink3', 'Wash basin', box(p), beside(p), 60, () => my.status.length ? wash() : closer('drain')) }
  C.floor3.found.forEach(([k, id, a, b], i) => { const p = isles.byId[id].put([a, b]); thing('item'+i, 'Pick up', around(...p, 34, 44, 34, 24), p, 46, () => pick(k, i), () => !my.found.has(i)) })
  { const [x, y] = isles.byId.arrive.door; thing('lift3', 'Elevator', around(x, y, 60, 130, 60, 40), near3([x-20, y+44]), 58, async () => { sfx('mechanical_unlock', 1.4); await over(1.2, k => { isles.lift.open = k }); await ride(); isles.lift.open = 0 }) }
  { const q = isles.here.technician, p = isles.here.radiologist; thing('technician', C.enemies.technician.name, around(q.x, q.y, 58, 170, 58, 14), near3([q.x-10, q.y+34]), 62, () => technician()); thing('radiologist', C.enemies.radiologist.name, around(p.x, p.y, 100, 200, 100, 24), near3([p.x+6, p.y+44]), 84, () => radiologist()) }
  glasses.forEach((q, i) => thing('mirror3_'+i, 'Mirror', around(q.x, q.y, 34, 112, 34, 14), q.go = near3([q.x+(q.flip ? -20 : 20), q.y+34]), 54, () => look3(i)))
  // everything you can lean in to. Last, so nothing you need is ever hidden behind one
  isles.isles.flatMap(q => q.props).forEach((p, i) => { if (p.k === 'sink') return; const go = p.k === 'desk' ? near3([p.x+92, p.y+4]) : beside(p); p.k === 'cabinet' ? thing('look'+i, 'Look closer', box(p), go, 56, () => say(C.floor3.cabinet[0], C.floor3.cabinet.slice(1))) : thing('look'+i, 'Look closer', box(p), go, 56, () => closer(KINDS3[p.k])) })
  { const P = isles.byId.proc, at3 = (x, y) => P.put([x, y]); for (const [k, x, y, l, t, r, b, u, v] of [['aprons', 100, 205, 50, 95, 50, 40, 198, 376], ['eye', 235, 215, 62, 110, 62, 140, 262, 385], ['sheet', 400, 235, 74, 40, 74, 60, 440, 400], ['syringe', 540, 250, 36, 110, 36, 50, 545, 345]]) thing('proc_'+k, 'Look closer', around(...at3(x, y), l, t, r, b), near3(at3(u, v)), 54, () => closer(k)) }
}
async function vein(v, i) {                              // one end of a vessel: ride it, or clear it first
  const Q = C.floor3; if (v.open) return carry(v, i); if (await ask(...Q.ask.slice(0, 2), Q.ask.slice(2)) !== 0) return
  my.bill('key'); v.board ||= Wire.make(v.hard); if (my.dye > 0 && !v.board.dyed) { my.dye--; v.board.dyed = true; v.board.look *= C.items.dye.dye } const got = await layer('wire', (o, ok) => Wire.play(o, ok, {el, wait: t => wait(t, sig), sfx, snd, calm, more: own.ready, board: v.board, hurt: sting, vitality: () => `${my.current_vitality}/${my.maximum_vitality}`, words: Q.wire})); if (got === 'down') return wake(); if (got !== true) return
  v.board = null; v.side = i; const ways = i ? t => v.where(1-t) : v.where; const mine = own.play('RADIOLOGY_BLOCKAGE_CLEAR'); if (!mine) sfx('mechanical_unlock', 1.3); await over(calm.matches ? .1 : 2.2, k => { v.k = Math.max(.001, k); eye = ways(k*.6) }); v.k = 1; v.open = true; if (!mine) sfx('success'); await wait(.9, sig); eye = null
}
function rush(secs) {                                    // the sound of it: blood going past, and your heart
  if (!sound.isOn()) return; if (own.during('RADIOLOGY_VESSEL_RIDE_LOOP', secs)) { for (let t = .35; t < secs-.3; t += .8) { setTimeout(() => riding && sfx('lub', 1.1), t*1000); setTimeout(() => riding && sfx('dub', 1.1), t*1000+270) } return } const c = sound.ctx(), t = c.currentTime, n = c.createBuffer(1, c.sampleRate*2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1; const b = c.createBufferSource(), f = c.createBiquadFilter(), G = c.createGain(); b.buffer = n; b.loop = true; f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(140, t); f.frequency.linearRampToValueAtTime(900, t+secs*.45); f.frequency.linearRampToValueAtTime(160, t+secs); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(.16, t+.25); G.gain.setValueAtTime(.16, t+secs-.3); G.gain.linearRampToValueAtTime(0, t+secs); b.connect(f).connect(G).connect(c.destination); b.start(t); b.stop(t+secs+.05)
}
async function carry(v, i) {                             // the first time through any vessel always costs 1 (KC)
  const Q = C.floor3, from = v.ends[i], to = v.ends[1-i]; if (!isles.vessels.some(q => q.ridden)) await say('Contrast', Q.first); my.bill('ride'); if (!own.ready) sfx('admin', 1.2); if (!v.ridden || my.status.includes('metal')) { v.ridden = true; if (!await health(-1)) return wake() }
  const secs = calm.matches ? .5 : Math.max(1.5, Math.min(3, v.len/640)), a = [me.x, me.y]; snd('RADIOLOGY_VESSEL_ENTER', ['restore', 1.2]); riding = {trail: []}; rush(secs+.4); s.classList.toggle('dark', calm.matches)
  try { await over(.22, k => { me.x = a[0]+(from.p[0]-a[0])*k; me.y = a[1]+(from.p[1]-a[1])*k })
    await over(secs, k => { const u = flat(k), p = v.where(i ? 1-u : u); me.x = p[0]; me.y = p[1]; riding.trail.push(p); if (riding.trail.length > 14) riding.trail.shift(); cam.x += (p[0]-cam.x)*.22; cam.y += (p[1]-cam.y)*.22 })
    await over(.22, k => { me.x = to.p[0]+(to.go[0]-to.p[0])*k; me.y = to.p[1]+(to.go[1]-to.p[1])*k }) } finally { riding = null; s.classList.remove('dark') }
  ;[me.x, me.y] = to.go; me.back = true; near = null; snd('RADIOLOGY_VESSEL_EXIT', ['dub', 1.5]); mark = null
}
function floor3() {                                      // level 3, up to your feet
  isles.back(g, clock, [-cam.ox/cam.k, -cam.oy/cam.k, (innerWidth-cam.ox)/cam.k, (innerHeight-cam.oy)/cam.k], me.x, riding ? 1e9 : me.y); if (riding) return; g.save(); isles.floors(g); g.clip(); g.globalAlpha = .13; g.translate(0, me.y*2-2); g.scale(1, -1); you2(g); g.restore()
}
async function lever(q) {
  if (q.id === TANK.area && !my.hired) { sfx('rejection'); return say('Lever', TANK.bare) } if (q.bare) { q.bare = false; sfx('mechanical_unlock', 1.2); await say('Lever', TANK.fitted) }          // its handle is in the tank
                                // a board of logic gates first (levers.js). The more you have done, the harder the next
  q.board ||= Levers.make(lab.gas.filter(p => !p.on).length); const got = await board(q.board, `AREA ${q.n}`); if (got === 'down') return wake(); if (got !== true) return
  q.board = null; await shutOff(q)
}
const sting = n => { my.current_vitality = Math.max(0, my.current_vitality-n); readout(); return my.current_vitality > 0 }          // a mistake at a machine costs Vitality at once (KC: "everything should hurt")
const board = (b, area) => layer('levers', (o, ok) => Levers.play(o, ok, {el, wait: t => wait(t, sig), sfx, calm, board: b, area, hurt: sting, vitality: () => `${my.current_vitality}/${my.maximum_vitality}`}))
async function shutOff(q) {                              // a lever: the camera goes to see what it did
  my.bill('key'); sfx('mechanical_unlock', 1.5); await wait(.25, sig); eye = lab.at((q.rect[0]+q.rect[2])/2, (q.rect[1]+q.rect[3])/2); await wait(1.1, sig); lab.pull(q); q.known = true; sfx('success'); sign.textContent = `Area ${q.n} clear`; await wait(1.7, sig); eye = null; mark = null; await wait(.5, sig)
}
async function gassed(n) {                               // what the gas takes. It doesn't stop you walking. A filter takes it for you while it lasts
  if (my.mask > 0) { my.mask -= lab.EVERY; sign.textContent = `Filter: ${Math.max(0, Math.ceil(my.mask))}`; mark = null; return } if (my.status.includes('lightheaded')) n *= 2
  my.current_vitality = Math.max(0, my.current_vitality-n); readout(); sfx('damage', .6); hit = {n: -n, t: clock, brief: true}; if (my.current_vitality) return
  await trying(wake)
}
async function wake() {                                 // out cold, but not from a fight: you come to at the elevator on level 2, on the table on level 3, or in your room on level 1
  s.classList.add('dark'); await wait(.5, sig); my.current_vitality = Math.round(my.maximum_vitality*C.tuning.wake_share); readout(); hit = null; if (F === 3) enter3('proc'); else if (F === 2) enter(...lab.L.start); else { place(false); me.x = 256; me.y = 330 } await wait(.4, sig); s.classList.remove('dark'); await say('Continuity / Interruption', ['Participation interrupted.'])
}
const you2 = c => c.drawImage(art['turn'+chosen], step()*144, (me.back*2+me.right)*128, 144, 128, me.x-(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), me.y-FOOT[chosen][1], 144, 128)
const parcel = (k, i, x, y) => g => { if (Math.abs(x-cam.x)*cam.k > innerWidth/2+60 || Math.abs(y-cam.y)*cam.k > innerHeight/2+60) return; const q = C.items[k], S = 3.28, c = q.gag ? '#c9b48a' : q.vitality ? '#c2402f' : q.focus ? '#e09a22' : q.dye ? '#ff9a2e' : q.mask ? '#9ccf2c' : '#4f8fae', u = calm.matches ? 0 : Math.max(0, Math.sin(clock*2+i*1.7)); g.fillStyle = 'rgba(10,12,20,.35)'; g.fillRect(x-5*S, y, 10*S, S); g.fillStyle = '#1c1d28'; g.fillRect(x-4.5*S, y-7.5*S, 9*S, 8*S); g.fillStyle = c; g.fillRect(x-3.5*S, y-6.5*S, 7*S, 6*S); g.fillStyle = '#fff'; g.fillRect(x-2*S, y-5*S, 4*S, 2.4*S); if (u > .8) { g.fillStyle = '#eaf8ff'; g.fillRect(x+3.4*S, y-10*S, S, 3*S); g.fillRect(x+2.4*S, y-9*S, 3*S, S) } }
const lying2 = () => C.floor2.found.flatMap(([k, a, b], i) => my.found.has(i) ? [] : [{r: [a-.25, b-.25, a+.25, b+.25], draw: parcel(k, i, ...lab.at(a, b))}])
const hung = () => glasses.map(q => ({y: q.y-6, draw(g) {          // a mirror on the wall. Open ones have someone standing in them already
  if (Math.abs(q.x-cam.x)*cam.k > innerWidth/2+120 || Math.abs(q.y-cam.y)*cam.k > innerHeight/2+160) return; g.save(); g.translate(q.x, q.y-52); if (q.flip) g.scale(-1, 1); const P = (...p) => { g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath() }, F = d => P([-19-d, -39+11-d], [19+d, -39-11-d], [19+d, 39-11+d], [-19-d, 39+11+d])
  F(6); g.fillStyle = '#15191a'; g.fill(); F(4.5); g.fillStyle = '#7d8078'; g.fill(); g.strokeStyle = '#a9aca0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-23, -32); g.lineTo(23, -54); g.stroke(); g.fillStyle = '#6b4632'; for (const [a, b] of [[-22, 20], [21, -20], [-10, -39], [8, 41], [22, 22]]) g.fillRect(a, b, 2.4, 3); F(0); g.save(); g.clip(); const G = g.createLinearGradient(-19, -40, 19, 40); G.addColorStop(0, '#c3d2d3'); G.addColorStop(.5, '#6f8488'); G.addColorStop(1, '#39474b'); g.fillStyle = G; g.fillRect(-30, -60, 60, 120); g.fillStyle = 'rgba(255,255,255,.30)'; P([-19, 6], [6, -52], [14, -52], [-19, 24]); g.fill(); P([-6, 60], [19, 0], [19, 10], [-1, 60]); g.fill()
  const open = my.fit >= C.fit.portal, u = calm.matches ? .6 : .6+.25*Math.sin(clock*1.6+q.x); if (open) { g.fillStyle = `rgba(150,16,14,${u*.72})`; g.fillRect(-30, -60, 60, 120); g.fillStyle = `rgba(8,3,5,${Math.min(1, u*1.2)})`; g.beginPath(); g.ellipse(0, -16, 6, 8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-3, -9); g.quadraticCurveTo(-12, -5, -12, 10); g.lineTo(-9, 60); g.lineTo(9, 60); g.lineTo(12, 10); g.quadraticCurveTo(12, -5, 3, -9); g.fill() } g.restore()
  if (open) { g.globalCompositeOperation = 'lighter'; const H = g.createRadialGradient(0, 0, 6, 0, 0, 96); H.addColorStop(0, `rgba(255,40,28,${.34*u})`); H.addColorStop(1, 'rgba(255,40,28,0)'); g.fillStyle = H; g.fillRect(-96, -96, 192, 192) } g.restore()
}}))
isles.extra = () => [...hung(), ...C.floor3.found.flatMap(([k, id, a, b], i) => { if (my.found.has(i)) return []; const [x, y] = isles.byId[id].put([a, b]); return [{y, draw: parcel(k, i, x, y)}] })]
// open mirrors on level 2: someone is already standing in the glass
const open2 = () => my.fit < C.fit.portal ? [] : lab.L.covers.filter(q => q[0].startsWith('mirror')).map(([k, X, Y, ...r]) => ({r: [r[0]+.1, r[1]+.1, r[2], r[3]], draw(g) {
  const m = k !== 'mirror', x = v => X+(m ? 68-v : v), u = calm.matches ? .6 : .6+.25*Math.sin(clock*1.6+X), c = x(34.5); if (Math.abs(c-cam.x)*cam.k > innerWidth/2+90 || Math.abs(Y+60-cam.y)*cam.k > innerHeight/2+120) return
  g.save(); g.save(); g.beginPath(); [[19, 15], [50, 5], [50, 100], [19, 111]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x(a), Y+b)); g.clip(); g.fillStyle = `rgba(150,16,14,${u*.62})`; g.fillRect(X, Y, 68, 130)
  const G = g.createLinearGradient(0, Y+30, 0, Y+108); G.addColorStop(0, `rgba(8,3,5,${Math.min(1, u*1.15)})`); G.addColorStop(1, `rgba(8,3,5,${u*.7})`); g.fillStyle = G; g.beginPath(); g.ellipse(c, Y+42, 6, 8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(c-3, Y+48); g.quadraticCurveTo(c-12, Y+52, c-12, Y+66); g.lineTo(c-9, Y+112); g.lineTo(c+9, Y+112); g.lineTo(c+12, Y+66); g.quadraticCurveTo(c+12, Y+52, c+3, Y+48); g.fill(); g.restore()
  g.globalCompositeOperation = 'lighter'; const H = g.createRadialGradient(c, Y+62, 6, c, Y+62, 92); H.addColorStop(0, `rgba(255,40,28,${.30*u})`); H.addColorStop(1, 'rgba(255,40,28,0)'); g.fillStyle = H; g.fillRect(c-92, Y-30, 184, 184); g.restore()
}}))
lab.extra = () => [...lying2(), ...open2(), ...[...people2(), ...tank2()].sort((p, q) => p.r[0]+p.r[1]+p.r[2]+p.r[3]-q.r[0]-q.r[1]-q.r[2]-q.r[3])]
function floor2() { for (const k in lab.doors) lab.doors[k] = my.fit >= C[k].fit ? 1-(fading[k] || 0) : 0                                      // level 2, up to your feet
  lab.back(g, clock, [-cam.ox/cam.k, -cam.oy/cam.k, (innerWidth-cam.ox)/cam.k, (innerHeight-cam.oy)/cam.k], me.x, me.y); g.save(); lab.floors(g); g.clip(); g.globalAlpha = .13; folks().forEach((q, i) => { if (!inSight(q.x, q.y)) return; g.save(); g.translate(0, q.y*2-4); g.scale(1, -1); g.translate(q.x-(leaning(q) ? 58 : 72), q.y-140); figure(q, i, calm.matches ? 0 : clock)(g); g.restore() }); g.translate(0, me.y*2-2); g.scale(1, -1); you2(g); g.restore()          // the floor is polished
}
async function nurse() {
  const won = await layer('nurse', (o, ok) => { sfx('damage', 1.2)
    const b = el('button', {textContent: 'Step back', onclick: () => { sfx('button_press'); ok(false) }}), skip = el('button', {textContent: 'Begin', onclick: () => { sfx('button_press'); ok(true) }})
    o.append(el('div', {className: 'badge'}, el('img', {src: art.nurse_eye.src, alt: 'The Charge Nurse. Her eye is held open with wire.'}), el('img', {src: art.nurse_card.src, alt: 'Ward Adjudicant of Protected Difference. Licensed in remaining. Fellow of closed observation. Certified in patient continuance. Current shift rotation: seven nights plus one night, over zero days, equals still on duty. Your discharge requires her consent.'})), el('div', {className: 'two'}, skip, b)); skip.focus(); return () => b.click() })
  if (won && await battle('boss') === 'won') { await beaten(); await given('boss') }
}
// ---- after the Charge Nurse: she falls, a guard clubs you, and you wake at the nurses station ----
const WAKE = .1                                          // how much health you wake with
const cab = {open: 0, to: 0}; let guard = null, lying = 0
const over = (secs, f) => run(t => { const k = Math.min(1, t/secs); f(k); return k === 1 }, sig), flat = k => k*k*(3-2*k)
async function technician(now) {                         // level 3's mini boss, in Exposure Control. Nobody has to fight him
  const E = C.enemies.technician; if (my.exposed) return say(E.name, ['He is still holding the button.', 'The film badge on his chest has gone completely black.'])
  if ((now || await ask(E.name, E.start, ['Do not hold still', 'Step back']) === 0) && await battle('technician') === 'won') { my.exposed = isles.here.technician.down = true; mark = null; await say(E.name, ['The light on the shield goes out.', 'He was careful to stand on the safe side of it.']); await fit(...C.fit3.technician) }
}
async function radiologist(now) {                        // level 3's boss, in the Reading Room
  const E = C.enemies.radiologist; if (my.read) return say(E.name, ['The teeth are shut. The table is out.', 'The last film is still up. It is of an empty table.'])
  if ((now || await ask(E.name, E.start, ['Ask for the results', 'Step back']) === 0) && await battle('radiologist') === 'won') { await beaten(); await fit(...C.fit3.radiologist) }
}
const ENDS = {                                            // each floor's boss: what is left behind, the pictures, where you wake, where the guard walks off, and the floor your new key opens
  1: {fell() { my.beaten = true; absent() }, pics: ['fall0', 'fall1', 'fall2'], alts: ['The Charge Nurse comes apart.', 'She falls to her knees.', 'She lies still.'], wake: () => Ward.pt(V.desk.go), from: () => Ward.pt([905, 668]), to: () => Ward.pt([600, 598]), lift: 2},
  2: {fell() { my.split = lab.down = true }, pics: ['lab_fall0', 'lab_fall1', 'lab_fall2'], alts: ['The Lab Director comes apart down the middle.', 'He falls to his knees.', 'He lies still.'], wake: () => lab.at(...DESK2), from: () => lab.at(13.6, 15.6), to: () => lab.at(5.4, 15.4), lift: 3},
  3: {fell() { my.read = isles.here.radiologist.down = true }, behind: [-80, 62], pics: ['isle_fall0', 'isle_fall1', 'isle_fall2'], alts: ['The machine opens as far as it goes.', 'It shuts.', 'The lights in it go out.'], wake() { enter3('desk'); return [me.x, me.y] }, from: () => isles.byId.desk.put([330, 215]), to: () => isles.byId.desk.put([560, 262]), lift: 4}}          // you come to in the Control Room, by the station
async function beaten() {
  const Z = ENDS[F]; music(''); Z.fell()
  const stage = el('div', {className: 'over falls'}), shut = [...s.children]; busy++; keys.clear(); target = want = null; route = []; shut.forEach(c => c.inert = true); s.append(stage)
  const lids = el('div', {className: 'lids'}); s.append(lids); lids.hidden = true
  try {
    for (let i = 0; i < 3; i++) { const im = el('img', {src: art[Z.pics[i]].src, alt: Z.alts[i]}); stage.append(im); sfx(['damage', 'morgan_plate', 'dub'][i], 1.4); im.animate([{opacity: 0, transform: 'scale(1)'}, {opacity: 1, offset: .12}, {opacity: 1, transform: `scale(${calm.matches ? 1 : 1.07})`}], {duration: 2100, fill: 'forwards'}); await wait(1.9, sig) }
    await wait(.5, sig); s.classList.add('seen'); me.back = true; me.right = false; stage.style.transition = 'opacity .5s'; stage.style.opacity = 0; await wait(1, sig)
    const from = Z.behind ? [me.x+Z.behind[0], me.y+Z.behind[1]] : [me.x-190, me.y+95*1.9], to = [me.x-56, me.y+24]; let step = 0; guard = {x: from[0], y: from[1], f: 1}                    // he comes up behind you
    await over(2.6, k => { guard.x = from[0]+(to[0]-from[0])*k; guard.y = from[1]+(to[1]-from[1])*k; const n = Math.floor(k*8); guard.f = 1+n%2; if (n !== step) { step = n; sfx('daniel_step', .5+k*.7) } })
    guard.f = 0; await wait(.45, sig); guard.f = 3; await wait(.6, sig); guard.f = 4
    const left = Math.max(1, Math.round(my.maximum_vitality*WAKE)); hit = {n: Math.min(-1, left-my.current_vitality), t: clock}; my.current_vitality = left; readout(); sfx('damage', 2.4); sfx('morgan_plate', 1.6); if (!calm.matches) cv.animate([{transform: 'translate(9px,-7px)'}, {transform: 'translate(-7px,5px)'}, {transform: 'none'}], {duration: 220})
    await over(.5, k => { lying = k*k }); await wait(.7, sig); lids.hidden = false; lids.style.setProperty('--o', 0); hit = null; sfx('tray', 1.2)
    // waking up
    guard = null; const p = Z.wake(); me.x = cam.x = p[0]; me.y = p[1]; cam.y = p[1]-24; me.back = false; me.right = true; for (const at of [.5, .8, .6]) { await wait(at, sig); sfx('lub', 1.6); await wait(.3, sig); sfx('dub', 1.6) }
    const a = Z.from(), b = Z.to(); guard = {x: a[0], y: a[1], f: 1}; step = 0; cv.style.filter = 'blur(5px) brightness(1.3)'
    over(6, k => { if (!guard) return; guard.x = a[0]+(b[0]-a[0])*k; guard.y = a[1]+(b[1]-a[1])*k; const n = Math.floor(k*14); guard.f = 1+n%2; if (n !== step) { step = n; sfx('daniel_step', .6*(1-k)) } }).then(() => { guard = null }).catch(() => {})          // he walks off
    for (const [wide, secs, hold] of [[.25, .5, .25], [0, .25, .5], [.5, .6, .5], [.08, .2, .25], [1.6, 1.3, 0]]) { const was = +lids.style.getPropertyValue('--o'); await over(secs, k => lids.style.setProperty('--o', was+(wide-was)*flat(k))); if (hold) await wait(hold, sig) }
    cv.style.transition = 'filter 1.6s'; cv.style.filter = 'none'; await wait(1.2, sig); music('room'); await over(.9, k => { lying = 1-flat(k) }); await wait(.3, sig)
  } finally { stage.remove(); lids.remove(); guard = null; lying = 0; hit = null; cv.style.filter = cv.style.transition = ''; s.classList.remove('seen'); shut.forEach(c => c.inert = false); busy--; idle = 0 }
  my.lift = Math.max(my.lift, Z.lift); sfx('success'); await say('Belongings / Receipt', ['Elevator key added to Belongings.', my.lift > 2 ? `It opens every floor up to Level ${my.lift}.` : `It opens the elevator to Level ${my.lift}.`, `${C.keepsakes[NAME]} ${stages() > 1 ? 'has changed' : 'added to Belongings'}.`]); if (stageOf(1)) await behold(stages(), stages()-1); cv.focus({preventScroll: true})
}
function lockSome() {                                    // a door somewhere locks by itself. Its keypad always works from both sides, so nobody is trapped
  const [a, b] = Ward.tile(me.x, me.y), can = w.doors.filter(d => d.kind === 'X' && !d.locked && Math.hypot(d.at[0]-a, d.at[1]-b) > 9); if (!can.length) return
  const d = can[Math.floor(Math.random()*can.length)], [x, y] = Ward.at(...d.at); d.locked = true; sfx('mechanical_unlock', .3); amb.at('bolt', x/S, y/S, {v: 1.4, wall: true, reach: 9, wet: .7})
}
async function travel(out) {
  sfx('button_press', 1.2); s.classList.add('dark'); await wait(.42, sig); if (out) w.left = true; place(out); if (!out) sign.textContent = 'Protected Difference'; sfx('tray', .9); gloom = 1; await wait(.16, sig); s.classList.remove('dark')
}
async function rattle(d, x, y) { d.shake = clock; sfx('rejection', .5); amb.at('rattle', x/S, y/S, {v: 1.3}); await wait(.55, sig) }          // tried and locked: the door jumps in its frame
const jolt = d => { const u = clock-(d.shake ?? -9); return u < .45 ? Math.round(Math.sin(u*62)*2.2*(1-u/.45))*S*.6 : 0 }
async function unlock(d) {
  if (d.lock !== 'key') return keypad({...text.puzzle, ...d.puzzle}, () => { d.locked = false })
  if (!my.keys.includes(d.key)) { await rattle(d, ...Ward.at(...d.at)); return say(d.name, ['Locked. This door needs a key.']) } my.bill('key'); sfx('mechanical_unlock', 1.4); d.locked = false; await say(d.name, [L.keys.find(k => k.id === d.key).name+' accepted.'])
}
async function directory() {
  my.directory = true; w.plan = true; sfx('paper_turn')
  await say('Ward directory', ['Architecture recorded. A plan is not a visit.', 'Live locks remain unconfirmed.'])
}
const survey = () => layer('survey', (o, ok) => {        // the map
  my.bill('survey'); sfx('paper_turn'); const cv = el('canvas', {role: 'img'}), note = el('p', {className: 'note-line', role: 'status'}), Q = F > 1 ? up() : Ward, name = F > 1 ? Q.name(me.x, me.y) || Q.byId[w.here.replace('_in', '')]?.name : ward ? Ward.name(me.x, me.y) || Ward.byId[w.here.replace('_in', '')]?.name || 'the ward' : 'Protected Difference'
  const key = (c, t) => el('span', {}, el('i', {className: c}), t), quit = el('button', {textContent: 'Return', onclick: () => { sfx('paper_turn', .8); ok() }})
  const f = twin ? [lab.L[twin][0], lab.L[twin][1]-1.5] : ward ? Q.tile(me.x, me.y) : w.left ? [-2.5, 6.5] : [((me.x-256)/31.1+(me.y-204)/14.5)/14, ((me.y-204)/14.5-(me.x-256)/31.1)/14].map(v => Math.max(0, Math.min(1, v)))
  Q.survey(cv, w, f, art.map, text.map); cv.style.setProperty('--ar', cv.width/cv.height)
  note.textContent = w.left ? 'You are in: '+name : 'There is nothing beyond the room.'; cv.setAttribute('aria-label', w.left ? `Map. You are in ${name}. Rooms visited: ${Q.L.spaces.filter(q => q.name && w.seen.has(q.id)).map(q => q.name).join(', ')}.` : 'Map: one room. '+note.textContent)
  if (w.left) cv.onclick = e => { const b = cv.getBoundingClientRect(), q = Q.found((e.clientX-b.left)*cv.width/b.width, (e.clientY-b.top)*cv.height/b.height, w); if (q) { sfx('cursor_click'); note.textContent = q.name+(q.seen ? '' : ': not visited') } }
  o.style.setProperty('--tray', `url(${art.tray.src})`); o.append(el('div', {className: 'plan'+(w.left ? '' : ' alone')}, el('h2', {textContent: 'WARD SURVEY'}), el('h3', {textContent: F > 1 ? 'LEVEL '+F : 'PROTECTED DIFFERENCE'}), cv, note, el('div', {className: 'legend'}, ...(F === 3 ? [key('you', 'You'), key('flow', 'Open'), key('clot', 'Blocked')] : F === 2 ? [key('you', 'You'), key('gas', 'Gas'), key('clear', 'Clear')] : w.left ? [key('you', 'You'), key('lock', 'Locked'), key('open', 'Open'), key('hatch', 'Unsurveyed')] : [key('you', 'You')])), quit)); quit.focus()
  o.onkeydown = e => { if (e.key === 'm') { e.stopPropagation(); quit.click() } }; return () => quit.click()
})

// ---- the Visitor List, the third find: everyone on this floor, on the map. They come closer while it is open ----
const visitors = async () => {
  const Q = C.finds.list[1], mine = folks(), room = (a, b) => (F > 1 ? up() : Ward).space(a, b), here = () => twin ? [lab.L[twin][0], lab.L[twin][1]-1.5] : ward ? (F > 1 ? up() : Ward).tile(me.x, me.y) : [-2.5, 6.5]
  const gap = (p, q = here()) => Math.hypot(p[0]-q[0], p[1]-q[1])*(F === 3 ? 1/60 : 1), stand = (q, p) => { q.at = p; [q.x, q.y] = spotted(p); q.met = true; q.away = 0; q.wait = PEOPLE[F].moves[0] }
  const beside = q => { if (!ward) return null; const f = here(), was = q.at; q.at = [1e6, 1e6]; const p = [[.2, -1.25], [-.2, 1.25], [1.25, .2], [-1.25, .2], [.9, -.9], [-.9, .9]].map(([a, b]) => [f[0]+a, f[1]+b]).find(p => room(...p) === room(...f) && free(...spotted(p))); q.at = was; return p }
  const near = q => PEOPLE[F].spots.filter(p => gap(p) < gap(q.at)-3 && gap(p) > 2.5 && mine.every(o => o === q || Math.hypot(o.at[0]-p[0], o.at[1]-p[1]) > 2)).sort((a, b) => Math.abs(gap(a)-gap(q.at)*.7)-Math.abs(gap(b)-gap(q.at)*.7))[0]          // about a third of the way each time
  const who = await layer('visitors', (o, ok) => {
    my.bill('chart'); sfx('paper_turn'); const cv = el('canvas', {role: 'img', 'aria-label': 'Map, with everyone on this floor numbered.'}), base = el('canvas'), note = el('p', {className: 'note-line', role: 'status', textContent: mine.length ? Q.open : Q.none}), quit = el('button', {textContent: Q.shut, onclick: () => { sfx('paper_turn', .8); ok() }})
    const at = (F > 1 ? up() : Ward).survey(base, w, here(), art.map, text.map), W = cv.width = base.width, H = cv.height = base.height, R = W/27, g = cv.getContext('2d'), rows = mine.map((q, i) => el('li', {className: my.spoke>>q.bit&1 ? 'met' : ''}, el('i', {textContent: i+1}), el('span', {textContent: q.name}), el('b', {})))
    let from = null, t = 0, next = Q.first, due = null; cv.style.setProperty('--ar', W/H)
    const paint = () => { if (!at) return; g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0); if (from) { const k = Math.min(1, (t-from.t)/1.1), a = at(...from.p), b = at(...from.q.at); g.globalAlpha = 1-k; g.strokeStyle = '#c0141a'; g.lineWidth = R*.3; g.setLineDash([R*.5, R*.5]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(...b, R*(1+k*2.2), 0, 7); g.stroke(); g.globalAlpha = 1 }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${Math.round(R*2)}px VT323,monospace`; mine.forEach((q, i) => { const [x, y] = at(...q.at); g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = q === due ? '#c0141a' : '#f1e8d2'; g.fill(); g.lineWidth = R*.24; g.strokeStyle = q === due ? '#f1e8d2' : '#c0141a'; g.stroke(); g.fillStyle = q === due ? '#f1e8d2' : '#1b1410'; g.fillText(i+1, x, y+R*.08) }) }
    const count = () => rows.forEach((r, i) => { r.lastChild.textContent = mine[i] === due ? Q.here : Math.max(1, Math.round(gap(mine[i].at)*Q.steps)); r.classList.toggle('due', mine[i] === due) })
    const come = () => {                                    // one of them moves up. When there is nowhere nearer left to stand, they are at the door, and then they have you
      const all = mine.map(q => ({q, to: near(q)})), ends = all.filter(k => !k.to && beside(k.q)), moves = all.filter(k => k.to); if (ends.length && (!moves.length || Math.random() < ends.length/(ends.length+moves.length)*2)) { due = ends.sort((a, b) => gap(a.q.at)-gap(b.q.at))[0].q; next = t+Q.warn; note.textContent = Q.door; note.classList.add('due'); sfx('dub', 2.4) }
      else if (moves.length) { const {q, to} = moves[Math.floor(Math.random()*moves.length)]; from = {q, p: q.at, t}; stand(q, to); next = t+Q.every; sfx('daniel_step', Math.min(1.6, 9/gap(to))) } else next = t+Q.every
      count() }
    let last = performance.now(); const tick = setInterval(() => { if (!o.isConnected || sig.aborted) return clearInterval(tick); const n = performance.now(), dt = Math.min(.25, (n-last)/1000); last = n; if (document.hidden) return; t += dt; if (mine.length && t >= next) { if (due) { clearInterval(tick); sfx('damage', .8); return ok(due) } come() } paint() }, 50)
    o.classList.add('survey'); o.style.setProperty('--tray', `url(${art.tray.src})`); o.append(el('div', {className: 'plan guests'}, el('h2', {textContent: Q.name.toUpperCase()}), el('h3', {textContent: 'LEVEL '+F}), cv, note, el('ul', {}, ...rows), quit)); count(); paint(); quit.focus(); o.onkeydown = e => { if (e.key === 'c') { e.stopPropagation(); quit.click() } }; return () => quit.click()
  })
  if (!who) return; const spot = beside(who); if (!spot) return; const f = F; stand(who, spot); await chat(who); if (F !== f || who.at !== spot) return
  s.classList.add('dark'); await wait(.3, sig); const away = [...PEOPLE[F].spots, who.home].filter(p => !inSight(...spotted(p)) && mine.every(o => o === who || Math.hypot(o.at[0]-p[0], o.at[1]-p[1]) > 2)).sort((a, b) => gap(b)-gap(a)); stand(who, away[Math.floor(Math.random()*Math.min(6, away.length))] || who.home); await wait(.2, sig); s.classList.remove('dark')          // the lights go, and so do they. (nobody may be left standing in a doorway)
}

const stageOf = n => C.keepsakes.drawn.includes(NAME) && n ? sound.file(`keep/${low}${n}.webp`) : ''
const behold = (n, from = n) => layer('behold', (o, ok) => {          // the whole screen, for reading. With from, it turns from one stage into the next
  const top = el('img', {src: stageOf(n), alt: `${C.keepsakes[NAME]}, stage ${n}`}), pic = el('div', {}, ...(from && from !== n ? [el('img', {src: stageOf(from), alt: ''})] : []), top), b = el('button', {textContent: 'Put it away', onclick: () => { sfx('paper_turn', .8); ok() }}); o.append(pic, b); b.focus()
  if (from !== n) { top.style.opacity = 0; top.decode().catch(() => {}).then(async () => { await wait(.8, sig); sfx('pen_scratch', 1.4); top.style.transition = calm.matches ? 'none' : 'opacity 2.6s steps(14)'; top.style.opacity = 1; for (const s of [.7, .7, .6]) { await wait(s, sig); if (top.isConnected) sfx('pen_scratch', 1.2) } }).catch(() => {}) }
  pic.onclick = () => pic.classList.toggle('near'); return () => b.click()
})
const stages = () => (my.beaten ? 1 : 0)+(my.split ? 1 : 0)+(my.read ? 1 : 0)          // the keepsake grows by one with every boss (KC)
// ---- patient chart: the ROM's pages that have something in them so far ----
async function chart(to) {
  my.bill('chart'); sfx('tray', 1.6)
  const dose = await layer('chart', (o, ok) => {
    const body = el('div', {className: 'page'}), nav = el('nav', {}, ...['Status', 'Belongings', 'Record', 'Return'].map(t => el('button', {textContent: t, onclick: () => pages[t]()}))), line = t => el('p', {textContent: t})
    const turn = (tab, ...kids) => { [...nav.children].forEach(b => b.setAttribute('aria-current', b.textContent === tab)); body.replaceChildren(...kids) }, opt = (t, f) => el('button', {textContent: t, onclick: () => { sfx('cursor_click'); f() }}), title = t => el('h3', {textContent: t})
    const pages = {
      Status() { sfx('paper_turn', .7); turn('Status', title(NAME), el('dl', {}, ...[['Vitality', `${my.current_vitality} / ${my.maximum_vitality}`], ['Focus', `${my.current_focus} / ${my.maximum_focus}`], ['Level', my.level], ['Next level', `${my.xp} / ${B.next(my, C)} XP`], ['FIT', my.fit+' %'], ['Containment', my.containment], ['Burden', my.burden], ['Doubt', my.doubt], ...(my.status.length ? [] : [['Status effects', 'None']])].flatMap(([a, b]) => [el('dt', {textContent: a}), el('dd', {textContent: b})])), ...(my.status.length ? [el('h3', {className: 'effects', textContent: 'Status effects'}), el('ul', {className: 'effects'}, ...my.status.map(k => el('li', {style: `--ill:${C.statuses[k].color}`}, el('strong', {textContent: C.statuses[k].name}), el('span', {textContent: C.statuses[k].text})))), line(C.wash)] : [])) },
      Belongings() { sfx('paper_turn', .7); const own = [...(stages() ? [{name: C.keepsakes[NAME], open: keepsake}] : []), ...(my.itemized ? [{name: C.hunt.bill.item, open: async () => { ok(false); await wait(.05, sig); my.bill('chart'); trying(invoice) }}] : []), ...(holds('portable') ? [{name: C.finds.list[0].name, open: portable}] : []), ...(holds('visitors') ? [{name: C.finds.list[1].name, open: guests}] : []), ...(my.lift ? [{name: 'Elevator key', lines: [my.lift > 2 ? 'Opens the elevators.' : 'Opens the elevator on this floor.', my.lift > 2 ? 'Access: Levels 1 to '+my.lift : 'Access: Level '+my.lift], lore: 'lift'}] : []), ...my.keys.map(id => ({name: L.keys.find(k => k.id === id).name, lines: ['Opens: '+L.doors.find(d => d.key === id).name]})), ...Object.keys(C.items).filter(k => my.items[k]).map(k => ({name: C.items[k].name, n: my.items[k], open: () => item(k)})), ...(my.pills ? [{name: text.pill.name, n: my.pills, open: label}] : [])]
        turn('Belongings', title('Belongings'), el('dl', {}, el('dt', {textContent: 'Money'}), el('dd', {textContent: my.money}), el('dt', {textContent: 'Amount owed'}), el('dd', {}, el('button', {className: 'fine', textContent: 'Due at discharge', onclick: () => { sfx('paper_turn', .6); my.asked = true; turn('Belongings', title('Amount owed'), line(C.debt.ask), opt('Back', pages.Belongings)); body.querySelector('button').focus() }}))), ...(own.length ? own.map(q => opt(q.name+(q.n > 1 ? ' x'+q.n : ''), q.open || (function look() { turn('Belongings', title(q.name), ...q.lines.map(line), ...(q.lore ? [inspect(q.lore, q.name, look)] : []), opt('Back', pages.Belongings)); body.querySelector('button').focus() }))) : [line('Nothing else recorded.')])) },
      Record() { sfx('paper_turn', .7); const b = text.bios[chosen]; turn('Record', title(b.title), ...b.text.map(line)) },
      Return() { sfx('paper_turn', .7); ok(false) },
    }
    const keepsake = () => { const n = stages(), src = stageOf(n); turn('Belongings', title(C.keepsakes[NAME]), src ? el('button', {className: 'keep '+low, 'aria-label': 'Look closely', onclick: async () => { ok(false); await wait(.05, sig); trying(() => behold(n)) }}, el('img', {src, alt: C.keepsakes[NAME]+', stage '+n})) : line('PLACEHOLDER. The picture is still to come.'), line(`Stage ${n} of ${C.keepsakes.stages}.`), line(my.cool ? `In a fight: ready after ${my.cool} more ${my.cool === 1 ? 'win' : 'wins'}.` : 'In a fight: ready.'), opt('Back', pages.Belongings)); body.querySelector('button').focus() }
    const inspect = (k, name, from) => opt('Inspect', () => { my.bill('chart'); turn('Belongings', title(name), table.names.includes(k) ? Object.assign(table.show(k), {ariaLabel: name}) : line('PLACEHOLDER. The picture is still to come.'), ...(q => { const l = C.lore[k].map(t => el('p', {className: 'lore', textContent: t})); return starred ? [...q, ...l] : [...l, ...q] })(looked(k)), opt('Back', from)); body.querySelector('button').focus({preventScroll: true}); body.scrollIntoView({block: 'nearest'}) })
    const item = k => { const q = C.items[k], can = q.vitality || q.focus || q.cure || q.gag || q.mask || q.level || q.dye || q.hush; if (q.fit) { turn('Belongings', title(q.name), line(q.text), line(q.taken), inspect(k, q.name, () => item(k)), opt('Back', pages.Belongings)); body.querySelector('button').focus(); return } turn('Belongings', title(q.name), line(q.text), ...(q.full ? [line((q.vitality ? 'Vitality' : 'Focus')+': all of it')] : q.vitality ? [line('Vitality +'+q.vitality)] : q.focus ? [line('Focus +'+q.focus)] : q.fight ? [line('Use it in a fight.')] : []), ...(can ? [opt('Use', async () => { const kind = q.focus ? 'focus' : 'vitality', from = my['current_'+kind], got = B.use(my, k, C); my.bill('item'); readout(); const after = () => got.lines.map(line), back = opt('Back', pages.Belongings); if (!UseItem.has(k) || !(got.good || q.gag)) { sfx('paper_turn', 1.3); turn('Belongings', title(q.name), ...after(), back); return back.focus() }
      const show = UseItem(k, {el, calm, sfx, gain: got.n && {name: kind === 'focus' ? 'Focus' : 'Vitality', from, to: from+got.n, max: my['maximum_'+kind]}}); turn('Belongings', title(q.name), show.node, back); back.focus(); body.scrollIntoView({block: 'nearest'}); await show.done; if (show.node.isConnected) { if (got.good && !got.n) sfx('restore', 1.3); show.node.after(...after()) } })] : []), inspect(k, q.name, () => item(k)), opt('Back', pages.Belongings)); body.querySelector('button').focus() }
    const sight = q => el('img', {className: 'sight', src: sound.file(`find/${q.id}.webp`), alt: ''}), guests = () => { const q = C.finds.list[1]; turn('Belongings', title(q.name), sight(q), line(q.text), line(q.price), opt(q.read, async () => { ok(false); await wait(.05, sig); trying(visitors) }), opt('Back', pages.Belongings)); body.querySelector('button').focus() }
    const portable = () => { const q = C.finds.list[0]; turn('Belongings', title(q.name), sight(q), line(q.text), line(q.price), opt(q.save, async () => { ok(false); await wait(.05, sig); trying(async () => { if (my.current_vitality <= q.cost) return say(q.name, q.weak); await health(-q.cost); await record() }) }), opt('Back', pages.Belongings)); body.querySelector('button').focus() }
    const label = () => { turn('Belongings', title(text.pill.name), line('Contents: '+text.pill.contents), line('Directions: '+text.pill.directions), line(text.pill.description), opt('Use', confirm), inspect('pill', text.pill.name, label), opt('Back', pages.Belongings)); body.querySelector('button').focus() }
    const confirm = () => { turn('Belongings', title('Administer this dose?'), opt('Cancel', pages.Belongings), opt('Administer', async () => { const show = UseItem('pill', {el, calm, sfx}); turn('Belongings', title(text.pill.name), show.node); await show.done; if (!show.node.isConnected) return; sfx('admin', 1.5); ok(true) })); body.querySelector('button').focus() }
    o.style.setProperty('--tray', `url(${art.tray.src})`); o.append(el('div', {className: 'paper', style: `background-image:url(${art.paper.src})`}, el('h2', {textContent: 'PATIENT CHART'}), el('figure', {}, el('img', {src: art[stage() ? 'mirror_'+low+stage() : 'intake_'+low].src, alt: stage() ? NAME+' now' : NAME+' at intake'}), el('figcaption', {textContent: NAME})), nav, body))
    pages.Status(); nav.firstChild.focus(); if (to === 'effects') body.querySelector('h3.effects')?.scrollIntoView(); o.onkeydown = e => { if (e.key === 'c') { e.stopPropagation(); pages.Return() } }
    return pages.Return
  })
  if (starred) { starred = false; await fit(C.gold.fit, C.gold.why) }
  if (!dose) return; my.bill('item'); my.pills--; busy++; await wait(.3, sig); const e = text.pill.use_effect, alive = await health(-Math.max(e.minimum_loss, Math.floor(my.maximum_vitality*e.percent/100))); busy--
  if (!alive) return interrupted(); await say('Administration / Response', ['Administration complete. Your response has been recorded.'])
}

// ---- input ----
function way([X, Y]) {                                   // finds a way round the furniture to something tapped far off
  const G = 12, id = (a, b) => a+','+b, a0 = Math.round(me.x/G), b0 = Math.round(me.y/G*2), from = new Map([[id(a0, b0), null]]), q = [[a0, b0]]; let best = q[0], bd = 1e9
  while (q.length && from.size < 40000) { const c = q.shift(), e = Math.hypot(c[0]*G-X, c[1]*G-2*Y); if (e < bd) { bd = e; best = c } if (e < G) break
    for (const [i, j] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) { const n = [c[0]+i, c[1]+j]; if (!from.has(id(...n)) && free(n[0]*G, n[1]*G/2)) { from.set(id(...n), c); q.push(n) } } }
  const p = [[X, Y]]; for (let c = best; c; c = from.get(id(...c))) p.unshift([c[0]*G, c[1]*G/2]); return p.slice(1)
}
const trying = async f => { if (busy) return; busy++; try { await f() } catch (e) { if (!sig.aborted) console.error(e) } finally { busy--; idle = 0 } }
const interact = () => { if (near && !busy) { const n = near; want = target = null; if (n !== 'call') nags = 0; if (n !== 'who_'+whom) whom = ''; trying(THINGS[n].use || use[n]) } }
const spot = e => { const b = cv.getBoundingClientRect(); return ward ? [(e.clientX-b.left-cam.ox)/cam.k, (e.clientY-b.top-cam.oy)/cam.k] : [(e.clientX-b.left)*ROOM[0]/b.width, (e.clientY-b.top)*ROOM[1]/b.height] }
s.onpointerdown = e => { if (busy || e.target.closest('button')) return; try { s.setPointerCapture(e.pointerId) } catch {}
  const q = spot(e), k = Object.keys(THINGS).find(k => THINGS[k].on() && within(THINGS[k].hit, ...q)); route = []; if (k) { want = k; route = ward ? way(THINGS[k].go) : []; target = route.shift() || THINGS[k].go; if (near === k) interact() } else { want = null; target = q; held = e } }
s.onpointermove = e => { if (target && !want && e.buttons) { target = spot(e); held = e } }; s.onpointerup = s.onpointercancel = () => { held = null; if (!want) target = null }
act.onclick = interact; chartB.onclick = () => trying(chart); ills.onclick = () => trying(() => chart('effects')); mapB.onclick = () => trying(survey)
addEventListener('keydown', e => { if (busy || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key.startsWith('Arrow')) { keys.add(e.key); target = want = null; e.preventDefault() } else if (e.key === 'c') trying(chart); else if (e.key === 'm') trying(survey)
  else if ((e.key === 'Enter' || e.key === ' ') && !document.activeElement?.closest('button')) { e.preventDefault(); interact() } }, hz)
addEventListener('keyup', e => keys.delete(e.key), hz); addEventListener('blur', () => keys.clear(), hz)

// ---- every frame ----
// ---- drawing the level ----
let hid = null; const mask = el('canvas', {width: 60, height: 60}), mg = mask.getContext('2d', {willReadFrequently: true})
function cover() {                                       // which wall or piece covers each pixel, read once from hidden.png
  const c = el('canvas', {width: L.size[0], height: L.size[1]}), q = c.getContext('2d'); q.drawImage(art.lv_hidden, 0, 0); const d = q.getImageData(0, 0, c.width, c.height).data; hid = new Uint8Array(c.width*c.height); for (let i = 0; i < hid.length; i++) hid[i] = d[i*4]
}
function leaf(d) {                                       // a door, slid into the wall by how far it is open
  const j = jolt(d); if (j) { g.save(); g.translate(j, d.wall === 'a' ? -j/2 : j/2) }
  if (d.wall === 'painted') { const [x, y, a, b] = V.far.box, p = Ward.pt([x, y]), k = 1-d.open; if (k > .02) g.drawImage(art.lv_far, 0, 0, a*k, b, p[0], p[1], a*k/V.size, b/V.size) }
  else { const up = d.wall === 'a', [a, b] = d.at, [x, y] = up ? Ward.at(a, b+.84) : Ward.at(a-.84, b), im = up ? art.lv_da : art.lv_db, k = Math.max(0, 1-d.open), n = Math.round(im.width*k), h = im.height*(up ? 1.13 : 1); if (n) g.drawImage(im, 0, 0, n, im.height, x-.4*S, y-(up ? h : 38)*S, n*S*20.8/im.width, h*S) }
  if (j) g.restore()
  const [x, y] = d.wall === 'painted' ? Ward.pt(V.far.lamp) : (d.wall === 'a' ? Ward.at(d.at[0], d.at[1]-1.25) : Ward.at(d.at[0]+1.25, d.at[1])).map((v, i) => i ? v-22*S : v); light(x, y, d.locked)
}
const light = (x, y, red) => glows.push([x, y, red]), bead = (x, y, red) => { g.fillStyle = '#0b0b0a'; g.fillRect(x-1.5*S, y-1.5*S, 3*S, 3*S); g.fillStyle = red ? '#ff3a2a' : '#4fd07c'; g.fillRect(x-.6*S, y-.6*S, 1.4*S, 1.4*S) }
function scenery() {
  glows = []
  const x0 = Math.max(0, Math.floor((-cam.ox/cam.k)/S)-1), y0 = Math.max(0, Math.floor((-cam.oy/cam.k)/S)-1), x1 = Math.min(L.size[0], Math.ceil((innerWidth-cam.ox)/cam.k/S)+1), y1 = Math.min(L.size[1], Math.ceil((innerHeight-cam.oy)/cam.k/S)+1)
  lamps.start(clock, x0, y0, Math.max(1, x1-x0), Math.max(1, y1-y0), id => Ward.shown.has(id) ? fading[id] || 0 : 1)
  if (x1 > x0 && y1 > y0) g.drawImage(art.lv_level, x0, y0, x1-x0, y1-y0, x0*S, y0*S, (x1-x0)*S, (y1-y0)*S)
  for (const q of L.secrets) { const f = Ward.shown.has(q.id) ? fading[q.id] || 0 : 1; if (f > 0) { g.globalAlpha = f; g.drawImage(art['hide_'+q.id], q.at[0]*S, q.at[1]*S, q.size[0]*S, q.size[1]*S); g.globalAlpha = 1 } }
  if (my.fit >= C.fit.portal) for (const m of L.mirrors) if (!Ward.veil(m.a, m.b+1)) { const [x, y] = Ward.at(m.a, m.b), u = calm.matches ? .5 : .5+.3*Math.sin(clock*1.6+m.a), c = y-21*S; g.fillStyle = `rgba(190,28,20,${u*.55})`; g.beginPath(); g.moveTo(x-4*S, c-8.5*S); g.lineTo(x+4*S, c-4.5*S); g.lineTo(x+4*S, c+7*S); g.lineTo(x-4*S, c+3*S); g.fill(); g.fillStyle = `rgba(8,4,4,${u})`; g.beginPath(); g.ellipse(x, c-1*S, 1.7*S, 2*S, 0, 0, 7); g.fill(); g.fillRect(x-2.4*S, c+1*S, 4.8*S, 3.6*S) }          // open mirrors: someone is already standing in them
  g.imageSmoothingEnabled = z < 2; g.drawImage(art.lv_ward, L.ward[0]*S, L.ward[1]*S, 335*S, 266*S); g.imageSmoothingEnabled = false; stir(); for (const q of V.shut) light(...Ward.pt(q.lamp), true)
  if (my.beaten) g.drawImage(art.lv_after, L.after[0]*S, L.after[1]*S, art.lv_after.width*S, art.lv_after.height*S)
  if (cab.open > .01) shaft()
  for (const d of w.doors) leaf(d)
  C.found.forEach(([k, a, b], i) => { if (my.found.has(i) || Ward.veil(a, b)) return; const [x, y] = Ward.at(a, b), c = C.items[k].gag ? '#b9a27a' : C.items[k].vitality ? '#a8483a' : '#7d95a0'; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x-5*S, y, 10*S, S); g.fillStyle = '#17130f'; g.fillRect(x-4*S, y-7*S, 8*S, 7*S); g.fillStyle = c; g.fillRect(x-3*S, y-6*S, 6*S, 5*S); g.fillStyle = '#e8dcc0'; g.fillRect(x-2*S, y-5*S, 4*S, 2*S); })
  for (const k of L.keys) if (!my.keys.includes(k.id) && !guarded(k)) { const [x, y] = Ward.at(...k.at), u = calm.matches ? 0 : Math.round(Math.sin(clock*2.4)); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x-4*S, y, 8*S, S); g.fillStyle = '#e6c25a'; for (const [a, b, c, e] of [[-4,-7,4,1],[-4,-4,4,1],[-4,-7,1,4],[-1,-7,1,4],[0,-6,5,1],[2,-5,1,1],[4,-5,1,2]]) g.fillRect(x+a*S, y+(b+u)*S, c*S, e*S) }
  // now the light. People are lit and cast shadows on their own, so they come after
  const folk = [lamps.person('you', me.x, me.y, 144, 128, [me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0], FOOT[chosen][1]], q => q.drawImage(art['turn'+chosen], step()*144, (me.back*2+me.right)*128, 144, 128, 0, 0, 144, 128))]
  crowd = []; const inView = (x, y) => Math.abs(x-cam.x)*cam.k < innerWidth/2+140 && Math.abs(y-cam.y)*cam.k < innerHeight/2+320, join = (id, x, y, W, H, foot, draw) => { if (!inView(x, y)) return; const f = lamps.person(id, x, y, W, H, foot, draw); folk.push(f); crowd.push({f, id, near: y > me.y}) }, T = calm.matches ? 0 : clock
  if (!my.met) { const im = art['bt_'+C.special.enemy], h = Math.round(50*S), q = Math.round(h*im.width/im.height), [x, y] = Ward.at(...C.special.at), u = Math.sin(T*1.5)*1.6+(Math.sin(T*.61) > .985 ? Math.sin(T*50)*2 : 0); join('special', x, y, q, h+4, [q/2, h+2], c => { c.imageSmoothingEnabled = true; c.drawImage(im, 0, 4-u, q, h+u) }) }          // The Examiner leans in and out
  if (!my.beaten) { const [x, y] = Ward.at(...L.nurse); join('nurse', x, y, Math.round(34*S), Math.round(88*S), [17*S, 85*S], nurseBody) }
  folks().forEach((q, i) => join(q.id, q.x, q.y, 130, 150, [leaning(q) ? 58 : 72, 140], figure(q, i, T)))
  if (guard) folk.push(lamps.person('guard', guard.x, guard.y, 170, 179, [85, 168], c => c.drawImage(art.guard, guard.f*200, 0, 200, 210, 0, 0, 170, 178.5)))
  const beat2 = calm.matches ? 1 : .82+.18*Math.sin(clock*3), spots = glows.map(([x, y, red]) => [x, y+3*S, 24, red ? '255,52,36' : '70,230,120', red ? .5*beat2 : .34])
  { const [x, y] = Ward.at(L.chair[0]-5.2, L.chair[1]-2); spots.push([x, y-26*S, 40, '90,235,170', calm.matches ? .3 : pulse2()]) }          // the monitor in the Treatment Room
  { const [x, y] = Ward.at(L.lift[0], L.lift[1]); spots.push([x, y-38*S, 26, '255,46,34', .4*beat2]); if (cab.open > .02) spots.push([x+10*S, y-4*S, 60*cab.open+4, '255,226,170', .75*cab.open]) }          // over the elevator, and what comes out of it
  { const [x, y] = Ward.pt([1092, 838]); spots.push([x, y, 30, '255,50,36', .42*beat2]) }                                                                                         // the stair sign
  if (my.fit >= C.fit.portal) for (const m of L.mirrors) if (!Ward.veil(m.a, m.b+1)) { const [x, y] = Ward.at(m.a, m.b); spots.push([x, y-16*S, 34, '255,40,28', .42*beat2]) }          // open mirrors
  L.lights.forEach((q, i) => { const n = lamps.power[i]; if (q.mood === 'fail' && n > .06 && n < .6) { const [a, b, z] = q.pos; spots.push([((a-b)*12+L.origin[0])*S, ((a+b)*6+L.origin[1]-z)*S, 17, '255,96,28', .55]) } })          // a failing tube glows orange before it catches
  lamps.lay(g, folk, spots); for (const q of glows) bead(...q); glints()
  for (const f of folk) lamps.mirror(g, f); screens(); for (const q of crowd) if (!q.near) stand(q); figures = folk
}
function glints() {                                      // things you can pick up are lit by the room and nothing else (KC: light comes from things in the world). A sparkle now and then is all that gives them away
  const star = (x, y) => { g.fillStyle = '#fff'; g.fillRect(x, y-S, S, 3*S); g.fillRect(x-S, y, 3*S, S) }, on = n => !calm.matches && Math.sin(clock*2+n) > .8
  C.found.forEach(([, a, b], i) => { if (!my.found.has(i) && !Ward.veil(a, b) && (calm.matches || on(i*1.7))) { const [x, y] = Ward.at(a, b); star(x+3*S, y-8*S) } }); L.keys.forEach((k, i) => { if (my.keys.includes(k.id) || guarded(k)) return; const [x, y] = Ward.at(...k.at); g.fillStyle = '#f6d670'; for (const [a, b, c, e] of [[-4, -7, 4, 1], [0, -6, 5, 1]]) g.fillRect(x+a*S, y+(b+(calm.matches ? 0 : Math.round(Math.sin(clock*2.4))))*S, c*S, e*S); if (calm.matches || Math.sin(clock*3+i) > .5) star(x+4*S, y-8*S) })
}
const stand = ({f, id}) => { Touch(g, id+(reaching === id ? me.x > f.x+6 ? 'l' : 'r' : ''), f.body, [0, 0, f.w, f.h], f.w, f.h, f.x-f.foot[0], f.y-f.foot[1]); g.drawImage(f.body, f.x-f.foot[0], f.y-f.foot[1]) }
// ---- small movement: nothing in the ward keeps quite still ----
let crowd = [], gloom = 0, wetFeet = 0, foot = 1; const prints = [], fell = new Map(), LEVELPX = p => Ward.pt(p).map(v => v/S)
const DRIPS = [...L.stands.map(q => [q[0], q[1], q[2], q[3], 'iv']), ...L.taps.map((q, i) => [q[0], q[1], q[2], q[3], i%2 ? 'drip' : 'drip2']), ...[[254, 304, 350, 'iv'], [406, 656, 712, 'iv'], [434, 380, 396, 'drip']].map(([x, a, b, k]) => { const [u, y0] = LEVELPX([x, a]), y1 = LEVELPX([x, b])[1]; return [u, y0, y1, null, k] })]
const CLOTH = [...L.cloths, ...[[[757, 122], [832, 160], [832, 222], [757, 208]], [[164, 684], [256, 730], [256, 842], [164, 792]]].map(poly => ({poly: poly.map(LEVELPX)}))], hiddenAway = k => k && !Ward.shown.has(k)
const STAIN = [...L.stains, ...[[548, 514, .9], [905, 356, .9], [1190, 192, .7], [345, 868, .8], [252, 520, .6], [345, 478, .7], [520, 782, .8]].map(([x, y, r]) => [...Ward.tile(...Ward.pt([x, y])), r])]
function nurseBody(c) {                                  // the Charge Nurse breathes, slowly. Now and then her head goes somewhere else for a moment
  const im = art.lv_nurse, T = calm.matches ? 0 : clock, b = (Math.sin(T*1.25)+1)/2, k = Math.floor(T/5.7), u = T-k*5.7, jerk = u < .16 && Math.sin(k*12.9)*43758.5%1 > .1 ? 1.4 : 0, look = Math.max(-1, Math.min(1, (me.x-Ward.at(...L.nurse)[0])/260)), X = S, Y = 3*S
  c.drawImage(im, 0, 50, 32, 35, X, Y+50*S, 32*S, 35*S); c.drawImage(im, 0, 15, 32, 35, X-b*.3*S, Y+(15-b)*S, (32+b*.6)*S, (35+b)*S+1); c.drawImage(im, 0, 0, 32, 15, X+(look*.8+jerk)*S, Y-(b*1.05)*S, 32*S, 15*S+1)          // legs, chest, head
}
function sway(q, i) {                                    // cloth: rows slide past each other, more the lower they hang
  if (hiddenAway(q.secret) || calm.matches) return; const xs = q.poly.map(p => p[0]), ys = q.poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (Math.abs((x0+x1)/2*S-cam.x)*cam.k > innerWidth/2+80 || Math.abs((y0+y1)/2*S-cam.y)*cam.k > innerHeight/2+120) return
  const gust = .55+.45*Math.sin(clock*.37+i*2), draft = Math.max(0, 1-Math.hypot(me.x/S-(x0+x1)/2, (me.y/S-y1)*2)/60)*(going ? 1 : .3), big = q.plane ? 1 : 4, im = q.plane ? art.lv_level : art.lv_ward, ox = q.plane ? 0 : L.ward[0], oy = q.plane ? 0 : L.ward[1]
  g.save(); g.beginPath(); q.poly.forEach(([x, y], k) => k ? g.lineTo(x*S, y*S) : g.moveTo(x*S, y*S)); g.clip(); for (let y = Math.floor(y0); y < y1; y++) { const d = (y-y0)/(y1-y0), m = Math.sin(clock*1.35+i-d*3.4)*d*(gust*1.9+draft*2.2), n = Math.round(m*2)/2; if (n) g.drawImage(im, (x0-ox)*big, (y-oy)*big, (x1-x0)*big, big, (x0+n)*S, y*S, (x1-x0)*S, S*1.02) } g.restore()
}
function stir() {                                        // drawn before the light, so it is lit like everything else
  for (const [x, y, a, side, n, k] of prints) { g.save(); g.translate(x, y); g.transform(Math.cos(a), Math.sin(a)/2, -Math.sin(a), Math.cos(a)/2, 0, 0); g.fillStyle = `rgba(122,14,12,${n*Math.max(0, 1-(clock-k)/150)})`; g.beginPath(); if (chosen === 2) g.rect(-9, side*9-2.5, 20, 5); else { g.ellipse(3, side*6, 6, 3.6, 0, 0, 7); g.ellipse(-7, side*6, 3.4, 2.8, 0, 0, 7) } g.fill(); g.restore() }
  CLOTH.forEach(sway)
  V.shut.forEach((q, i) => { const j = jolt(q); if (!j) return; const p = [[[515, 345], [577, 374], [577, 508], [515, 478]], [[880, 238], [941, 209], [941, 324], [880, 354]]][i].map(Ward.pt), k = 4/S; g.save(); g.beginPath(); p.forEach((c, n) => n ? g.lineTo(...c) : g.moveTo(...c)); g.clip(); g.drawImage(art.lv_ward, L.ward[0]*S+j, L.ward[1]*S+(i ? -j/2 : j/2), 335*S, 266*S); g.restore() })
  DRIPS.forEach(([x, a, b, k, kind], i) => { if (hiddenAway(k)) return; const p = kind === 'iv' ? 1.7+i%3*.35 : 2.6+i%4*.8, u = clock/p+i*.37, n = Math.floor(u), f = (u-n)*p, fall = kind === 'iv' ? .5 : .16
    if (f < fall) { const e = f/fall; g.fillStyle = kind === 'iv' ? '#e8b8a8' : '#cfe6ee'; g.fillRect(x*S, (a+(b-a)*e*e)*S, S*.8, S*(kind === 'iv' ? 1.6 : 1.2)) } else if (kind !== 'iv' && f < fall+.22) { g.fillStyle = `rgba(220,240,248,${.7*(1-(f-fall)/.22)})`; g.fillRect((x-1.2)*S, b*S, 3.2*S, .7*S) }
    if (f >= fall && fell.get(i) !== n) { if (fell.has(i) && Math.hypot(x-me.x/S, (b-me.y/S)*2) < 170) amb.at(kind, x, b, {v: kind === 'iv' ? .30 : .55, wall: Ward.space(...Ward.tile(x*S, (b+14)*S)) !== w.here && !k, wet: .5}); fell.set(i, n) } })
}
const pulse2 = () => { const f = my.current_vitality/my.maximum_vitality, u = clock/(f > .5 ? 1.07 : f > .25 ? .53 : .36)%1; return .22+.05*Math.sin(clock*31)+.34*Math.exp(-((((u+.5)%1-.5)/.07)**2)) }          // its light jumps with your heart
function screens() {                                     // the monitor in the Treatment Room. The heart on it is yours
  const f = my.current_vitality/my.maximum_vitality, T = f > .5 ? 1.07 : f > .25 ? .53 : .36, W = 9.5; for (const [x, y] of L.screens) { if (Math.abs(x*S-cam.x)*cam.k > innerWidth/2+80) continue; g.save(); g.transform(S, -.27*S, 0, S, (x+1.5)*S, (y+5.2)*S); g.fillStyle = '#04120c'; g.fillRect(0, 0, W, 8); g.strokeStyle = '#123d2a'; g.lineWidth = .25; g.beginPath(); for (let i = 2; i < W; i += 2.4) { g.moveTo(i, 0); g.lineTo(i, 8) } g.moveTo(0, 4); g.lineTo(W, 4); g.stroke()
    const head = (clock/T/2%1)*W, up = i => { const q = (i/W*2)%1; return q < .1 ? 0 : q < .16 ? -.8 : q < .22 ? .3 : q < .28 ? -3.1 : q < .36 ? 1.5 : q < .5 ? 0 : q < .62 ? -.7 : 0 }; for (let i = 0; i < W; i += .25) { const old = ((head-i+W)%W)/W; g.fillStyle = `rgba(110,255,170,${Math.max(0, 1-old*1.25)})`; const a = 4+up(i), b = 4+up(i+.25); g.fillRect(i, Math.min(a, b), .35, Math.abs(a-b)+.45) } g.restore() }
}
const FLOORS = {maintenance: 'grit', supply: 'grit', boss: 'soft', far: 'soft', unlisted: 'soft'}
function tread() {                                       // a foot comes down: what the floor says, and what you leave on it
  if (F === 3 && ward && own.play('RADIOLOGY_STONETILE_STEP', .85+Math.random()*.3)) return; if (!ward || F > 1) return amb.step('tile', 0); const [a, b] = Ward.tile(me.x, me.y), kind = Ward.byId[w.here]?.kind; amb.step(FLOORS[kind] || 'tile', wetFeet); foot = -foot
  if (wetFeet > .06) { hid || cover(); const i = hid[Math.round(me.y/S)*L.size[0]+Math.round(me.x/S)]; if (!i || L.planes[i]?.[0] === 'w') prints.push([me.x, me.y, Math.atan2(aim[1], aim[0]), foot, .95*Math.sqrt(wetFeet), clock]); if (prints.length > 90) prints.shift(); wetFeet *= .84 }
}
const aim = [1, 0], lit = []; let elsewhere = []
function listen(t, dt) {                                 // hands the ward's sounds their places
  { const how = away || beyond || s.querySelector(':scope>.battle') ? 'fight' : s.querySelector(':scope>.over') ? 'menu' : 'walk'; own.hear(F === 3 && ward ? 'level3' : null, 'RADIOLOGY_VOID_LOOP', how, me.x, me.y, F === 3 ? isles.sources() : {}) }
  const x = me.x/S, y = me.y/S, how = away || s.querySelector(':scope>.battle') ? 'fight' : s.querySelector(':scope>.over') ? 'menu' : 'walk'; if (F > 1) { const q = how === 'fight' ? 0 : 1; return amb.hear(t, x, y, how, [], () => q ? [x+(Math.random()-.5)*300, y+(Math.random()-.5)*150] : null, own.ready) } if (!ward) return amb.hear(t, 0, 0, how, [[0, 0, .9]], () => [40*(Math.random()-.5)*8, 60])
  const tubes = []; L.lights.forEach((q, i) => { const [a, b] = Ward.at(q.pos[0], q.pos[1]).map(v => v/S), p = lamps.power[i] || 0; if (Math.hypot(a-x, (b-y)*2) > 200) { lit[i] = p; return } if (p > .02) tubes.push([a, b, p]); const was = lit[i] ?? p; if (q.mood === 'fail' && !calm.matches) { if (was > .3 && p < .06) amb.at('tink', a, b, {v: .36}); if (was < .06 && p > .3) amb.at('strike', a, b, {v: .3}) } lit[i] = p })
  if (!my.beaten && w.here === 'boss') { const n = Math.floor(clock*1.25/6.283); if (lit.breath !== n) { lit.breath = n; const [a, b] = Ward.at(...L.nurse); amb.at('breath', a/S, b/S, {v: 1.1, reach: 6}) } }
  amb.hear(t, x, y, how, tubes, () => { const [a, b] = Ward.tile(me.x, me.y), can = L.spaces.filter(q => q.name && !q.painted && q.id !== w.here && !hiddenAway(q.secret)).map(q => [(q.rect[0]+q.rect[2])/2, (q.rect[1]+q.rect[3])/2]).filter(([c, d]) => { const n = Math.hypot(c-a, d-b); return n > 5 && n < 22 }), p = can[Math.floor(Math.random()*can.length)]; return p && Ward.at(...p).map(v => v/S) })
}
let figures = []
function shaft() {                                       // the elevator, open
  const [a, b] = L.lift, v = 2.4*cab.open, q = (t, z) => { const [x, y] = Ward.at(a, b+t); return [x, y-z*S] }, face = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((e, i) => i ? g.lineTo(...e) : g.moveTo(...e)); g.fill() }
  face('#0a0909', q(-v, 1), q(v, 1), q(v, 32), q(-v, 32)); if (cab.open > .3) { const u = v*.8; face('#4b4a45', q(-u, 7), q(u, 7), q(u, 30), q(-u, 30)); face('#6d6b62', q(-u, 18), q(u, 18), q(u, 30), q(-u, 30)); face('#2b1512', q(-u, 1.5), q(u, 1.5), q(u, 7), q(-u, 7)); face('#e9dfc4', q(-.7, 28), q(.7, 28), q(.7, 30), q(-.7, 30)) }
}
const club = () => { if (ward && F < 2) { const f = figures.find(q => q.x === guard.x && q.y === guard.y && q.w === 170); if (f) { Touch(g, 'guard'+guard.f, f.body, [0, 0, f.w, f.h], f.w, f.h, f.x-f.foot[0], f.y-f.foot[1]); g.drawImage(f.body, f.x-f.foot[0], f.y-f.foot[1]) } return } g.imageSmoothingEnabled = false; Touch(g, 'guard2'+guard.f, art.guard, [guard.f*200, 0, 200, 210], 170, 179, guard.x-85, guard.y-168); g.drawImage(art.guard, guard.f*200, 0, 200, 210, guard.x-85, guard.y-168, 170, 178.5) }
function front() {                                       // whatever stands between you and the camera is drawn again, over you
  hid || cover(); const X = Math.round(me.x/S)-30, Y = Math.round(me.y/S)-50, [a, b] = Ward.tile(me.x, me.y), im = mg.createImageData(60, 60); let any = false
  for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { const u = X+x, v = Y+y, i = u < 0 || v < 0 || u >= L.size[0] || v >= L.size[1] ? 0 : hid[v*L.size[0]+u]; if (i && Ward.hides(i, a, b)) { im.data[(y*60+x)*4+3] = 255; any = true } }
  if (any) { mg.globalCompositeOperation = 'source-over'; mg.putImageData(im, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.drawImage(art.lv_level, X, Y, 60, 60, 0, 0, 60, 60) }
  const shut = w.doors.filter(d => d.open < .98 && Math.hypot(d.at[0]-a, d.at[1]-b) < 5 && (d.wall === 'a' ? a < d.at[0] : b < d.at[1])); if (!any && !shut.length) return
  glows = []; const main = g; lamps.patch(main, X-45, Y-45, 150, 150, q => { g = q; if (any) g.drawImage(mask, X*S, Y*S, 60*S, 60*S); CLOTH.forEach((q, i) => { if (q.plane && Ward.hides(q.plane, a, b)) sway(q, i) }); shut.forEach(leaf); g = main }); for (const q of glows) bead(...q)
}
const tint = el('canvas', {width: 144, height: 128}), tg = tint.getContext('2d')
function aura(t) {                                       // whoever has a negative status glows with its colour. With several, one colour after another
  const n = my.status.length, long = calm.matches ? 4 : AURA, i = Math.floor(t/long), u = t/long-i, a = calm.matches ? .6 : .2+.8*Math.sin(Math.PI*u)**2, x = -(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), y = -FOOT[chosen][1]
  tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, 144, 128); tg.drawImage(art['turn'+chosen], step()*144, (me.back*2+me.right)*128, 144, 128, 0, 0, 144, 128); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = C.statuses[my.status[i%n]].color; tg.fillRect(0, 0, 144, 128)
  for (const [r, k] of [[9, .05], [6, .09], [3.5, .2], [1.6, .6]]) { g.globalAlpha = a*k; for (let q = 0; q < 8; q++) g.drawImage(tint, x+Math.cos(q*Math.PI/4)*r, y+Math.sin(q*Math.PI/4)*r) } g.globalAlpha = 1
}
let going = false; const step = () => going ? 12+Math.floor(dist/STRIDE*2)%8 : calm.matches ? 0 : Math.floor(clock*[3.4, 3.0, 2.6][chosen])%12          // sheet columns: 12 standing frames (one breath), then 8 walking (tools/make_motion.py)
// ---- the first room: one tube on the back wall ----
const TUBE = [262, 212], shape = el('canvas', {width: 144, height: 128}), sh = shape.getContext('2d')          // the spot on the floor under it
function cell() {
  let G = g.createRadialGradient(TUBE[0]+24, TUBE[1]+30, 40, TUBE[0]+24, TUBE[1]+30, 330); G.addColorStop(0, '#fff'); G.addColorStop(.45, twin ? '#dfe6ee' : '#cfc6b8'); G.addColorStop(1, twin ? '#8d98a8' : '#5d5a5e'); g.globalCompositeOperation = 'multiply'; g.fillStyle = G; g.fillRect(0, 0, ...ROOM)
  const k = calm.matches ? 1 : .9+.1*Math.sin(clock*5.1)*Math.sin(clock*1.3), u = calm.matches ? 1 : .75+.25*Math.sin(clock*2.6); g.save(); g.beginPath(); [[254, 1], [503, 112], [503, 302], [255, 437], [8, 295], [8, 110]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip(); g.globalCompositeOperation = 'lighter'
  for (const [x, y, r, c, n] of twin ? [[302, 48, 92, '214,236,255', .22*k], ...(twin === 'twin' ? [[109, 145, 30, '40,130,255', .30*u]] : []), [457, 168, 32, '40,130,255', .30*u]] : [[302, 48, 92, '255,238,196', .26*k], [109, 145, 34, '255,40,26', .34*u], [457, 168, 36, '255,44,28', .34*u]]) { G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(${c},${n})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(x-r, y-r, r*2, r*2) }
  g.restore(); g.globalCompositeOperation = 'source-over'; const [fx, fy] = FOOT[chosen], X = me.right ? 143-fx : fx; sh.globalCompositeOperation = 'source-over'; sh.clearRect(0, 0, 144, 128); sh.drawImage(art['turn'+chosen], step()*144, (me.back*2+me.right)*128, 144, 128, 0, 0, 144, 128); sh.globalCompositeOperation = 'source-in'; G = sh.createLinearGradient(0, fy, 0, 0); G.addColorStop(0, 'rgba(6,4,4,.62)'); G.addColorStop(1, 'rgba(6,4,4,.05)'); sh.fillStyle = G; sh.fillRect(0, 0, 144, 128)
  const dx = me.x-TUBE[0]-24, dy = (me.y-TUBE[1]+30)*2, n = Math.hypot(dx, dy) || 1, long = .5+n/260, side = dy/n < 0 ? -1 : 1          // shadow falls away from the tube and grows as you walk off
  g.save(); g.beginPath(); FLOOR1.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip(); g.transform(dy/n*side, -dx/n/2*side, -dx/n*long, -dy/n/2*long, me.x, me.y); g.imageSmoothingEnabled = false; g.drawImage(shape, -X, -fy); g.restore()
}
function walk(dt) {
  let dx = keys.has('ArrowRight')-keys.has('ArrowLeft'), dy = keys.has('ArrowDown')-keys.has('ArrowUp')
  if (!dx && !dy && target) { dx = target[0]-me.x; dy = (target[1]-me.y)*2; if (Math.hypot(dx, dy) < (route.length ? 10 : 4)) { dx = dy = 0; if (want) target = route.shift() || null } }
  const n = Math.hypot(dx, dy); if (!n) return false
  aim[0] = dx/n; aim[1] = dy/n; if (Math.abs(dx)/n > .15) me.right = dx > 0; if (Math.abs(dy)/n > .15) me.back = dy < 0
  const a = Math.atan2(dy, dx), v = (ward ? V.speed : SPEED)*dt*(my.status.includes('uneven') ? UNEVEN : 1)
  for (const o of ward ? [0, .5, -.5, 1, -1, 1.35, -1.35] : [0, .5, -.5, 1, -1]) { const x = me.x+Math.cos(a+o)*v, y = me.y+Math.sin(a+o)*v/2; if (free(x, y)) { me.x = x; me.y = y; dist += v; return true } }
  return false
}
// ---- developer mode's way in (dev.js) ----
const dev = {
  get escaping() { return away && !beyond }, set quiet(v) { quiet = v }, get quiet() { return quiet },
  open() { my.open = my.called = my.lamp = true; w.left = true; if (!ward) place(true) }, down() { if (F > 1) { floor(1); place(true) } }, async place2(id) { my.open = my.called = my.lamp = true; my.lift = Math.max(2, my.lift); await lab.load(); floor(2); const [a, b, c, d] = lab.byId[id].rect, all = []; for (let i = a+.6; i < c-.4; i += .5) for (let j = b+.6; j < d-.4; j += .5) if (lab.free(...lab.at(i, j))) all.push([Math.hypot(i-(a+c)/2, j-(b+d)/2), i, j]); const q = id === 'reception' ? [0, ...DESK2] : all.sort((p, k) => p[0]-k[0])[0]; enter(q[1], q[2]) }, gas(v) { for (const q of lab.gas) { q.on = v; q.left = v ? 0 : q.back } },
  async place3(id) { my.open = my.called = my.lamp = true; my.lift = Math.max(3, my.lift); await Promise.all([lab.load(), isles.load()]); floor(3); enter3(id) }, vessels(v) { for (const q of isles.vessels) if (q.hard !== undefined) { q.open = v; q.k = v ? 1 : 0; q.board = null } }, async wire(n) { if (F !== 3) await dev.place3('arrive'); await trying(async () => { if (await layer('wire', (o, ok) => Wire.play(o, ok, {el, wait: t => wait(t, sig), sfx, snd, calm, more: own.ready, board: Wire.make(n), hurt: sting, vitality: () => `${my.current_vitality}/${my.maximum_vitality}`, words: C.floor3.wire})) === 'down') await wake() }) },
  async white() { my.fit = Math.max(C.twin.fit, my.fit); await dev.place2('north'); await copy('twin') }, async store() { my.fit = Math.max(C.store.fit, my.fit); my.jars = 0; opened.clear(); await dev.place2('south'); await copy('store') }, elevator() { dev.open(); my.lift = Math.max(2, my.lift); if (F > 1) my.lift = 3; trying(ride) }, lie() { my.beaten = true; absent() }, first() { if (F > 1) floor(1); place(false); me.x = 256; me.y = 320; sign.textContent = '' }, async fight(id) { const e = C.enemies[id]; if (e.floor === 2 && F !== 2) await dev.place2('south'); if (e.floor === 3) { await dev.place3(id === 'technician' ? 'shield' : 'reading'); await wait(.3, sig); my.exposed = my.read = isles.here.technician.down = isles.here.radiologist.down = false; return trying(() => id === 'technician' ? technician(true) : radiologist(true)) } if (id !== 'director') dev.open(); trying(async () => id === 'director' ? (await dev.place2('office'), my.split = lab.down = false, await battle('director') === 'won' && await beaten()) : id === 'assistant' ? (await dev.place2('quar'), my.asleep = lab.napping = false, assistant(true)) : id === 'applicant' ? (await dev.place2('specimen'), my.hired = false, applicant(true)) : id === 'boss' ? (dev.down(), nurse()) : id === C.special.enemy ? special() : battle(id)) },
  place(id) { dev.down(); dev.open(); const q = Ward.byId[id]; if (q.secret) Ward.shown.add(q.secret); if (id === 'ward') [me.x, me.y] = Ward.pt(V.desk.go); else { const [a, b, c, d] = q.rect, all = []; for (let i = a+.8; i < c-.5; i += .5) for (let j = b+.8; j < d-.5; j += .5) { const p = Ward.at(i, j); if (Ward.free(...p, w.doors)) all.push([Math.hypot(i-(a+c)/2, j-(b+d)/2), p]) } if (!all.length) throw Error('no floor to stand on'); [me.x, me.y] = all.sort((p, k) => p[0]-k[0])[0][1] } cam.x = me.x; cam.y = me.y; target = want = null; route = []; gloom = 1 },
  async board(n) { if (F !== 2) await dev.place2('records'); await trying(async () => { if (await board(Levers.make(n), `TEST ${n+1}`) === 'down') await wake() }) },
  hunt() { dev.open(); my.itemized = my.cleared = my.revised = my.imaged = false; searched[1].clear(); trying(other) }, async hunt3() { my.imaged = false; searched[3].clear(); if (F !== 3) await dev.place3('scrub'); trying(other) }, async hunt2() { my.revised = false; searched[2].clear(); if (F !== 2) await dev.place2('observe'); trying(other) }, escape() { dev.place('treat'); my.treated = 0; my.improved = false; trying(treatment) }, after() { dev.place('boss'); trying(beaten) }, keep() { trying(async () => { for (let n = 1; n <= C.keepsakes.stages; n++) await behold(n, n-1) }) }, async after2() { await dev.place2('office'); trying(beaten) }, async escape2() { await dev.place2('treat'); my.treated = 0; my.improved = false; trying(treatment) }, notice() { my.called = my.lamp = true; nags = C.callbox.presses-1; trying(nag) }, bill() { trying(invoice) }, visitors() { if (F !== 2 && !ward) dev.open(); my.itemized = my.cleared = my.revised = my.imaged = true; trying(visitors) },
  fit(v) { my.fit = v; for (const q of L.secrets) q.fit <= v ? Ward.shown.add(q.id) : Ward.shown.delete(q.id) }, heal(v) { my.current_vitality = v || my.maximum_vitality; if (!v) my.current_focus = my.maximum_focus; readout() }, level() { B.levelUp(my, C); readout() },
  unlock() { w.doors.forEach(d => d.locked = false) }, keys() { if (F === 1) my.keys = L.keys.map(k => k.id); my.lift = F > 1 ? 3 : 2 }, items() { for (const k in C.items) my.items[k] = Math.max(1, my.items[k] || 0) }, map() { my.directory = w.plan = true; for (const q of L.spaces) if (!q.secret) w.seen.add(q.id); my.rooms = true; w.doors.forEach(d => d.known = true) }
}
if (file?.file.ward > 1) await lab.load(); if (file?.file.ward === 3) await isles.load(); if (file) { restore(file.file); my.run = file.run || my.run } else { place(false); me.x = 256; me.y = 320 } readout(); cv.focus({preventScroll: true}); window.__room = {get folks() { return folks() }, PEOPLE, drift, inSight, closer, PEEKS, own, beat: sound.beat, dev, lab, JARS, free, enter, ascend, enter3, isles, get riding() { return !!riding }, where: () => F > 1 ? up().name(me.x, me.y) || w.here : Ward.name(me.x, me.y) || w.here, get floor() { return F },  who: chosen, get spoke() { return spoke }, get nags() { return nags }, tint, written, record, art, calm, el, step, amb, lamps, prints, rattle, get wet() { return wetFeet }, get gloom() { return gloom }, owed, charges, battle, C, B, to: k => { want = k; route = way(THINGS[k].go); target = route.shift() || THINGS[k].go }, spot: p => { want = null; route = way(p); target = route.shift(); want = '' }, get busy() { return busy }, me, my, w, lockSome, place, cam, Ward, get ward() { return ward }, get THINGS() { return THINGS }, idle: v => idle = v}
await new Promise((ok, no) => {
  leave = ok; back.onclick = () => { if (busy) return; sfx('button_press'); if (doings() === filed) return ok(); trying(async () => { if (await ask('Return to title', 'Anything since your file was last saved will not be kept. Files are saved at the nurses station.', ['Leave anyway', 'Stay']) === 0) ok() }) }
  run((t, dt) => {
    clock = t; const d = Math.min(3, devicePixelRatio || 1), k = Math.min(innerWidth/ROOM[0], (innerHeight-(innerHeight < 520 ? 34 : 120))/ROOM[1], 2.4), key = [innerWidth, innerHeight, d].join()
    const wide = ward, full = ROOM
    if (wide) {
      const W = innerWidth, H = innerHeight; cam.k = Math.sqrt(W*H)/(V.wide/V.size); if (key !== size) { size = key; cv.width = Math.round(W*d); cv.height = Math.round(H*d); cv.style.width = W+'px'; cv.style.height = H+'px' } z = cam.k*d
      const e = 1-Math.exp(-dt*4), H2 = H/2; const to = eye || [me.x, me.y-24]; cam.x += (to[0]-cam.x)*e; cam.y += (to[1]-cam.y)*e; cam.ox = W/2-cam.x*cam.k; cam.oy = H2-cam.y*cam.k; if (held && target && !want) target = spot(held)
    } else if (key !== size) { size = key; z = k*d; cv.width = Math.round(ROOM[0]*z); cv.height = Math.round(ROOM[1]*z); cv.style.width = ROOM[0]*k+'px'; cv.style.height = ROOM[1]*k+'px' }
    if (beyond) return
    const had = dist, moving = !busy && walk(dt); going = moving; if (moving) my.bill('step', (dist-had)/(STRIDE*2)); if (moving && !near) wander(dist-had); if (F === 2 && ward) { const n = lab.tick(dt, me.x, me.y, !busy); if (n) gassed(n) } if (ward && !busy) drift(dt); if (ward) { zone(); swing(dt); for (const k in fading) fading[k] = Math.max(0, fading[k]-dt/2.5); cab.open += Math.max(-dt, Math.min(dt, cab.to-cab.open)) } if (!busy && w.left && (lockIn -= dt) < 0) { lockIn = LOCK_EVERY[0]+Math.random()*(LOCK_EVERY[1]-LOCK_EVERY[0]); lockSome() } if (moving || busy) idle = 0; else if ((idle += dt) > IDLE_SECONDS) { idle = 0; trying(async () => { if (!await health((Math.random() < .5 ? -1 : 1)*(1+Math.floor(Math.random()*IDLE_MOST)))) await interrupted() }) }
    if (moving && dist-stride > STRIDE*2) { stride = dist; sfx(['mara_shuffle', 'daniel_step', 'morgan_plate'][chosen], .35); hint.hidden = true; tread() }
    const by = k => THINGS[k].on() && (ward ? THINGS[k].near(me.x, me.y) : within(THINGS[k].near, me.x, me.y)); near = want && by(want) ? want : Object.keys(THINGS).find(by) || null          // what you tapped comes first
    if (near && near === want && !busy) interact()
    symptoms(); act.hidden = !near || busy > 0; hint.style.visibility = act.hidden ? '' : 'hidden'; if (near && act.textContent !== THINGS[near].label) act.textContent = THINGS[near].label
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(z, 0, 0, z, wide ? cam.ox*d : 0, wide ? cam.oy*d : 0); g.imageSmoothingEnabled = !wide || z < 2; g.imageSmoothingQuality = 'high'; if (F > 1 && wide) { g.imageSmoothingEnabled = z < 2; F === 3 ? floor3() : floor2() } else if (wide) { g.imageSmoothingEnabled = false; scenery() } else g.drawImage(twin ? art[twin === 'store' ? 'store' : 'white'] : art.room, 0, 0, ...full)
    if (twin === 'twin') { const k = calm.matches ? 0 : 1-Math.cos(t*1.35), q = art.white_cloth, up = 1+.011*k+(t-held2 < .5 ? .05*Math.sin((t-held2)*6.28) : 0); g.drawImage(q, 54*K, (812-200*up)*K, 306*K, 200*up*K); if (!my.dosed) { g.imageSmoothingEnabled = false; g.drawImage(art.cup, 596*K, 412*K, 11*3.4*K, 9*3.4*K); g.imageSmoothingEnabled = true; g.fillStyle = '#2f8fd6'; g.fillRect(602*K, 424*K, 24*K, 9*K) } }
    if (!wide && !twin) {
    if (my.open) g.drawImage(art.door_open, 970*K, 230*K, 200*K, 490*K)
    if (my.lamp) { g.globalAlpha = my.open || calm.matches ? 1 : .72+.28*Math.sin(t*3.2); g.drawImage(art.lamp, 1172*K, 414*K, 38*K, 46*K); g.globalAlpha = 1 }
    if (my.cup) { g.imageSmoothingEnabled = false; g.drawImage(art.cup, 638*K, 418*K, 11*3.4*K, 9*3.4*K); g.imageSmoothingEnabled = true }
    }
    if (!wide) cell(); if (riding) isles.carried(g, me.x, me.y, riding.trail); else { if (lying) Soft(g, me.x, me.y, 46, 19, .5); else { const n = step(), row = me.back*2+me.right; Touch(g, `you${n},${row}`, art['turn'+chosen], [n*144, row*128, 144, 128], 144, 128, me.x-(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), me.y-FOOT[chosen][1]) }
    g.imageSmoothingEnabled = false                                        // sheet rows: down-left, down-right, up-left, up-right
    if (guard && guard.y < me.y) club()
    g.save(); g.translate(me.x, me.y-(lying ? 14*lying : 0)); if (lying) g.rotate((me.back ? 1 : -1)*1.45*lying)
    if (my.status.length) aura(t)
    if (wide && F < 2) g.drawImage(figures[0].body, -figures[0].foot[0], -FOOT[chosen][1]); else if (wide) { const n = step(), row = me.back*2+me.right; Glow.person(g, 144, 128, -(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), -FOOT[chosen][1], c => c.drawImage(art['turn'+chosen], n*144, row*128, 144, 128, 0, 0, 144, 128), up().tints(me.x, me.y)) } else g.drawImage(art['turn'+chosen], step()*144, (me.back*2+me.right)*128, 144, 128, -(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), -FOOT[chosen][1], 144, 128)
    g.restore(); if (guard && guard.y >= me.y) club() }
    listen(t, dt)
    if (F > 1 && wide) { g.imageSmoothingEnabled = z < 2; if (!riding) up().front(g, me.x, me.y, you2); g.setTransform(1, 0, 0, 1, 0, 0); lamps.corners(g, cv.width, cv.height); g.setTransform(z, 0, 0, z, cam.ox*d, cam.oy*d) } else if (wide) { for (const q of crowd) if (q.near) stand(q); front(); lamps.air(g, t); g.setTransform(1, 0, 0, 1, 0, 0); lamps.corners(g, cv.width, cv.height); if (gloom > 0) { gloom = Math.max(0, gloom-dt/.8); if (!calm.matches) { g.fillStyle = `rgba(0,0,0,${.6*gloom*gloom})`; g.fillRect(0, 0, cv.width, cv.height) } } g.setTransform(z, 0, 0, z, cam.ox*d, cam.oy*d) }
    const shadeAll = () => wide ? g.fillRect(-cam.ox/cam.k, -cam.oy/cam.k, innerWidth/cam.k, innerHeight/cam.k) : g.fillRect(0, 0, ...full)
    let shade = calm.matches || wide ? 0 : Math.sin(t*1.7)*Math.sin(t*4.1+1) > .93 ? .16 : .03+.02*Math.sin(t*9)                                    // tired fluorescent tube
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${shade})`; shadeAll()
    if (hit?.brief && t-hit.t > PULSE*.9) hit = null
    if (hit && !hit.brief) { const u = Math.min(1, (t-hit.t)/PULSE); const c = Math.max(0, Math.sin(Math.PI*Math.min(1, u*1.1)))*.75, k = v => Math.round(255-(255-v)*c); g.globalCompositeOperation = 'multiply'; g.fillStyle = hit.n < 0 ? `rgb(255,${k(40)},${k(32)})` : `rgb(${k(60)},255,${k(110)})`; shadeAll() }
    g.globalCompositeOperation = 'source-over'
    if (hit) { const u = Math.min(1, (t-hit.t)/PULSE); g.font = '30px VT323,monospace'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#000'; g.fillStyle = hit.n < 0 ? '#ff5a45' : '#5dff94'; const w = (hit.n > 0 ? '+' : '-')+Math.abs(hit.n), y = me.y-100-u*22; g.strokeText(w, me.x, y); g.fillText(w, me.x, y) }
    const f = my.current_vitality/my.maximum_vitality, beatTime = f > .5 ? 1.07 : f > .25 ? .53 : .36                                          // the trace quickens as Vitality falls, and ends flat
    p.clearRect(0, 0, 264, 52); p.strokeStyle = f < .26 ? '#e0453a' : '#33d766'; p.lineWidth = 3
    if (f > 0) beat(p, 264, (t/beatTime%1)*300-18, 26, 1.7); else { p.beginPath(); p.moveTo(0, 26); p.lineTo(264, 26); p.stroke() }
  }, sig).catch(no)
})
}
