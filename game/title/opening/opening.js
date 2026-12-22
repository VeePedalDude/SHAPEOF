// The opening, rebuilt from the SNES ROM (Build 19): heart line, authorization form, signature, patient choice, first room.
// Words come from text.json and art from the archive, both made by tools/opening/make_art.py.
window.Opening = (() => {
// ---- values to tweak ----
const SWEEP = 2.13, SWEEPS = 2          // seconds for the pulse to cross, and how many times
const READ = .94                        // lines per second the contract and the biographies scroll (ROM speed)
const LETTERS = 8                       // longest signature
const WRITE = [.35, 2.45, 2.8, 4.13]    // signature: pen lands, pen lifts, hand clear, next screen
const SPEED = 62, STRIDE = 11           // walking, from the walk test
const VOL = {music: .9, sfx: .5}
const LAP = {authorization: 96, selection: 48, room: 76.8}   // seconds in each piece of music
// -------------------------
const NAMES = ['mara', 'daniel', 'morgan'], UNDER = ['Pattern / Containment', 'Quantity / Burden', 'Doctrine / Doubt']
const base = new URL('.', document.currentScript.src), file = n => new URL(n, base).href
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e }
const wait = (s, sig) => new Promise((ok, no) => { const t = setTimeout(ok, s*1000); sig.addEventListener('abort', () => { clearTimeout(t); no(sig.reason) }) })
// Runs f(seconds, dt) every frame until it returns true
const run = (f, sig) => new Promise((ok, no) => { let a, b; const go = ms => { if (sig.aborted) return no(sig.reason); a ??= ms; const dt = Math.min(.05, (ms-(b ?? ms))/1000); b = ms; let end; try { end = f((ms-a)/1000, dt) } catch (e) { return no(e) } end ? ok() : requestAnimationFrame(go) }; requestAnimationFrame(go) })
const calm = matchMedia('(prefers-reduced-motion:reduce)')
let root, host, text, quit, art = {}, chosen = 0, name = ''

// ---- sound ----
let on = false, now = null, want = null, bits, cues; const songs = {}
async function music(n) {
  want = n; if (!on) return
  const c = host.ctx(); songs[n] ||= fetch(file(n+'.mp3')).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b))
  let buf; try { buf = await songs[n] } catch (e) { delete songs[n]; return console.warn(e) }
  if (!on || want !== n || now?.n === n) return
  hush(1.2); const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = .5;   // a second of overlap at each end
  s.loopEnd = .5+LAP[n]; s.connect(g).connect(c.destination); g.gain.value = 0; g.gain.setTargetAtTime(VOL.music, c.currentTime, .4); s.start(0, 1); now = {n, s, g}
}
function hush(t = .6) { if (!now) return; const {s, g} = now; now = null; g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, host.ctx().currentTime, t/4); s.stop(host.ctx().currentTime+t*2) }
async function loadBits() { if (bits || !on) return; const [b, c] = await Promise.all([fetch(file('sfx.wav')).then(r => r.arrayBuffer()), fetch(file('sfx.json')).then(r => r.json())]); cues = c; bits = await host.ctx().decodeAudioData(b) }
function sfx(n, v = 1) { if (!on || !bits) return; const c = host.ctx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = bits; g.gain.value = v*VOL.sfx; s.connect(g).connect(c.destination); s.start(0, ...cues[n]) }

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

// First room: walking comes from tools/walk_test (KC tried it 2026-12-21)
const FOOT = [[78,111],[80,111],[92,111]], WALK = [1, 0, 2, 0], ROOM = [512, 453]
const FLOOR = [[256,204],[474,302],[256,414],[38,291]], BLOCK = [{x:229,y:215,rx:46,ry:23},{x:290,y:217,rx:28,ry:14}]
const inside = (x, y) => FLOOR.every((a, i) => { const b = FLOOR[(i+1)%4]; return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]) >= 0 })
const free = (x, y) => inside(x, y) && BLOCK.every(b => ((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2 >= 1)
async function room(sig) {
  music('room')
  const cv = el('canvas', {tabIndex: 0, 'aria-label': 'Locked hospital room. Use the arrow keys to walk.'}), pulse = el('canvas', {width: 264, height: 52}), st = text.stats[chosen], back = el('button', {className: 'back', textContent: 'Return to title'})
  const foot = el('p', {className: 'foot', textContent: 'Hold a finger on the floor or use the arrow keys to walk'})
  const bar = el('div', {className: 'bar'}); bar.style.backgroundSize = st.current_vitality/st.maximum_vitality*100+'% 100%'
  const s = await show('room', sig, cv, el('div', {className: 'vit', role: 'img', 'aria-label': `Vitality ${st.current_vitality} of ${st.maximum_vitality}`}, pulse, bar, `${st.current_vitality}/${st.maximum_vitality}`), foot, back), g = cv.getContext('2d'), p = pulse.getContext('2d')
  const me = {x: 256, y: 320, right: false, back: false}, keys = new Set(); let target, dist = 0, stride = 0, z = 1, size = ''
  const aim = e => { const b = cv.getBoundingClientRect(); target = [(e.clientX-b.left)*ROOM[0]/b.width, (e.clientY-b.top)*ROOM[1]/b.height] }
  s.onpointerdown = e => { if (e.target === back) return; s.setPointerCapture(e.pointerId); aim(e) }; s.onpointermove = e => { if (target) aim(e) }; s.onpointerup = s.onpointercancel = () => target = null
  addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault() } }, {signal: sig}); addEventListener('keyup', e => keys.delete(e.key), {signal: sig}); addEventListener('blur', () => keys.clear(), {signal: sig})
  window.__room = me
  await new Promise((ok, no) => {
    back.onclick = () => { sfx('button_press'); ok() }
    run((t, dt) => {
      const d = Math.min(3, devicePixelRatio || 1), k = Math.min(innerWidth/ROOM[0], (innerHeight-(innerHeight < 520 ? 34 : 110))/ROOM[1], 2.4), key = [innerWidth, innerHeight, d].join()
      if (key !== size) { size = key; z = k*d; cv.width = Math.round(ROOM[0]*z); cv.height = Math.round(ROOM[1]*z); cv.style.width = ROOM[0]*k+'px'; cv.style.height = ROOM[1]*k+'px' }
      let dx = keys.has('ArrowRight')-keys.has('ArrowLeft'), dy = keys.has('ArrowDown')-keys.has('ArrowUp'), moving = false
      if (!dx && !dy && target) { dx = target[0]-me.x; dy = (target[1]-me.y)*2; if (Math.hypot(dx, dy) < 4) dx = dy = 0 }
      const n = Math.hypot(dx, dy)
      if (n) { if (Math.abs(dx)/n > .15) me.right = dx > 0; if (Math.abs(dy)/n > .15) me.back = dy < 0
        const a = Math.atan2(dy, dx), v = SPEED*dt; for (const o of [0, .5, -.5, 1, -1]) { const x = me.x+Math.cos(a+o)*v, y = me.y+Math.sin(a+o)*v/2; if (free(x, y)) { me.x = x; me.y = y; dist += v; moving = true; break } } }
      if (moving && dist-stride > STRIDE*2) { stride = dist; sfx(['mara_shuffle', 'daniel_step', 'morgan_plate'][chosen], .35); foot.style.visibility = 'hidden' }
      g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, ...ROOM); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(art.room, 0, 0, ...ROOM)
      const wide = chosen === 2; g.fillStyle = 'rgba(8,5,5,.42)'; g.beginPath(); g.ellipse(me.x, me.y, wide ? 42 : 30, wide ? 17 : 12, 0, 0, 7); g.fill()
      g.save(); g.translate(me.x, me.y); if (me.right) g.scale(-1, 1); g.imageSmoothingEnabled = false
      g.drawImage(art[(me.back ? 'back' : 'walk')+chosen], (moving ? WALK[Math.floor(dist/STRIDE)%4] : 0)*144, 0, 144, 128, -FOOT[chosen][0], -FOOT[chosen][1], 144, 128); g.restore()
      if (!calm.matches) { const f = Math.sin(t*1.7)*Math.sin(t*4.1+1) > .93 ? .16 : .03+.02*Math.sin(t*9); g.fillStyle = `rgba(0,0,0,${f})`; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, ...ROOM); g.globalCompositeOperation = 'source-over' }   // tired fluorescent tube
      p.clearRect(0, 0, 264, 52); p.strokeStyle = '#33d766'; p.lineWidth = 3; beat(p, 264, (t/1.07%1)*300-18, 26, 1.7)
    }, sig).catch(no)
  })
}

async function start(h) {
  host = h; on = h.on; quit = new AbortController(); const sig = quit.signal
  root = el('div', {id: 'op'}); document.body.append(root); api.active = true
  try {
    loadBits().catch(console.warn)
    const pics = {pad: 'pad.webp', hand: 'hand.webp', mara: 'mara.webp', daniel: 'daniel.webp', morgan: 'morgan.webp', room: 'room.webp', walk0: 'walk_mara.png', walk1: 'walk_daniel.png', walk2: 'walk_morgan.png', back0: 'back_mara.png', back1: 'back_daniel.png', back2: 'back_morgan.png'}
    const ready = Promise.all([fetch(file('text.json')).then(r => r.json()).then(j => text = j), ...Object.entries(pics).map(async ([k, f]) => { art[k] ||= el('img', {src: file(f)}); await art[k].decode() })])
    ready.catch(() => {}); await ekg(sig); await ready
    await form(sig); await sign(sig); await pick(sig); await room(sig)
  } catch (e) { if (!sig.aborted) { console.error(e); art = {}; host.failed?.() } }
  quit.abort(); want = null; hush(); root.remove(); api.active = false; host.done()
}
const api = {active: false, start, now: () => now?.n, sound(v) { on = v; if (v) { loadBits().catch(console.warn); if (want) music(want) } else hush(.4) }}
return api
})()
