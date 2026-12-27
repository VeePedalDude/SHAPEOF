// Level 2, the laboratory, as a place: its picture, what stands in front of you, the gas and its levers, and the survey (map).
// The plan is tools/level2/plan.json. tools/level2/build_level2.py turns it into the picture and level2/plan.js, which this reads. room.js walks you through it.
window.Lab = ({el, art, calm, file, sound, sfx, sig}) => {
// ---- values to tweak ----
const HURT = 2, HURT_EVERY = .32              // Vitality the gas takes, and how often, in seconds
const THICK = .20, PUFFS = 26                 // how thick the gas looks, and how many clouds to an area
const GAS = [196, 240, 44], BLUE = [54, 176, 255]          // the two colours of the seams
const RISE = .62, REACH = 2.1                 // how strongly the blue seams light people from the feet up, and from how many tiles away
const SICK = 1.2, SPILL = 5.5                 // how green the gas turns people, and how far its light spills out of its area, in tiles
const BEAM = .34                              // the light in the air under the wall lamps
const GHOST = .42                             // how clearly you show through glass
// -------------------------
const L = LEVEL2, [OX, OY] = L.origin, HW = L.hw, HH = L.hh, H = L.wall, CH = L.chunk, GAP = L.gutter, BODY = .3, [PX, PY] = L.paint
const at = (a, b, z = 0) => [(a-b)*HW+OX, (a+b)*HH+OY-z], tile = (x, y) => { const d = (x-OX)/HW, s = (y-OY)/HH; return [(s+d)/2, (s-d)/2] }
const inR = (r, a, b) => a >= r[0] && a < r[2] && b >= r[1] && b < r[3], pip = (q, x, y) => { let k = false; for (let i = 0, j = q.length-1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if ((b > y) !== (d > y) && x < (c-a)*(y-b)/(d-b)+a) k = !k } return k }
// KC's painted room, measured on the picture itself (main room.png at three quarters of its size)
const P = l => l.map(([x, y]) => [x/.75+PX, y/.75+PY]), DESK = P([[604,490],[640,508],[668,520],[720,534],[790,528],[850,502],[893,462],[911,425],[905,395],[880,400],[850,430],[790,470],[720,492],[660,490],[620,478]])
const FIXED = [[3,6.4,7.1,13.9],[0,12.9,1.6,17.6],[1,0,7.1,1.6],[12.4,0,16.3,1.5],[16.2,2.3,18,5.6],[6.6,16.9,10.4,18.3],[14,16.6,17.3,18.3]]
const STANDING = [                            // painted things you can walk behind: their outline, and the floor they take up
  {poly: P([[303,222],[313,207],[510,107],[518,107],[637,165],[637,310],[640,340],[636,349],[442,436],[388,432],[305,390]]), foot: FIXED[0], glass: P([[322,250],[384,284],[384,402],[322,372]]).length && [P([[322,250],[384,284],[384,402],[322,372]]), P([[441,284],[616,198],[616,318],[441,404]])]},
  {poly: P([[603,408],[611,407],[660,425],[730,418],[785,395],[865,350],[880,322],[880,300],[890,302],[897,330],[897,380],[911,400],[911,430],[895,460],[850,500],[780,530],[700,536],[640,522],[603,508]]), desk: true, glass: [P([[611,414],[660,430],[730,424],[785,400],[865,357],[880,330],[880,380],[850,432],[780,470],[668,478],[665,508],[611,492]])]},
  {poly: P([[293,487],[303,465],[322,457],[344,466],[344,485],[365,490],[397,505],[411,524],[411,550],[385,568],[293,522]]), foot: FIXED[5]}, {poly: P([[524,620],[553,603],[610,628],[625,640],[625,660],[600,672],[524,638]]), foot: FIXED[6]}, {poly: P([[970,452],[1040,422],[1062,434],[1062,440],[997,485],[970,468]]), foot: FIXED[4]}]
const WALLS = [...L.walls, ['a', 0, 0, 18, null, 165], ['b', 0, 0, 18, [8.35, 10.35], 165]]
// where you can stand: rooms and halls, and only the middle of the short passages, where the doorway is
const walkable = L.spaces.map(s => { const r = [...s.rect]; if (s.id.endsWith('_in')) { const w = r[2]-r[0], h = r[3]-r[1]; if (w < h) { r[0] += .5; r[2] -= .5; r[1] -= .4; r[3] += .4 } else { r[1] += .5; r[3] -= .5; r[0] -= .4; r[2] += .4 } } return r }), any = (a, b) => walkable.some(r => inR(r, a, b)), solid = [...L.blocks, ...FIXED]
const gas = L.gas.map(q => ({...q, on: true, k: 1, known: false})), D = L.director, N = L.assistant, NAP = L.sheet.assistant_asleep[2]/HW/2, LONG = L.sheet.director_dead[2]/HW/2; let down = false          // down: the Director is on the floor
let napping = false                                      // the assistant is asleep on her folders
const free = (x, y) => { const [a, b] = tile(x, y); for (const [i, j] of [[BODY,0],[-BODY,0],[0,BODY],[0,-BODY]]) if (!any(a+i, b+j)) return false; return !solid.some(r => a > r[0]-.24 && a < r[2]+.24 && b > r[1]-.24 && b < r[3]+.24) && !pip(DESK, x, y) && (down ? !(Math.abs(a-b-D[0]+D[1]) < LONG && Math.abs(a+b-D[0]-D[1]) < .9) : Math.hypot(a-D[0], b-D[1]) > .9) && (napping ? !(Math.abs(a-b-N[0]+N[1]) < NAP && Math.abs(a+b-N[0]-N[1]) < .9) : Math.hypot(a-N[0], b-N[1]) > .9) }
const space = (a, b) => L.spaces.find(s => !s.id.endsWith('_in') && inR(s.rect, a, b))?.id || L.spaces.find(s => inR(s.rect, a, b))?.id, byId = Object.fromEntries(L.spaces.map(s => [s.id, s])), name = (x, y) => byId[space(...tile(x, y))]?.name || ''

// ---- pictures: only fetched when you first come up here ----
let loading = null; const pic = {}
const load = () => loading ||= Promise.all([['props', 'props.webp'], ['lift_a', 'lift_a.png'], ['lift_b', 'lift_b.png'], ['twin', 'twin.png'], ['store', 'store.png'], ['seams', 'seams.webp'], ...Array.from({length: Math.ceil(L.chunks.length/16)}, (_, i) => ['floor'+i, `floor${i}.webp`])].map(async ([k, f]) => { const im = el('img', {src: file('level2/'+f)}); await im.decode(); pic[k] = im }).concat(Object.entries({bt_director: 'battle/director', bt_lab: 'battle/lab', bt_assistant: 'battle/assistant', bt_assistant_asleep: 'battle/assistant_asleep', bt_director_hand: 'battle/director_hand', bt_director_exam: 'battle/director_exam', white: 'white', white_cloth: 'white_cloth', store: 'store', lab_fall0: 'lab_fall0', lab_fall1: 'lab_fall1', lab_fall2: 'lab_fall2', ...Object.fromEntries(['revision', 'appointment', 'balance', 'consent', 'fasting', 'reassurance', 'return', 'suit', 'tank', 'scope', 'glovebox', 'slides', 'three', 'fridge'].map(k => ['bt_'+k, 'battle/'+k])), lab_people: 'level2/people', applicant_room: 'level2/applicant', applicant_out: 'level2/applicant_gone', bt_applicant: 'battle/applicant', bt_applicant_blank: 'battle/applicant_blank', bt_applicant_face: 'battle/applicant_face', bt_applicant_gone: 'battle/applicant_gone'}).map(async ([k, f]) => { const im = el('img', {src: file(f+'.webp')}); await im.decode(); art[k] = im }))).catch(e => { loading = null; throw e })
const has = new Map(L.chunks.map((q, i) => [q.join('_'), i]))
function ground(g, x0, y0, x1, y1, glow) {              // the picture, a square at a time; then the light in its seams
  const each = f => { for (let j = Math.floor(y0/CH); j*CH < y1; j++) for (let i = Math.floor(x0/CH); i*CH < x1; i++) if (has.has(i+'_'+j)) f(has.get(i+'_'+j), i*CH, j*CH) }; each((k, x, y) => g.drawImage(pic['floor'+(k >> 4)], k%4*(CH+2*GAP)+GAP, (k >> 2)%4*(CH+2*GAP)+GAP, CH+.5, CH+.5, x, y, CH+.5, CH+.5)); if (glow <= 0) return
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = glow; const s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; each((k, x, y) => g.drawImage(pic.seams, k%8*(CH/2+2*GAP)+GAP, (k >> 3)*(CH/2+2*GAP)+GAP, CH/2, CH/2, x, y, CH, CH)); g.imageSmoothingEnabled = s; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
}
const stamp = (g, k, x, y, s = 1) => { const [u, v, w, h] = L.sheet[k]; g.drawImage(pic.props, u, v, w, h, x, y, w*s, h*s) }, foot = (g, k, a, b) => { const [x, y] = at(a, b), [, , w, h] = L.sheet[k]; stamp(g, k, x-w/2, y-h+14) }
let T = 0, view = [0, 0, 1, 1], pulse = .8
const inView = (x, y, r) => x > view[0]-r && x < view[2]+r && y > view[1]-r && y < view[3]+r

// ---- gas ----
const puff = el('canvas', {width: 96, height: 96}); { const c = puff.getContext('2d'), G = c.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [k, v] of [[0, .95], [.35, .6], [.7, .18], [1, 0]]) G.addColorStop(k, `rgba(${GAS},${v})`); c.fillStyle = G; c.fillRect(0, 0, 96, 96) }
const rnd = (i, n) => { const q = Math.sin(i*127.1+n*311.7)*43758.5453; return q-Math.floor(q) }, shape = r => [at(r[0], r[1]), at(r[2], r[1]), at(r[2], r[3]), at(r[0], r[3])], path = (g, p) => { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() }
function clouds(g, near, me) {                          // near: the ones between you and the camera
  for (const q of gas) { if (q.k < .02) continue; const [a0, b0, a1, b1] = q.rect, c = at((a0+a1)/2, (b0+b1)/2); if (!inView(...c, 330)) continue
    if (!near) { g.fillStyle = `rgba(${GAS},${.15*q.k})`; g.beginPath(); path(g, shape(q.rect)); g.fill() }
    for (let i = 0; i < PUFFS; i++) { const long = 4+rnd(i, q.n)*4, t = (calm.matches ? i*.37 : T/long)+rnd(i, 7), n = Math.floor(t), u = t-n, v = q.vents[(i+n)%q.vents.length], loose = i%3 === 0, a = Math.max(a0+.4, Math.min(a1-.4, loose ? a0+rnd(i, n)*(a1-a0) : v[0]+(rnd(i, n)-.5)*3*u)), b = Math.max(b0+.3, Math.min(b1-.3, loose ? b0+rnd(i, n+50)*(b1-b0) : v[1]+(rnd(i, n+90)-.5)*2.4*u))
      if ((a+b > me[0]+me[1]) !== near) continue; const r = 34+62*u+20*rnd(i, 3), [x, y] = at(a, b, 8+u*96); g.globalAlpha = THICK*q.k*Math.sin(Math.PI*u)*(1.1+.5*rnd(i, 5)); g.drawImage(puff, x-r, y-r*.8, r*2, r*1.6) } g.globalAlpha = 1 }
}
function seams(g) {                                     // the seams inside gas areas: blue when it is clear, yellow-green when it is not
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
  for (const q of gas) { const [a0, b0, a1, b1] = q.rect; if (!inView(...at((a0+a1)/2, (b0+b1)/2), 330)) continue; const f = q.k*(q.on ? 1 : .9), c = BLUE.map((v, i) => Math.round(v+(GAS[i]-v)*f)), far = q.across === 'a' ? [[a0, b0], [a1, b0]] : [[a0, b0], [a0, b1]], edge = q.across === 'a' ? [[a0, b1], [a1, b1]] : [[a1, b0], [a1, b1]], beat = calm.matches ? 1 : q.on ? .72+.28*Math.sin(T*4.2) : pulse
    g.beginPath(); for (const [l, z] of [[far, 3], [far, q.top], [edge, -3]]) { g.moveTo(...at(...l[0], z)); g.lineTo(...at(...l[1], z)) } for (const [w, v] of [[15, .10], [7, .22], [2.4, .85]]) { g.lineWidth = w; g.strokeStyle = `rgba(${c},${v*beat})`; g.stroke() } }
  g.globalCompositeOperation = 'source-over'
}
// ---- what lights whom ----
const EDGES = L.spaces.flatMap(({rect: [a0, b0, a1, b1]}) => [['a', a1, b0, b1], ['b', b1, a0, a1]]), blueWalls = WALLS.map(([p, c, lo, hi]) => [p, c, lo, hi])
function tints(x, y) {                                  // the colours that fall on somebody standing at x, y
  const [a, b] = tile(x, y), out = []; let l = 0, r = 0; const beat = pulse/.8
  for (const [p, c, lo, hi] of blueWalls) { const u = p === 'a' ? a-c : b-c, t = p === 'a' ? b : a; if (u < 0 || u > REACH*2 || t < lo-.4 || t > hi+.4) continue; const n = Math.exp(-((u/REACH)**2)); if (p === 'a') l = Math.max(l, n); else r = Math.max(r, n) }          // the skirting behind you
  for (const [p, c, lo, hi] of EDGES) { const u = p === 'a' ? c-a : c-b, t = p === 'a' ? b : a; if (u < 0 || u > REACH*2 || t < lo || t > hi || any(...(p === 'a' ? [c+.2, b] : [a, c+.2]))) continue; const n = Math.exp(-((u/REACH)**2))*.85; if (p === 'a') r = Math.max(r, n); else l = Math.max(l, n) }          // the edge of the floor in front
  let green = 0, from = 0; for (const q of gas) { if (q.k < .02) continue; const [a0, b0, a1, b1] = q.rect, da = Math.max(a0-a, 0, a-a1), db = Math.max(b0-b, 0, b-b1), n = q.k*Math.max(0, 1-Math.hypot(da, db)/SPILL)**1.6; if (n > green) { green = n; const X = at((a0+a1)/2, (b0+b1)/2)[0]; from = da || db ? Math.max(-1, Math.min(1, (X-x)/90)) : 0 } }
  if (l > .05) out.push({c: BLUE, n: l*RISE*beat*(1-green*.8), side: -1, low: true}); if (r > .05) out.push({c: BLUE, n: r*RISE*beat*(1-green*.8), side: 1, low: true})
  if (green > .02) out.push({c: GAS, n: green*.3*(calm.matches ? 1 : .9+.1*Math.sin(T*4.2)), side: from, soak: green*SICK*.8}); return out
}
function spill(g) {                                     // the gas lights the floor and walls round it. It drains away with the gas
  for (const q of gas) { if (q.k < .02) continue; const [a0, b0, a1, b1] = q.rect, [x, y] = at((a0+a1)/2, (b0+b1)/2), r = (Math.max(a1-a0, b1-b0)/2+SPILL)*HW*1.1; if (!inView(x, y, r)) continue
    g.save(); g.translate(x, y-24); g.scale(1, .62); for (const [mode, c, a] of [['multiply', '200,226,120', .62], ['screen', GAS, .13]]) { const G = g.createRadialGradient(0, 0, r*.12, 0, 0, r); G.addColorStop(0, `rgba(${c},${a*q.k})`); G.addColorStop(.5, `rgba(${c},${a*q.k*.42})`); G.addColorStop(1, `rgba(${c},0)`); g.globalCompositeOperation = mode; g.fillStyle = G; g.fillRect(-r, -r, r*2, r*2) } g.restore() }
}
const beams = (g, k) => { for (const [x, y, p] of L.lamps) if (inView(x, y, 240)) Glow.cone(g, x, y-92, x+(p === 'a' ? 74 : -74), y+44, 74, '214,234,255', BEAM*k) }
const blink = q => q.on, beacons = (g, only) => { for (const [k, x, y, a0, b0] of L.covers) { if (!k.startsWith('arch') || !inView(x+70, y+80, 160)) continue; const q = gas.find(q => k === 'arch_a' ? q.across === 'a' && (a0 === q.rect[0] || a0 === q.rect[2]) : q.across === 'b' && (b0 === q.rect[1] || b0 === q.rect[3])); if (!q || (only && only !== k+x)) continue; const on = blink(q), n = on ? 'lamp_on' : 'lamp_off', [, , w, h] = L.sheet[n], X = x+L.sheet[k][2]/2, Y = y+34; stamp(g, n, X-w/2, Y-h); if (on) { const r = 60; g.globalCompositeOperation = 'lighter'; g.globalAlpha = calm.matches ? .4 : .3+.2*Math.sin(T*6); g.drawImage(puff, X-r, Y-14-r, r*2, r*2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' } } }
let hurt = 0, hiss = null, clouded = false
function breath(v) {                                    // the hiss, louder the nearer you are
  if (!sound.isOn() || sig.aborted) { hiss?.g.gain.setTargetAtTime(0, sound.ctx().currentTime, .05); return } const c = sound.ctx(); if (!hiss) { if (v < .02) return; const n = c.createBuffer(1, c.sampleRate*2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = .6; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); hiss = {s, g} } hiss.g.gain.setTargetAtTime(v*.05, c.currentTime, .15)
}
const stop = () => { try { hiss?.s.stop() } catch {} hiss = null }; sig.addEventListener('abort', stop)
function tick(dt, x, y, playing) {                      // one step of the gas. Gives back how much Vitality it takes
  const [a, b] = tile(x, y); let near = 0, inside = null
  for (const q of gas) { q.k += Math.max(-dt/1.1, Math.min(dt/1.4, (q.on ? 1 : 0)-q.k)); const r = q.rect, da = Math.max(r[0]-a, 0, a-r[2]), db = Math.max(r[1]-b, 0, b-r[3]), far = Math.hypot(da, db); if (far < 7) q.known = true; near = Math.max(near, q.k*Math.max(0, 1-far/9)); if (!far && q.k > .45) inside = q }
  breath(near); clouded = !!inside; if (!inside || !playing) { hurt = 0; return 0 } hurt += dt; if (hurt < HURT_EVERY) return 0; hurt -= HURT_EVERY; return HURT
}
const pull = q => { q.on = false }          // and it stays off (KC)

// ---- a frame, in two halves: room.js draws you in between ----
const lifts = {up: 0, next: 0}; const doors = {twin: 0, store: 0}            // doors: how far each hidden door has appeared, 0 to 1
function back(g, t, box, x, y) {
  T = t; view = box; pulse = calm.matches ? .8 : .74+.16*Math.sin(t*1.7); const me = tile(x, y), sm = g.imageSmoothingEnabled; g.fillStyle = '#0e0e14'; g.fillRect(box[0]-2, box[1]-2, box[2]-box[0]+4, box[3]-box[1]+4); ground(g, ...box, pulse); spill(g)
  for (const q of L.lifts) if (lifts[q.id] > .02) { const im = pic['lift_'+q.wall], [X, Y] = at(...q.at); g.globalAlpha = lifts[q.id]; g.drawImage(im, X-im.width/2, Y-im.height+im.width*.26+1); g.globalAlpha = 1 }
  for (const k in doors) if (doors[k] > 0) { const white = doors[k], im = pic[k], [a, b] = L[k], [X, Y] = at(a, b); g.globalAlpha = white; g.drawImage(im, X-im.width/2, Y-im.height+im.width*.26+1); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.beginPath(); [[-1.05, 0], [-1.05, 104], [1.05, 104], [1.05, 0]].forEach(([i, z], k) => g[k ? 'lineTo' : 'moveTo'](...at(a+i, b, z))); for (const [w, v] of [[15, .10], [7, .22], [2.4, .85]]) { g.lineWidth = w; g.strokeStyle = `rgba(${BLUE},${v*pulse})`; g.stroke() } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }          // the hidden doors
  seams(g); beacons(g); g.imageSmoothingEnabled = true; clouds(g, false, me); g.imageSmoothingEnabled = sm
  beams(g, .7); for (const q of things()) if (!ahead(q, me)) q.draw(g)
}
function floors(g) { g.beginPath(); for (const s of L.spaces) path(g, shape(s.rect)) }
let extra = () => []
const things = () => [...extra(), ...gas.map(q => ({r: [q.lever[0]-.4, q.lever[1]-.4, q.lever[0]+.4, q.lever[1]+.4], draw: g => { if (!inView(...at(...q.lever), 120)) return; const [x, y] = at(...q.lever), c = q.on ? GAS : BLUE; if (q.bare) { g.save(); g.beginPath(); g.rect(x-26, y-64, 52, 78); g.rect(x-7, y-64, 15, 32); g.clip('evenodd'); foot(g, 'lever_up', ...q.lever); g.restore(); g.fillStyle = '#23242e'; g.fillRect(x-7, y-45, 14, 13); g.fillStyle = '#e8d9a0'; g.fillRect(x-1, y-40, 9, 13); g.fillStyle = '#8a7a4a'; g.fillRect(x+1, y-37, 5, 1); g.fillRect(x+1, y-34, 5, 1); g.fillRect(x+1, y-31, 3, 1) } else foot(g, q.on ? 'lever_up' : 'lever_down', ...q.lever); g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(x, y-30, 0, x, y-30, 46); G.addColorStop(0, `rgba(${c},.34)`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(x-46, y-76, 92, 92); g.globalCompositeOperation = 'source-over' }})), {r: [D[0]-.4, D[1]-.4, D[0]+.4, D[1]+.4], draw: g => { if (inView(...at(...D), 220)) foot(g, down ? 'director_dead' : 'director', ...D) }}, {r: [N[0]-.4, N[1]-.4, N[0]+.4, N[1]+.4], draw: g => { if (!inView(...at(...N), 220)) return; foot(g, napping ? 'assistant_asleep' : 'assistant', N[0], N[1]); if (napping && !calm.matches) { const [x, y] = at(...N); g.font = '20px VT323,monospace'; g.fillStyle = '#9ff5ff'; for (let i = 0; i < 3; i++) { const u = (T*.28+i/3)%1; g.globalAlpha = Math.sin(Math.PI*u)*.8; g.fillText('z', x-62+u*22+Math.sin(u*7+i)*4, y-86-u*46) } g.globalAlpha = 1 } }}]
const ahead = (q, me) => !(me[0] >= q.r[2] || me[1] >= q.r[3])          // is it between you and the camera?
function front(g, x, y, you) {                          // whatever stands between you and the camera is drawn again, over you. you(context) draws you once more, faintly, behind glass
  const me = tile(x, y), list = [], X0 = x-70, Y0 = y-150, X1 = x+70, Y1 = y+130, hit = (a, b, c, d) => a < X1 && c > X0 && b < Y1 && d > Y0, panes = [], redo = q => { g.save(); g.beginPath(); g.rect(X0, Y0, X1-X0, Y1-Y0); g.clip(); g.beginPath(); q(); g.clip('evenodd'); ground(g, X0, Y0, X1, Y1, pulse); g.restore() }
  for (const [p, c, lo, hi, door, tall = H] of WALLS) { const u = p === 'a' ? me[0] : me[1]; if (u >= c || u < c-5) continue; const q = (t, z) => p === 'a' ? at(c, t, z) : at(t, c, z), A = q(lo, 0), B = q(hi, 0); if (!hit(Math.min(A[0], B[0]), Math.min(A[1], B[1])-tall, Math.max(A[0], B[0]), Math.max(A[1], B[1]))) continue; list.push([c+(lo+hi)/2, () => redo(() => { path(g, [q(lo, 0), q(hi, 0), q(hi, tall), q(lo, tall)]); if (door) path(g, [q(door[0], -2), q(door[1], -2), q(door[1], 104), q(door[0], 104)]) })]) }
  for (const [k, X, Y, a0, b0, a1, b1] of L.covers) { const [, , w, h] = L.sheet[k]; if (hit(X, Y, X+w, Y+h) && ahead({r: [a0, b0, a1, b1]}, me)) list.push([k.startsWith('arch') ? (k === 'arch_a' ? a0+me[1] : b0+me[0])+.1 : (a0+b0+a1+b1)/2, () => { stamp(g, k, X, Y); if (k.startsWith('arch')) beacons(g, k+X) }]) }
  for (const q of STANDING) { const xs = q.poly.map(p => p[0]), ys = q.poly.map(p => p[1]); if (!hit(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))) continue
    if (q.desk ? !(x < DESK[0][0]+12 && y > DESK[0][1]) && y < edge(x) : ahead({r: q.foot}, me)) { list.push([q.desk ? me[0]+me[1]+.2 : q.foot[0]+q.foot[1]+3, () => redo(() => path(g, q.poly))]); if (q.glass) panes.push(...q.glass) } }
  for (const q of things()) if (ahead(q, me)) list.push([q.r[0]+q.r[1]+.8, () => q.draw(g)])
  list.sort((a, b) => a[0]-b[0]).forEach(q => q[1]()); if (panes.length) { g.save(); g.beginPath(); panes.forEach(p => path(g, p)); g.clip(); g.globalAlpha = GHOST; you(g); g.restore() }
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; clouds(g, true, me); g.imageSmoothingEnabled = sm; beams(g, .3)
}
const ARC = DESK.slice(0, 8); function edge(x) { if (x <= ARC[0][0]) return ARC[0][1]; for (let i = 1; i < ARC.length; i++) if (x <= ARC[i][0]) { const [a, b] = ARC[i-1], [c, d] = ARC[i]; return b+(d-b)*(x-a)/(c-a) } return ARC.at(-1)[1] }          // the front of the curved desk at this x

// ---- the survey ----
const Z = 11, xs = L.spaces.flatMap(s => [s.rect[0], s.rect[2]]), ys = L.spaces.flatMap(s => [s.rect[1], s.rect[3]]), A0 = Math.min(...xs)-2, B0 = Math.min(...ys)-2, NA = Math.max(...xs)+2-A0, NB = Math.max(...ys)+2-B0
const seenAs = s => s.id.replace(/_in$/, ''), shows = (w, s) => w.plan || w.seen.has(s.id) || w.seen.has(seenAs(s))
function survey(cv, w, me) {
  const g = cv.getContext('2d'); cv.width = NA*Z; cv.height = NB*Z; const X = a => (a-A0)*Z, Y = b => (b-B0)*Z, box = (r, p, c) => { g.fillStyle = c; g.fillRect(X(r[0])-p, Y(r[1])-p, (r[2]-r[0])*Z+2*p, (r[3]-r[1])*Z+2*p) }, on = L.spaces.filter(s => shows(w, s)); g.fillStyle = '#12131c'; g.fillRect(0, 0, cv.width, cv.height)
  on.forEach(s => box(s.rect, 7, '#1d6fae')); on.forEach(s => box(s.rect, 4, '#0c1420')); on.forEach(s => box(s.rect, 0, w.seen.has(s.id) || w.seen.has(seenAs(s)) ? s.id.endsWith('_in') || /Hall|Corridor/.test(s.name) ? '#c3c4d2' : '#eceaf2' : '#4a4c60'))
  for (const q of gas) if (q.known) { box(q.rect, 0, q.on ? '#b6ec2c' : '#8fd0ff'); g.fillStyle = '#12131c'; g.font = '700 26px Silkscreen,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.n, X((q.rect[0]+q.rect[2])/2), Y((q.rect[1]+q.rect[3])/2)) }
  g.fillStyle = '#c0392b'; for (const k of w.trail) { const [a, b] = k.split(',').map(Number); g.fillRect(X(a)-2, Y(b)-2, 5, 5) }
  for (const k in doors) if (doors[k] > 0) { const [a, b] = L[k]; box([a-1.6, b-3, a+1.6, b], 5, '#8fd0ff'); box([a-1.6, b-3, a+1.6, b], 0, '#ffffff') }
  const x = X(me[0]), y = Y(me[1]); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y-20); g.lineTo(x+17, y+15); g.lineTo(x-17, y+15); g.fill(); g.fillStyle = '#c0141a'; g.beginPath(); g.moveTo(x, y-13); g.lineTo(x+11, y+11); g.lineTo(x-11, y+11); g.fill(); return (a, b) => [X(a), Y(b)]
}
const found = (x, y, w) => { const a = x/Z+A0, b = y/Z+B0, s = L.spaces.find(s => s.name && inR(s.rect, a, b) && shows(w, s)); return s ? {name: s.name, seen: w.seen.has(s.id)} : null }
return {L, at, tile, free, floors, tints, EVERY: HURT_EVERY, set extra(f) { extra = f }, get down() { return down }, set down(v) { down = v }, get napping() { return napping }, set napping(v) { napping = v }, doors, space, name, byId, gas, load, back, front, tick, pull, survey, found, lifts, get clouded() { return clouded }}
}
