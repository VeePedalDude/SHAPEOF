// The light in the level, put together live. tools/level/light.py works out what each lamp lights and what is in its shadow (level/light.webp);
// this adds the lamps up every frame, so each one can tremble, fail and come back, and lights the people walking through.
window.Light = (L, art, S, calm, el) => {
// ---- values to tweak ----
const AMBIENT = L.ambient                     // where no lamp reaches (red, green, blue, 0 to 1). Made in light.py
const LEAST = .66                             // the darkest a person ever gets, so you can always find yourself
const SHADOW = .85, REACH = 2.6               // how dark a thrown shadow is, and the longest it gets, in tiles
const SHINE = .16                             // how strongly the floor mirrors you
const DUST = 34                               // specks in the air
const BEHIND = .75, BEFORE = .45                // the beams under the tubes: how bright behind people, and in front of them
const GIVE = 1.1                              // how strongly door lamps, screens, red mirrors and the like colour whoever stands by them
const EDGE = .4                               // how dark the corners of the screen are
// -------------------------
const canvas = (w = 1, h = 1) => { const c = el('canvas', {width: w, height: h}); return c }, ctx = (c, o) => c.getContext('2d', o), map = canvas(), l = ctx(map), veil = canvas(), v = ctx(veil), rnd = (i, n) => { const q = Math.sin(i*127.1+n*311.7)*43758.5453; return q-Math.floor(q) }
let small = [], sheet = null, view = [0, 0, 1, 1], power = [], edge = null
const px = (x, y) => { if (!sheet) { const c = canvas(art.lv_light.width, art.lv_light.height), q = ctx(c, {willReadFrequently: true}); q.drawImage(art.lv_light, 0, 0); sheet = q.getImageData(0, 0, c.width, c.height) } return (y*sheet.width+x)*4 }

function mood(q, i, t) {                                // how bright a lamp is right now, 0 to 1
  if (q.mood === 'dead') return 0; if (calm.matches) return q.mood === 'fail' ? .8 : 1
  if (q.mood === 'steady') return .985+.015*Math.sin(t*2.1+i)
  if (q.mood === 'buzz') return .93+.045*Math.sin(t*5.3+i*2)*Math.sin(t*1.9+i)-(rnd(i, Math.floor(t*4)) > .94 ? .16 : 0)
  const long = 7+rnd(i, 1)*8, n = Math.floor(t/long+rnd(i, 2)), u = (t/long+rnd(i, 2)-n)*long, off = 1+rnd(i, n)*2.2          // fail: burns, stutters, goes out, comes back
  if (u < off) return .02; if (u < off+.3) return .5; if (u < off+.6) return .10; if (u < off+1) return .8; if (u > long-.35) return .45; if (u > long-1 && u < long-.7) return .55; return .95
}
const seen = (q, hide) => q.secret ? 1-hide(q.secret) : 1
function sample(x, y) {                                 // the light at a spot on the floor (level pixels): its colour, and which lamps it comes from
  x = Math.round(x); y = Math.round(y); const c = [...AMBIENT], from = []
  L.lights.forEach((q, i) => { const [a, b, w, h] = q.at; if (!power[i] || x < a || y < b || x >= a+w || y >= b+h) return; const k = px(x-a+q.src[0], y-b+q.src[1]), d = sheet.data, e = [0, 1, 2].map(j => d[k+j]/255*power[i]), n = Math.max(...e); if (n > .015) { e.forEach((u, j) => c[j] += u); from.push([n, q, e]) } })
  return {c, from: from.sort((a, b) => b[0]-a[0])}
}
// ---- people ----
const kept = new Map(), DIM = canvas(), dim = ctx(DIM)
function person(id, x, y, w, h, foot, draw) {           // someone standing at x, y (world), drawn by draw(context) in a box w by h with their feet at foot
  let p = kept.get(id); if (!p) kept.set(id, p = {body: canvas(w, h), flat: canvas(w, h), left: null, right: null, casts: new Map()})
  if (p.body.width !== w || p.body.height !== h) { p.body.width = p.flat.width = w; p.body.height = p.flat.height = h }
  const s = sample(x/S, y/S), tile = [((x/S-L.origin[0])/12+(y/S-L.origin[1])/6)/2, ((y/S-L.origin[1])/6-(x/S-L.origin[0])/12)/2], left = [...AMBIENT], right = [...AMBIENT]
  for (const [, q, e] of s.from) { const da = q.pos[0]-tile[0], db = q.pos[1]-tile[1], side = Math.max(-1, Math.min(1, (da-db)/Math.max(1.6, Math.hypot(da, db)))); for (let j = 0; j < 3; j++) { left[j] += e[j]*(1-.72*side)*1.35; right[j] += e[j]*(1+.72*side)*1.35 } }
  for (const [X, Y, r, c, n] of small) { const u = (x-X)/S, q = (y-Y)/S*2, d = Math.hypot(u, q)/(r*1.9); if (d >= 1) continue; const e = c.split(',').map(k => k/255*n*(1-d)*(1-d)*GIVE), side = Math.max(-1, Math.min(1, -u/14)); for (let j = 0; j < 3; j++) { left[j] += e[j]*(1-.8*side); right[j] += e[j]*(1+.8*side) } }          // everything else that shines: it lights you from its own side
  const ease = (o, n) => { const m = Math.max(...n), f = m < LEAST ? LEAST/m : 1; n = n.map(q => Math.min(1.25, q*f)); return o ? o.map((q, i) => q+(n[i]-q)*.22) : n }; p.left = ease(p.left, left); p.right = ease(p.right, right)
  const b = ctx(p.body), f = ctx(p.flat), rgb = c => `rgb(${c.map(q => Math.round(Math.min(1, q)*255))})`
  f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, w, h); f.imageSmoothingEnabled = false; draw(f); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); b.drawImage(p.flat, 0, 0)
  const G = b.createLinearGradient(foot[0]-w*.2, 0, foot[0]+w*.2, 0); G.addColorStop(0, rgb(p.left)); G.addColorStop(1, rgb(p.right)); b.globalCompositeOperation = 'multiply'; b.fillStyle = G; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-in'; b.drawImage(p.flat, 0, 0)
  f.globalCompositeOperation = 'source-in'; const F = f.createLinearGradient(0, foot[1], 0, foot[1]-h*.82); F.addColorStop(0, 'rgba(0,0,0,1)'); F.addColorStop(.45, 'rgba(0,0,0,.72)'); F.addColorStop(1, 'rgba(0,0,0,.12)'); f.fillStyle = F; f.fillRect(0, 0, w, h)          // from here on flat is the shape of the shadow
  // each lamp's shadow swings round as they walk, and fades in and out instead of jumping
  const all = s.from.reduce((a, q) => a+q[0], .22), now = new Map(s.from.slice(0, 3).map(([n, q]) => [q, n/all])); for (const q of p.casts.keys()) if (!now.has(q)) now.set(q, 0)
  for (const [q, n] of now) { const o = p.casts.get(q) || 0, m = o+(n-o)*.16; m < .01 && !n ? p.casts.delete(q) : p.casts.set(q, m) }
  return Object.assign(p, {x, y, w, h, foot, tile})
}
function thrown(p) {                                    // their shadows, laid on the floor
  for (const [q, n] of p.casts) {
    let da = p.tile[0]-q.pos[0], db = p.tile[1]-q.pos[1]; const d = Math.hypot(da, db) || 1; da /= d; db /= d; const tall = p.foot[1]/S*.86/14.7, up = q.pos[2]/14.7, long = Math.min(REACH, up > tall ? tall*d/(up-tall)+.25 : .7+d*.55)
    const Y = [(da-db)*12*long, (da+db)*6*long], W = 1/S/17, k = -db+-da < 0 ? -1 : 1, X = [(-db-da)*12*W*k, (-db+da)*6*W*k], H = p.foot[1]*.86          // the picture's width lies across the light, its height along it
    v.setTransform(X[0], X[1], -Y[0]/H, -Y[1]/H, p.x/S-view[0], p.y/S-view[1]); v.globalAlpha = Math.min(1, n*SHADOW*1.15); v.drawImage(p.flat, -p.foot[0], -p.foot[1])
  }
}
// ---- one frame ----
function start(t, x0, y0, w, h, hide) { clock = calm.matches ? 0 : t; view = [x0, y0, w, h]; power = L.lights.map((q, i) => mood(q, i, t)*seen(q, hide)) }
const touches = ([a, b, w, h]) => a < view[0]+view[2] && a+w > view[0] && b < view[1]+view[3] && b+h > view[1]
function lay(g, people, spots) { small = spots;                        // everything drawn so far gets dark, then lit
  const [x0, y0, w, h] = view; if (map.width < w || map.height < h || map.width > w+60) { map.width = veil.width = w+8; map.height = veil.height = h+8 }
  l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.fillStyle = `rgb(${AMBIENT.map(q => Math.round(q*255))})`; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'lighter'
  L.lights.forEach((q, i) => { if (power[i] > .01 && touches(q.at)) { l.globalAlpha = Math.min(1, power[i]); l.drawImage(art.lv_light, ...q.src, q.at[2], q.at[3], q.at[0]-x0, q.at[1]-y0, q.at[2], q.at[3]) } })
  l.globalAlpha = 1; v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.clearRect(0, 0, w+8, h+8); v.imageSmoothingEnabled = false; people.forEach(thrown); v.setTransform(1, 0, 0, 1, 0, 0); v.globalAlpha = 1; v.globalCompositeOperation = 'destination-in'; v.drawImage(art.lv_floor, x0, y0, w, h, 0, 0, w, h)
  l.globalCompositeOperation = 'source-over'; l.drawImage(veil, 0, 0)
  l.globalCompositeOperation = 'lighter'; for (const [x, y, r, c, n] of spots) { const u = x/S-x0, q = y/S-y0; if (u < -r || q < -r || u > w+r || q > h+r) continue; const G = l.createRadialGradient(u, q, 0, u, q, r); G.addColorStop(0, `rgba(${c},${n})`); G.addColorStop(.4, `rgba(${c},${n*.38})`); G.addColorStop(1, `rgba(${c},0)`); l.fillStyle = G; l.fillRect(u-r, q-r, r*2, r*2) }
  g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = false; g.drawImage(map, 0, 0, w, h, x0*S, y0*S, w*S, h*S)
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; L.lights.forEach((q, i) => { if (power[i] > .01 && touches(q.at)) { g.globalAlpha = Math.min(1, power[i]); g.drawImage(art.lv_glow, ...q.src.map(k => k/2), q.at[2]/2, q.at[3]/2, q.at[0]*S, q.at[1]*S, q.at[2]*S, q.at[3]*S) } }); g.restore(); haze(g, BEHIND)
}
const fogs = canvas(128, 128); { const f = ctx(fogs); for (let i = 0; i < 60; i++) { const x = rnd(i, 21)*128, y = rnd(i, 22)*128, r = 12+rnd(i, 23)*22; for (const a of [-128, 0, 128]) for (const b of [-128, 0, 128]) { const G = f.createRadialGradient(x+a, y+b, 0, x+a, y+b, r); G.addColorStop(0, 'rgba(0,0,0,.2)'); G.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = G; f.fillRect(0, 0, 128, 128) } } }
const beam = canvas(), a1 = ctx(beam); let clock = 0
let lit = null; function haze(g, k) {                   // the beams, half size: put together once a frame, only as much of the screen as they cover, then drawn behind people and again in front
  const [x0, y0, w, h] = view, W = Math.ceil(w/2)+1, H = Math.ceil(h/2)+1; if (k === BEHIND) {
    const on = []; lit = null; L.lights.forEach((q, i) => { if (!q.air || power[i] < .02) return; const [x, y, u, v, sx, sy] = q.air; if (!touches([x, y, u*2, v*2])) return; const X = (x-x0)/2, Y = (y-y0)/2; on.push([sx, sy, u, v, X, Y, u, v, Math.min(1, power[i])]); lit = lit ? [Math.min(lit[0], X), Math.min(lit[1], Y), Math.max(lit[2], X+u), Math.max(lit[3], Y+v)] : [X, Y, X+u, Y+v] }); if (!lit) return
    lit = [Math.max(0, Math.floor(lit[0])), Math.max(0, Math.floor(lit[1])), Math.min(W, Math.ceil(lit[2])), Math.min(H, Math.ceil(lit[3]))]; const [l, t, r, b] = lit; if (beam.width < W || beam.height < H) { beam.width = W; beam.height = H }
    a1.save(); a1.beginPath(); a1.rect(l, t, r-l, b-t); a1.clip(); a1.fillStyle = '#000'; a1.fillRect(l, t, r-l, b-t); a1.globalCompositeOperation = 'lighter'; for (const q of on) { a1.globalAlpha = q[8]; a1.drawImage(art.lv_air, ...q.slice(0, 8)) }
    a1.globalAlpha = 1; a1.globalCompositeOperation = 'source-over'; const mod = v => ((v%128)+128)%128; for (const [u, v] of [[1.5, -.8], [-1.1, -1.4]]) for (let x = -mod(x0/2+clock*u); x < r; x += 128) for (let y = -mod(y0/2+clock*v); y < b; y += 128) if (x+128 > l && y+128 > t) a1.drawImage(fogs, x, y)          // dust, drifting
    a1.globalAlpha = .8; a1.drawImage(veil, 0, 0, w, h, 0, 0, w/2, h/2); a1.restore()                                // and where somebody stands in the way
  }
  if (!lit) return; const [l, t, r, b] = lit; if (r <= l || b <= t) return; g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = k; g.imageSmoothingEnabled = true; g.drawImage(beam, l, t, r-l, b-t, (x0+l*2)*S, (y0+t*2)*S, (r-l)*2*S, (b-t)*2*S); g.restore()
}
const pool = canvas(1, 1), o = ctx(pool)
function mirror(g, p) {                                 // the wet floor gives a little of them back
  const h = Math.round(p.h*.42); if (pool.width !== p.w || pool.height !== h) { pool.width = p.w; pool.height = h } o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, p.w, h); o.imageSmoothingEnabled = false; o.setTransform(1, 0, 0, -1, 0, 0); o.drawImage(p.body, 0, -p.foot[1]); o.setTransform(1, 0, 0, 1, 0, 0)
  o.globalCompositeOperation = 'destination-in'; const G = o.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#000'); G.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = G; o.fillRect(0, 0, p.w, h); o.drawImage(art.lv_floor, (p.x-p.foot[0])/S, p.y/S, p.w/S, h/S, 0, 0, p.w, h)
  g.save(); g.globalAlpha = SHINE; g.globalCompositeOperation = 'lighter'; g.drawImage(pool, p.x-p.foot[0], p.y-2); g.restore()
}
const near = canvas(), n1 = ctx(near), shape = canvas(), n2 = ctx(shape)
function patch(g, X, Y, w, h, draw) {                   // redraws part of the level over you, lit like the rest. draw(context) works in world places
  for (const c of [near, shape]) if (c.width !== Math.ceil(w*S)) { c.width = Math.ceil(w*S); c.height = Math.ceil(h*S) }
  n2.setTransform(1, 0, 0, 1, 0, 0); n2.clearRect(0, 0, shape.width, shape.height); n2.setTransform(1, 0, 0, 1, -X*S, -Y*S); n2.imageSmoothingEnabled = false; draw(n2)
  n1.setTransform(1, 0, 0, 1, 0, 0); n1.globalCompositeOperation = 'source-over'; n1.clearRect(0, 0, near.width, near.height); n1.drawImage(shape, 0, 0); n1.globalCompositeOperation = 'multiply'; n1.imageSmoothingEnabled = false; n1.drawImage(map, X-view[0], Y-view[1], w, h, 0, 0, w*S, h*S); n1.globalCompositeOperation = 'destination-in'; n1.drawImage(shape, 0, 0)
  g.drawImage(near, X*S, Y*S)
}
function air(g, t) {                                    // dust, only where light falls on it
  haze(g, BEFORE); const [x0, y0, w, h] = view, T = calm.matches ? 0 : t; for (let i = 0; i < DUST; i++) { const W = w+30, H = h+30, mod = (a, b) => ((a%b)+b)%b, x = x0-15+mod(rnd(i, 3)*W*9+T*(rnd(i, 4)-.5)*5+Math.sin(T*.5+i)*3-x0, W), y = y0-15+mod(rnd(i, 5)*H*9-T*(.6+rnd(i, 6)*1.6)+Math.sin(T*.7+i*2)*2-y0, H), c = sample(x, y+16).from[0]; if (!c || c[0] < .2) continue
    g.fillStyle = `rgba(${c[2].map(q => Math.round(q/c[0]*255))},${Math.min(.5, c[0]*.42)*(.5+.5*Math.sin(T*1.3+i*4))})`; g.fillRect(x*S, y*S, S*.6, S*.6) }
}
function corners(g, w, h) {                             // screen pixels
  const k = w+','+h; if (edge?.k !== k) { const r = Math.hypot(w, h)/2, G = g.createRadialGradient(w/2, h/2, r*.42, w/2, h/2, r); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(1, `rgba(0,0,0,${EDGE})`); edge = {k, G} } g.fillStyle = edge.G; g.fillRect(0, 0, w, h)
}
return {start, lay, person, mirror, patch, air, corners, sample, get power() { return power }}
}
// ---- where things touch the floor (KC: a flat oval looked like a plate to stand on) ----
window.Soft = (g, x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(1, ry/rx); const G = g.createRadialGradient(0, 0, 0, 0, 0, rx); G.addColorStop(0, `rgba(5,4,6,${a})`); G.addColorStop(.45, `rgba(5,4,6,${a*.62})`); G.addColorStop(.75, `rgba(5,4,6,${a*.18})`); G.addColorStop(1, 'rgba(5,4,6,0)'); g.fillStyle = G; g.fillRect(-rx, -rx, rx*2, rx*2); g.restore() }
window.Touch = (() => {                                  // the dark under somebody, made from their own feet. Worked out once for each picture (key): im, the part of it to look at, and the size it is drawn
  const known = new Map(), c = document.createElement('canvas'), q = c.getContext('2d', {willReadFrequently: true}), NEAR = 13          // how far up from the lowest foot still counts as touching, in pixels
  const feet = (im, sx, sy, sw, sh, W, H) => {
    c.width = W; c.height = H; q.drawImage(im, sx, sy, sw, sh, 0, 0, W, H); const d = q.getImageData(0, 0, W, H).data, low = Array(W).fill(-1); let end = -1; for (let x = 0; x < W; x++) for (let y = H-1; y >= 0; y--) if (d[(y*W+x)*4+3] > 90) { low[x] = y; end = Math.max(end, y); break }
    const out = []; let run = null; for (let x = 0; x <= W; x++) { const y = x < W ? low[x] : -1; if (y >= end-NEAR && y >= 0) { run ||= {a: x, y: 0, n: 0}; run.b = x; run.y += y; run.n++; run.gap = 0 } else if (run && ++run.gap > 2) { if (run.n > 3) out.push(run); run = null } } if (run && run.n > 3) out.push(run); return out.map(r => ({x: (r.a+r.b)/2, w: r.b-r.a+1, y: r.y/r.n}))
  }
  return (g, key, im, src, W, H, X, Y, dark = 1) => {    // X, Y: where the picture's top left corner is
    let f = known.get(key); if (!f) known.set(key, f = feet(im, ...src, W, H)); if (!f.length) return; const a = Math.min(...f.map(q => q.x-q.w/2)), b = Math.max(...f.map(q => q.x+q.w/2)), y = f.reduce((n, q) => n+q.y, 0)/f.length, r = (b-a)*.62+9
    Soft(g, X+(a+b)/2, Y+y-1, r, Math.max(6, r*.42), .34*dark); for (const q of f) { const r = q.w*.56+5; Soft(g, X+q.x, Y+q.y-1, r, Math.max(3.5, r*.4), .72*dark) }
  }
})()
// ---- light on people where the picture has no lamps of its own: levels 2 and 3 (KC: light comes from things in the world) ----
// Glow.person draws somebody with the colours that fall on them. parts: {c: [r, g, b], n: how strong, side: -1 from the left to 1 from the right, low: from the feet up, soak: how much it stains them instead of brightening them}
window.Glow = (() => {
  const flat = document.createElement('canvas'), body = document.createElement('canvas'), f = flat.getContext('2d'), b = body.getContext('2d')
  function person(g, W, H, X, Y, draw, parts) {
    for (const c of [flat, body]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
    f.clearRect(0, 0, W, H); f.imageSmoothingEnabled = false; draw(f); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W, H); b.drawImage(flat, 0, 0)
    for (const {c, n, side = 0, low, soak = 0} of parts) { if (n < .02) continue; const k = Math.min(1, n), x0 = W*(.5+.3*side), x1 = W*(.5-.24*side), G = () => low ? b.createLinearGradient(x0, H*.95, x1, H*.34) : b.createLinearGradient(W*(.5+.22*side), 0, W*(.5-.22*side)+.01, 0), end = low ? 0 : 1-.7*Math.abs(side)
      if (soak) { const q = G(), t = v => `rgb(${c.map(u => Math.round(255-(255-u)*soak*k*v))})`; q.addColorStop(0, t(1)); q.addColorStop(1, t(end)); b.globalCompositeOperation = 'multiply'; b.fillStyle = q; b.fillRect(0, 0, W, H) }
      const q = G(); q.addColorStop(0, `rgba(${c},${k})`); if (low) q.addColorStop(.45, `rgba(${c},${k*.36})`); q.addColorStop(1, `rgba(${c},${k*end})`); b.globalCompositeOperation = 'screen'; b.fillStyle = q; b.fillRect(0, 0, W, H) }
    b.globalCompositeOperation = 'destination-in'; b.drawImage(flat, 0, 0); g.drawImage(body, X, Y)
  }
  const cones = new Map(); function cone(g, x, y, X, Y, wide, c, a) {     // light in the air: from a lamp at x, y down to a pool at X, Y
    const w = Math.ceil(Math.abs(X-x)+wide*2+40), h = Math.ceil(Y-y+wide*.6+20), key = [w, h, X > x, wide, c].join(); let q = cones.get(key)
    if (!q) { q = document.createElement('canvas'); q.width = w/2; q.height = h/2; const k = q.getContext('2d'); k.scale(.5, .5); const ox = X > x ? wide*.5+20 : w-wide*.5-20, tx = ox+(X-x), ty = Y-y, G = k.createLinearGradient(ox, 0, tx, ty); G.addColorStop(0, `rgba(${c},.9)`); G.addColorStop(.35, `rgba(${c},.42)`); G.addColorStop(1, `rgba(${c},0)`); k.fillStyle = G
      for (let i = 0; i < 9; i++) { const u = (i+.5)/9*2-1, v = .55+.45*Math.cos(i*2.4); k.globalAlpha = .22*v; for (const s of [.30, .19, .10]) { k.beginPath(); k.moveTo(ox+u*22-3, 4); k.lineTo(ox+u*22+3, 4); k.lineTo(tx+(u+s)*wide, ty); k.lineTo(tx+(u-s)*wide, ty); k.fill() } } q.ox = ox; cones.set(key, q) }
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(q, x-q.ox, y, w, h); g.restore()
  }
  return {person, cone}
})()
