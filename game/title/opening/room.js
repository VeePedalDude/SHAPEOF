// Walking the ward, from the SNES ROM (Build 19). The first room is finished: call box, keypad, mirror, pill cup, door. Every other room is a stand-in from ward.js.
// The patient chart and the ward survey (map) open from anywhere.
// opening.js hands this its tools (sound, screens, art). Words and numbers come from text.json.
window.FirstRoom = ({el, show, run, wait, sfx, music, art, text, calm, beat}) => async function room(sig, chosen) {
// ---- values to tweak ----
const SPEED = 62, STRIDE = 11                 // walking, from the walk test
const KEYPAD_COST = 1, IDLE_COST = 1          // Vitality: each time the keypad is opened, and each full minute standing still
const IDLE_SECONDS = 60, PULSE = .8           // how long a health change shows
// Where things are, on the room's 512 x 453 grid: hit = what you tap, near = where it can be used from, go = where a tap walks to
const FIRST = {
  cup:    {label: 'Unlabeled pill cup', hit: [196,150,268,234], near: [220,262,296,323], go: [250,284], on: () => my.cup},
  mirror: {label: 'Mirror',   hit: [148,146,190,246], near: [158,262,219,323], go: [190,288], on: () => true},
  call:   {label: 'Call box', hit: [86,122,134,196],  near: [80,258,157,319],  go: [120,288], on: () => !my.called},
  keypad: {label: 'Keypad',   hit: [372,86,476,276],  near: [386,283,466,347], go: [418,308], on: () => my.lamp && !my.open},
  door:   {label: 'Door',     hit: [372,86,476,276],  near: [386,283,466,347], go: [424,306], on: () => my.open},
}
// -------------------------
const FOOT = [[78,111],[80,111],[92,111]], WALK = [1, 0, 2, 0], ROOM = [512, 453], K = 512/1333, NAME = ['Mara', 'Daniel', 'Morgan'][chosen], low = NAME.toLowerCase()
const FLOOR1 = [[256,204],[474,302],[256,414],[38,291]], BLOCK1 = [{x:229,y:215,rx:46,ry:23},{x:290,y:217,rx:28,ry:14}], ARRIVE1 = [420, 306]
const w = Ward.start()                        // where you are, what you've seen, every door
let THINGS = FIRST, FLOOR = FLOOR1, BLOCK = BLOCK1, shape = null, stand = null
const inside = (x, y) => FLOOR.every((a, i) => { const b = FLOOR[(i+1)%4]; return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]) >= 0 })
const free = (x, y) => inside(x, y) && BLOCK.every(b => ((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2 >= 1)
const within = ([a, b, c, d], x, y) => x >= a && x < c && y >= b && y < d
const my = {...text.stats[chosen], called: false, lamp: false, open: false, cup: true, pills: 0}          // this visit; nothing is saved yet
const me = {x: 256, y: 320, right: false, back: false}, keys = new Set()
let target, want, dist = 0, stride = 0, z = 1, size = '', busy = 0, idle = 0, near = null, hit = null, clock = 0, leave
const hz = {signal: sig}

const cv = el('canvas', {tabIndex: 0, 'aria-label': 'Hospital ward. Arrow keys walk, Enter uses what is nearby, C opens the patient chart, M opens the ward survey.'}), pulse = el('canvas', {width: 264, height: 52})
const bar = el('div', {className: 'bar'}), num = el('span'), vit = el('div', {className: 'vit', role: 'img'}, pulse, bar, num), act = el('button', {className: 'act'}), hint = el('p', {className: 'foot', textContent: 'Hold a finger on the floor or use the arrow keys to walk'})
const back = el('button', {className: 'back', textContent: 'Return to title'}), chartB = el('button', {className: 'open-chart', textContent: 'Patient chart'}), mapB = el('button', {className: 'open-chart open-map', textContent: 'Ward survey'}), sign = el('p', {className: 'where', role: 'status'})
music('room')
const s = await show('room', sig, cv, vit, hint, act, back, chartB, mapB, sign), g = cv.getContext('2d'), p = pulse.getContext('2d')

// ---- health ----
function readout() { const f = my.current_vitality/my.maximum_vitality; bar.style.backgroundSize = f*100+'% 100%'; vit.classList.toggle('low', f < .26); num.textContent = `${my.current_vitality}/${my.maximum_vitality}`; vit.setAttribute('aria-label', `Vitality ${my.current_vitality} of ${my.maximum_vitality}`) }
async function health(change) {                       // returns false when it runs out
  const was = my.current_vitality; my.current_vitality = Math.max(0, Math.min(my.maximum_vitality, was+change)); const real = my.current_vitality-was; readout()
  if (real) { sfx(real < 0 ? 'damage' : 'restore', 1.5); hit = {n: real, t: clock}; await wait(PULSE, sig); hit = null }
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

// ---- things in the room ----
const use = {
  async call() {
    sfx('button_press'); await say(text.call.title, text.call.pages, i => { if (i === text.call.pages.length-1) { my.lamp = true; sfx('success') } })
    if (my.lamp) my.called = true                      // closed early: it can be picked up again
  },
  async cup() {
    my.cup = false; my.pills = 1; sfx('plastic', 1.4); await say('Medications / Receipt', [`${text.pill.name} added to Medications.`])
  },
  mirror: () => layer('mirror', (o, ok) => {
    sfx('cursor_click'); let lean = 0; const face = el('img', {src: art['mirror_'+low].src, alt: `${NAME}'s reflection`}), frame = el('div', {className: 'frame'}, el('div', {}, face), el('img', {src: art['glass_'+low].src, alt: ''}))
    const go = d => { const n = Math.max(-1, Math.min(1, lean+d)); if (n !== lean) { lean = n; sfx('cursor_click') } face.style.transform = `translateX(${-lean*2.6}%)`; frame.style.setProperty('--shine', [.72, 1, .86][lean+1]) }
    const L = el('button', {textContent: 'Lean left', onclick: () => go(-1)}), R = el('button', {textContent: 'Lean right', onclick: () => go(1)}), B = el('button', {textContent: 'Return', onclick: () => { sfx('cursor_click'); ok() }})
    o.append(frame, el('div', {className: 'row'}, L, B, R)); B.focus()
    o.onkeydown = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); if (e.key === 'b') B.click() }
    return () => B.click()
  }),
  keypad: () => keypad(text.puzzle, () => { my.open = true; w.doors[0].locked = false }),
  door: () => travel(w.doors[0]),
}
async function keypad(q, opened) {
  if (!await health(-KEYPAD_COST)) return interrupted()
  music('keypad'); sfx('button_press')
  await layer('keypad', (o, ok) => {
    let typed = '', stale = false, done = false
    const entry = el('span'), words = el('p', {textContent: q.introduction, role: 'status'}), lamp = el('img', {className: 'lamp', src: art.unlocked.src, alt: '', hidden: true}), open = el('b', {className: 'lamp', textContent: 'OPEN', hidden: true})
    const draw = () => { entry.textContent = 'ENTRY: '+typed.padEnd(2, '_') }
    const press = k => {
      if (done) return
      if (k === 'CLR') { typed = ''; sfx('rejection') }
      else if (k === 'OK') {
        if (Number(typed) === Number(q.answer) && typed) { done = true; opened(); words.textContent = q.success; lamp.hidden = open.hidden = false; sfx('success'); setTimeout(() => sfx('mechanical_unlock', 1.4), 270); quit.textContent = 'Continue'; quit.focus() }
        else { stale = true; words.textContent = q.rejection; sfx('rejection') }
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
  music('room')
}

// ---- the rest of the ward ----
const doorHere = d => { d.known = true }
function place(room, from) {                             // put the patient in a room; from = the door they came through
  w.here = room; w.seen[room] = w.plan[room] = true; Ward.of(w, room).forEach(doorHere); keys.clear(); target = want = near = null
  if (room === 0) { THINGS = FIRST; FLOOR = FLOOR1; BLOCK = BLOCK1; shape = stand = null; [me.x, me.y] = ARRIVE1; me.back = false; me.right = false; return }
  shape = Ward.shape(room); FLOOR = shape.floor; BLOCK = []; THINGS = {}; stand = Ward.standIn(room, w)
  for (const d of Ward.of(w, room)) {
    const k = Ward.side(d, room), [x, y] = shape.door[k], go = shape.stand[k], wall = k === 0 || k === 3
    THINGS['door'+d.id] = {get label() { return d.locked ? (d.kind === 'S' ? 'Door' : 'Keypad') : w.seen[Ward.other(d, room)] ? 'To '+Ward.ROOMS[Ward.other(d, room)].name : 'Door' },
      hit: wall ? [x-34, y-100, x+44, y+8] : [x-34, y-22, x+34, y+26], near: [go[0]-34, go[1]-17, go[0]+34, go[1]+17], go, on: () => true, use: () => d.locked ? unlock(d) : travel(d)}
  }
  if (room === Ward.DIRECTORY && !my.directory) { const [x, y] = shape.P(shape.u*.24, shape.v*.3); THINGS.directory = {label: 'Drawer', hit: [x-26, y-40, x+26, y+10], near: [x-52, y-26, x+52, y+30], go: [x, y+12], on: () => !my.directory, use: directory} }
  if (from) { const k = Ward.side(from, room); [me.x, me.y] = shape.stand[k]; me.back = k === 1 || k === 2; me.right = k === 2 || k === 3 }
}
async function travel(d) {
  const from = w.here, to = Ward.other(d, from); sfx('button_press', 1.2); s.classList.add('dark'); await wait(.28, sig)
  w.left = true; w.trail.push([from, to]); if (d.kind === 'R') d.locked = true          // a relocking door locks behind you, and has a keypad on both sides
  place(to, d); sign.textContent = Ward.ROOMS[to].name; sfx(d.kind === 'R' ? 'mechanical_unlock' : 'tray', .9); await wait(.12, sig); s.classList.remove('dark')
}
async function unlock(d) {
  if (d.kind === 'S') { sfx('rejection'); return say('Scripted access', ['Discharge requires the Ward Adjudicant consent.']) }
  return keypad({...text.puzzle, ...d.puzzle}, () => { d.locked = false; stand = Ward.standIn(w.here, w) })
}
async function directory() {
  my.directory = true; w.plan = w.plan.map(() => true); sfx('paper_turn')
  await say('Ward directory', ['Architecture recorded. A plan is not a visit.', 'Live locks remain unconfirmed.'])
}
const survey = () => layer('survey', (o, ok) => {        // the map
  sfx('paper_turn'); const cv = el('canvas', {role: 'img'}), note = el('p', {className: 'note-line', role: 'status'}), name = Ward.ROOMS[w.here].name
  const key = (c, t) => el('span', {}, el('i', {className: c}), t), quit = el('button', {textContent: 'Return', onclick: () => { sfx('paper_turn', .8); ok() }})
  const f = shape ? shape.where(me.x, me.y) : [((me.x-256)/31.1+(me.y-204)/14.5)/14, ((me.y-204)/14.5-(me.x-256)/31.1)/14]
  Ward.survey(cv, w, f.map(v => Math.max(0, Math.min(1, v))), art.map, text.map); cv.style.setProperty('--ar', cv.width/cv.height)
  note.textContent = w.left ? 'You are in: '+name : 'There is nothing beyond the room.'; cv.setAttribute('aria-label', w.left ? `Map. You are in ${name}. Rooms visited: ${Ward.ROOMS.filter((_, i) => w.seen[i]).map(q => q.name).join(', ')}.` : 'Map: one room. '+note.textContent)
  if (w.left) cv.onclick = e => { const b = cv.getBoundingClientRect(), i = Ward.found((e.clientX-b.left)*cv.width/b.width, (e.clientY-b.top)*cv.height/b.height, w); if (i >= 0) { sfx('cursor_click'); note.textContent = i === w.here ? 'You are in: '+name : Ward.ROOMS[i].name+(w.seen[i] ? '' : ': not visited') } }
  o.style.setProperty('--tray', `url(${art.tray.src})`); o.append(el('div', {className: 'plan'+(w.left ? '' : ' alone')}, el('h2', {textContent: 'WARD SURVEY'}), el('h3', {textContent: 'PROTECTED DIFFERENCE'}), cv, note, el('div', {className: 'legend'}, ...(w.left ? [key('you', 'You'), key('lock', 'Locked'), key('open', 'Open'), key('hatch', 'Unsurveyed')] : [key('you', 'You')])), quit)); quit.focus()
  o.onkeydown = e => { if (e.key === 'm') { e.stopPropagation(); quit.click() } }; return () => quit.click()
})

// ---- patient chart: the ROM's pages that have something in them so far ----
async function chart() {
  sfx('tray', 1.6)
  const dose = await layer('chart', (o, ok) => {
    const body = el('div', {className: 'page'}), nav = el('nav', {}, ...['Status', 'Medications', 'Record', 'Return'].map(t => el('button', {textContent: t, onclick: () => pages[t]()}))), line = t => el('p', {textContent: t})
    const turn = (tab, ...kids) => { [...nav.children].forEach(b => b.setAttribute('aria-current', b.textContent === tab)); body.replaceChildren(...kids) }, opt = (t, f) => el('button', {textContent: t, onclick: () => { sfx('cursor_click'); f() }}), title = t => el('h3', {textContent: t})
    const pages = {
      Status() { sfx('paper_turn', .7); turn('Status', title(NAME), el('dl', {}, ...[['Vitality', `${my.current_vitality} / ${my.maximum_vitality}`], ['Focus', `${my.current_focus} / ${my.maximum_focus}`], ['FIT', my.fit+' %'], ['Containment', my.containment], ['Burden', my.burden], ['Doubt', my.doubt], ['Money', my.money]].flatMap(([a, b]) => [el('dt', {textContent: a}), el('dd', {textContent: b})]))) },
      Medications() { sfx('paper_turn', .7); turn('Medications', title('Medications'), ...(my.pills ? [line(text.pill.name), line('Quantity: '+my.pills), opt('Examine', label), opt('Use', confirm)] : [line('No medications recorded.')])) },
      Record() { sfx('paper_turn', .7); const b = text.bios[chosen]; turn('Record', title(b.title), ...b.text.map(line)) },
      Return() { sfx('paper_turn', .7); ok(false) },
    }
    const label = () => { turn('Medications', title(text.pill.name), line('Contents: '+text.pill.contents), line('Directions: '+text.pill.directions), line(text.pill.description), opt('Back', pages.Medications)); body.querySelector('button').focus() }
    const confirm = () => { turn('Medications', title('Administer this dose?'), opt('Cancel', pages.Medications), opt('Administer', () => { sfx('admin', 1.5); ok(true) })); body.querySelector('button').focus() }
    o.style.setProperty('--tray', `url(${art.tray.src})`); o.append(el('div', {className: 'paper', style: `background-image:url(${art.paper.src})`}, el('h2', {textContent: 'PATIENT CHART'}), el('figure', {}, el('img', {src: art['intake_'+low].src, alt: `${NAME} at intake`}), el('figcaption', {textContent: NAME})), nav, body))
    pages.Status(); nav.firstChild.focus(); o.onkeydown = e => { if (e.key === 'c') { e.stopPropagation(); pages.Return() } }
    return pages.Return
  })
  if (!dose) return
  my.pills--; busy++; await wait(.3, sig); const e = text.pill.use_effect, alive = await health(-Math.max(e.minimum_loss, Math.floor(my.maximum_vitality*e.percent/100))); busy--
  if (!alive) return interrupted(); await say('Administration / Response', ['Administration complete. Your response has been recorded.'])
}

// ---- input ----
const trying = async f => { if (busy) return; busy++; try { await f() } catch (e) { if (!sig.aborted) console.error(e) } finally { busy--; idle = 0 } }
const interact = () => { if (near && !busy) { const n = near; want = target = null; trying(THINGS[n].use || use[n]) } }
const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX-b.left)*ROOM[0]/b.width, (e.clientY-b.top)*ROOM[1]/b.height] }
s.onpointerdown = e => { if (busy || e.target.closest('button')) return; try { s.setPointerCapture(e.pointerId) } catch {}
  const q = spot(e), k = Object.keys(THINGS).find(k => THINGS[k].on() && within(THINGS[k].hit, ...q)); if (k) { want = k; target = THINGS[k].go; if (near === k) interact() } else { want = null; target = q } }
s.onpointermove = e => { if (target && !want && e.buttons) target = spot(e) }; s.onpointerup = s.onpointercancel = () => { if (!want) target = null }
act.onclick = interact; chartB.onclick = () => trying(chart); mapB.onclick = () => trying(survey)
addEventListener('keydown', e => { if (busy || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key.startsWith('Arrow')) { keys.add(e.key); target = want = null; e.preventDefault() } else if (e.key === 'c') trying(chart); else if (e.key === 'm') trying(survey)
  else if ((e.key === 'Enter' || e.key === ' ') && !document.activeElement?.closest('button')) { e.preventDefault(); interact() } }, hz)
addEventListener('keyup', e => keys.delete(e.key), hz); addEventListener('blur', () => keys.clear(), hz)

// ---- every frame ----
function walk(dt) {
  let dx = keys.has('ArrowRight')-keys.has('ArrowLeft'), dy = keys.has('ArrowDown')-keys.has('ArrowUp')
  if (!dx && !dy && target) { dx = target[0]-me.x; dy = (target[1]-me.y)*2; if (Math.hypot(dx, dy) < 4) { dx = dy = 0; if (want) target = null } }
  const n = Math.hypot(dx, dy); if (!n) return false
  if (Math.abs(dx)/n > .15) me.right = dx > 0; if (Math.abs(dy)/n > .15) me.back = dy < 0
  const a = Math.atan2(dy, dx), v = SPEED*dt
  for (const o of [0, .5, -.5, 1, -1]) { const x = me.x+Math.cos(a+o)*v, y = me.y+Math.sin(a+o)*v/2; if (free(x, y)) { me.x = x; me.y = y; dist += v; return true } }
  return false
}
readout(); cv.focus({preventScroll: true}); place(0); me.x = 256; me.y = 320; window.__room = {me, my, w, get THINGS() { return THINGS }, idle: v => idle = v}
await new Promise((ok, no) => {
  leave = ok; back.onclick = () => { if (!busy) { sfx('button_press'); ok() } }
  run((t, dt) => {
    clock = t; const d = Math.min(3, devicePixelRatio || 1), k = Math.min(innerWidth/ROOM[0], (innerHeight-(innerHeight < 520 ? 34 : 120))/ROOM[1], 2.4), key = [innerWidth, innerHeight, d].join()
    if (key !== size) { size = key; z = k*d; cv.width = Math.round(ROOM[0]*z); cv.height = Math.round(ROOM[1]*z); cv.style.width = ROOM[0]*k+'px'; cv.style.height = ROOM[1]*k+'px' }
    const moving = !busy && walk(dt); if (moving || busy) idle = 0; else if ((idle += dt) > IDLE_SECONDS) { idle = 0; trying(async () => { if (!await health(-IDLE_COST)) await interrupted() }) }
    if (moving && dist-stride > STRIDE*2) { stride = dist; sfx(['mara_shuffle', 'daniel_step', 'morgan_plate'][chosen], .35); hint.hidden = true }
    near = Object.keys(THINGS).find(k => THINGS[k].on() && within(THINGS[k].near, me.x, me.y)) || null
    if (near && near === want && !busy) interact()
    act.hidden = !near || busy > 0; hint.style.visibility = act.hidden ? '' : 'hidden'; if (near && act.textContent !== THINGS[near].label) act.textContent = THINGS[near].label
    g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, ...ROOM); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(stand || art.room, 0, 0, ...ROOM)
    if (w.here === 0) {
    if (my.open) g.drawImage(art.door_open, 970*K, 230*K, 200*K, 490*K)
    if (my.lamp) { g.globalAlpha = my.open || calm.matches ? 1 : .72+.28*Math.sin(t*3.2); g.drawImage(art.lamp, 1172*K, 414*K, 38*K, 46*K); g.globalAlpha = 1 }
    if (my.cup) { g.imageSmoothingEnabled = false; g.drawImage(art.cup, 638*K, 418*K, 11*3.4*K, 9*3.4*K); g.imageSmoothingEnabled = true }
    } else if (THINGS.directory?.on()) { const [x, y] = shape.P(shape.u*.24, shape.v*.3); g.fillStyle = '#141311'; g.fillRect(x-21, y-37, 42, 40); g.fillStyle = '#77746a'; g.fillRect(x-19, y-35, 38, 17); g.fillRect(x-19, y-15, 38, 16); g.fillStyle = '#d9c49a'; g.fillRect(x-12, y-20, 24, 8) }
    const wide = chosen === 2; g.fillStyle = 'rgba(8,5,5,.42)'; g.beginPath(); g.ellipse(me.x, me.y, wide ? 42 : 30, wide ? 17 : 12, 0, 0, 7); g.fill()
    g.imageSmoothingEnabled = false                                        // sheet rows: down-left, down-right, up-left, up-right
    g.drawImage(art['turn'+chosen], (moving ? WALK[Math.floor(dist/STRIDE)%4] : 0)*144, (me.back*2+me.right)*128, 144, 128, me.x-(me.right ? 143-FOOT[chosen][0] : FOOT[chosen][0]), me.y-FOOT[chosen][1], 144, 128)
    let shade = calm.matches ? 0 : Math.sin(t*1.7)*Math.sin(t*4.1+1) > .93 ? .16 : .03+.02*Math.sin(t*9)                                    // tired fluorescent tube
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${shade})`; g.fillRect(0, 0, ...ROOM)
    if (hit) { const u = Math.min(1, (t-hit.t)/PULSE); const c = Math.max(0, Math.sin(Math.PI*Math.min(1, u*1.1)))*.75, k = v => Math.round(255-(255-v)*c); g.globalCompositeOperation = 'multiply'; g.fillStyle = hit.n < 0 ? `rgb(255,${k(40)},${k(32)})` : `rgb(${k(60)},255,${k(110)})`; g.fillRect(0, 0, ...ROOM) }
    g.globalCompositeOperation = 'source-over'
    if (hit) { const u = Math.min(1, (t-hit.t)/PULSE); g.font = '30px VT323,monospace'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#000'; g.fillStyle = hit.n < 0 ? '#ff5a45' : '#5dff94'; const w = (hit.n > 0 ? '+' : '-')+Math.abs(hit.n), y = me.y-100-u*22; g.strokeText(w, me.x, y); g.fillText(w, me.x, y) }
    const f = my.current_vitality/my.maximum_vitality, beatTime = f > .5 ? 1.07 : f > .25 ? .53 : .36                                          // the trace quickens as Vitality falls, and ends flat
    p.clearRect(0, 0, 264, 52); p.strokeStyle = f < .26 ? '#e0453a' : '#33d766'; p.lineWidth = 3
    if (f > 0) beat(p, 264, (t/beatTime%1)*300-18, 26, 1.7); else { p.beginPath(); p.moveTo(0, 26); p.lineTo(264, 26); p.stroke() }
  }, sig).catch(no)
})
}
