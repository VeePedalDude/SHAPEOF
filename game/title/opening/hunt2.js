// The other side of level 2's mirrors: the laboratory, built from KC's own art (the glass corridor of tanks is his level 2 fight background, the furniture his furniture sheet).
// hunt.js does the walking, light and search; this file only says what stands where. HuntLab.skins = its surfaces, HuntLab.build(kit) puts it up and gives back where the five searches are.
window.HuntLab = (() => {
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c }, WHITE = '#dedbe8', LINE = '#9d9ab0'
const lines = (g, list, c, w) => { g.strokeStyle = c; g.lineWidth = w; for (const [a, b, d, e] of list) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke() } }
// ---- the surfaces that have a pattern, painted here ----
const pictures = {
  wallL: () => paint(512, 512, g => { g.fillStyle = WHITE; g.fillRect(0, 0, 512, 512); for (const x of [0, 128, 256, 384]) { const q = g.createLinearGradient(x, 0, x+128, 0); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(90,86,120,.14)'); g.fillStyle = q; g.fillRect(x, 0, 128, 512) } lines(g, [0, 128, 256, 384, 512].map(x => [x, 0, x, 512]), LINE, 3); g.fillStyle = '#aeabbf'; g.fillRect(0, 468, 512, 44); g.fillStyle = '#f2f0f8'; g.fillRect(0, 466, 512, 4); g.fillStyle = '#c4c1d2'; g.fillRect(0, 0, 512, 22); lines(g, [[0, 23, 512, 23]], LINE, 2) }),
  tileL: () => paint(512, 768, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const v = 214+((i*7+j*13)%5)*3; g.fillStyle = `rgb(${v-2},${v-3},${v+7})`; g.fillRect(i*128, j*128, 128, 128) } g.fillStyle = '#8f8da0'; for (const [i, j] of [[1, 4], [3, 1]]) { g.globalAlpha = .35; g.fillRect(i*128, j*128, 128, 128); g.globalAlpha = 1 } lines(g, [0,1,2,3,4].map(i => [i*128, 0, i*128, 768]).concat([0,1,2,3,4,5,6].map(j => [0, j*128, 512, j*128])), '#a9a6ba', 2.5) }),
  ceilL: () => paint(256, 256, g => { g.fillStyle = '#d3d1de'; g.fillRect(0, 0, 256, 256); lines(g, [[0,0,256,0],[0,0,0,256],[128,0,128,256],[0,128,256,128]], '#a5a2b5', 3); g.fillStyle = '#8e8ba0'; for (const x of [12, 116, 140, 244]) for (const y of [12, 116, 140, 244]) g.fillRect(x-1.5, y-1.5, 3, 3) }),
  readL: HuntKit.monitor('readout', [120, 226, 255]),
  liftL: () => paint(256, 512, g => { const q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, '#8d90a2'); q.addColorStop(.3, '#c9cbd8'); q.addColorStop(.5, '#a4a6b7'); q.addColorStop(.75, '#cfd1dd'); q.addColorStop(1, '#8d90a2'); g.fillStyle = q; g.fillRect(0, 0, 256, 512); g.fillStyle = '#5d5b6e'; g.fillRect(126, 0, 4, 512); lines(g, [[0,0,256,0],[2,0,2,512],[254,0,254,512]], '#e8e6f0', 8) }),
}
// name: [picture or none, its colour, shine, how deep it looks]
const SKINS2 = {wallA: ['wallL', [1,1,1], .5, .8], wallB: ['wallL', [1,1,1], .5, .8], floor: ['tileL', [1,1,1.02], .6, .8], ceil: ['ceilL', [.92,.92,.95], .1, .8], doorR: ['liftL', [1,1,1], 1, .6],
  cream: [null, [.70,.69,.78], .5, 0], steel: ['pipe', [1.7,1.75,2.0], 1.8, .3], rust: [null, [.44,.45,.53], 1.2, 0], linen: ['sheet', [2.9,2.9,3.1], .05, .8], ticking: ['sheet', [2.5,2.5,2.75], .05, .6], suit: ['sheet', [3.0,3.0,3.2], .25, .9], wood: [null, [.62,.61,.70], .7, 0], rubber: ['leather', [.20,.20,.27], .6, .6], ink: [null, [.02,.02,.03], .4, 0],
  card: [null, [.52,.51,.60], .1, 0], file: [null, [.72,.64,.46], .06, 0], paper: [null, [.85,.84,.88], .05, 0], glass: [null, [.40,.56,.62], 2.2, 0], brass: [null, [.45,.45,.52], 1.5, 0], guest: [null, [.012,.035,.045], .2, 0], dweller: [null, [.012,.035,.045], .2, 0]}
const GLOWS = {neon: [.24,.72,1], screen: [.10,.50,.62], blue: [.16,.70,1.1]}          // things that shine by themselves
function build({A, B, HALL, DA, DB, H, at, face, cube, tube, soft, surf, block, shade, solid, shadow, wall, ground, castor, cabinet, cart, basin, chair, lamp, lamps, plate, seeded}) {
  const strip = (a, b) => tube('neon', a, b, .011, .011, 5, false)                       // the blue lines along every edge
  const spill = (a, b, up, k = .42) => surf('spill', (u, v) => a.map((q, i) => q+(b[i]-q)*u+up[i]*v*k), 1, 1, [1, 1], [0, 1, 0])          // and the light they throw on the floor or wall
  const edge = (ax, c, a, b, s) => { const P = (t, y, k) => ax === 'x' ? [t, y, c+k*s] : [c+k*s, y, t]; strip(P(a, .02, .012), P(b, .02, .012)); spill(P(a, .006, 0), P(b, .006, 0), ax === 'x' ? [0, 0, s] : [s, 0, 0]); spill(P(a, .01, .006), P(b, .01, .006), [0, 1, 0], .3) }
  for (const r of [HALL, A, B]) ground(...r)
  // ---- the corridor: glass, with tanks behind it ----
  const L = [-1.55, -6.9, 0, -.5], R = [2.6, -14.5, 4.15, -8.1]
  function vitrine([x0, z0, x1, z1], c, back, side) {                      // c: which x the glass stands on
    ground(x0, z0, x1, z1); wall('z', back, z0, z1, side); wall('x', z0, x0, x1, 1); wall('x', z1, x0, x1, -1); const n = 4, w = (z1-z0)/n
    cube('cream', c-.05, 0, z0, c+.05, .2, z1, {cast: false, seg: .8}); cube('cream', c-.05, 2.38, z0, c+.05, H, z1, {seg: .8}); for (let i = 0; i <= n; i++) cube('cream', c-.045, .2, z0+i*w-.03, c+.045, 2.38, z0+i*w+.03, {cast: false, seg: .8})
    for (let i = 0; i < n; i++) surf('pane', (u, v) => [c, .2+2.18*v, z0+(i+u)*w], 1, 1, [1, 1], [side < 0 ? 1 : -1, 0, 0]); solid.push([c-.08, z0, c+.08, z1]); lamps.push([(x0+x1)/2, H-.12, z0+w, 'z', 0, [.42,.56,.62]], [(x0+x1)/2, H-.12, z1-w, 'z', 0, [.42,.56,.62]]); for (const z of [z0+w, z1-w]) face('glow', [(x0+x1)/2-.08, H-.01, z-.6], [(x0+x1)/2+.08, H-.01, z-.6], [(x0+x1)/2-.08, H-.01, z+.6])
    return Array.from({length: n}, (_, i) => z0+(i+.5)*w)
  }
  function tank(x, z, who) {
    tube('cream', [x, 0, z], [x, .46, z], .43, .43, 22, false); tube('cream', [x, .46, z], [x, .54, z], .46, .40, 22); tube('cream', [x, 1.98, z], [x, 2.08, z], .40, .46, 22, false); tube('cream', [x, 2.08, z], [x, 2.34, z], .43, .43, 22); tube('steel', [x, 2.34, z], [x, H, z], .06, .06, 8, false); tube('water', [x, .54, z], [x, 1.98, z], .37, .37, 22, false); shade([x-.3, 0, z-.3], [x+.3, .5, z+.3])
    if (who) { const m = who, y = 1.55; soft(m, x-.085, y, z-.10, x+.085, y+.22, z+.09, .08, 0, 5); soft(m, x-.15, y-.50, z-.08, x+.15, y-.02, z+.08, .07, 0, 5); for (const s of [-1, 1]) { tube(m, [x+s*.15, y-.08, z], [x+s*.20, y-.42, z+.10], .042, .035, 7); tube(m, [x+s*.20, y-.42, z+.10], [x+s*.12, y-.70, z+.16], .034, .024, 7); tube(m, [x+s*.08, y-.48, z], [x+s*.10, y-.86, z-.06], .06, .042, 7) } }
  }
  vitrine(L, 0, L[0], 1).forEach((z, i) => tank(-.78, z, i === 1 ? 'dweller' : null)); vitrine(R, 2.6, R[2], -1).forEach((z, i) => tank(3.38, z, i === 0 ? 'guest' : null))
  wall('z', 0, -15, L[1], 1, [DB]); wall('z', 0, L[3], 0, 1); wall('z', 2.6, R[3], 0, -1, [DA]); wall('z', 2.6, -15, R[1], -1); wall('x', 0, 0, 2.6, -1); wall('x', -15, 0, 2.6, 1)
  wall('z', A[0], A[1], A[3], 1, [DA]); wall('z', A[2], A[1], A[3], -1); wall('x', A[1], A[0], A[2], 1); wall('x', A[3], A[0], A[2], -1)
  wall('z', B[2], B[1], B[3], -1, [DB]); wall('z', B[0], B[1], B[3], 1); wall('x', B[1], B[0], B[2], 1); wall('x', B[3], B[0], B[2], -1)
  for (const [x0, x1, [a, b]] of [[2.6, 2.76, DA], [-.16, 0, DB]]) {                    // doorways, traced in light
    for (const z of [a, b]) cube('cream', x0-.03, 0, z-.05, x1+.03, 2.18, z+.05, {seg: .8}); cube('cream', x0-.03, 2.08, a, x1+.03, 2.18, b, {seg: .8}); face('floor', [x0,.002,b], [x1,.002,b], [x0,.002,a], 1, .4, (u, v) => [x0/2.4+u*.07, a/3.6+v*.3], [0, 1, 0])
    for (const x of [x0-.042, x1+.042]) { strip([x, .02, a-.06], [x, 2.2, a-.06]); strip([x, .02, b+.06], [x, 2.2, b+.06]); strip([x, 2.2, a-.06], [x, 2.2, b+.06]) }
  }
  for (const [c, a, b, s] of [[0, -15, DB[0]-.06, 1], [0, DB[1]+.06, 0, 1], [2.6, -15, DA[0]-.06, -1], [2.6, DA[1]+.06, 0, -1], [A[0], A[1], DA[0]-.06, 1], [A[0], DA[1]+.06, A[3], 1], [A[2], A[1], A[3], -1], [B[2], B[1], DB[0]-.06, -1], [B[2], DB[1]+.06, B[3], -1], [B[0], B[1], B[3], 1]]) edge('z', c === 0 && a > -11 || c === 2.6 && b < -5 ? c+s*.05 : c, a, b, s)
  for (const [c, a, b, s] of [[A[1], A[0], A[2], 1], [A[3], A[0], A[2], -1], [B[1], B[0], B[2], 1], [B[3], B[0], B[2], -1], [-15, 0, 2.6, 1]]) edge('x', c, a, b, s)
  // the elevator at the far end, shut
  cube('cream', .55, 0, -15, .67, 2.36, -14.92); cube('cream', 1.93, 0, -15, 2.05, 2.36, -14.92); cube('cream', .55, 2.24, -15, 2.05, 2.36, -14.92); surf('doorR', (u, v) => [.67+1.26*u, 2.24*v, -14.985], 5, 8, [1, 1], [0, 0, 1]); strip([.53, .02, -14.91], [.53, 2.38, -14.91]); strip([2.07, .02, -14.91], [2.07, 2.38, -14.91]); strip([.53, 2.38, -14.91], [2.07, 2.38, -14.91])
  lamps.push([1.3, 2.5, -14.8, 'x', 2, [.3,.7,1]])
  for (const [z, k] of [[-1.9, 0], [-4.7, 0], [-7.5, 1], [-10.3, 0], [-13.1, 0]]) lamp(1.3, z, 'x', k); lamp(5.5, -4.9, 'x', 0); lamp(-3, -10.3, 'x', 0)
  // ---- furniture. Each around its own corner, facing +z ----
  const suits = () => {                                                    // 1.7 wide
    for (const x of [0, 1.7]) { tube('cream', [x, .04, .3], [x, 1.86, .3], .022); tube('cream', [x, .04, 0], [x, .04, .6], .024) } tube('steel', [-.05, 1.86, .3], [1.75, 1.86, .3], .018)
    for (const [i, x] of [.32, .86, 1.4].entries()) { const y = 1.52+.01*i, z = .3; tube('steel', [x, 1.86, z], [x, y+.16, z], .006, .006, 5); surf('suit', (u, v) => { const a = u*6.283, r = .13*Math.sin(.35+v*2.6); return [x+r*Math.cos(a), y-.12+v*.30, z+r*.85*Math.sin(a)] }, 14, 7, [1, 1]); soft('ink', x-.075, y-.06, z+.055, x+.075, y+.12, z+.125, .035, 0, 4)
      soft('suit', x-.20, y-.42, z-.13, x+.20, y-.06, z+.13, .125, .02, 10); soft('suit', x-.185, y-.76, z-.12, x+.185, y-.34, z+.12, .11, .02, 10); surf('card', (u, v) => [x+.178*Math.cos(u*6.283), y-.58+.035*v, z+.118*Math.sin(u*6.283)], 20, 1, [1, 1]); tube('steel', [x, y-.12, z+.134], [x, y-.56, z+.13], .005, .005, 4, false); for (const s of [-1, 1]) { tube('suit', [x+s*.15, y-.13, z], [x+s*.235, y-.42, z+.01], .082, .068, 11); tube('suit', [x+s*.235, y-.42, z+.01], [x+s*.262, y-.72, z+.06], .070, .050, 11); tube('rubber', [x+s*.262, y-.72, z+.06], [x+s*.264, y-.84, z+.08], .040, .030, 9); tube('suit', [x+s*.09, y-.66, z], [x+s*.105, y-1.32, z+.01], .108, .082, 12) } } block(-.05, 0, 1.75, .6)
  }
  const bed = () => {                                                      // .85 x 2.05, head at z = 0
    for (const x of [.05, .8]) for (const z of [.12, 1.9]) tube('cream', [x, 0, z], [x, .56, z], .03); for (const x of [.05, .8]) { tube('cream', [x, .2, .12], [x, .2, 1.9], .016); cube('cream', x-.03, .5, 0, x+.03, .58, 2.05, {cast: false}) } for (const z of [.12, 1.9]) tube('cream', [.05, .2, z], [.8, .2, z], .016)
    soft('linen', 0, .57, 0, .85, .74, 2.05, .06, .012); soft('linen', .14, .73, .06, .71, .86, .44, .06, .03); for (const z of [.8, 1.45]) { cube('rubber', -.012, .56, z-.035, .862, .752, z+.035, {cast: false}); cube('steel', .37, .75, z-.05, .48, .762, z+.05, {cast: false}); cube('rubber', .395, .76, z-.022, .455, .766, z+.022, {cast: false}) } block(-.05, -.05, .9, 2.1)
  }
  const bench = () => {                                                    // 1.9 x .62, with the microscope on it
    cube('cream', 0, .06, .03, 1.9, .86, .6); cube('ink', .04, 0, .08, 1.86, .06, .56, {cast: false}); cube('wood', -.03, .86, 0, 1.93, .905, .64); for (const x of [.48, .95, 1.42]) cube('ink', x-.003, .1, .6005, x+.003, .84, .6015, {cast: false}); for (const x of [.40, .87, 1.03, 1.5]) tube('steel', [x, .66, .625], [x, .78, .625], .007, .007, 6)
    const x = .95, z = .32, y = .905; cube('cream', x-.11, y, z-.13, x+.11, y+.035, z+.15); cube('cream', x-.03, y+.03, z-.12, x+.03, y+.30, z-.05); cube('ink', x-.075, y+.12, z-.06, x+.075, y+.135, z+.09); tube('blue', [x, y+.036, z+.02], [x, y+.05, z+.02], .022, .022, 10); tube('steel', [x, y+.15, z+.02], [x, y+.24, z+.02], .014, .022, 10); tube('cream', [x, y+.23, z-.08], [x, y+.31, z+.03], .035, .04, 10); for (const s of [-1, 1]) tube('ink', [x+s*.022, y+.30, z+.02], [x+s*.035, y+.40, z+.12], .016, .019, 9)
    for (let k = 0; k < 7; k++) tube('glass', [.18+k*.055, y, .2+.1*(k%2)], [.18+k*.055, y+.10+.03*seeded(k), .2+.1*(k%2)], .018, .018, 8); cube('paper', 1.35, y, .2, 1.56, y+.006, .48, {cast: false}); cube('card', 1.62, y, .12, 1.82, y+.16, .42); block(-.03, 0, 1.93, .66)
  }
  const fridge = () => {                                                   // .8 x .66
    cube('cream', 0, 0, 0, .8, 1.95, .05); cube('cream', 0, 0, .05, .06, 1.95, .64); cube('cream', .74, 0, .05, .8, 1.95, .64); cube('cream', .06, 0, .05, .74, .34, .64); cube('cream', .06, 1.8, .05, .74, 1.95, .64); face('glow', [.12, 1.79, .5], [.68, 1.79, .5], [.12, 1.79, .58]); for (let k = 0; k < 5; k++) cube('ink', .2, .09+k*.035, .641, .6, .102+k*.035, .643, {cast: false})
    for (let j = 0; j < 4; j++) { const y = .36+j*.36; if (j) cube('steel', .06, y-.012, .08, .74, y, .56, {cast: false}); for (let i = 0; i < 6; i++) for (const z of [.2, .4]) { const x = .13+i*.108, hot = j === 2 && i === 3 && z === .4; tube(hot ? 'blue' : 'glass', [x, y, z], [x, y+.15, z], .034, .034, 9); tube('cream', [x, y+.15, z], [x, y+.18, z], .026, .026, 8) } }
    surf('pane', (u, v) => [.06+.68*u, .34+1.46*v, .645], 1, 1, [1, 1], [0, 0, 1]); for (const x of [.08, .72]) cube('cream', x-.03, .34, .64, x+.03, 1.8, .67, {cast: false}); tube('steel', [.1, .8, .70], [.1, 1.35, .70], .014); lamps.push([.4, 1.6, .35, 'y', 3, [.5,1.0,1.25]].map((v, i, a) => v)); block(0, 0, .8, .68)
  }
  const computer = () => {                                                 // 1.6 x .75, you sit at +z
    cube('wood', 0, .7, 0, 1.6, .75, .75); cube('cream', 1.1, 0, .05, 1.56, .7, .7); cube('cream', .03, 0, .05, .08, .7, .7); for (let k = 0; k < 3; k++) { cube('cream', 1.12, .08+k*.205, .7, 1.54, .27+k*.205, .715, {cast: false}); tube('steel', [1.26, .18+k*.205, .73], [1.40, .18+k*.205, .73], .008) }
    cube('cream', .4, .75, .1, .92, .86, .56); cube('cream', .43, .88, .1, .89, 1.27, .5); cube('ink', .465, .925, .5005, .855, 1.235, .503, {cast: false}); surf('read', (u, v) => [.48+.36*u, .94+.28*v, .506], 1, 1, [1, 1], [0, 0, 1]); cube('cream', .4, .75, .58, .9, .775, .73); for (let r = 0; r < 4; r++) cube('card', .42, .775, .595+r*.032, .88, .782, .618+r*.032, {cast: false}); block(0, 0, 1.6, .77)
  }
  const box = () => {                                                      // the glove box, 1.4 x .7
    cube('cream', 0, 0, 0, 1.4, .8, .7); cube('cream', 0, .8, 0, 1.4, 1.62, .06); for (const x of [0, 1.36]) cube('cream', x, .8, .06, x+.04, 1.5, .5); cube('cream', 0, 1.5, .06, 1.4, 1.62, .46); cube('cream', 0, .8, .62, 1.4, .9, .7); face('glow', [.3, 1.495, .2], [1.1, 1.495, .2], [.3, 1.495, .3]); surf('pane', (u, v) => [.04+1.32*u, .9+.6*v, .68-.22*v], 1, 1, [1, 1], [0, .3, .95])
    for (const x of [.42, .98]) { tube('steel', [x, 1.12, .62], [x, 1.13, .58], .12, .12, 16, false); tube('rubber', [x, 1.12, .6], [x+.03, 1.02, .3], .075, .05, 9); soft('rubber', x-.02, .95, .16, x+.09, 1.03, .32, .03, 0, 4) } block(0, 0, 1.4, .72)
  }
  at(A[0]+1.4, A[1]+.05, 0, suits); at(A[2]-.08, -5.3, 3, bed); at(A[2]-.08, -3.35, 3, bed); at(A[0]+2.6, A[3]-.03, 2, fridge); at(A[2]-1.5, A[1]+.06, 0, basin); at(A[2]-2.0, A[3]-.35, 2, cart)
  const F = lamps.find(q => q[4] === 3); [F[0], F[2]] = [A[0]+2.6-.4, A[3]-.03-.35]          // the light inside the fridge
  at(B[0]+1.6, B[1]+.04, 0, bench); at(B[2]-1.95, B[1]+.05, 0, () => cabinet(2)); at(B[2]-1.45, B[1]+.05, 0, () => cabinet()); at(B[2]-.95, B[1]+.05, 0, () => cabinet()); at(B[0]+.04, -9.4, 1, computer); at(B[0]+1.5, -10.35, 3, chair); at(B[0]+4.4, B[3]-.04, 2, box); at(B[0]+2.5, B[3]-.45, 2, cart); at(1.98, -7.85, 0, cart)
  for (const [x, z, a, k] of [[-2.2,-9.4,.4,3],[-1.5,-11.3,1.1,4],[1.0,-10.9,.7,7]]) surf('paper', (u, v) => [x+(u-.5)*.21*Math.cos(a)-(v-.5)*.3*Math.sin(a), .006+.004*seeded(k)+.012*(u-.5)**2, z+(u-.5)*.21*Math.sin(a)+(v-.5)*.3*Math.cos(a)], 3, 3, [1, 1], [0, 1, 0])
  plate('OBSERVATION', .014, 2.24, -10.35, 'z', 1); plate('GOWNING', 2.586, 2.24, -4.8, 'z', -1)
  return {suits: [A[0]+2.25, A[1]+.45], bed: [A[2]-1.2, -4.0], fridge: [A[0]+2.2, A[3]-.5], scope: [B[0]+2.55, B[1]+.45], cabinet: [B[2]-1.7, B[1]+.95]}
}
return {pictures, skins: SKINS2, glows: GLOWS, build, gas: [.80, 1, .10], plain: {steel: .92, linen: .90, ticking: .90, suit: .90}, flat: {read: 'readL'}}
})()
