// The level as a place: where the floor is, what blocks the way, the doors, and the survey (map).
// The plan itself is tools/level/plan.json. tools/level/build_level.py turns it into the picture and level/plan.js, which this reads.
// The look of the map is KC's ward survey drawing, cut up by tools/opening/make_map.py.
window.Ward = (() => {
const L = LEVEL, [OX, OY] = L.origin, BODY = .3          // BODY: how close to an edge you can stand, in tiles
// KC's painting in the middle, measured on the picture itself (1341 x 1066). size = how much bigger than the first room's Mara the figures are drawn.
const PAINTED = {size: 1.22, wide: 700, speed: 118,
  floor: [[[1195,192],[1280,240],[1172,292],[1030,350],[1030,372],[795,488],[790,570],[905,632],[935,600],[1150,704],[1072,742],[945,684],[745,772],[598,846],[598,640],[470,572],[362,506],[470,462],[515,498],[575,530],[628,540],[655,528],[655,468],[880,362],[945,330],[985,312]],
    [[598,735],[745,772],[392,958],[300,896],[380,858],[462,816],[500,790],[590,806]], [[372,520],[470,462],[438,448],[358,484],[282,514],[222,520],[268,546]]], block: [[852,592,66,34]],
  cell: {hit: [496,628,566,800], go: [548,822]},                                             // the door to the first room
  sink: {hit: [398,356,470,454], go: [425,474]},
  shut: [{hit: [506,336,586,520], go: [560,536], lamp: [600,432]}, {hit: [872,204,948,362], go: [925,358], lamp: [960,262]}],   // two red doors with nothing behind them yet
  far: {box: [1176,66,68,146], lamp: [1258,152]}, desk: {hit: [900,440,1130,690], go: [985,655]}, stairs: {hit: [750,690,960,900], go: [770,752]},
  zone: (x, y) => x < 480 && y < 580 ? 'Patient Room 01' : y > 735 || (x < 700 && y > 640) ? 'South Observation' : 'Nurses Station'}
const S = 4/PAINTED.size, pt = ([x, y]) => [(x/4+L.ward[0])*S, (y/4+L.ward[1])*S], un = (x, y) => [(x/S-L.ward[0])*4, (y/S-L.ward[1])*4]      // painting to world and back
const at = (a, b) => [((a-b)*12+OX)*S, ((a+b)*6+OY)*S], tile = (x, y) => { const d = (x/S-OX)/12, s = (y/S-OY)/6; return [(s+d)/2, (s-d)/2] }           // tiles to world and back
// shown = the hidden places FIT has uncovered so far
const shown = new Set(), halls = L.spaces.filter(s => !s.painted), there = s => !s.secret || shown.has(s.secret), veiled = new Map(L.secrets.flatMap(q => q.planes.map(i => [i, q.id]))), inR = (r, a, b) => a >= r[0] && a < r[2] && b >= r[1] && b < r[3], pip = (q, x, y) => { let k = false; for (let i = 0, j = q.length-1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if ((b > y) !== (d > y) && x < (c-a)*(y-b)/(d-b)+a) k = !k } return k }
const paint = (a, b) => { const p = un(...at(a, b)); return PAINTED.floor.some(q => pip(q, ...p)) }, some = (a, b) => halls.some(s => there(s) && inR(s.rect, a, b)), linked = (a, b) => L.links.some(r => inR(r, a, b)), any = (a, b) => some(a, b) || linked(a, b) || paint(a, b)
const doorsOn = (p, c) => L.doors.filter(d => d.wall === p && Math.abs(d.at[p === 'a' ? 0 : 1]-c) < .01).map(d => d.at[p === 'a' ? 1 : 0])
const walls = halls.flatMap(s => [...(s.walls || '')].map(k => k === 'L' ? ['a', s.rect[0], s.rect[1], s.rect[3]] : ['b', s.rect[1], s.rect[0], s.rect[2]])).concat(L.doors.filter(d => d.id === 'east' || d.id === 'west').map(d => ['b', d.at[1], d.at[0]-1.5, d.at[0]+1.5]))
const WALLS = walls.map(([p, c, t0, t1]) => ({p, c, t0, t1, doors: doorsOn(p, c).filter(t => t > t0 && t < t1)}))
const solid = (q, t) => t >= q.t0 && t <= q.t1 && !q.doors.some(d => Math.abs(t-d) < .6) && !(q.doors.every(d => Math.abs(t-d) > 1.55) && (q.p === 'a' ? some(q.c-.25, t) : some(t, q.c-.25)))   // no wall in a doorway, or where two halls simply meet
function free(x, y, doors) {
  const [a, b] = tile(x, y)
  for (const d of doors) if (d.locked) { const [u, v] = d.wall === 'a' ? [a-d.at[0], b-d.at[1]] : [b-d.at[1], a-d.at[0]]; if (Math.abs(u) < .4 && Math.abs(v) < 1.6) return false }
  if (linked(a, b)) return true
  if (paint(a, b)) { const [px, py] = un(x, y); return PAINTED.block.every(q => ((px-q[0])/q[2])**2+((py-q[1])/q[3])**2 >= 1) }
  for (const [i, j] of [[BODY,0],[-BODY,0],[0,BODY],[0,-BODY]]) if (!any(a+i, b+j)) return false
  for (const q of WALLS) { const [u, t] = q.p === 'a' ? [a-q.c, b] : [b-q.c, a]; if (u > -.2 && u < .4 && solid(q, t)) return false }
  return !L.blocks.some(q => Math.abs(a-q[0]) < q[2]*.75 && Math.abs(b-q[1]) < q[3]*.75)
}
const hides = (i, a, b) => { const p = L.planes[i]; return !p || (veiled.has(i) && !shown.has(veiled.get(i))) ? false : p[0] === 'a' ? a < p[1] : p[0] === 'b' ? b < p[1] : p[0] === 'p' ? a+b < p[1] : b < -14.8 || a < -11 }     // does this wall or piece stand in front of someone here?
const space = (a, b) => { const s = halls.find(s => inR(s.rect, a, b)); return s ? s.id : 'ward' }, byId = Object.fromEntries(L.spaces.map(s => [s.id, s]))
const veil = (a, b) => { const s = halls.find(s => inR(s.rect, a, b)); return !!s && !there(s) }                 // is this spot in a place that has not appeared yet?
const name = (x, y) => { const [a, b] = tile(x, y), s = byId[space(a, b)]; return s.painted ? PAINTED.zone(...un(x, y)) : s.name || '' }

const R = Math.random, pick = (a, b) => a+Math.floor(R()*(b-a+1))
function puzzle(rule) {                                  // the ROM's three kinds of sequence; fixed for the whole visit
  const d = pick(1, 5), q = [pick(1, 9)]; let e; do e = pick(1, 5); while (e === d)
  for (let i = 0; i < 4; i++) q.push(q[i]+(rule === 0 ? d : rule === 1 ? d+i : i%2 ? e : d))
  return {sequence: q.slice(0, 4).join(', ')+', ?', answer: String(q[4])}
}
const whole = JSON.stringify([L.planes, L.blocks]), start = () => (shown.clear(), [L.planes, L.blocks] = JSON.parse(whole), {here: 'cell', left: false, seen: new Set(), plan: false, trail: new Set(), doors: L.doors.map((d, i) => ({...d, locked: true, open: 0, known: false, puzzle: puzzle(i%3)}))})

// ---- the survey ----
const Z = 11, A0 = -34, B0 = -57, NA = 73, NB = 84, W = 7, DARK = '#242321', HATCH = '#45413c', INK = '#1b1611', RED = '#9c1710'
const CELL = [-5,4,0,9], PARTS = {ward: [[-5,-15,4,4],[0,4,4,10],[-11,-4,-5,3],[4,-5,8,3]]}, rects = s => PARTS[s.id] || [s.rect.map(Math.round)]
const THINGS = {ward: [['bench',5.6,-1.4],['screen',6.8,-3.4],['blood1',-2,-9],['cot',-8.6,-1.8],['blood2',1.6,7]], med: [['unit',-10.6,-26.4],['grate',-16,-25.6],['console',-13.4,-27.6]], treat: [['bed',-1.5,-43],['monitor',2.6,-46]], boss: [['bench',17,-50],['locker',9.6,-52],['cot',12,-44],['cot',23,-44],['blood2',18,-42]], lift: [['unit',-31.4,-33.5],['blood1',-27,-32]], conta: [['bed',11.4,-23],['blood3',15,-20.4]], contb: [['bed',-20,3],['blood3',-16.4,6]], maint: [['desk',12,-10],['grate',15.4,-7.6]], wait: [['basin',30.6,-18],['basin',33.4,-18],['basin',36,-18]], assess: [['typewriter',30.6,6],['chair',34.6,-.6]], supply: [['desk',6.8,12],['box',12,11]], pat: [['cot',-20.8,-12.6],['toilet',-15.8,-13.6]]}
function survey(cv, w, me, sheet, map) {
  const lie = !w.left, g = cv.getContext('2d'); cv.width = lie ? 420 : NA*Z; cv.height = lie ? 300 : NB*Z; g.imageSmoothingEnabled = false
  const piece = (n, x, y) => g.drawImage(sheet, ...map[n], Math.round(x-map[n][2]/2), Math.round(y-map[n][3]/2), map[n][2], map[n][3]), cut = n => { const c = document.createElement('canvas'), [x, y, a, b] = map[n]; c.width = a; c.height = b; c.getContext('2d').drawImage(sheet, x, y, a, b, 0, 0, a, b); return g.createPattern(c, 'repeat') }
  const floor = cut('floor'), stone = cut('wall'), X = a => (a-A0)*Z, Y = b => (b-B0)*Z
  const you = (x, y) => { x = Math.round(x); y = Math.round(y); g.fillStyle = '#f0dcb8'; for (let k = -1; k < 15; k++) g.fillRect(x-k-3, y-18+k*2, k*2+6, 4); g.fillStyle = RED; for (let k = 0; k < 14; k++) g.fillRect(x-k-1, y-15+k*2, k*2+2, 2) }
  const frame = (x, y, a, b, t) => { g.fillStyle = INK; g.fillRect(x-1, y-1, a+2, b+2); g.fillStyle = stone; g.fillRect(x+1, y+1, a-2, b-2); g.fillStyle = INK; g.fillRect(x+t-1, y+t-1, a-2*t+2, b-2*t+2); g.fillStyle = floor; g.fillRect(x+t, y+t, a-2*t, b-2*t) }
  if (lie) { frame(150, 90, 119, 119, 11); you(150+19+me[0]*81, 90+19+me[1]*81); return }
  const hatch = document.createElement('canvas'); hatch.width = hatch.height = 12; { const h = hatch.getContext('2d'); h.fillStyle = DARK; h.fillRect(0, 0, 12, 12); h.fillStyle = HATCH; for (let y = 0; y < 12; y += 2) for (let x = 0; x < 12; x += 2) if ((x+y)%12 < 4) h.fillRect(x, y, 2, 2) }
  const rough = (i, j) => { const n = Math.sin(i*12.9+j*78.2)*43758.5; return n-Math.floor(n) }, C = 38; g.fillStyle = g.createPattern(hatch, 'repeat')          // everything nobody has walked is hatched, with a ragged edge that is the same every time
  const ni = Math.ceil(cv.width/C), nj = Math.ceil(cv.height/C); for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const e = Math.min(i, ni-1-i, j, nj-1-j); if (e > 1 || rough(Math.floor(i/2), Math.floor(j/2)) > (e ? .22 : .6)) g.fillRect(i*C, j*C, C+.5, C+.5) }
  const grid = new Uint8Array(NA*NB), mark = (r, v) => { for (let b = r[1]; b < r[3]; b++) for (let a = r[0]; a < r[2]; a++) grid[(b-B0)*NA+a-A0] = v }, get = (a, b) => a < A0 || b < B0 || a >= A0+NA || b >= B0+NB ? 0 : grid[(b-B0)*NA+a-A0]
  for (const s of L.spaces) { if (!there(s)) continue; const v = w.seen.has(s.id) ? 2 : w.plan && !s.secret ? 1 : 0; if (v) for (const r of rects(s)) mark(r, v) }
  g.fillStyle = DARK; for (let b = B0; b < B0+NB; b++) for (let a = A0; a < A0+NA; a++) if (get(a, b)) g.fillRect(X(a)-9, Y(b)-9, Z+18, Z+18)
  for (const v of [1, 2]) { g.fillStyle = v === 2 ? floor : '#34312d'; for (let b = B0; b < B0+NB; b++) for (let a = A0; a < A0+NA; a++) if (get(a, b) === v) g.fillRect(X(a), Y(b), Z, Z) }
  for (const [id, list] of Object.entries(THINGS)) if (w.seen.has(id)) for (const [n, a, b] of list) piece(n, X(a), Y(b))
  const bar = (x, y, a, b) => { g.fillStyle = INK; g.fillRect(x-1, y-1, a+2, b+2); g.fillStyle = stone; g.fillRect(x, y, a, b) }, dim = v => { g.globalAlpha = v === 2 ? 1 : .5 }
  for (let b = B0; b < B0+NB; b++) for (let a = A0; a < A0+NA; a++) { const v = get(a, b); if (!v) continue; dim(v); if (!get(a-1, b)) bar(X(a)-W/2, Y(b)-W/2, W, Z+W); if (!get(a+1, b)) bar(X(a+1)-W/2, Y(b)-W/2, W, Z+W); if (!get(a, b-1)) bar(X(a)-W/2, Y(b)-W/2, Z+W, W); if (!get(a, b+1)) bar(X(a)-W/2, Y(b+1)-W/2, Z+W, W) }
  for (const q of WALLS) for (let t = Math.round(q.t0); t < q.t1; t++) { const [a, b] = q.p === 'a' ? [Math.round(q.c), t] : [t, Math.round(q.c)], v = get(a, b); if (!v || !solid(q, t+.5)) continue; dim(v); q.p === 'a' ? bar(X(a)-W/2, Y(b)-W/2, W, Z+W) : bar(X(a)-W/2, Y(b)-W/2, Z+W, W) }
  g.globalAlpha = 1; if (w.seen.has('ward')) frame(X(CELL[0]), Y(CELL[1]), (CELL[2]-CELL[0])*Z, (CELL[3]-CELL[1])*Z, W)
  g.fillStyle = RED; for (const k of w.trail) { const [a, b] = k.split(',').map(Number); g.fillRect(X(a)-2, Y(b)-2, 5, 5) }           // the way you came, as a dotted line
  for (const d of w.doors) { if (!d.known && !w.plan) continue; const x = X(d.at[0]), y = Y(d.at[1]), up = d.wall === 'a'
    g.fillStyle = INK; g.fillRect(...(up ? [x-W/2-1, y-13, W+2, 26] : [x-13, y-W/2-1, 26, W+2])); g.fillStyle = d.known ? d.locked ? '#7d1a13' : floor : DARK; g.fillRect(...(up ? [x-W/2-1, y-10, W+2, 20] : [x-10, y-W/2-1, 20, W+2]))
    if (!d.known) { g.fillStyle = '#b3a68f'; g.font = '44px VT323,monospace'; g.textAlign = 'center'; g.fillText('?', x, y+13) } else if (d.locked) { g.save(); g.translate(Math.round(x), Math.round(y)); if (up) g.rotate(Math.PI/2); g.drawImage(sheet, ...map.lock, -21, -14, 42, 28); g.restore() } }
  you(X(me[0]), Y(me[1])); return (a, b) => [X(a), Y(b)]          // where a tile is on the drawing
}
const found = (x, y, w) => { const a = x/Z+A0, b = y/Z+B0; if (inR(CELL, a, b) && w.seen.has('ward')) return {name: 'Protected Difference', seen: true}; const s = L.spaces.find(s => s.name && there(s) && (w.plan || w.seen.has(s.id)) && rects(s).some(r => inR(r, a, b))); return s ? {name: s.name, seen: w.seen.has(s.id)} : null }
return {shown, veil, L, S, PAINTED, pt, un, at, tile, free, hides, space, name, byId, start, survey, found}
})()
