// The opening, rebuilt from the SNES ROM (Build 19): heart line, authorization form, signature, patient choice. The first room is room.js.
// Words come from text.json and art from the archive, both made by tools/opening/make_art.py.
window.Opening = (() => {
// ---- values to tweak ----
const SWEEP = 2.13, SWEEPS = 2          // seconds for the pulse to cross, and how many times
const READ = .94                        // lines per second the contract and the biographies scroll (ROM speed)
const LETTERS = 8                       // longest signature
const WRITE = [.35, 2.45, 2.8, 4.13]    // signature: pen lands, pen lifts, hand clear, next screen
const VOL = {music: .9, sfx: .5}
const LAP = {authorization: 96, selection: 48, room: 76.8, keypad: 160/3, battle: 44.651136, battle_back: 44.651136, returning: 84*60/66, weight: 84*60/66, orders: 50.4}, BEATS = {battle: 172, battle_back: 172, weight: 132, orders: 84}   // seconds in each piece of music
const PAIR = {returning: 'weight', weight: 'returning'}          // the same song twice, quiet and crushing (KC's level 2 walk and boss). They share one clock, so one always takes over exactly where the other is
// -------------------------
const NAMES = ['mara', 'daniel', 'morgan'], UNDER = ['Pattern / Containment', 'Quantity / Burden', 'Doctrine / Doubt']
const base = new URL('.', document.currentScript.src), stamp = new URL(document.currentScript.src).search, file = n => new URL(n, base).href+stamp   // the stamp changes with every build, so no device keeps old files
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e }
const wait = (s, sig) => new Promise((ok, no) => { const t = setTimeout(ok, s*1000); sig.addEventListener('abort', () => { clearTimeout(t); no(sig.reason) }) })
// Runs f(seconds, dt) every frame until it returns true
const run = (f, sig) => new Promise((ok, no) => { let a, b; const go = ms => { if (sig.aborted) return no(sig.reason); if (window.Dev?.open) { if (b) a += ms-b; b = ms; return requestAnimationFrame(go) } a ??= ms; const dt = Math.min(.05, (ms-(b ?? ms))/1000); b = ms; let end; try { end = f((ms-a)/1000, dt) } catch (e) { return no(e) } end ? ok() : requestAnimationFrame(go) }; requestAnimationFrame(go) })
const calm = matchMedia('(prefers-reduced-motion:reduce)')
let root, host, text, quit, art = {}, chosen = 0, name = ''

// ---- sound ----
let on = false, now = null, want = null, bits, cues, clock = 0; const songs = {}          // clock: when the pair of songs began
const fetched = (n, c) => songs[n] ||= fetch(file(n+'.mp3')).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b))
async function music(n) {
  want = n; if (!n) return hush(); if (!on) return
  const c = host.ctx(); let buf; try { buf = await fetched(n, c) } catch (e) { delete songs[n]; return console.warn(e) }
  if (!on || want !== n || now?.n === n) return
  if (PAIR[n]) fetched(PAIR[n], c).catch(() => delete songs[PAIR[n]])          // its other half is ready before it is needed
  let at = c.currentTime, pos = 0; const swap = PAIR[n] && now?.n === PAIR[n]; if (PAIR[n]) { if (!clock) clock = at; const half = 30/66; if (swap) at = clock+Math.ceil((at-clock+.03)/half)*half; pos = (at-clock)%LAP[n] }          // the crush lands on the beat
  hush(swap ? n === 'weight' ? .5 : 3 : 1.2); const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = .5;   // a second of overlap at each end
  s.loopEnd = .5+LAP[n]; s.connect(g).connect(c.destination); g.gain.value = 0; g.gain.setTargetAtTime(VOL.music, at, n === 'weight' || n === 'orders' ? .03 : swap ? .8 : .4); s.start(at, 1+pos-(pos > LAP[n]-.5 ? LAP[n] : 0)); now = {n, s, g, t: at-pos}
}
function hush(t = .6) { if (!now) return; const {s, g} = now; now = null; g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, host.ctx().currentTime, t/4); s.stop(host.ctx().currentTime+t*2) }
async function loadBits() { if (bits || !on) return; const [b, c] = await Promise.all([fetch(file('sfx.wav')).then(r => r.arrayBuffer()), fetch(file('sfx.json')).then(r => r.json())]); cues = c; bits = await host.ctx().decodeAudioData(b) }
function sfx(n, v = 1) { if (!on || !bits || !cues[n]) return; const c = host.ctx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = bits; g.gain.value = v*VOL.sfx; s.connect(g).connect(c.destination); s.start(0, ...cues[n]) }

// ---- scenes ----
const show = async (cls, sig, ...kids) => { const old = [...root.querySelectorAll('.scene')], s = el('section', {className: 'scene '+cls}, ...kids); old.forEach(o => o.classList.remove('on')); if (old.length) await wait(.25, sig); old.forEach(o => o.remove()); root.append(s); s.offsetWidth; s.classList.add('on'); return s }
const beat = (g, w, x, y, k) => { g.beginPath(); g.moveTo(0, y); for (const [a, b] of [[0,12],[5,12],[8,10],[10,17],[12,0],[14,23],[17,8],[19,12],[23,12]]) g.lineTo(x+(a-12)*k, y+(b-12)*k); g.lineTo(w, y); g.stroke() }

async function ekg(sig) {
  const cv = el('canvas'); await show('ekg', sig, cv); const g = cv.getContext('2d'); let n = -1
  await run(t => {
    const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w*d) || cv.height !== Math.round(h*d)) { cv.width = Math.round(w*d); cv.height = Math.round(h*d) }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const i = Math.floor(t/SWEEP); if (i >= SWEEPS) return true
    if (i !== n) { n = i; sfx('lub', 1.6); setTimeout(() => sfx('dub', 1.6), 191) }
    const x = (t/SWEEP-i)*w*1.1-w*.05, k = Math.max(2.2, w/256*.9), y = h/2
    g.lineJoin = 'miter'; g.strokeStyle = '#33d766'; for (const [lw, a] of [[16, .06], [9, .12], [3.2, 1]]) { g.lineWidth = lw; g.globalAlpha = a; beat(g, w, x, y, k) }
    const r = g.createRadialGradient(x, y, 0, x, y, 90); r.addColorStop(0, '#33d76644'); r.addColorStop(1, '#33d76600'); g.globalAlpha = 1; g.fillStyle = r; g.fillRect(x-90, y-90, 180, 180)
  }, sig)
}

// Scrolls a box slowly on its own; a finger, wheel or key takes over for a moment
function crawl(box, sig) {
  let held = 0, pos = 0; const line = parseFloat(getComputedStyle(box).lineHeight), hold = () => held = performance.now()+1800
  for (const e of ['pointerdown', 'pointermove', 'wheel', 'touchmove', 'keydown']) box.addEventListener(e, ev => { if (e !== 'pointermove' || ev.buttons) hold() }, {passive: true, signal: sig})
  run((t, dt) => { if (!box.isConnected) return true; if (performance.now() < held || calm.matches) { pos = box.scrollTop; return } if (Math.abs(pos-box.scrollTop) > 2) pos = box.scrollTop; pos = Math.min(pos+READ*line*dt, box.scrollHeight-box.clientHeight); box.scrollTop = pos }, sig).catch(() => {})
}

async function form(sig) {
  music('authorization'); name = ''
  const terms = el('div', {className: 'terms', tabIndex: 0, role: 'region', 'aria-label': 'Terms'}, ...text.contract.map(p => el('p', {textContent: p})))
  const out = el('output', {'aria-label': 'Observer signature'}), go = el('button', {className: 'go', textContent: '[ Authorize entry ]', 'aria-disabled': 'true'}), hint = el('div', {className: 'hint', role: 'status', textContent: 'Sign with the letters or your keyboard'})
  const keys = el('div', {className: 'keys', role: 'group', 'aria-label': 'Letters'}, ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => el('button', {textContent: c})), el('button', {textContent: '_', 'aria-label': 'Space'}))
  const wipe = el('button', {textContent: 'Erase'})
  await show('form', sig, el('div', {className: 'sheet'},
    el('div', {className: 'head'}, el('h2', {}, 'EXTERNAL OBSERVER', el('br'), 'AUTHORIZATION'), el('div', {className: 'no', textContent: '001'})),
    el('div', {className: 'who'}, el('b', {textContent: 'PATIENTS'}), el('br'), 'MARA / DANIEL / MORGAN', el('br'), el('b', {textContent: 'PURPOSE: '}), 'CONTINUITY REVIEW', el('br'), el('b', {textContent: 'ACCESS: '}), 'ACCOMPANIED OBSERVATION', el('span', {className: 'stamp', textContent: 'PENDING'})),
    terms, el('div', {className: 'lab', textContent: 'OBSERVER SIGNATURE'}), el('div', {className: 'sig'}, out, wipe), keys, go, hint))
  crawl(terms, sig)
  const set = v => { name = v; out.textContent = v; go.setAttribute('aria-disabled', !v.trim()) }
  const add = c => { if (name.length >= LETTERS || (c === ' ' && !name)) return sfx('rejection'); sfx('button_press'); set(name+c) }, rub = () => { if (name) { sfx('rejection'); set(name.slice(0, -1)) } }
  keys.onclick = e => { const b = e.target.closest('button'); if (b) add(b.textContent === '_' ? ' ' : b.textContent) }; wipe.onclick = rub
  await new Promise((ok, no) => {
    sig.addEventListener('abort', () => no(sig.reason))
    const sign = () => { if (!name.trim()) { sfx('rejection'); hint.textContent = 'A signature is required'; return } sfx('button_press'); ok() }
    go.onclick = sign
    addEventListener('keydown', e => {
      if (!terms.isConnected || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[a-z]$/i.test(e.key)) { add(e.key.toUpperCase()); return }
      if (e.key === 'Backspace') { e.preventDefault(); return rub() }
      if (e.key === 'Enter' && !document.activeElement?.closest?.('#op button, #snd')) return sign()
      const all = [...keys.children], i = all.indexOf(document.activeElement), d = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9}[e.key]
      if (!d || document.activeElement === terms) return
      e.preventDefault(); sfx('cursor_click'); if (i < 0) return (document.activeElement === go && d < 0 ? all[22] : all[0]).focus()
      const j = i+d; (j > 26 ? go : all[(j+27) % 27]).focus()
    }, {signal: sig})
  })
}

// The ROM's own pen path, in its 256-pixel screen units
const INK = [[0,0],[7,-15],[4,10],[14,-22],[10,14],[20,-4],[28,-17],[24,8],[34,0],[43,6],[48,-14],[44,15],[58,-2],[56,10],[65,1],[74,12],[81,-16],[77,16],[93,-8],[88,12],[102,0],[116,4],[113,-15],[125,14],[131,-13],[125,18],[141,3],[149,7],[156,-12],[153,16],[169,0],[164,10],[180,5],[26,22],[174,15],[187,10],[68,23],[181,20]]
  .map(([x, y]) => [(60+x*.6)/246*1025+14, (78+y*.48+x*.022)/170*703+7])
async function sign(sig) {
  const cv = el('canvas', {width: 1089, height: 712}), hand = el('img', {className: 'hand', src: art.hand.src, alt: ''}), pad = el('div', {className: 'pad'}, el('img', {src: art.pad.src, alt: ''}), cv, hand)
  hand.style.visibility = 'hidden'
  const s = await show('sign', sig, el('p', {textContent: 'OBSERVER AUTHORIZATION'}), pad, el('p', {textContent: 'CONTINUITY RECORD 003'})), g = cv.getContext('2d')
  g.beginPath(); for (const p of [[304,194],[759,234],[716,424],[234,369]]) g.lineTo(...p); g.clip(); g.strokeStyle = '#0c100c'; g.lineWidth = 3.4; g.lineJoin = 'miter'   // ink stays on the glass
  let last = 0, scratch = 0
  await run(t => {
    const u = Math.min(1, Math.max(0, (t-WRITE[0])/(WRITE[1]-WRITE[0]))), f = u*(INK.length-1), i = Math.min(INK.length-2, Math.floor(f)), k = f-i
    let x = INK[i][0]+(INK[i+1][0]-INK[i][0])*k, y = INK[i][1]+(INK[i+1][1]-INK[i][1])*k
    if (f > last) { g.beginPath(); g.moveTo(...at(last)); for (let j = Math.floor(last)+1; j <= f; j++) g.lineTo(...INK[j]); g.lineTo(x, y); g.stroke(); last = f }
    if (u > 0 && u < 1 && t-scratch > .117) { scratch = t; sfx('pen_scratch', .8) }
    if (t < WRITE[0]) { const a = 1-t/WRITE[0]; x += 260*a*a; y += 220*a*a }
    if (t > WRITE[1]) { const a = Math.min(1.6, (t-WRITE[1])/(WRITE[2]-WRITE[1])); x += 420*a*a; y += 330*a*a }
    const z = pad.clientWidth/1089, jolt = u > 0 && u < 1 && !calm.matches ? 1 : 0
    hand.style.transform = `translate(${(x-28)*z}px,${(y-350)*z}px)`; hand.style.visibility = ''
    pad.style.marginLeft = jolt*Math.sin(f*2.1)*1.6+'px'; pad.style.marginTop = jolt*Math.cos(f*3.3)*1.2+'px'
    return t > WRITE[3]
  }, sig)
}
const at = f => { const i = Math.min(INK.length-2, Math.floor(f)), k = f-i; return [0, 1].map(a => INK[i][a]+(INK[i+1][a]-INK[i][a])*k) }

async function pick(sig) {
  music('selection')
  const trio = el('div', {className: 'trio', role: 'radiogroup', 'aria-label': 'Patients'}, ...NAMES.map((n, i) => el('button', {role: 'radio'}, el('img', {src: art[n].src, alt: ''}), el('strong', {textContent: n.toUpperCase()}), el('small', {textContent: UNDER[i].toUpperCase()}))))
  const bio = el('div', {className: 'bio', tabIndex: 0, role: 'region', 'aria-label': 'Record'}), yes = el('button', {className: 'choose', textContent: 'CHOOSE'}), all = [...trio.children]
  const mark = i => { chosen = i; all.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1 }); bio.replaceChildren(el('p', {textContent: text.bios[i].title}), ...text.bios[i].text.map(p => el('p', {textContent: p}))); bio.scrollTop = 0 }
  mark(0); await show('pick', sig, el('h2', {textContent: 'THE SHAPE IT WANTS US IN'}), el('h3', {textContent: 'CHOOSE YOUR CHARACTER'}), trio, bio, yes); crawl(bio, sig)
  await new Promise((ok, no) => {
    sig.addEventListener('abort', () => no(sig.reason))
    all.forEach((b, i) => b.onclick = () => { if (i !== chosen) { sfx('cursor_click'); mark(i) } })
    yes.onclick = () => { sfx('button_press'); ok() }
    addEventListener('keydown', e => { if (!trio.isConnected) return
      const d = {ArrowLeft: 2, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); sfx('cursor_click'); mark((chosen+d) % 3); all[chosen].focus() }
      else if (e.key === 'Enter' && !document.activeElement?.closest?.('.choose, #snd')) { e.preventDefault(); sfx('button_press'); ok() } }, {signal: sig})
  })
}

// Continue: the files this browser kept, and a place to type a code
async function files(sig) {
  music('selection'); const yes = {}, date = t => new Date(t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})
  const rows = NAMES.map((n, i) => { const q = Files.read(i); return el('button', {className: 'file', disabled: !q, onclick: () => { sfx('button_press'); yes.ok({who: i, file: q}) }}, el('img', {src: art['intake_'+n].src, alt: ''}), el('span', {}, el('strong', {textContent: n.toUpperCase()}), el('small', {textContent: q ? `Level ${q.file.level} / FIT ${q.file.fit}%` : 'No file on this device'}), ...(q ? [el('small', {textContent: `${q.file.name.trim() ? 'Observer '+q.file.name.trim()+', ' : ''}${date(q.when)}`})] : []))) })
  const box = el('textarea', {rows: 3, spellcheck: false, autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Code from the nurses station', placeholder: 'XXXX XXXX XXXX XXXX'}), note = el('p', {role: 'status', textContent: 'Or present a code from the nurses station.'}), go = el('button', {className: 'choose', textContent: 'PRESENT CODE'}), out = el('button', {className: 'out', textContent: 'Return to title', onclick: () => yes.ok(null)})
  go.onclick = () => { const f = Files.unpack(box.value); if (!f) { sfx('rejection'); note.textContent = box.value.trim() ? 'Code not recognized. Check it against your record.' : 'A code is required.'; box.focus(); return } sfx('success'); yes.ok({who: f.who, file: {file: f}}) }
  await show('files', sig, el('h2', {textContent: 'CONTINUITY RECORDS'}), el('div', {className: 'drawer'}, ...rows), note, box, el('div', {className: 'pair'}, go, out)); (rows.find(b => !b.disabled) || box).focus({preventScroll: true})
  return new Promise((ok, no) => { yes.ok = ok; sig.addEventListener('abort', () => no(sig.reason)) })
}

async function start(h) {
  host = h; on = h.on; quit = new AbortController(); const sig = quit.signal
  root = el('div', {id: 'op'}); document.body.append(root); api.active = true
  try {
    loadBits().catch(console.warn)
    const pics = {pad: 'pad.webp', hand: 'hand.webp', mara: 'mara.webp', daniel: 'daniel.webp', morgan: 'morgan.webp', room: 'room.webp', turn0: 'turn_mara.png', turn1: 'turn_daniel.png', turn2: 'turn_morgan.png',
      door_open: 'door_open.webp', lamp: 'lamp.png', cup: 'cup.png', plate: 'plate.webp', unlocked: 'unlocked.webp', wall: 'wall.webp', clip: 'clip.webp', tray: 'tray.webp', paper: 'paper.webp', map: 'map.png', lv_level: 'level/level.png', lv_air: 'level/air.webp', lv_ward: 'level/ward.webp', lv_hidden: 'level/hidden.png', lv_da: 'level/door_a.png', lv_db: 'level/door_b.png', lv_far: 'level/far_door.png', lv_after: 'level/after.png', lv_light: 'level/light.webp', lv_glow: 'level/glow.webp', lv_floor: 'level/floor.png', lv_nurse: 'level/nurse.png', guard: 'guard.png', people: 'people.png', mirror_frame: 'mirror_frame.webp', hide_unlisted: 'level/hide_unlisted.png', hide_far: 'level/hide_far.png', ...Object.fromEntries(NAMES.flatMap(n => [1, 2, 3, 4].map(i => [`mirror_${n}${i}`, `mirror_${n}${i}.webp`]))), fall0: 'fall0.webp', fall1: 'fall1.webp', fall2: 'fall2.webp', nurse_eye: 'nurse_eye.webp', nurse_card: 'nurse_card.webp',
      ...Object.fromEntries(['room', 'remainder', 'kin', 'piece', 'examiner', 'unanimous', 'absolution', 'suitable', 'discharged', 'boss', 'boss_line', 'boss_recount', 'hand_mara', 'hand_daniel_l', 'hand_daniel_r', 'hand_morgan0', 'hand_morgan1', 'hand_morgan2'].map(n => ['bt_'+n, 'battle/'+n+'.webp'])),
      ...Object.fromEntries(NAMES.flatMap(n => ['mirror_', 'glass_', 'intake_'].map(k => [k+n, k+n+'.webp'])))}
    const ready = Promise.all([fetch(file('text.json')).then(r => r.json()).then(async j => { j.map = await fetch(file('map.json')).then(r => r.json()); j.combat = await fetch(file('battle/combat.json')).then(r => r.json()); text = j }), ...Object.entries(pics).map(async ([k, f]) => { art[k] ||= el('img', {src: file(f)}); await art[k].decode() })])
    ready.catch(() => {}); let old = null
    if (h.skip !== null && h.skip !== undefined) { await show('files wait', sig, el('p', {textContent: 'Retrieving records'})); await ready; chosen = h.skip; name = 'TEST' }          // developer mode: straight to the first room
    else if (h.resume) { await show('files wait', sig, el('p', {textContent: 'Retrieving records'})); await ready; old = await files(sig); if (!old) throw 'home'; chosen = old.who; name = old.file.file.name }
    else { await ekg(sig); await ready; await form(sig); await sign(sig); await pick(sig) }
    await FirstRoom({el, show, run, wait, sfx, music, art, text, calm, beat, sound: {ctx: host.ctx, isOn: () => on, file, beat: () => BEATS[now?.n] ? (host.ctx().currentTime-now.t)*BEATS[now.n]/60 : null}, hunt: o => Hunt({who: NAMES[chosen], art, el, file, ctx: host.ctx, isOn: () => on, sig, calm, sfx, ...o}), escape: (parent, floor) => Challenge({who: NAMES[chosen], parent, floor, file, ctx: host.ctx, isOn: () => on, sig})})(sig, chosen, old?.file, name)
  } catch (e) { if (!sig.aborted && e !== 'home') { console.error(e); art = {}; host.failed?.() } }
  quit.abort(); want = null; hush(); root.remove(); api.active = false; host.done()
}
const api = {active: false, start, stop: () => quit?.abort('home'), now: () => now?.n, pos: () => now && {n: now.n, clock, t: now.t, lap: LAP[now.n]}, sound(v) { on = v; if (v) { loadBits().catch(console.warn); if (want) music(want) } else hush(.4) }}
return api
})()
