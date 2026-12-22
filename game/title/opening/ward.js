// The ward: its rooms, its doors, the survey (map), and plain stand-in rooms until the real ones are painted.
// The plan is the SNES ROM's (Build 19). The look of the map is KC's ward survey drawing, cut up by tools/opening/make_map.py.
window.Ward = (() => {
// ---- the plan: change it here and the map, the doors and the stand-in rooms all follow ----
// place on the map: column, row (0,0 = top left). size: tiles along the back-right wall, tiles along the back-left wall.
// things: what the survey shows, [piece, across 0-1, down 0-1]
const ROOMS = [
  {name: 'Protected Difference', at: [1,4], size: [7,7], things: [['blood2',.22,.8],['box',.5,.14],['locker',.7,.17],['grate',.86,.26]]},
  {name: 'South Observation',    at: [1,3], size: [7,4], things: [['blood1',.85,.3]]},
  {name: 'Nurses Station',       at: [1,2], size: [7,7], things: [['bench',.5,.42],['screen',.85,.5],['blood1',.14,.84],['blood2',.86,.84]]},
  {name: 'Waiting Area',         at: [0,2], size: [5,7], things: [['basin',.2,.14],['basin',.5,.14],['basin',.8,.14]]},
  {name: 'Assessment',           at: [0,1], size: [5,7], things: [['typewriter',.26,.84],['chair',.76,.2]]},
  {name: 'Supply Record',        at: [0,0], size: [5,6], things: [['desk',.18,.28],['box',.17,.8]]},
  {name: 'Medication Store',     at: [1,1], size: [7,7], things: [['unit',.86,.26],['grate',.12,.26],['console',.3,.1]]},
  {name: 'Patient Room 01',      at: [2,3], size: [7,4], things: [['cot',.82,.4],['toilet',.14,.28]]},
  {name: 'Patient Room 01',      at: [3,3], size: [7,4], things: [['cot',.82,.4],['toilet',.14,.28]]},
  {name: 'Maintenance Passage',  at: [3,2], size: [7,7], things: [['desk',.86,.24],['grate',.14,.8]]},
  {name: 'Containment A',        at: [2,2], size: [7,7], things: [['bed',.24,.36],['blood3',.8,.2]]},
  {name: 'Containment B',        at: [3,1], size: [7,7], things: [['bed',.76,.36],['blood3',.2,.2]]},
  {name: 'Treatment Room',       at: [2,1], size: [7,7], things: [['bed',.5,.45],['monitor',.84,.3],['blood2',.2,.82]]},
  {name: 'Office of the Ward Adjudicant', at: [2,0], size: [7,6], things: [['bench',.5,.4],['locker',.1,.24]]},
  {name: 'Descending Staircase', at: [3,0], size: [7,6], things: [['console',.5,.3],['console',.5,.5],['console',.5,.7]]},
  {name: 'Elevator Landing',     at: [1,0], size: [7,6], things: [['unit',.86,.32]]},
]
// from, to, side of the first room (0 north, 1 east, 2 south, 3 west), kind, locked at the start.
// P stays open once solved. K needs the key. R locks again behind you. X locks again at random while you walk (room.js, LOCK_EVERY). S opens with the story.
const DOORS = [
  [0,1,0,'P',true], [1,2,0,'P'], [2,3,3,'P'], [3,4,0,'P',true], [4,5,0,'P'], [4,6,1,'R',true], [6,2,2,'X',true], [1,7,1,'P'], [7,8,1,'P'], [7,10,0,'X',true],
  [9,10,3,'P'], [10,12,0,'P'], [9,11,0,'P'], [11,12,3,'R',true], [12,6,3,'X',true], [12,13,0,'K',true], [13,14,1,'S',true], [6,15,0,'P'], [15,5,3,'X',true], [15,13,1,'S',true],
]
const KEY = 9, TREATMENT = 12, BOSS = 13               // the room with the key, the room with the treatment frame, the Charge Nurse's office (stand-in choices)
const DIRECTORY = 5                                      // the room whose drawer holds the ward directory
const PITCH = 190, UNIT = 17, WALL = 11, HALL = 20       // map drawing: room spacing, one tile, wall thickness, half a passage
const TALL = 150, TILE = 31, RISE = 14.5                 // stand-in rooms: wall height, and one tile across and down
// -------------------------
const DARK = '#242321', HATCH = '#45413c', INK = '#1b1611', RED = '#9c1710', R = Math.random, some = (a, b) => a+Math.floor(R()*(b-a+1))
const doors = () => DOORS.map(([a, b, side, kind, locked = false], id) => ({id, a, b, side, kind, locked, known: false, puzzle: puzzle(id%3)}))
function puzzle(rule) {                                  // the ROM's three kinds of sequence; fixed for the whole visit
  const d = some(1, 5), q = [some(1, 9)]; let e; do e = some(1, 5); while (e === d)
  for (let i = 0; i < 4; i++) q.push(q[i]+(rule === 0 ? d : rule === 1 ? d+i : i%2 ? e : d))
  return {sequence: q.slice(0, 4).join(', ')+', ?', answer: String(q[4])}
}
const start = () => ({here: 0, left: false, seen: ROOMS.map((_, i) => i === 0), plan: ROOMS.map((_, i) => i === 0), doors: doors(), trail: []})
const side = (d, room) => d.a === room ? d.side : (d.side+2)%4, other = (d, room) => d.a === room ? d.b : d.a
const of = (w, room) => w.doors.filter(d => d.a === room || d.b === room)

// ---- the painted ward: KC's Ward 03 picture covers four rooms of the plan, walked as one place with a following camera ----
// Everything here is measured on the picture, 1341 x 1066. size = how much bigger than the first room's Mara the figures are drawn.
const PAINTED = {name: 'Ward 03', rooms: [1, 2, 7, 8], w: 1341, h: 1066, size: 1.22, wide: 700, speed: 118,
  floor: [[[1195,192],[1280,240],[1172,292],[1030,350],[1030,372],[795,488],[790,570],[905,632],[935,600],[1150,704],[1072,742],[945,684],[745,772],[598,846],[598,640],[470,572],[362,506],[470,462],[515,498],[575,530],[628,540],[655,528],[655,468],[880,362],[945,330],[985,312]],
    [[598,735],[745,772],[392,958],[300,896],[380,858],[462,816],[500,790],[590,806]], [[372,520],[470,462],[438,448],[358,484],[282,514],[222,520],[268,546]]], block: [[852,592,66,34]],
  // plan door: what you tap, where you stand to use it, its little lamp
  doors: {0: {hit: [496,628,566,800], go: [548,822], lamp: [580,742]}, 2: {hit: [506,336,586,520], go: [560,536], lamp: [600,432]}, 6: {hit: [872,204,948,362], go: [925,358], lamp: [960,262]}, 9: {hit: [1176,66,1244,210], go: [1212,222], lamp: [1258,152]}},
  stairs: {hit: [750,690,960,900], go: [770,752]},
  zone: (x, y) => x < 480 && y < 580 ? 8 : x > 985 && y < 400 ? 7 : y > 735 || (x < 700 && y > 640) ? 1 : 2}
// ---- the survey ----
const box = i => { const {at: [c, r], size: [u, v]} = ROOMS[i], w = u*UNIT, h = v*UNIT; return {x: c*PITCH+(PITCH-w)/2, y: r*PITCH+(PITCH-h)/2, w, h} }
const EDGE = b => [[b.x+b.w/2, b.y], [b.x+b.w, b.y+b.h/2], [b.x+b.w/2, b.y+b.h], [b.x, b.y+b.h/2]], STEP = [[0,-1],[1,0],[0,1],[-1,0]]
function survey(cv, w, me, sheet, at) {                  // me = where you stand in the room, 0-1 each way
  const lie = !w.left, g = cv.getContext('2d'); cv.width = lie ? 420 : 4*PITCH; cv.height = lie ? 300 : 5*PITCH; g.imageSmoothingEnabled = false
  const piece = (n, x, y) => g.drawImage(sheet, ...at[n], Math.round(x-at[n][2]/2), Math.round(y-at[n][3]/2), at[n][2], at[n][3])
  const tile = n => { const c = document.createElement('canvas'), [x, y, a, b] = at[n]; c.width = a; c.height = b; c.getContext('2d').drawImage(sheet, x, y, a, b, 0, 0, a, b); return g.createPattern(c, 'repeat') }
  const floor = tile('floor'), stone = tile('wall')
  const slab = (x, y, a, b) => { g.save(); g.translate(Math.round(x), Math.round(y)); if (b > a) { g.rotate(Math.PI/2); g.translate(0, -a); [a, b] = [b, a] } g.fillStyle = stone; g.fillRect(0, 0, a, b); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(0, 0, a, b); g.restore() }
  const hatch = document.createElement('canvas'); hatch.width = hatch.height = 12; { const h = hatch.getContext('2d'); h.fillStyle = DARK; h.fillRect(0, 0, 12, 12); h.fillStyle = HATCH; for (let y = 0; y < 12; y += 2) for (let x = 0; x < 12; x += 2) if ((x+y)%12 < 4) h.fillRect(x, y, 2, 2) }
  const room = (i, b = box(i)) => {
    g.fillStyle = w.seen[i] ? floor : DARK; g.fillRect(b.x, b.y, b.w, b.h)
    if (w.seen[i]) for (const [n, x, y] of ROOMS[i].things) piece(n, b.x+WALL+x*(b.w-2*WALL), b.y+WALL+y*(b.h-2*WALL))
    g.globalAlpha = w.seen[i] ? 1 : .45; slab(b.x, b.y, b.w, WALL); slab(b.x, b.y+b.h-WALL, b.w, WALL); slab(b.x, b.y, WALL, b.h); slab(b.x+b.w-WALL, b.y, WALL, b.h); g.globalAlpha = 1
  }
  const gap = (b, s, full) => { const [x, y] = EDGE(b)[s], up = s%2 === 0, [dx, dy] = STEP[s]; g.fillStyle = full ? floor : DARK; g.fillRect(...(up ? [x-10, y-(dy < 0 ? 1 : WALL+1), 20, WALL+2] : [x-(dx < 0 ? 1 : WALL+1), y-10, WALL+2, 20])); g.fillStyle = INK; for (const k of [-11, 9]) g.fillRect(...(up ? [x+k, y-(dy < 0 ? 0 : WALL), 2, WALL] : [x-(dx < 0 ? 0 : WALL), y+k, WALL, 2])) }
  const you = (b) => { const x = Math.round(b.x+WALL+8+me[0]*(b.w-2*WALL-16)), y = Math.round(b.y+WALL+8+me[1]*(b.h-2*WALL-16)); g.fillStyle = '#f0dcb8'; for (let k = -1; k < 11; k++) g.fillRect(x-k-3, y-13+k*2, k*2+6, 4); g.fillStyle = RED; for (let k = 0; k < 10; k++) g.fillRect(x-k-1, y-10+k*2, k*2+2, 2) }
  if (lie) { const b = {x: 150, y: 90, w: 119, h: 119}; room(0, b); you(b); return }

  // everything nobody has walked is hatched, with a ragged edge that is the same every time
  const rough = (i, j) => { const n = Math.sin(i*12.9+j*78.2)*43758.5; return n-Math.floor(n) }, C = PITCH/5, kept = new Set(); g.fillStyle = g.createPattern(hatch, 'repeat')
  for (let j = 0; j < 25; j++) for (let i = 0; i < 20; i++) { const e = Math.min(i, 19-i, j, 24-j); const keep = e > 1 || rough(Math.floor(i/2), Math.floor(j/2)) > (e ? .22 : .6); if (keep) { kept.add(i+20*j); g.fillRect(i*C, j*C, C+.5, C+.5) } }
  const known = ROOMS.map((_, i) => w.plan[i] || w.seen[i])
  ROOMS.forEach((r, i) => { const near = known[i] || of(w, i).some(d => w.seen[other(d, i)]); if (!near) return; const [c, y] = r.at; g.fillStyle = DARK; for (let k = 0; k < 25; k++) { const a = c*5+k%5, b = y*5+Math.floor(k/5); if (kept.has(a+20*b)) g.fillRect(a*C, b*C, C+.5, C+.5) } })
  ROOMS.forEach((r, i) => { if (known[i] || !of(w, i).some(d => w.seen[other(d, i)])) return; const b = box(i); g.fillStyle = '#6a635a'; g.font = '46px VT323,monospace'; g.textAlign = 'center'; g.fillText('?', b.x+b.w/2, b.y+b.h/2+14) })
  // passages, then rooms over their ends, then doors
  const shown = w.doors.filter(d => w.seen[d.a] || w.seen[d.b] || (known[d.a] && known[d.b]))
  for (const d of shown) {
    const from = known[d.a] ? d.a : d.b, to = other(d, from), s = side(d, from), p = EDGE(box(from))[s], [dx, dy] = STEP[s], walked = w.seen[d.a] || w.seen[d.b]
    const q = known[to] ? EDGE(box(to))[side(d, to)] : [p[0]+dx*26, p[1]+dy*26], x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]), n = Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])
    g.globalAlpha = walked ? 1 : .45; g.fillStyle = walked && !(d.locked && !known[to]) ? floor : DARK
    if (dx) { g.fillRect(x, y-HALL, n, 2*HALL); slab(x, y-HALL, n, WALL-2); slab(x, y+HALL-WALL+2, n, WALL-2) } else { g.fillRect(x-HALL, y, 2*HALL, n); slab(x-HALL, y, WALL-2, n); slab(x+HALL-WALL+2, y, WALL-2, n) }
    g.globalAlpha = 1
  }
  ROOMS.forEach((_, i) => known[i] && room(i))
  for (const d of shown) for (const i of [d.a, d.b]) if (known[i]) gap(box(i), side(d, i), w.seen[i])
  g.fillStyle = RED                                      // the way you came, as a dotted line
  const mid = i => { const b = box(i); return [b.x+b.w/2, b.y+b.h/2] }, done = new Set()
  for (const [a, b] of w.trail) { const k = Math.min(a, b)+'-'+Math.max(a, b); if (done.has(k)) continue; done.add(k); const [x, y] = mid(a), [u, v] = mid(b), n = Math.hypot(u-x, v-y); for (let t = 0; t <= n; t += 15) g.fillRect(Math.round(x+(u-x)*t/n)-2, Math.round(y+(v-y)*t/n)-2, 5, 5) }
  for (const d of shown) {
    const i = w.seen[d.a] ? d.a : w.seen[d.b] ? d.b : d.a, s = side(d, i), [x, y] = EDGE(box(i))[s], [dx, dy] = STEP[s], px = x-dx*WALL/2, py = y-dy*WALL/2
    if (!d.known) { g.fillStyle = '#b3a68f'; g.font = '26px VT323,monospace'; g.textAlign = 'center'; g.fillText('?', px, py+8) }
    else if (d.locked) { g.save(); g.translate(Math.round(px), Math.round(py)); if (dx) g.rotate(Math.PI/2); g.drawImage(sheet, ...at.lock, -13, -9, 26, 18); g.restore()
      if (!known[other(d, i)]) { g.fillStyle = '#8d1710'; for (let k = 0; k < 9; k++) if (rough(k, d.id) > k*.09) g.fillRect(Math.round(px+dx*(12+k*3)+(dy ? rough(k, 3)*3-2 : 0)), Math.round(py+dy*(12+k*3)+(dx ? rough(k, 5)*3-2 : 0)), 3, 3) } }
  }
  you(box(w.here))
}
const found = (x, y, w) => ROOMS.findIndex((_, i) => { const b = box(i); return (w.plan[i] || w.seen[i]) && x > b.x && y > b.y && x < b.x+b.w && y < b.y+b.h })

// ---- stand-in rooms ----
function shape(i) {                                      // where everything is, on the 512 x 453 grid the first room uses
  const [u, v] = ROOMS[i].size, ox = 256-(u-v)*TILE/2, oy = 318-(u+v)*RISE/2, P = (a, b) => [ox+(a-b)*TILE, oy+(a+b)*RISE], m = .35
  return {P, u, v, floor: [P(m, m), P(u-m, m), P(u-m, v-m), P(m, v-m)], door: [P(u/2, 0), P(u, v/2), P(u/2, v), P(0, v/2)], stand: [P(u/2, .95), P(u-.95, v/2), P(u/2, v-.95), P(.95, v/2)],
    where: (x, y) => { const a = (x-ox)/TILE, b = (y-oy)/RISE; return [(a+b)/2/u, (b-a)/2/v] }}
}
function standIn(i, w) {                                 // PLACEHOLDER picture: bare walls, bare floor, doors
  const s = shape(i), {P, u, v} = s, c = document.createElement('canvas'), K = 2; c.width = 512*K; c.height = 453*K; const g = c.getContext('2d'); g.scale(K, K); g.lineWidth = 1
  const poly = (q, f, l) => { g.beginPath(); q.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = f; g.fill(); if (l) { g.strokeStyle = l; g.stroke() } }, up = ([x, y], h) => [x, y-h], line = (a, b, l) => { g.strokeStyle = l; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() }
  poly([up(P(0, 0), TALL), up(P(u, 0), TALL), P(u, 0), P(0, 0)], '#4b4a45', '#1a1917'); poly([up(P(0, 0), TALL), up(P(0, v), TALL), P(0, v), P(0, 0)], '#3b3a36', '#1a1917')
  for (let h = 25; h < TALL; h += 25) { line(up(P(0, 0), h), up(P(u, 0), h), '#3d3c38'); line(up(P(0, 0), h), up(P(0, v), h), '#302f2c') }
  poly([P(0, 0), P(u, 0), P(u, v), P(0, v)], '#5c5a53', '#1a1917'); for (let a = 1; a < u; a++) line(P(a, 0), P(a, v), '#4b4943'); for (let b = 1; b < v; b++) line(P(0, b), P(u, b), '#4b4943')
  poly([P(0, v), P(u, v), up(P(u, v), -12), up(P(0, v), -12)], '#2b2a27'); poly([P(u, 0), P(u, v), up(P(u, v), -12), up(P(u, 0), -12)], '#363530')
  for (const d of of(w, i)) {
    const k = side(d, i), hue = d.locked ? '#d23a2a' : '#3fae62', wide = .62, q = k === 0 ? [P(u/2-wide, 0), P(u/2+wide, 0)] : k === 3 ? [P(0, v/2+wide), P(0, v/2-wide)] : k === 1 ? [P(u, v/2-wide), P(u, v/2+wide)] : [P(u/2-wide, v), P(u/2+wide, v)]
    if (k === 0 || k === 3) { poly([up(q[0], 96), up(q[1], 96), q[1], q[0]], d.locked ? '#6b6a64' : '#0b0b0a', '#141311'); const [x, y] = up(q[1], 62); g.fillStyle = '#141311'; g.fillRect(x+4, y-3, 12, 14); g.fillStyle = hue; g.fillRect(x+7, y, 6, 6) }
    else { const o = k === 1 ? P(.7, 0) : P(0, .7), z = P(0, 0), e = [o[0]-z[0], o[1]-z[1]]; poly([q[0], q[1], [q[1][0]+e[0], q[1][1]+e[1]], [q[0][0]+e[0], q[0][1]+e[1]]], '#77746a', '#141311'); poly(q.concat([up(q[1], -5), up(q[0], -5)]), hue) }
  }
  g.textAlign = 'center'; g.fillStyle = '#b9b095'; g.font = '19px VT323,monospace'; g.globalAlpha = .7; g.fillText('PLACEHOLDER ROOM', 256, Math.min(446, P(u, v)[1]+34)); return c
}
return {ROOMS, DIRECTORY, KEY, TREATMENT, BOSS, PAINTED, start, of, side, other, survey, found, shape, standIn}
})()
