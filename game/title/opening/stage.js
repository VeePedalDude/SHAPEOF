// The fight as you see it: KC's pictures, moving. battle.js decides what happens; this only shows it.
// A picture moves by its parts: each part is a soft spot on the art that sways, turns or lunges, in small blocks so the pixels stay crisp. Nothing is redrawn.
window.Stage = ({art, calm, el, beat}) => {
// ---- values to tweak ----
const SWAY = 1, SHAKE = 1, FLASH = .55        // idle movement, screen shake, brightness of a hit
const STEP = 1/20                             // the pictures move in steps, like drawn frames
const BPM = 172                               // the fight music: the room leans on its beat
// Parts of each picture. at = where, r = how big, sway = how far it drifts, hz = how fast, turn = degrees it rocks round piv, hit = where it goes when the enemy strikes. All as shares of the picture
const p = (at, r, sway, hz, hit = [0, 0], turn = 0, piv = at) => ({at, r, sway, hz, hit, turn, piv})
const FOES = {
  absolution: {hit: 'claws', special: 'wash', bits: ['#8a4a26', '#c9c2b4', '#17120f'], drip: [[.51, .80], [.13, .22], [.85, .30]], parts: [p([.36, .64], [.20, .13], [.030, .012], .55, [.10, .16]), p([.66, .64], [.20, .13], [-.030, .012], .55, [-.08, .18]), p([.5, .25], [.46, .16], [0, .006], .22, [0, .03]), p([.5, .29], [.34, .035], [.014, .004], 1.3)]},
  discharged: {hit: 'claws', special: 'door', bits: ['#8d8b86', '#b8a592', '#b3392d'], parts: [p([.32, .17], [.42, .24], [.004, .014], .28, [.02, .06]), p([.47, .85], [.24, .15], [.012, .014], .4, [.06, .15]), p([.33, .62], [.20, .22], [.006, .008], .4, [.05, .07]), p([.62, .72], [.09, .12], [.016, .02], .7, [.02, .12]), p([.50, .38], [.17, .20], [.008, .010], .5, [.03, .05]), p([.84, .45], [.17, .12], [-.012, .008], .33, [-.04, .10])]},
  examiner: {hit: 'threads', special: 'cubes', bits: ['#c7b299', '#6e6a62', '#a8372a'], parts: [p([.50, .42], [.20, .26], [.012, .006], .31, [0, .03]), p([.45, .17], [.13, .11], [.016, .006], .31, [0, .05], 7, [.47, .28]), p([.77, .20], [.13, .17], [.012, .010], .8, [-.04, .10], 6, [.74, .38]), p([.38, .36], [.14, .13], [.008, .014], .62, [.04, .10]), p([.68, .70], [.17, .11], [.022, .012], .5, [-.05, .12]), p([.52, .84], [.28, .05], [.003, .004], 1.7, [0, .06])]},
  kin: {hit: 'claws', special: 'reach', bits: ['#7a5230', '#cfc4b0', '#231a12'], parts: [p([.78, .33], [.18, .13], [.022, .010], .45, [-.12, .14]), p([.80, .46], [.20, .11], [.018, .014], .58, [-.14, .18]), p([.33, .36], [.32, .20], [.006, .012], .26, [.05, .07]), p([.62, .74], [.20, .18], [.012, .010], 1.5, [0, .05]), p([.92, .19], [.09, .09], [.010, 0], .13)]},
  piece: {hit: 'cubes', special: 'cubes', bits: ['#cfc3ae', '#8c2f25', '#5b5148'], parts: [p([.45, .06], [.16, .11], [.018, .004], .37, [0, .04], 9, [.46, .15]), p([.34, .31], [.17, .13], [.010, .016], .5, [.04, .06]), p([.56, .43], [.13, .11], [-.012, .012], .61, [.02, .10]), ...[[.17, .46], [.70, .58], [.21, .74], [.09, .93], [.52, .98], [.83, .89], [.60, .57]].map(([x, y], i) => p([x, y], [.10, .075], [.010*(i%2 ? 1 : -1), .026], .3+i*.07, [(x-.45)*.5, .16]))]},
  remainder: {hit: 'bars', special: 'bars', bits: ['#9a4a22', '#c3b7a2', '#4e4a44'], parts: [p([.30, .47], [.26, .10], [.016, .012], .45, [.04, .06]), p([.30, .62], [.26, .10], [-.016, .010], .45, [.03, .06]), p([.27, .24], [.12, .09], [.016, .008], .9, [.05, .05], 10, [.36, .27]), p([.60, .13], [.13, .10], [.014, .014], .7, [.06, .12]), p([.37, .84], [.13, .15], [.018, .016], .55, [.08, .12]), p([.72, .72], [.20, .22], [.010, .008], .35, [.04, .08])]},
  suitable: {hit: 'claws', special: 'measure', bits: ['#c9bda8', '#8f8778', '#b79f86'], parts: [p([.68, .09], [.13, .10], [.016, .008], .5, [.02, .09], 12, [.60, .16]), p([.87, .19], [.18, .11], [.016, .016], .66, [-.10, .18]), p([.42, .24], [.26, .18], [.008, .012], .33, [.03, .06]), p([.50, .47], [.18, .13], [.014, .008], .42, [0, .05]), p([.30, .72], [.20, .20], [.010, .006], .29, [0, .02])]},
  unanimous: {hit: 'scream', special: 'scream', bits: ['#d2c7b2', '#7d7d78', '#8a1f1a'], parts: [p([.31, .19], [.17, .13], [.022, .012], .34, [-.03, .10], 5), p([.53, .15], [.15, .12], [.014, .018], .45, [0, .14], 4), p([.81, .21], [.16, .13], [-.022, .014], .39, [.03, .10], 5), p([.31, .20], [.055, .045], [0, .016], 1.1, [0, .05]), p([.545, .165], [.05, .055], [0, .020], 1.3, [0, .07]), p([.835, .225], [.05, .04], [0, .014], .9, [0, .05]), p([.09, .21], [.09, .12], [.010, .020], .5, [.05, .05]), p([.50, .38], [.16, .11], [.010, .010], .7, [0, .04])]},
  boss: {hit: 'line', special: 'recount', bits: ['#e8d6ae', '#a3271f', '#c79a4b'], parts: [p([.49, .20], [.055, .13], [.0035, .008], .27, [0, .05], 4, [.49, .32]), p([.49, .60], [.075, .34], [.003, .006], .27, [0, .03]), p([.385, .42], [.075, .26], [.010, .030], .43, [-.03, .10]), p([.605, .50], [.075, .30], [-.010, .030], .37, [.03, .10]), p([.425, .20], [.07, .15], [.008, .024], .55, [-.03, -.05]), p([.570, .16], [.08, .13], [-.008, .022], .49, [.03, -.05]), p([.545, .70], [.03, .14], [.003, .012], .6, [0, .04])]},
}
FOES.director = {hit: 'hand', special: 'exam', split: true, bits: ['#e6e4f0', '#54b0ff', '#b9b6c8'], parts: [p([.5, .09], [.24, .085], [.004, .003], .21, [0, .012], 2, [.5, .13]), p([.12, .52], [.12, .22], [.010, .006], .27, [.03, -.05]), p([.88, .52], [.12, .22], [-.010, .006], .27, [-.03, -.05]), p([.5, .30], [.36, .14], [0, .005], .27, [0, .02])]}
const APART = .085                            // how far the Lab Director's halves have drifted by the end, as a share of his width
const HANDS = {
  hand_mara: [p([.10, .34], [.20, .26], [.050, .040], .42, [-.10, -.06]), p([.24, .08], [.26, .18], [.030, .040], .42, [-.10, -.08]), p([.48, .28], [.26, .24], [.016, .020], .42, [-.05, -.04]), p([.62, .60], [.26, .24], [.006, .010], .42)],
  hand_daniel_r: [p([.06, .72], [.10, .34], [.040, .004], .5, [-.10, -.10], 11, [.075, .22]), p([.22, .08], [.24, .16], [.006, .016], .33, [-.04, -.08])],
  hand_daniel_l: [p([.62, .08], [.32, .18], [.006, .016], .37, [.03, -.10]), p([.94, .52], [.12, .14], [.010, .012], .37, [.02, -.05])],
  hand_morgan: [p([.12, .10], [.18, .20], [.012, .026], .4, [-.08, -.10]), p([.06, .52], [.14, .16], [.010, .018], .31, [-.04, -.02]), p([.36, .14], [.18, .16], [.006, .014], .46, [-.03, -.06])],
}
// -------------------------
const canvas = (w = 1, h = 1) => el('canvas', {width: w, height: h}), rnd = (i, n = 0) => { const q = Math.sin(i*127.1+n*311.7)*43758.5453; return q-Math.floor(q) }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k*k*(3-2*k), out = k => 1-(1-k)**3
const B = 3                                   // the block size a picture moves in, in its own pixels

class Puppet {                                // one picture and its moving parts
  constructor(im, parts) {
    const w = this.w = im.naturalWidth, h = this.h = im.naturalHeight, c = canvas(w, h), q = c.getContext('2d', {willReadFrequently: true}); q.drawImage(im, 0, 0); this.src = new Uint32Array(q.getImageData(0, 0, w, h).data.buffer); this.c = c; this.g = q; this.data = q.createImageData(w, h); this.dst = new Uint32Array(this.data.data.buffer)
    this.nx = Math.ceil(w/B); this.ny = Math.ceil(h/B); this.dx = new Float32Array(this.nx*this.ny); this.dy = new Float32Array(this.nx*this.ny); this.parts = parts.map((o, i) => { const list = []; for (let y = 0; y < this.ny; y++) for (let x = 0; x < this.nx; x++) { const u = ((x+.5)*B/w-o.at[0])/o.r[0], v = ((y+.5)*B/h-o.at[1])/o.r[1], d = u*u+v*v; if (d < 1) list.push(y*this.nx+x, (1-d)*(1-d)) } const h2 = o.hit.map((q, k) => clamp(q, -.62*o.r[k], .62*o.r[k])); return {...o, i, list, hit: h2} })          // a part never goes further than it can stretch
  }
  pose(t, idle, hit, jitter = 0) {            // idle = how much it drifts, hit = -1 drawn back, 0 at rest, 1 struck out
    const {w, h, nx, ny, dx, dy, src, dst} = this; dx.fill(0); dy.fill(0)
    for (const o of this.parts) {
      const a = t*o.hz*6.283+o.i*1.9, ox = (Math.sin(a)*o.sway[0]*idle*SWAY+o.hit[0]*hit)*w+(jitter ? (rnd(o.i, Math.floor(t*30))-.5)*jitter*w : 0), oy = (Math.cos(a*.83)*o.sway[1]*idle*SWAY+o.hit[1]*hit)*h, r = o.turn*Math.PI/180*(Math.sin(a*.71+1)*idle+hit*1.6), cs = Math.cos(r)-1, sn = Math.sin(r), px = o.piv[0]*w, py = o.piv[1]*h, L = o.list
      for (let k = 0; k < L.length; k += 2) { const j = L[k], m = L[k+1]; let x = ox, y = oy; if (r) { const u = (j%nx+.5)*B-px, v = (Math.floor(j/nx)+.5)*B-py; x += cs*u-sn*v; y += sn*u+cs*v } dx[j] += x*m; dy[j] += y*m }
    }
    for (let by = 0, j = 0; by < ny; by++) for (let bx = 0; bx < nx; bx++, j++) { const x0 = bx*B, y0 = by*B, sx = x0-Math.round(dx[j]), sy = y0-Math.round(dy[j]), mx = Math.min(B, w-x0), my = Math.min(B, h-y0); for (let v = 0; v < my; v++) for (let u = 0; u < mx; u++) { const X = sx+u, Y = sy+v; dst[(y0+v)*w+x0+u] = X < 0 || Y < 0 || X >= w || Y >= h ? 0 : src[Y*w+X] } }
    this.g.putImageData(this.data, 0, 0)
  }
  crumble(q, drain) {                         // comes apart, block by block
    const {w, h, dst} = this, S = 6, from = this.last ||= dst.slice(); dst.fill(0)
    for (let y = 0, n = 0; y < h; y += S) for (let x = 0; x < w; x += S, n++) { const wait = (drain ? 1-y/h : y/h)*.55+rnd(n)*.35, k = (q-wait)/.42; if (k >= 1) continue; let ox = 0, oy = 0; if (k > 0) { ox = Math.round((rnd(n, 2)-.5)*(drain ? 10 : 90)*k*k); oy = Math.round((drain ? 260 : -70+rnd(n, 3)*200)*k*k) } if (k > .45 && rnd(n, 4) < (k-.45)*1.7) continue
      for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const X = x+u+ox, Y = y+v+oy; if (X >= 0 && Y >= 0 && X < w && Y < h && x+u < w && y+v < h) { const c = from[(y+v)*w+x+u]; if (c) dst[Y*w+X] = c } } }
    this.g.putImageData(this.data, 0, 0)
  }
}

// ---- one fight ----
return ({who, id, boss, my, foe: him, full, room}) => {
  const cv = canvas(), g = cv.getContext('2d'), F = FOES[id], low = who.toLowerCase(), bg = art['bt_'+(boss ? 'boss' : room || 'room')], foe = new Puppet(art['bt_'+id], F.parts), stage = Math.min(2, Math.floor(my.fit/25)), names = who === 'Daniel' ? ['hand_daniel_l', 'hand_daniel_r'] : who === 'Mara' ? ['hand_mara'] : ['hand_morgan'+stage], hands = names.map(n => new Puppet(art['bt_'+n], HANDS[n.replace(/\d$/, '')]))
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', boss ? 'The Charge Nurse' : F.split ? 'The Lab Director' : id)
  let t = 0, last = 0, gone = false, posed = -1, freeze = 0, held = 0, guard = 0, dead = null, fell = null, left = null, shake = 0, W = 1, H = 1; const acts = [], bits = [], born = calm.matches ? -9 : 0
  const still = calm.matches, play = (dur, f, now) => { const a = {t0: t, dur, f}; acts.push(a); return a }, sum = k => { let v = 0; for (const a of acts) if (a.f[k]) v += a.f[k](clamp((t-a.t0)/a.dur)); return v }
  const burst = (x, y, n, power, cols = F.bits) => { if (still) return; for (let i = 0; i < n; i++) { const a = Math.random()*6.283, v = power*(.3+Math.random()); bits.push({x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v-power*.5, s: 1+Math.random()*3, c: cols[i%cols.length], t, life: .5+Math.random()*.7}) } }
  const bump = k => { shake = Math.max(shake, still ? 0 : k*SHAKE) }
  const lines = []; const fx = (kind, dur, o = {}) => lines.push({kind, dur, t0: t, ...o})

  function size() { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; if (cv.width !== Math.round(w*d) || cv.height !== Math.round(h*d)) { cv.width = Math.round(w*d); cv.height = Math.round(h*d) } W = cv.width; H = cv.height; return true }
  function place() {                          // where the enemy stands, in canvas pixels
    if (boss) { const k = Math.max(W/foe.w, H/foe.h), w = foe.w*k, h = foe.h*k; return [(W-w)*.5, (H-h)*.22, w, h] }
    if (F.split) { const h = H*1.42, w = h*foe.w/foe.h; return [(W-w)/2, H*.10, w, h] }
    const k = Math.min(H*.74/foe.h, W*.92/foe.w), w = foe.w*k, h = foe.h*k; return [(W-w)/2, H*.83-h, w, h]
  }
  function draw() {
    if (!size()) return; const lunge = sum('lunge'), recoil = sum('recoil'), pull = sum('zoom'), press = sum('press'), away = left ? clamp((t-left)/.9) : 0, B0 = beat?.(), thump = still ? 0 : Math.max(0, 1-((B0 ?? t)*BPM/60%1)*3.2)*(B0 == null ? .3 : 1), hurt = my.current_vitality/my.maximum_vitality
    if (t-posed >= STEP || posed < 0) { posed = t; const calmly = still ? 0 : 1; if (dead !== null && !boss && !F.split) foe.crumble(clamp((t-dead)/1.15), id === 'absolution'); else foe.pose(t, calmly*(held > t ? .06 : 1+Math.abs(lunge)*.6), still ? 0 : lunge, recoil > .05 ? .05*recoil : dead !== null ? .03 : 0); hands.forEach((q, i) => q.pose(t+i*.7, calmly, still ? 0 : press)) }
    const intro = clamp((t-born)/.9), jx = shake ? (Math.random()-.5)*shake*W*.05 : 0, jy = shake ? (Math.random()-.5)*shake*H*.05 : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
    const drift = still ? [0, 0] : [Math.sin(t*.43)*.010+Math.sin(t*1.1)*.003, Math.cos(t*.37)*.008], zoom = 1.05+pull*.12+thump*.006+(1-out(intro))*.18+away*.25
    // the room: it hangs further back, so it moves less
    g.save(); g.translate(W/2+(drift[0]*W+jx)*.5, H/2+(drift[1]*H+jy)*.5); g.scale(zoom, zoom); g.translate(-W/2, -H/2)
    if (!boss) { const k = Math.max(W/bg.naturalWidth, H/bg.naturalHeight), w = bg.naturalWidth*k, h = bg.naturalHeight*k, x = (W-w)*(room ? .5 : .44), y = H-h; g.drawImage(bg, x, y, w, h); if (room) seams(x, y, w, h, thump)
      if (!still && !room) { const u = (t*.11+rnd(3))%1; if (u < .22) { const q = u/.22; g.fillStyle = 'rgba(4,2,2,.92)'; g.save(); g.beginPath(); g.rect(x+w*.607, y+h*.178, w*.020, h*.118); g.clip(); g.beginPath(); g.ellipse(x+w*(.600+.034*q), y+h*.225, w*.007, h*.026, 0, 0, 7); g.fill(); g.fillRect(x+w*(.592+.034*q), y+h*.247, w*.017, h*.07); g.restore() } }                    // somebody goes past the door
      const f = still ? 1 : Math.sin(t*1.7)*Math.sin(t*4.1+1) > .9 ? .45 : .94+.06*Math.sin(t*9), G = g.createRadialGradient(x+w*.5, y+h*.05, 0, x+w*.5, y+h*.05, h*1.05); G.addColorStop(0, `rgba(255,232,196,${.30*f+thump*.05})`); G.addColorStop(.35, `rgba(150,120,96,${.10*f})`); G.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(0,0,0,${.34*(1-f)+.10})`; g.fillRect(0, 0, W, H) }
    g.restore()
    if (!still) mist(-1)
    // the enemy
    const [fx0, fy0, fw, fh] = place(), z = 1+lunge*(boss ? .10 : .30)-recoil*.05+thump*.010+(boss ? zoom-1 : pull*.10), cx = fx0+fw/2, foot = boss ? H*.5 : fy0+fh, slide = drift[0]*W*1.4+jx+recoil*W*.035*Math.sin(t*70)+(1-out(intro))*0, rise = drift[1]*H+jy+lunge*H*.05+(boss ? 0 : (still ? 0 : Math.sin(t*1.3)*H*.006))
    const worn = 1-(him ? him.hp/full : 1), want = dead !== null ? APART+.75*ease(clamp((t-dead)/1.3)) : held > t ? 0 : APART*worn**1.2+.03*recoil; gap += (want-gap)*(dead !== null ? .5 : .12)
    const halves = (dx, dy, s, a) => {        // two halves of one man, and the light between them
      g.globalAlpha = a; g.save(); g.translate(cx+slide+dx, foot+rise+dy); g.scale(z*s, z*s); const o = gap*fw/2, tip = still ? 0 : gap*.16+Math.sin(t*.9)*gap*.06, m = foe.w/2, c = mixed(worn); if (gap > .004) { g.globalCompositeOperation = 'lighter'; for (const [k, v] of [[5, .10], [2.4, .22], [.9, .8]]) { const G = g.createLinearGradient(-o*k, 0, o*k, 0); G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(.5, `rgba(${c},${v*a*(.8+.2*Math.sin(t*5))})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(-o*k, -fh, o*k*2, fh) } g.globalCompositeOperation = 'source-over' }
      for (const q of [-1, 1]) { g.save(); g.translate(q*o, 0); g.rotate(q*tip); g.drawImage(foe.c, q < 0 ? 0 : m, 0, m, foe.h, q < 0 ? -fw/2 : 0, -fh, fw/2+(q < 0 ? .5 : 0), fh); g.restore() } g.restore() }
    const paint = (dx, dy, s, a) => { if (F.split) return halves(dx, dy, s, a); g.globalAlpha = a; g.save(); g.translate(cx+slide+dx, foot+rise+dy); g.scale(z*s, z*s*(1-recoil*.03)); g.drawImage(foe.c, -fw/2, boss ? -H*.5+fy0 : -fh, fw, fh); g.restore() }
    if (!boss && !F.split && dead === null) { g.globalAlpha = .55*intro; g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx+slide, foot+H*.012, fw*.40*z, H*.030*z, 0, 0, 7); g.fill() }
    if (lunge > .12 && !still && !boss && !F.split) { paint(0, -H*.05*lunge, .94, .20); paint(0, -H*.025*lunge, .97, .32) }          // it leaves itself behind
    paint(0, 0, 1, boss ? 1 : dead !== null ? clamp(1.5-(t-dead)/1.0) : 1)
    if (intro < 1 && !boss) { g.globalAlpha = 1-intro; g.fillStyle = '#000'; g.fillRect(0, 0, W, H) }
    g.globalAlpha = 1; if (boss && !still) monitors(fx0, fy0, fw, fh, z, cx+slide, foot+rise); const white = sum('white'); if (white > .02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,236,214,${white*FLASH})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over' }
    if (held > t) { g.globalAlpha = .35*clamp((held-t)/.4); g.fillStyle = F.split ? '#54b0ff' : '#c79a4b'; for (let i = 0; i < 5; i++) g.fillRect(0, H*(.12+i*.17), W, H*.012); g.globalAlpha = 1 }
    if (F.drip && dead === null && !still) for (const [x, y] of F.drip) { const u = (t*.8+x*3)%1, v = u*u; g.fillStyle = '#15100d'; g.fillRect(cx+slide+(x-.5)*fw*z, foot+rise+(y-1)*fh*z+v*fh*.3, W*.006, H*(.012+.02*v)) }
    for (const q of lines) if (q.back) effect(q, cx, foot-fh*.5, fw, fh)
    if (!still) mist(1)
    for (const q of lines) if (!q.back) effect(q, cx, foot-fh*.5, fw, fh)
    for (let i = lines.length; i--;) if (t-lines[i].t0 > lines[i].dur) lines.splice(i, 1)
    // what flies off
    for (let i = bits.length; i--;) { const b = bits[i], u = t-b.t; if (u > b.life) { bits.splice(i, 1); continue } const s = b.s*H*.006; g.globalAlpha = clamp((b.life-u)*4); g.fillStyle = b.c; g.fillRect(Math.round(b.x*W+b.vx*u*W), Math.round(b.y*H+(b.vy*u+.9*u*u)*H), s, s) } g.globalAlpha = 1
    // your own hands
    const drop = fell !== null ? out(clamp((t-fell)/1.2)) : 0, up = guard-t > 0 ? ease(clamp(Math.min((guard-t)*5, 1))) : 0
    hands.forEach((q, i) => { const isL = who === 'Daniel' && i === 0, k = who === 'Mara' ? Math.min(W*.56, H*.70) : who === 'Morgan' ? Math.min(W*.54, H*.66) : Math.min(W*.46, H*.44), w = k, h = w*q.h/q.w, bob = still ? 0 : Math.abs(Math.sin(t*.95+i))*H*.014, side = isL ? 1 : -1
      // everything turns and grows from the corner the arm comes out of, so the cut end of the sleeve never shows
      const big = 1+press*(who === 'Mara' ? .62 : .40)+up*.16, mx = (isL ? 0 : W)-side*W*(.02+.05*Math.max(0, press))-side*recoilMe()*W*.04+jx*1.3, my_ = H*(1.02+.03*Math.max(0, press))+bob+recoilMe()*H*.10+drop*H*.8+away*H*.3+(1-out(intro))*H*.5+jy*1.3; g.save(); g.translate(mx, my_); g.rotate(side*(press*(who === 'Mara' ? .16 : .03)+up*.05)); g.scale(big, big); g.drawImage(q.c, isL ? 0 : -w, -h, w, h); g.restore() })
    // corners, and the heart when it is going badly
    const pulse = hurt < .3 ? (still ? .5 : .5+.5*Math.max(0, Math.sin(t*(hurt < .15 ? 9 : 6.5)))**3) : 0, red = sum('red'); let G = g.createRadialGradient(W/2, H*.48, Math.min(W, H)*.36, W/2, H*.5, Math.max(W, H)*.72); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = G; g.fillRect(0, 0, W, H)
    if (pulse || red > .02) { G = g.createRadialGradient(W/2, H*.5, Math.min(W, H)*(.30-.12*red), W/2, H*.5, Math.max(W, H)*.66); G.addColorStop(0, `rgba(150,10,6,${.30*red})`); G.addColorStop(1, `rgba(176,14,8,${clamp(.38*pulse+.85*red)})`); g.fillStyle = G; g.fillRect(0, 0, W, H) }
    const curse = sum('curse'); if (curse > .02 && !still) for (let i = 0; i < 7; i++) { const y = rnd(i, Math.floor(t*18))*H, h = H*(.01+.05*rnd(i, 7)); g.drawImage(cv, 0, y, W, h, (rnd(i, Math.floor(t*18)+9)-.5)*W*.16*curse, y, W, h) }          // the picture slips
    if (away) { g.fillStyle = `rgba(0,0,0,${away})`; g.fillRect(0, 0, W, H) } if (drop) { g.fillStyle = `rgba(0,0,0,${drop*.8})`; g.fillRect(0, 0, W, H) }
  }
  let gap = 0; const TURN = [[54, 176, 255], [40, 236, 190], [196, 240, 44]], mixed = k => { k = clamp(k*1.25-.12)*2; const n = Math.min(1, Math.floor(k)); return TURN[n].map((v, i) => Math.round(v+(TURN[n+1][i]-v)*(k-n))) }          // blue, sea green, gas
  function seams(x, y, w, h, thump) {         // the laboratory: darker than KC's picture, with light running down its seams. It sours as he comes apart
    g.fillStyle = 'rgba(10,12,24,.50)'; g.fillRect(0, 0, W, H); const c = mixed(1-him.hp/full), beat = still ? .8 : .55+.15*Math.sin(t*1.7)+.55*thump, P = (u, v) => [x+u*w, y+v*h]; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.beginPath()
    for (const s of [0, 1]) for (const l of [[[.118, 0], [.445, .468]], [[0, .806], [.445, .578]], [[.103, .04], [.103, .755]], [[.233, .205], [.233, .688]], [[.299, .29], [.299, .655]], [[.345, .35], [.345, .63]]]) l.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](...P(s ? 1-u : u, v)))
    for (const [k, v] of [[.030, .07], [.012, .16], [.0035, .75]]) { g.lineWidth = Math.max(1, h*k); g.strokeStyle = `rgba(${c},${v*beat})`; g.stroke() } g.globalCompositeOperation = 'source-over'
  }
  const recoilMe = () => sum('ouch')
  function mist(side) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = ((rnd(i, side)+t*(.012+.01*i)*side)%1+1)%1*1.6-.3, y = side < 0 ? .72+.05*i : .86+.04*i, r = W*(.30+.12*rnd(i, 2)), G = g.createRadialGradient(x*W, 0, 0, x*W, 0, r); G.addColorStop(0, side < 0 ? 'rgba(74,60,58,.17)' : 'rgba(60,48,48,.11)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, y*H); g.scale(1, .22); g.fillStyle = G; g.fillRect(x*W-r, -r, r*2, r*2); g.restore() } g.globalCompositeOperation = 'source-over' }
  function monitors(x, y, w, h, z, cx, cy) {  // her screens never settle
    g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-w/2, -H*.5+y); g.globalCompositeOperation = 'lighter'
    for (const [i, [a, b, c, d, col]] of [[.018, .13, .085, .24, '90,190,205'], [.137, .18, .080, .22, '90,190,205'], [.247, .20, .055, .20, '220,60,44'], [.915, .22, .080, .24, '230,40,34'], [.875, .55, .06, .16, '90,190,205']].entries()) { const f = rnd(i, Math.floor(t*9)); g.fillStyle = `rgba(${col},${.05+.10*f*f})`; g.fillRect(a*w, b*h, c*w, d*h); g.fillStyle = `rgba(${col},.30)`; g.fillRect(a*w, (b+d*((t*(.3+.1*i)+i*.3)%1))*h, c*w, h*.008) } g.restore()
  }
  function effect(q, cx, cy, fw, fh) {
    const u = clamp((t-q.t0)/q.dur), a = 1-u, m = Math.min(W, H), dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }; g.save(); g.lineCap = 'round'
    const E = {
      claws() { const k = out(clamp(u*2.8)), s = q.flip ? -1 : 1; for (let i = 0; i < 4; i++) { const n = 14, X = v => W/2+((.38-.15*i)*W+W*(.10*Math.sin(v*2.2)-.20*v))*-s, Y = v => H*(.08+.05*Math.abs(i-1.5)+.78*v*k); for (const [wide, c, off] of [[.034, `rgba(40,4,3,${Math.min(1, a*1.6)})`, 0], [.019, `rgba(150,16,10,${a})`, .004], [.006, `rgba(255,222,200,${a*a})`, .010]]) { g.fillStyle = c; g.beginPath(); for (let e = 0; e <= n; e++) g.lineTo(X(e/n)+m*(wide*Math.sin(Math.PI*e/n)*(.8+.4*rnd(e, i))+off), Y(e/n)); for (let e = n; e >= 0; e--) g.lineTo(X(e/n)-m*wide*Math.sin(Math.PI*e/n)*(.8+.4*rnd(e, i+9))+m*off, Y(e/n)); g.fill() } } },
      threads() { const k = out(clamp(u*3)); g.strokeStyle = `rgba(232,206,176,${a})`; g.lineWidth = Math.max(1, m*.006); for (let i = 0; i < 11; i++) { const e = i/10, x = W*(e*1.3-.15), y = H*(1.05-.35*Math.abs(e-.5)); g.beginPath(); g.moveTo(cx+(rnd(i)-.5)*fw*.4, cy); g.quadraticCurveTo(cx+(x-cx)*.5, cy+(y-cy)*.4+Math.sin(t*50+i)*m*.012, cx+(x-cx)*k, cy+(y-cy)*k); g.stroke() } },
      cubes() { for (let i = 0; i < 7; i++) { const v = clamp(u*1.5-i*.05), k = v*v, x = cx+(rnd(i, 1)-.5)*W*(.3+1.5*k), y = cy+(rnd(i, 2)-.35)*H*(.2+.9*k), s = m*(.03+.26*k); if (v >= 1 || !v) continue; g.save(); g.translate(x, y); g.rotate((rnd(i, 3)-.5)*5*v); g.fillStyle = ['#d6cab4', '#a3332a', '#6b6862'][i%3]; g.fillRect(-s/2, -s/2, s, s); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-s/2, s*.28, s, s*.22); g.fillRect(s*.28, -s/2, s*.22, s); g.strokeStyle = '#120d0a'; g.lineWidth = s*.06; g.strokeRect(-s/2, -s/2, s, s); g.restore() } },
      bars() { const k = u < .28 ? (u/.28)**2 : 1-out((u-.28)/.72); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s < 0 ? -W*.62+W*.62*k-W*.05*i : W-W*.62*k+W*.05*i, y = H*(.14+.28*i+(s > 0 ? .13 : 0)); g.fillStyle = '#5c2a12'; g.fillRect(x, y, W*.62, H*.065); g.fillStyle = '#b1602c'; g.fillRect(x, y+H*.008, W*.62, H*.018); g.fillStyle = '#e0a06a'; for (let b = 0; b < 5; b++) g.fillRect(x+W*.62*(.1+.2*b), y+H*.03, W*.014, W*.014) } },
      scream() { for (let i = 0; i < 6; i++) { const v = clamp(u*1.6-i*.11); if (!v || v >= 1) continue; g.strokeStyle = `rgba(255,214,190,${.6*(1-v)})`; g.lineWidth = m*.022*(1-v); for (const x of [-.19, .03, .31]) { g.beginPath(); g.ellipse(cx+fw*x, cy-fh*.31, m*.75*v, m*.55*v, 0, 0, 7); g.stroke() } } },
      wash() { for (let i = 0; i < 26; i++) { const x = i/26*W, l = H*(1.3*out(clamp(u*2-rnd(i)*.45)))*(.65+.5*rnd(i, 2)); g.fillStyle = `rgba(12,10,12,${.92*Math.min(1, a*2.2)})`; g.fillRect(x, 0, W/26+1, l); g.fillStyle = `rgba(130,140,150,${.35*a})`; g.fillRect(x+W*.006, 0, W*.004, l*.96) } },
      door() { const k = u < .3 ? out(u/.3) : u < .62 ? 1 : 1-ease((u-.62)/.38); g.fillStyle = '#0a0706'; for (const s of [0, 1]) { const w = W*.5*k, x = s ? W-w : 0; g.fillStyle = '#2a1c12'; g.fillRect(x, 0, w, H); g.fillStyle = '#4a3422'; g.fillRect(s ? x : x+w-W*.02, 0, W*.02, H); g.fillStyle = '#170f0a'; g.fillRect(x+w*.18, H*.12, w*.6, H*.32); g.fillRect(x+w*.18, H*.54, w*.6, H*.34) } },
      reach() { for (let i = 0; i < 6; i++) { const v = Math.sin(Math.PI*clamp(u*1.15-i*.03)), s = i%2 ? 1 : -1, y = H*(.16+.14*i), x = W/2-s*W*.62+s*W*.42*v; g.strokeStyle = '#080505'; g.lineWidth = m*.075; g.beginPath(); g.moveTo(W/2-s*W*.75, y+H*.06); g.lineTo(x, y); g.stroke(); g.lineWidth = m*.024; for (let f = -2; f < 3; f++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x+s*m*.09, y+f*m*.035, x+s*m*(.17-.02*Math.abs(f)), y+f*m*.055+m*.03); g.stroke() } } },
      measure() { const k = 1-out(clamp(u*1.9))*.72; g.strokeStyle = `rgba(228,206,176,${Math.min(1, a*2)})`; g.fillStyle = g.strokeStyle; g.lineWidth = m*.010; g.strokeRect(W/2-W*.5*k, H/2-H*.5*k, W*k, H*k); for (let i = 0; i <= 12; i++) { const l = m*(i%3 ? .025 : .05); g.fillRect(W/2-W*.5*k+W*k*i/12, H/2-H*.5*k, m*.006, l); g.fillRect(W/2-W*.5*k, H/2-H*.5*k+H*k*i/12, l, m*.006) } },
      hand() { photo('director_hand', u) }, exam() { photo('director_exam', u) }, line() { photo('boss_line', u) }, recount() { photo('boss_recount', u) },
      // what the patients do
      lash() { const k = out(clamp(u*2.4)), from = .15-2.6*k, long = 1.5*Math.min(1, k*1.6)*(1-u*.5), X = cx+W*.10, Y = cy+H*.40, r = m*.60; for (const [w, c] of [[.10, `rgba(64,14,38,${.75*a})`], [.045, `rgba(150,48,86,${a})`], [.012, `rgba(255,206,214,${a})`]]) { g.fillStyle = c; g.beginPath(); for (let e = 0; e <= 20; e++) { const q = from+long*e/20; g.lineTo(X+Math.cos(q)*(r+m*w*Math.sin(Math.PI*(e/20)**.6)), Y+Math.sin(q)*(r+m*w*Math.sin(Math.PI*(e/20)**.6))) } for (let e = 20; e >= 0; e--) { const q = from+long*e/20; g.lineTo(X+Math.cos(q)*(r-m*w*.25*Math.sin(Math.PI*e/20)), Y+Math.sin(q)*(r-m*w*.25*Math.sin(Math.PI*e/20))) } g.fill() } },
      close() { const k = out(u); g.strokeStyle = `rgba(233,220,192,${a})`; g.lineWidth = m*.016; for (let i = 0; i < 3; i++) { const r = m*(.62-.50*k)+i*m*.05; g.beginPath(); g.arc(cx, cy, r, i*2.1+u*5, i*2.1+u*5+5.4); g.stroke() } },
      digits() { g.font = `${Math.round(m*.10)}px VT323,monospace`; g.textAlign = 'center'; for (let i = 0; i < (q.n || 10); i++) { const v = clamp(u*1.8-i*.045); if (!v || v >= 1) continue; const x = W*.74+(cx+(rnd(i, 1)-.5)*fw*.4-W*.74)*v, y = H*.72+(cy+(rnd(i, 2)-.5)*fh*.4-H*.72)*v-Math.sin(v*3.14)*H*.20; g.globalAlpha = Math.min(1, (1-v)*3); g.fillStyle = '#000'; g.fillText(Math.floor(rnd(i, 5)*10), x+3, y+3); g.fillStyle = i%4 ? '#f4d79a' : '#ff6a4a'; g.fillText(Math.floor(rnd(i, 5)*10), x, y) } },
      weight() { const v = clamp(u*2.6), y = -H*.2+(cy+H*.2)*v*v, s = m*.26; g.globalAlpha = Math.min(1, a*2); g.fillStyle = '#8c6426'; g.beginPath(); g.moveTo(cx, y+s); g.lineTo(cx-s*.42, y-s*.2); g.lineTo(cx-s*.18, y-s*.55); g.lineTo(cx+s*.18, y-s*.55); g.lineTo(cx+s*.42, y-s*.2); g.fill(); g.fillStyle = '#e8bd62'; g.beginPath(); g.moveTo(cx, y+s); g.lineTo(cx-s*.42, y-s*.2); g.lineTo(cx-s*.12, y-s*.2); g.fill(); g.strokeStyle = '#7a1f18'; g.lineWidth = m*.012; g.beginPath(); g.moveTo(cx, y-s*.55); g.lineTo(cx, -H*.1); g.stroke() },
      word() { const k = out(clamp(u*2)); g.globalCompositeOperation = 'lighter'; const G = g.createLinearGradient(cx-m*.22*k, 0, cx+m*.22*k, 0); G.addColorStop(0, 'rgba(255,220,150,0)'); G.addColorStop(.5, `rgba(255,232,186,${.62*a})`); G.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = G; g.fillRect(cx-m*.25, 0, m*.5, H); g.strokeStyle = `rgba(255,220,150,${a})`; g.lineWidth = m*.010; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy-fh*.30, m*(.12+.11*i)*(.6+.8*k), m*(.05+.045*i)*(.6+.8*k), 0, 0, 7); g.stroke() } },
      shelter() { const k = Math.sin(Math.PI*Math.min(1, u*1.1)); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(150,200,190,${.5*k*(1-i*.2)})`; g.lineWidth = m*.012; g.beginPath(); g.ellipse(W/2, H*1.05, W*(.30+.09*i)*(.7+.3*k), H*(.52+.10*i)*(.7+.3*k), 0, Math.PI, 0); g.stroke() } },
      guard() { const k = Math.sin(Math.PI*u); g.globalCompositeOperation = 'lighter'; const G = g.createLinearGradient(0, H, 0, H*.4); G.addColorStop(0, `rgba(120,150,170,${.42*k})`); G.addColorStop(1, 'rgba(120,150,170,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H) },
      heal() { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const v = (u*1.3+rnd(i))%1, x = W*rnd(i, 2), y = H*(1.05-.8*v); dot(x, y, m*.010*(1-v)+1, `rgba(110,255,170,${.7*(1-v)*Math.min(1, a*3)})`) } },
    }; E[q.kind]?.(); g.restore()
  }
  function photo(n, u) {                      // the Charge Nurse's two attack pictures come at you
    const im = art['bt_'+n], k = u < .16 ? out(u/.16) : 1, z = (H/im.naturalHeight)*(1.05+.35*u)*(.7+.3*k), w = im.naturalWidth*z, h = im.naturalHeight*z, a = u > .8 ? (1-u)*5 : 1; g.globalAlpha = .7*a*k; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = a*k; g.strokeStyle = '#e8d6ae'
    if (!still) for (let i = 0; i < 26; i++) { const an = rnd(i, Math.floor(t*14))*6.283, r = Math.max(W, H); g.lineWidth = 1+rnd(i, 4)*H*.012; g.globalAlpha = .35*a; g.beginPath(); g.moveTo(W/2+Math.cos(an)*r*.32, H/2+Math.sin(an)*r*.32); g.lineTo(W/2+Math.cos(an)*r, H/2+Math.sin(an)*r); g.stroke() }
    g.globalAlpha = a*k; const j = still ? 0 : (rnd(1, Math.floor(t*24))-.5)*W*.016; g.drawImage(im, W/2-w/2+j, H/2-h*.46, w, h)
  }
  (function frame(ms) { if (gone || (cv.isConnected === false && last)) return; const s = ms/1000 || 0, dt = Math.min(.05, last ? s-last : 0); last = s || last; if (freeze > 0) freeze -= dt; else { t += dt; shake = Math.max(0, shake-dt*2.6) } for (let i = acts.length; i--;) if (t-acts[i].t0 >= acts[i].dur) acts.splice(i, 1); draw(); requestAnimationFrame(frame) })(0)

  const arc = k => Math.sin(Math.PI*clamp(k)), strike = (wind, at) => k => k < at ? -wind*Math.sin(Math.PI*k/at*.5)**2 : k < at+.10 ? -wind+(1+wind)*out((k-at)/.10) : 1-ease((k-at-.10)/(.90-at))
  return {
    canvas: cv, LAND: .34,                    // LAND: seconds from the start of your move until it hits
    mine(tier, special) {                     // you act: 0 to 2, plus what is special to the patient
      const k = 1+tier*.35; play(.95, {press: strike(.45, .30), zoom: u => arc(u)*.35*k}); if (still) return
      setTimeout(() => { if (gone) return; if (who === 'Mara') { fx('lash', .42+.06*tier); if (special) fx('close', .7) } else if (who === 'Daniel') { fx('digits', .8, {n: 8+tier*7}); if (special) fx('weight', .7) } else fx('word', .55+.12*tier) }, who === 'Daniel' ? 90 : 250)
    },
    shelter() { play(1, {press: k => arc(k)*.3}); fx('shelter', 1.1) },
    foeHit(n) { const k = clamp(n/30, .25, 1); freeze = still ? 0 : .05+.05*k; play(.5, {recoil: u => (1-u)**2*(.5+.5*k), white: u => (1-u)**4*(.35+.65*k)}); bump(.35+.5*k); burst(.5, .45, 14+Math.round(30*k), .45+.4*k) },
    foeAct(kind) { const wild = kind === 'special', a = wild ? F.special : F.hit; play(1.25, {lunge: strike(.38, .52), zoom: k => arc(k)*.5}); setTimeout(() => { if (!gone) { fx(a, a === 'door' || a === 'line' || a === 'recount' || F.split ? 1.05 : a === 'wash' ? .95 : .7, {flip: Math.random() < .5}); if (wild) play(.5, {curse: k => (1-k)*.5}) } }, still ? 0 : boss || F.split ? 330 : 560) },
    meHit(n) { const k = clamp(n/25, .3, 1); freeze = still ? 0 : .06; play(.6, {red: u => (1-u)**2*(.45+.55*k), ouch: u => (1-u)**2*k}); bump(.6+.6*k); burst(.5, .82, 10+Math.round(16*k), .35, ['#8a0f0a', '#c42a1c', '#3d0705']) },
    curse() { play(.9, {curse: k => (1-k)}) }, guard() { guard = t+1.6; fx('guard', 1.1) }, heal() { fx('heal', 1.2) }, hold() { held = t+2.2; bump(.3) },
    die() { dead = t; bump(.7); freeze = still ? 0 : .10; play(.6, {white: k => (1-k)**3}); burst(.5, .5, 60, .8) }, fall() { fell = t }, run() { left = t }, stop() { gone = true },
  }
}
}
