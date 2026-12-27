// Level 3, imaging (KC: interventional radiology, little islands you travel between), as a place: the islands, what stands on them, the vessels you are carried along, and the survey (map).
// The plan is tools/level3/plan.json. tools/level3/build_level3.py cuts KC's pictures and writes level3/plan.js, which this reads. room.js walks you through it.
window.Isles = ({el, art, calm, file, sig}) => {
// ---- values to tweak ----
const BRANCHES = [4, 7], WANDER = 26          // side vessels on each big one (least, most); how far it wanders from a smooth curve, in pixels
const LIT = '190,232,244', CORE = '236,252,255', DARK = '96,112,120', AMBER = '236,150,52'      // colours: a lit vessel, its middle, a blocked one, the blockage
const BEADS = 5, FLOW = .09                   // lights drifting along a lit vessel, and how fast (lengths a second)
const RISE = .5, FROM = 250                  // how strongly a lit vessel lights whoever stands by it, and from how far, in pixels
const BEAM = .42                              // the light in the air under the lamps
const DEEP = .35, NEBULA = .14                // how much the far vessels and the galaxy move when you do: 0 = not at all, 1 = with the floor
// -------------------------
const L = LEVEL3, HW = 40, HH = 23, at = (a, b, z = 0) => [(a-b)*HW, (a+b)*HH-z], tile = (x, y) => { const d = x/HW, s = y/HH; return [(s+d)/2, (s-d)/2] }
const mix = (a, b, k) => a+(b-a)*k, pip = (q, x, y) => { let k = false; for (let i = 0, j = q.length-1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if ((b > y) !== (d > y) && x < (c-a)*(y-b)/(d-b)+a) k = !k } return k }
const dice = seed => { let s = seed*2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s/4294967296 } }
// ---- the islands ----
const isles = L.islands.map(q => { const S = L.shapes[q.shape], put = ([x, y]) => [q.at[0]+(q.flip ? S.w-x : x), q.at[1]+y]; const floor = S.floor.map(put), xs = floor.map(p => p[0]), ys = floor.map(p => p[1])
  return {...q, S, put, floor, edge: S.edge.map(put), door: S.door && put(S.door), mid: [(Math.min(...xs)+Math.max(...xs))/2, (Math.min(...ys)+Math.max(...ys))/2], props: q.props.map(([k, x, y]) => { const [X, Y] = put([x, y]), [, , w] = L.machines[k]; return {k, x: X, y: Y, rx: w*.40, ry: w*.17, cy: Y-w*.15, flip: q.flip} })} }), byId = Object.fromEntries(isles.map(q => [q.id, q]))
const props = isles.flatMap(q => q.props), inside = (x, y) => isles.find(q => x > q.at[0]-20 && x < q.at[0]+q.S.w+20 && y > q.at[1]-20 && y < q.at[1]+q.S.h+20 && pip(q.floor, x, y))
// the two who are always here (KC's pictures): where they stand, in their island's own pixels; how much floor they take; the light on them = [across, up, colour, size]
const HERE = [{k: 'technician', isle: 'shield', at: [322, 226], rx: 50, ry: 18, lamp: [-.10, .95, '255,176,70', 70]}, {k: 'radiologist', isle: 'reading', at: [281, 226], rx: 92, ry: 36, lamp: [-.06, .66, '150,214,240', 110]}].map(q => { const [x, y] = byId[q.isle].put(q.at); return {...q, x, y, down: false} }), here = Object.fromEntries(HERE.map(q => [q.k, q]))
const free = (x, y) => !!inside(x, y) && !HERE.some(q => ((x-q.x)/(q.rx+8))**2+((y-q.y+q.ry*.6)/(q.ry+5))**2 < 1) && !props.some(p => ((x-p.x)/(p.rx+8))**2+((y-p.cy)/(p.ry+5))**2 < 1)
const on = (x, y) => (inside(x, y) || isles.find(q => x > q.at[0] && x < q.at[0]+q.S.w && y > q.at[1] && y < q.at[1]+q.S.h))?.id || '', space = (a, b) => on(...at(a, b)), name = (x, y) => byId[on(x, y)]?.name || ''
// ---- the vessels: smooth curves that hang below the islands, with side branches. The same every time ----
const twig = (r, x, y, a, len, w, depth, out) => { const n = 9, pts = [[x, y]]; for (let i = 0; i < n; i++) { a += (r()-.5)*.55; x += Math.cos(a)*len/n; y += Math.sin(a)*len/n; pts.push([x, y]) } out.push({w, pts}); if (depth) for (let i = 0; i < 2+r()*2; i++) { const k = 2+Math.floor(r()*(n-2)); twig(r, ...pts[k], a+(r() < .5 ? -1 : 1)*(.5+r()*.6), len*(.35+r()*.3), w*.55, depth-1, out) } return out }
const line = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => { if (!i) return p.moveTo(x, y); const [u, v] = pts[i-1]; p.quadraticCurveTo(u, v, (u+x)/2, (v+y)/2) }); p.lineTo(...pts.at(-1)); return p }
function mouth([id, seg, t]) {                          // where a vessel meets the broken edge, which way it leaves, and where you stand to use it
  const q = byId[id], [a, b] = [q.edge[seg], q.edge[seg+1]], p = [mix(a[0], b[0], t), mix(a[1], b[1], t)], left = (b[1]-a[1])*(b[0]-a[0]) > 0, out = [left ? -.5 : .5, .86]; let go = null
  { const c = [p[0]-out[0]*62, p[1]-out[1]*34]; for (let d = 0; d < 170 && !go; d += 5) for (let k = 0; k < 6.28; k += .4) { const u = c[0]+Math.cos(k)*d, v = c[1]+Math.sin(k)*d*.55; if (free(u, v)) { go = [u, v]; break } } } if (!go) throw Error('nowhere to stand at a vessel on '+id); return {isle: id, p, out, go}
}
const vessels = L.vessels.map((v, n) => {
  const r = dice(n*77+19), A = mouth(v.from), B = mouth(v.to), far = Math.hypot(A.p[0]-B.p[0], A.p[1]-B.p[1]), d = Math.max(170, Math.min(430, far*.36)), P = [A.p, [A.p[0]+A.out[0]*d, A.p[1]+A.out[1]*d], [B.p[0]+B.out[0]*d, B.p[1]+B.out[1]*d], B.p], N = 90, w1 = r()*6, w2 = r()*6, pts = []
  for (let i = 0; i <= N; i++) { const t = i/N, u = 1-t, k = Math.sin(Math.PI*t), q = [0, 1].map(j => u*u*u*P[0][j]+3*u*u*t*P[1][j]+3*u*t*t*P[2][j]+t*t*t*P[3][j]); pts.push([q[0]+WANDER*k*Math.sin(t*9+w1), q[1]+WANDER*.7*k*Math.sin(t*11+w2)]) }
  const twigs = [], many = BRANCHES[0]+Math.floor(r()*(BRANCHES[1]-BRANCHES[0]+1)); for (let i = 0; i < many; i++) { const k = 8+Math.floor(r()*(N-16)), a = Math.atan2(pts[k+1][1]-pts[k-1][1], pts[k+1][0]-pts[k-1][0])+(r() < .5 ? -1 : 1)*(.5+r()*.8); twig(r, ...pts[k], a, 110+r()*190, 5, 2, twigs) }
  const sums = [0]; for (let i = 1; i <= N; i++) sums.push(sums[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1])); const len = sums[N], all = [...pts, ...twigs.flatMap(q => q.pts)], xs = all.map(p => p[0]), ys = all.map(p => p[1])
  const where = t => { const s = Math.max(0, Math.min(1, t))*len; let i = 1; while (i < N && sums[i] < s) i++; const k = (s-sums[i-1])/(sums[i]-sums[i-1] || 1); return [mix(pts[i-1][0], pts[i][0], k), mix(pts[i-1][1], pts[i][1], k)] }
  const thin = [3, 1.6, .9].map((w, i) => { const p = new Path2D(); twigs.filter(q => Math.round(Math.log(5/q.w)/Math.log(1/.55)) === i).forEach(q => p.addPath(line(q.pts))); return [w, p] })
  return {id: v.id, n: n+1, ends: [A, B], hard: v.blocked, open: v.blocked === undefined, k: v.blocked === undefined ? 1 : 0, side: 0, ridden: false, pts, len, where, main: line(pts), thin, box: [Math.min(...xs)-30, Math.min(...ys)-30, Math.max(...xs)+30, Math.max(...ys)+30]}
})
// ---- pictures: only fetched when you first come up here ----
let loading = null; const pic = {}, load = () => loading ||= Promise.all([...[...Object.keys(L.shapes), 'machines', 'galaxy', 'technician', 'technician_down', 'radiologist', 'radiologist_down'].map(k => [pic, k, 'level3/'+k]), ...['isles', 'isles_wide', 'technician', 'technician_duck', 'technician_end', 'radiologist', 'radiologist_mark', 'radiologist_up', 'radiologist_turn1', 'radiologist_turn2', 'radiologist_turn3', 'bore', 'bore_open', 'bore_shut'].map(k => [art, 'bt_'+k, 'battle/'+k]), ...[0, 1, 2].map(i => [art, 'isle_fall'+i, 'isle_fall'+i])].map(async ([to, k, f]) => { const im = el('img', {src: file(f+'.webp')}); await im.decode(); to[k] = im })).catch(e => { loading = null; throw e })
const glow = el('canvas', {width: 64, height: 64}); { const c = glow.getContext('2d'), G = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, v] of [[0, 1], [.18, .8], [.45, .22], [1, 0]]) G.addColorStop(k, `rgba(${LIT},${v})`); c.fillStyle = G; c.fillRect(0, 0, 64, 64) }
const stars = Array.from({length: 170}, (_, i) => { const r = dice(i+400); return [r()*1100, r()*1100, .25+r()*.45, r() < .12 ? 2.4 : 1.3, r()*7] }), distant = (() => { const r = dice(9), out = []; for (let i = 0; i < 15; i++) twig(r, r()*3200, r()*3600, r()*6.3, 700+r()*700, 13, 2, out); return [13, 7.2, 3.9].map(w => { const p = new Path2D(); out.filter(q => Math.abs(q.w-w) < 1).forEach(q => p.addPath(line(q.pts))); return [w, p] }) })()
let T = 0, view = [0, 0, 1, 1]; const seen = (x0, y0, x1, y1) => x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3]
const dot = (g, x, y, r, a) => { g.globalAlpha = a; g.drawImage(glow, x-r, y-r, r*2, r*2) }
function strokes(g, v, path, k) { for (const [w, c, a] of [[34, LIT, .05], [20, LIT, .10], [12, LIT, .34], [5, LIT, .30], [2, CORE, .42]]) { g.lineWidth = w; g.strokeStyle = `rgba(${c},${a*k})`; g.stroke(path) } }
function vessel(g, v) {
  if (!seen(...v.box)) return; g.lineCap = g.lineJoin = 'round'; const beat = calm.matches ? 1 : .86+.14*Math.sin(T*1.6+v.n)
  if (v.k < 1) { g.lineWidth = 13; g.strokeStyle = `rgba(${DARK},.24)`; g.stroke(v.main); g.lineWidth = 8; g.strokeStyle = 'rgba(12,16,20,.8)'; g.stroke(v.main); g.lineWidth = 2; g.strokeStyle = `rgba(${DARK},.4)`; g.stroke(v.main); for (const [w, p] of v.thin) { g.lineWidth = w; g.strokeStyle = `rgba(${DARK},.22)`; g.stroke(p) } }
  if (v.k > 0) { g.globalCompositeOperation = 'lighter'; let p = v.main; if (v.k < 1) { const n = Math.max(2, Math.round(v.k*90)+1); p = line(v.side ? v.pts.slice(-n) : v.pts.slice(0, n)) } strokes(g, v, p, beat); for (const [w, q] of v.thin) { g.lineWidth = w*2.6; g.strokeStyle = `rgba(${LIT},${.07*v.k})`; g.stroke(q); g.lineWidth = w; g.strokeStyle = `rgba(${LIT},${.34*v.k*beat})`; g.stroke(q) }
    if (v.k === 1) for (let i = 0; i < BEADS; i++) { const [x, y] = v.where(calm.matches ? (i+.5)/BEADS : (T*FLOW*900/v.len+i/BEADS)%1); dot(g, x, y, 15, .7) } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  if (v.k < 1 && v.hard !== undefined) { const [x, y] = v.where(.5), f = 1-v.k; g.globalAlpha = f; for (const [a, b, r] of [[-9, 2, 11], [6, -5, 13], [10, 7, 9], [-2, 9, 8]]) { g.fillStyle = '#1c0f0a'; g.beginPath(); g.arc(x+a, y+b, r, 0, 7); g.fill(); g.fillStyle = '#51261a'; g.beginPath(); g.arc(x+a-1, y+b-2, r*.72, 0, 7); g.fill() } g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(x, y, 0, x, y, 54); G.addColorStop(0, `rgba(${AMBER},${.34*beat})`); G.addColorStop(1, `rgba(${AMBER},0)`); g.fillStyle = G; g.fillRect(x-54, y-54, 108, 108); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
}
function ends(g, v) {                                    // its two ends, breaking up through the edge of the floor
  v.ends.forEach((e, i) => { const [x, y] = e.p; if (!seen(x-90, y-120, x+90, y+60)) return; const up = [mix(x, e.go[0], .42), mix(y, e.go[1], .42)], lit = v.k === 1 || (v.k > 0 && v.side === i), root = i ? v.pts.slice(-9) : v.pts.slice(0, 9), p = line([up, ...(i ? [...root].reverse() : root)]), beat = calm.matches ? 1 : .8+.2*Math.sin(T*2.4+v.n+i*2); g.lineCap = 'round'
    if (!lit) { g.lineWidth = 15; g.strokeStyle = '#0b0f13'; g.stroke(p); g.lineWidth = 9; g.strokeStyle = '#3c474d'; g.stroke(p); g.lineWidth = 4; g.strokeStyle = '#171d21'; g.stroke(p); g.fillStyle = '#0b0f13'; g.beginPath(); g.ellipse(...up, 12, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#4d5a61'; g.lineWidth = 2; g.stroke(); return }
    g.lineWidth = 15; g.strokeStyle = 'rgba(20,44,54,.7)'; g.stroke(p); g.globalCompositeOperation = 'lighter'; strokes(g, v, p, 1.25*beat); g.save(); g.translate(...up); g.scale(1, .55); dot(g, 0, 0, 62, .5*beat); dot(g, 0, 0, 26, .9); g.restore(); if (!calm.matches) { const u = (T*.55+v.n*.3+i*.5)%1; g.globalAlpha = (1-u)*.6; g.lineWidth = 2; g.strokeStyle = `rgba(${LIT},1)`; g.beginPath(); g.ellipse(...up, 10+u*34, (10+u*34)*.55, 0, 0, 7); g.stroke() } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' })
}
// ---- what lights whom (KC: light comes from things in the world) ----
const SCREENS = {ct: [.5, .42, .5], mri: [.45, .5, .5], desk: [.55, .4, 1], films: [.5, .45, 1], echo: [.45, .2, .8], xray: [.2, .25, .5]}
const LAMPS = isles.flatMap(q => (q.S.shine || []).map(([x, y, kind, w]) => { const [X, Y] = q.put([x, y]); return {x: X, y: Y, kind, w, isle: q.id, tube: kind === 'cold' && w > 38 && Y-q.at[1] < 230 && !(q.S.door && Math.abs(x-q.S.door[0]) < 110)} })), LOOKS = props.filter(p => SCREENS[p.k]).map((p, i) => { const [u, v, n] = SCREENS[p.k], [, , w, h] = L.machines[p.k]; return {x: p.x+(p.flip ? .5-u : u-.5)*w, y: p.y, n, i} })
const beatOf = v => { if (calm.matches) return .8; let k = 0; for (let i = 0; i < BEADS; i++) { const t = (T*FLOW*900/v.len+i/BEADS)%1, d = Math.min(t, 1-t)*v.len; k = Math.max(k, 1-d/170) } return .62+.5*Math.max(0, k) }          // it swells as a light in the dye goes by
const flick = i => calm.matches ? 1 : .86+.14*Math.sin(T*11+i*3)*Math.sin(T*3.7+i)
function tints(x, y) {
  const here = inside(x, y)?.id, out = [], sideOf = X => Math.max(-1, Math.min(1, (X-x)/70)), far = (X, Y) => Math.hypot(X-x, (Y-y)*1.7)
  for (const v of vessels) { if (v.k < .02) continue; v.ends.forEach((e, i) => { if (e.isle !== here || (v.k < 1 && v.side !== i)) return; const n = Math.max(0, 1-far(...e.p)/FROM)**1.5*RISE*v.k*beatOf(v); if (n > .03) out.push({c: [150, 222, 246], n, side: sideOf(e.p[0]), low: true}) }) }
  for (const q of LAMPS) { if (q.isle !== here) continue; const n = Math.max(0, 1-far(q.x, q.y+130)/190)**1.4*(q.kind === 'warm' ? .34 : .2); if (n > .02) out.push({c: q.kind === 'warm' ? [255, 158, 60] : [168, 214, 232], n, side: sideOf(q.x)}) }
  for (const q of LOOKS) { const n = Math.max(0, 1-far(q.x, q.y)/150)**1.3*.34*q.n*flick(q.i); if (n > .02) out.push({c: [120, 200, 240], n, side: sideOf(q.x)}) } return out
}
const PR = 230, dish = el('canvas', {width: PR, height: PR}), dc = dish.getContext('2d'); function pools(g) {          // a lit vessel lights the floor round its mouth and the broken edge above it. A blocked one leaves its side dark until you clear it
  for (const v of vessels) v.ends.forEach((e, i) => { const [x, y] = e.p; if (!seen(x-PR, y-PR, x+PR, y+PR)) return; const q = byId[e.isle], k = v.k === 1 ? 1 : v.side === i ? v.k : 0
    const fill = (mode, c, a) => { dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, PR, PR); dc.setTransform(.5, 0, 0, .5, PR/2, PR/2); dc.save(); dc.translate(q.at[0]+(q.flip ? q.S.w : 0)-x, q.at[1]-y); if (q.flip) dc.scale(-1, 1); dc.drawImage(pic[q.shape], 0, 0, q.S.w, q.S.h); dc.restore()          // only on the island itself
      dc.globalCompositeOperation = 'source-in'; dc.translate(0, -16); dc.scale(1, .6); const G = dc.createRadialGradient(0, 0, 0, 0, 0, PR); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(.35, `rgba(${c},${a*.45})`); G.addColorStop(.7, `rgba(${c},${a*.12})`); G.addColorStop(1, `rgba(${c},0)`); dc.fillStyle = G; dc.fillRect(-PR, -PR*2, PR*2, PR*4); g.save(); g.globalCompositeOperation = mode; g.imageSmoothingEnabled = true; g.drawImage(dish, x-PR, y-PR, PR*2, PR*2); g.restore() }
    if (k < 1) fill('source-over', '6,9,13', .5*(1-k)); if (k > .02) fill('lighter', '84,156,184', .5*k*beatOf(v)) })
}
const beams = (g, k) => { for (const q of LAMPS) if (q.tube && seen(q.x-160, q.y-20, q.x+160, q.y+220)) { const s = byId[q.isle], post = s.shape === 'bare', d = post ? 0 : (q.x < s.at[0]+(s.flip ? 1-.47 : .47)*s.S.w) !== (s.shape === 'hall' && s.flip) ? 1 : -1; Glow.cone(g, q.x, q.y+4, q.x+d*42, q.y+(post ? 150 : 118), post ? 62 : 46, '150,206,232', BEAM*k) } }
function machine(g, p) { const [u, v, w, h] = L.machines[p.k]; if (!seen(p.x-w, p.y-h, p.x+w, p.y+30)) return; Soft(g, p.x, p.cy+3, p.rx*1.42, p.ry*1.5, .7); g.save(); g.translate(p.x, p.y-h+12); if (p.flip) g.scale(-1, 1); g.drawImage(pic.machines, u, v, w, h, -w/2, 0, w, h); g.restore() }
function someone(g, q) {                                 // one of the two, awake or not. The lamp and the screen light them, and the floor
  const im = pic[q.k+(q.down ? '_down' : '')]; if (!im || !seen(q.x-140, q.y-260, q.x+140, q.y+40)) return; const w = im.naturalWidth, h = im.naturalHeight, br = q.down || calm.matches ? 0 : Math.sin(T*1.3)*.006; Soft(g, q.x, q.y-q.ry*.5, q.rx*1.3, q.ry*1.4, .75); g.drawImage(im, q.x-w/2, q.y+10-h*(1+br), w, h*(1+br)); if (q.down) return
  const [u, v, c, r] = q.lamp, x = q.x+u*w, y = q.y+10-v*h, a = .34*flick(q.x); g.save(); g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(.4, `rgba(${c},${a*.3})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(x-r, y-r, r*2, r*2); g.restore()
}
// ---- a frame, in two halves: room.js draws you in between ----
const lift = {open: 0}
function space3(g) {                                     // what is behind everything
  const [x0, y0, x1, y1] = view, cx = (x0+x1)/2, cy = (y0+y1)/2; g.fillStyle = '#07090d'; g.fillRect(x0-2, y0-2, x1-x0+4, y1-y0+4)
  g.save(); g.globalCompositeOperation = 'lighter'; const q = pic.galaxy, gx = cx+(1750-cx)*NEBULA, gy = cy-60+(1900-cy)*NEBULA; g.translate(gx, gy); if (!calm.matches) { g.scale(1, .62); g.rotate(-.5+T*.004) } else { g.scale(1, .62); g.rotate(-.5) } g.globalAlpha = .4; g.drawImage(q, -q.width/2, -q.height/2); g.restore()
  for (const [sx, sy, depth, r, f] of stars) { const x = x0+(((sx-x0*depth)%1100)+1100)%1100, y = y0+(((sy-y0*depth)%1100)+1100)%1100; if (x > x1 || y > y1) continue; g.fillStyle = `rgba(214,232,240,${(calm.matches ? .6 : .45+.35*Math.sin(T*1.3+f))*(r > 2 ? 1 : .7)})`; g.fillRect(x, y, r, r) }
  g.save(); g.translate((cx-1600)*(1-DEEP), (cy-1800)*(1-DEEP)); g.lineCap = 'round'; for (const [w, p] of distant) { g.lineWidth = w; g.strokeStyle = 'rgba(92,112,124,.12)'; g.stroke(p); g.lineWidth = w*.35; g.strokeStyle = 'rgba(130,152,164,.10)'; g.stroke(p) } g.restore()
}
let extra = () => []; const things = () => [...props.map(p => ({y: p.cy, draw: g => machine(g, p)})), ...HERE.map(q => ({y: q.y-q.ry*.6, draw: g => someone(g, q)})), ...extra()].sort((a, b) => a.y-b.y)
function back(g, t, box, x, y) {
  T = t; view = box; space3(g); for (const v of vessels) vessel(g, v)
  for (const q of isles) if (seen(q.at[0], q.at[1], q.at[0]+q.S.w, q.at[1]+q.S.h)) { g.save(); g.translate(q.at[0]+(q.flip ? q.S.w : 0), q.at[1]); if (q.flip) g.scale(-1, 1); g.drawImage(pic[q.shape], 0, 0, q.S.w, q.S.h); g.restore(); if (q.door && lift.open > 0) { const [a, b] = q.door; g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(a, b-60, 4, a, b-60, 120); G.addColorStop(0, `rgba(255,190,110,${.55*lift.open})`); G.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = G; g.fillRect(a-120, b-180, 240, 240); g.globalCompositeOperation = 'source-over' } }
  pools(g); for (const v of vessels) ends(g, v); beams(g, .7); for (const q of things()) if (q.y <= y) q.draw(g)
}
const front = (g, x, y) => { for (const q of things()) if (q.y > y) q.draw(g); beams(g, .3) }
function floors(g) { g.beginPath(); for (const q of isles) { q.floor.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() } }
function carried(g, x, y, trail) {                       // you, on the way: a light in the dye
  g.globalCompositeOperation = 'lighter'; trail.forEach(([a, b], i) => dot(g, a, b, 14+i*2.2, .10+.5*i/trail.length)); dot(g, x, y, 84, .8); dot(g, x, y, 34, 1); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
}
// ---- the survey ----
const Z = .15, X0 = Math.min(...isles.map(q => q.at[0]))-60, Y0 = Math.min(...isles.map(q => q.at[1]))-40, X1 = Math.max(...isles.map(q => q.at[0]+q.S.w))+60, Y1 = Math.max(...isles.map(q => q.at[1]+q.S.h))+120, M = ([x, y]) => [(x-X0)*Z, (y-Y0)*Z]
const outline = q => { const back = q.floor.filter(p => p[1] < Math.min(...q.edge.map(e => e[1]))+4); return q.shape === 'proc' ? [q.edge[0], q.put([381, 160]), q.edge[2], q.edge[1]] : [...q.edge, ...(back.length ? [back.reduce((a, b) => a[1] < b[1] ? a : b)] : [])] }
function survey(cv, w, me) {
  const g = cv.getContext('2d'); cv.width = (X1-X0)*Z; cv.height = (Y1-Y0)*Z; g.fillStyle = '#0b0e14'; g.fillRect(0, 0, cv.width, cv.height); const known = id => w.plan || w.seen.has(id); g.lineCap = g.lineJoin = 'round'
  for (const v of vessels) { if (!v.ends.some(e => known(e.isle))) continue; const whole = v.ends.every(e => known(e.isle)), p = (whole ? v.pts : known(v.ends[0].isle) ? v.pts.slice(0, 34) : v.pts.slice(-34)).map(M); g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = 5; g.strokeStyle = v.open ? '#1f6f8c' : '#2a3036'; g.stroke(); g.lineWidth = 2; g.strokeStyle = v.open ? '#c6f2ff' : '#6a757c'; g.stroke(); if (!v.open) { const [x, y] = M(v.where(whole ? .5 : known(v.ends[0].isle) ? .34 : .66)); g.fillStyle = '#e8962f'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() } }
  for (const q of isles) { if (!known(q.id)) continue; const p = outline(q).map(M); g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = w.seen.has(q.id) ? '#dfe6e8' : '#4a5560'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#7fb8c9'; g.stroke() }
  const [x, y] = M(at(...me)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y-17); g.lineTo(x+14, y+11); g.lineTo(x-14, y+11); g.fill(); g.fillStyle = '#c0141a'; g.beginPath(); g.moveTo(x, y-11); g.lineTo(x+9, y+8); g.lineTo(x-9, y+8); g.fill(); return (a, b) => M(at(a, b))
}
const found = (x, y, w) => { const q = isles.map(q => { const [a, b] = M(q.mid); return [Math.hypot(a-x, b-y), q] }).sort((a, b) => a[0]-b[0])[0]; return q[0] < 46 && (w.plan || w.seen.has(q[1].id)) ? {name: q[1].name, seen: w.seen.has(q[1].id)} : null }
const SCANNERS = props.filter(p => p.k === 'mri').map(p => [p.x, p.y, 1]); const sources = () => ({RADIOLOGY_VESSEL_FLOW_LOOP: vessels.filter(v => v.k === 1).flatMap(v => v.ends.map(e => [...e.p, 1])), RADIOLOGY_MRI_IDLE_LOOP: SCANNERS})          // what can be heard from where
return {tints, sources, here, L: {spaces: isles.map(q => ({id: q.id, name: q.name}))}, isles, vessels, at, tile, free, on, space, name, byId, load, back, front, floors, survey, found, carried, lift, set extra(f) { extra = f }}
}
