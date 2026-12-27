// Level 3's blockages. An angiogram: contrast lights the whole tree for a moment and shows where the blockage is, then it fades, and you steer the wire there from memory, fork by fork.
// Wire.make(tier) invents a tree, tier 0 (first) to 5 (last). Wire.play(o, ok, {...}) puts it on the screen: true once the wire is through, false for stepping back, 'down' if you ran out of Vitality.
window.Wire = (() => {
// ---- values to tweak, easy to hard ----
const TIERS = [                               // forks: turns to remember; rows: how tall the tree is; most: vessels side by side; look: seconds the picture lasts; hurt: Vitality for a wrong turn
  {forks: 3, rows: 6,  most: 4, look: 2.6, hurt: 8},
  {forks: 4, rows: 7,  most: 5, look: 2.4, hurt: 9},
  {forks: 5, rows: 8,  most: 5, look: 2.2, hurt: 10},
  {forks: 5, rows: 8,  most: 6, look: 1.8, hurt: 11},
  {forks: 6, rows: 9,  most: 6, look: 1.8, hurt: 12},
  {forks: 7, rows: 10, most: 7, look: 1.6, hurt: 13}]
const DYE = 1                                 // Vitality for each injection
// ------------------------------
const W = 360, H = 440, FOOT = 34, HEAD = 40, any = a => a[Math.floor(Math.random()*a.length)], mix = (a, b, k) => a+(b-a)*k
function make(tier) {                         // grown from the bottom, a row at a time: every vessel goes up, forks, or ends. Vessels never cross
  tier = Math.max(0, Math.min(5, tier)); const t = TIERS[tier]
  for (;;) {
    const root = {x: .5, y: 0, kids: []}, all = [root]; let row = [root]
    for (let y = 1; y <= t.rows; y++) { const next = []; row.forEach((q, i) => { const room = t.most-(next.length+row.length-i), fork = y === 1 || (room > 0 && y < t.rows && Math.random() < .58), stop = !fork && y > 3 && y < t.rows && row.length > 2 && Math.random() < .16; if (stop) return; for (let k = 0; k < (fork ? 2 : 1); k++) { const c = {y, kids: [], up: q}; q.kids.push(c); next.push(c); all.push(c) } }); next.forEach((c, i) => { c.x = mix((i+1)/(next.length+1), c.up.x, .25)+(Math.random()-.5)*.04 }); if (!next.length) break; row = next }
    const good = row.filter(q => { if (q.y !== t.rows) return false; let n = 0; for (let c = q; c.up; c = c.up) if (c.up.kids.length > 1) n++; q.forks = n; return n === t.forks }); if (!good.length) continue
    const clot = any(good); for (let c = clot; c; c = c.up) c.true = true; all.forEach(q => { q.px = 26+q.x*(W-52); q.py = H-FOOT-q.y*(H-FOOT-HEAD)/t.rows }); return {tier, ...t, all, root, clot, at: root, seen: 0}
  }
}
const curve = (g, a, b, k = 1) => { const m = (a.py+b.py)/2; if (k >= 1) { g.moveTo(a.px, a.py); g.bezierCurveTo(a.px, m, b.px, m, b.px, b.py) } else { g.moveTo(a.px, a.py); for (let i = 1; i <= 12; i++) g.lineTo(...along(a, b, k*i/12)) } }
function along(a, b, t) { const m = (a.py+b.py)/2, u = 1-t; return [u*u*u*a.px+3*u*u*t*a.px+3*u*t*t*b.px+t*t*t*b.px, u*u*u*a.py+3*u*u*t*m+3*u*t*t*m+t*t*t*b.py] }
const fork = q => { while (q.kids.length === 1) q = q.kids[0]; return q }          // the next place there is a choice, or the end
function play(o, ok, {el, wait, sfx, snd = (k, old) => sfx(...old), more, calm, board: b, hurt, vitality, words: Q}) {
  const cv = el('canvas', {width: W*2, height: H*2, role: 'img', 'aria-label': 'An angiogram: a tree of vessels'}), g = cv.getContext('2d'), line = el('p', {className: 'word', role: 'status', textContent: Q.ready}), vit = el('output', {}), L = el('button', {textContent: Q.left}), R = el('button', {textContent: Q.right}), I = el('button', {className: 'dye'}), quit = el('button', {className: 'quit', textContent: Q.quit})
  const way = []; for (let c = b.at; c.up; c = c.up) way.unshift(c); let lit = 0, busy = false, gone = false, tip = null, bad = null, flash = 0, t = 0, last = 0, done = false
  const read = () => { vit.textContent = 'Vitality '+vitality(); I.textContent = `${Q.inject} (-${DYE})`; L.disabled = R.disabled = busy || !b.seen; I.disabled = busy }
  function draw() {
    g.setTransform(2, 0, 0, 2, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#10161a'; g.fillRect(0, 0, W, H); const G = g.createRadialGradient(W/2, H/2, 40, W/2, H/2, 300); G.addColorStop(0, 'rgba(120,150,160,.20)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H); g.lineCap = 'round'
    if (lit > 0) { g.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[15, '190,232,244', .10], [7, '190,232,244', .34], [2.6, '240,252,255', .8]]) { g.strokeStyle = `rgba(${c},${a*Math.min(1, lit)})`; for (const q of b.all) if (q.up) { g.lineWidth = w*(1-.45*q.y/b.rows); g.beginPath(); curve(g, q.up, q); g.stroke() } } const {px, py} = b.clot; const A = g.createRadialGradient(px, py, 0, px, py, 34); A.addColorStop(0, `rgba(255,170,60,${lit})`); A.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = A; g.fillRect(px-34, py-34, 68, 68); g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, lit); g.fillStyle = '#4a2114'; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill(); g.strokeStyle = '#ffb14a'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1 }
    g.strokeStyle = '#e9b04a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(b.root.px, H); g.lineTo(b.root.px, b.root.py); way.forEach(q => curve(g, q.up, q)); if (tip) curve(g, tip.a, tip.b, tip.k); g.stroke(); const [x, y] = tip ? along(tip.a, tip.b, tip.k) : [b.at.px, b.at.py]; g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill()
    if (!busy && b.seen && !done) { const u = calm.matches ? .7 : .5+.3*Math.sin(t*5); b.at.kids.forEach((k, i) => { const [u1, v1] = along(b.at, k, .6); g.strokeStyle = `rgba(233,176,74,${u})`; g.lineWidth = 3; g.beginPath(); for (let j = 0; j <= 6; j++) g.lineTo(...along(b.at, k, .1+.5*j/6)); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(u1, v1, 4, 0, 7); g.fill() }) }
    if (flash > 0) { g.fillStyle = `rgba(190,30,20,${flash*.5})`; g.fillRect(0, 0, W, H) } g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < H; i += 4) g.fillRect(0, i, W, 1)
  }
  ;(function frame(ms) { if (gone || (last && !cv.isConnected)) return; const s = ms/1000 || 0, dt = Math.min(.05, last ? s-last : 0); last = s || last; t += dt; flash = Math.max(0, flash-dt*2); draw(); requestAnimationFrame(frame) })(0)
  const slide = async (from, to, secs) => { const a = performance.now(); for (;;) { const k = Math.min(1, (performance.now()-a)/1000/secs); lit = mix(from, to, k); if (k === 1) return; await wait(.016) } }
  async function inject() {
    if (busy || done) return; busy = true; read(); snd('RADIOLOGY_CONTRAST_INJECT', ['admin', 1.2]); if (!hurt(DYE)) return end('down'); read(); line.textContent = Q.look; await slide(0, 1, .35); await wait(b.look); await slide(1, 0, .6); b.seen++; busy = false; line.textContent = Q.dark; read()
  }
  async function push(q, secs) { tip = {a: q.up, b: q, k: 0}; const a = performance.now(); while (tip.k < 1) { tip.k = Math.min(1, (performance.now()-a)/1000/secs); await wait(.016) } way.push(q); b.at = q; tip = null }
  async function pull(to) { while (b.at !== to) { const q = way.pop(); tip = {a: q.up, b: q, k: 1}; const a = performance.now(); while (tip.k > 0) { tip.k = Math.max(0, 1-(performance.now()-a)/1000/.12); await wait(.016) } tip = null; b.at = q.up } }
  async function steer(i) {
    if (busy || done || !b.seen || b.at.kids.length < 2) return; busy = true; read(); const from = b.at; let q = from.kids[i]; snd('RADIOLOGY_GUIDEWIRE_ADVANCE', ['cursor_click']); await push(q, .3); while (q.kids.length === 1) { q = q.kids[0]; await push(q, .22) }
    if (!q.true) { flash = 1; snd('RADIOLOGY_GUIDEWIRE_WRONGTURN', ['damage', 1.4]); line.textContent = Q.wrong; const alive = hurt(b.hurt); read(); if (!alive) return end('down'); await wait(.5); await pull(from); busy = false; read(); return }
    if (q === b.clot) { done = true; b.at = q; more ? sfx('lub', 1.3) : sfx('mechanical_unlock', 1.4); line.textContent = Q.done; slide(0, 1, .5); await wait(.5); if (!more) sfx('success'); await wait(1.1); return end(true) }
    sfx('lub', 1); busy = false; read()
  }
  const end = v => { gone = true; ok(v) }, safe = f => f.catch(() => {})
  L.onclick = () => safe(steer(0)); R.onclick = () => safe(steer(1)); I.onclick = () => safe(inject()); quit.onclick = () => { if (busy) return; sfx('button_press'); end(false) }; cv.onclick = e => {          // a tap goes to whichever branch it is nearest. The picture can be narrower than its frame, so measure the picture
    if (busy || done || b.at.kids.length < 2) return; const r = cv.getBoundingClientRect(), z = Math.min(r.width/W, r.height/H), x = (e.clientX-r.left-(r.width-W*z)/2)/z, y = (e.clientY-r.top-(r.height-H*z)/2)/z, d = b.at.kids.map(k => Math.min(...[.25, .4, .55, .7, .85, 1].map(t => { const [u, v] = along(b.at, k, t); return Math.hypot(u-x, v-y) }))); safe(steer(d[0] <= d[1] ? 0 : 1)) }
  o.onkeydown = e => { if (e.key === 'ArrowLeft') safe(steer(0)); if (e.key === 'ArrowRight') safe(steer(1)); if (e.key === 'i') safe(inject()) }
  if (b.at === b.root) { const f = fork(b.root); for (let c = f; c.up; c = c.up) way.unshift(c); b.at = f }          // up to the first choice
  o.append(el('div', {className: 'boards'}, el('div', {className: 'top'}, el('h2', {textContent: Q.title}), vit), el('div', {className: 'film'}, cv), line, el('div', {className: 'turns'}, L, I, R), quit)); if (b.seen) line.textContent = Q.dark; read(); I.focus(); window.__wire = {b, inject, steer, get busy() { return busy }}; return () => quit.click()
}
return {make, play}
})()
