// The ride: inside the elevator, KC's picture. The doors close, you press a floor, it goes there. Cabin(...) gives back the floor, or 0 if you step out again.
// room.js opens it as a layer and does the changing of floors.
window.Cabin = ({el, file, calm, sfx, sound, wait, sig}) => {
// ---- values to tweak ----
const SHUT = 1.1, RIDE = 1.5, OPEN = 1.2      // seconds: doors closing, each floor passed, doors opening
const FLOORS = 6, SHAKE = 3                   // buttons on the wall; how hard it shakes, in picture pixels
const BEYOND = {1: ['#5a3320', '#1c0d08'], 2: ['#cfe9ff', '#3f7fb0'], 3: ['#8fc4d6', '#0c1a24']}          // the light behind the doors on each floor: middle, edge
// Where things are in the picture (604 x 1174)
const W = 604, H = 1174, LEAF = [[131, 166], [297, 156]], DOOR = [324, 643], HOLE = [153, 330, 281, 630], SCREEN = [309, 261], BUTTON = i => [520, 684-i*49]          // button 0 is the lowest
// -------------------------
const pics = {}, load = () => Promise.all(['shut', 'open'].map(async k => { if (pics[k]) return; const im = el('img', {src: file(`cabin_${k}.webp`)}); await im.decode(); pics[k] = im })), clamp = v => Math.max(0, Math.min(1, v)), soft = k => k*k*(3-2*k)
let hum = null; function motor(v) {           // the machinery, low
  if (!sound.isOn() || sig.aborted) return; const c = sound.ctx(), t = c.currentTime; if (!hum) { const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 190; for (const [hz, type] of [[47, 'sawtooth'], [70.6, 'square'], [94.4, 'sine']]) { const o = c.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(f); o.start() } f.connect(g).connect(c.destination); hum = g } hum.gain.setTargetAtTime(v*.07, t, .25)
}
function bell() { if (!sound.isOn()) return; const c = sound.ctx(); for (const [hz, at] of [[784, 0], [622, .28]]) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime+at; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t+.01); g.gain.exponentialRampToValueAtTime(.0005, t+1.4); o.connect(g).connect(c.destination); o.start(t); o.stop(t+1.5) } }
sig.addEventListener('abort', () => { try { hum?.disconnect() } catch {} hum = null })

// here = the floor you are on, top = the highest your key opens, built = floors that exist so far
return {load, show: ({here, top, built}) => (o, ok) => {
  const cv = el('canvas', {width: W, height: H, role: 'img', 'aria-label': 'Inside the elevator. Six buttons on the wall.'}), g = cv.getContext('2d'), box = el('div', {className: 'cage'}, cv), line = el('p', {role: 'status'}), out = el('button', {textContent: 'Step out', hidden: true}), st = {door: 1, floor: here, go: 0, lit: -1, busy: true, beyond: here, note: ''}; let t = 0, last = 0, gone = false
  const buttons = Array.from({length: FLOORS}, (_, i) => { const [x, y] = BUTTON(i), n = i+1, b = el('button', {className: 'dot', 'aria-label': `Level ${n}`+(n > top ? ', dark' : ''), style: `left:${(x-46)/W*100}%;top:${(y-24.5)/H*100}%;width:${92/W*100}%;height:${49/H*100}%`, onclick: () => press(n)}); b.dataset.floor = n; box.append(b); return b })
  o.append(box, el('div', {className: 'cage-foot'}, line, out))
  const text = (s, x, y, size, c, glow) => { g.font = `${size}px VT323,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; if (glow) { g.shadowColor = glow; g.shadowBlur = 14 } g.fillText(s, x, y); g.shadowBlur = 0 }
  function draw() {
    const move = st.go && !calm.matches, jx = move ? Math.sin(t*41)*SHAKE*.4+(Math.random()-.5)*SHAKE : 0, jy = move ? Math.sin(t*33)*SHAKE*.6 : 0, dim = calm.matches ? 1 : move ? (Math.sin(t*2.3)*Math.sin(t*7.7) > .55 ? .5 : .9+.1*Math.sin(t*23)) : Math.sin(t*1.7)*Math.sin(t*5.1+1) > .93 ? .7 : 1
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.translate(jx, jy); g.drawImage(pics.open, 0, 0)
    if (st.door > 0) { const [a, b] = BEYOND[st.beyond] || ['#111', '#000'], [x, y, w, h] = HOLE, G = g.createRadialGradient(x+w/2, y+h*.55, 0, x+w/2, y+h*.55, h*.62); G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.globalAlpha = .9*st.door; g.fillRect(x, y, w, h); g.globalAlpha = 1 }
    if (st.door < 1) { g.save(); g.beginPath(); g.rect(LEAF[0][0], DOOR[0], LEAF[1][0]+LEAF[1][1]-LEAF[0][0], DOOR[1]); g.clip(); LEAF.forEach(([x, w], i) => g.drawImage(pics.shut, x, DOOR[0], w, DOOR[1], x+(i ? 1 : -1)*st.door*w, DOOR[0], w, DOOR[1])); g.restore() }
    if (st.door > .02) { const [a] = BEYOND[st.beyond] || ['#000'], G = g.createLinearGradient(0, 960, 0, H); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .30*st.door; G.addColorStop(0, a); G.addColorStop(1, '#000'); g.fillStyle = G; g.beginPath(); g.moveTo(HOLE[0], 966); g.lineTo(HOLE[0]+HOLE[2], 966); g.lineTo(W-10, H); g.lineTo(10, H); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
    for (let i = 0; i < FLOORS; i++) { const [x, y] = BUTTON(i), n = i+1, on = n <= top; if (on) { const G = g.createRadialGradient(x, y, 4, x, y, st.lit === n ? 46 : 30); G.addColorStop(0, st.lit === n ? 'rgba(255,196,90,.95)' : 'rgba(255,186,80,.42)'); G.addColorStop(1, 'rgba(255,150,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(x-48, y-48, 96, 96); g.globalCompositeOperation = 'source-over' } text(n, x, y+1, 30, on ? '#1b0d04' : '#5a5f55') }
    if (dim < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(0,0,0,${(1-dim)*.75})`; g.fillRect(0, 0, W, H); g.translate(jx, jy) }
    text((st.go > 0 ? '\u25B2' : st.go < 0 ? '\u25BC' : '')+(st.note || st.floor), ...SCREEN, 40, '#ff4a2e', '#ff2a10')
  }
  (function frame(ms) { if (gone || (last && !cv.isConnected)) return; const s = ms/1000 || 0; t += Math.min(.05, last ? s-last : 0); last = s || last; draw(); requestAnimationFrame(frame) })(0)
  const slide = async (to, secs) => { const from = st.door, a = performance.now(); sfx('tray', .9); if (calm.matches) { st.door = to; return wait(.3, sig) } for (;;) { const k = clamp((performance.now()-a)/1000/secs); st.door = from+(to-from)*soft(k); if (k >= 1) break; await wait(.016, sig) } sfx('mechanical_unlock', .8) }
  const choose = () => { st.busy = false; st.lit = -1; st.note = ''; out.hidden = false; box.classList.add('near'); buttons.forEach((b, i) => b.disabled = i+1 === here); buttons.find((b, i) => i < top && i+1 !== here)?.focus({preventScroll: true}) }
  async function press(n) {
    if (st.busy) return; sfx('button_press', 1.4)
    if (n > top) { st.note = '--'; sfx('rejection'); line.textContent = 'This floor is not authorized for travel.'; return }
    if (n > built) { st.note = '--'; sfx('rejection'); line.textContent = `Level ${n} is not built yet.`; return }          // PLACEHOLDER
    st.busy = true; st.lit = n; st.note = ''; line.textContent = ''; out.hidden = true; box.classList.remove('near'); buttons.forEach(b => b.disabled = true); await wait(.5, sig)
    st.go = Math.sign(n-here); motor(1); sfx('mechanical_unlock', 1.3); while (st.floor !== n) { await wait(RIDE, sig); st.floor += st.go; sfx('lub', 1.2) } await wait(.5, sig); st.go = 0; motor(0); sfx('dub', 1.6); await wait(.45, sig); bell(); await wait(.5, sig); st.beyond = n; await slide(1, OPEN); await wait(.35, sig); gone = true; ok(n)
  }
  const leave = async () => { if (st.busy) return; st.busy = true; out.hidden = true; box.classList.remove('near'); line.textContent = ''; await slide(1, .7); gone = true; ok(0) }; out.onclick = () => { sfx('button_press'); leave().catch(() => {}) }
  ;(async () => { await wait(.45, sig); await slide(0, SHUT); line.textContent = 'Elevator key accepted.'; choose() })().catch(() => {})
  return () => leave().catch(() => {})
}}
}
