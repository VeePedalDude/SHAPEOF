// What using something from Belongings looks like: a small drawn picture that moves, then the bar it changed. Drawn in code at 72 x 52 and shown large.
// UseItem(k, {el, calm, sfx, gain}) gives {node, done}. gain = {name, from, to, max} or nothing. A tap skips to the end.
window.UseItem = (() => {
const SECONDS = 1.9, FILL = .8                                // how long the picture takes, then the bar
const W = 72, H = 52, INK = '#241a13', RED = '#8d1a14', clamp = v => Math.max(0, Math.min(1, v)), rndo = i => { const q = Math.sin(i*127.1)*43758.5453; return q-Math.floor(q) }, part = (t, a, b) => clamp((t-a)/(b-a)), soft = k => k*k*(3-2*k)
const draw = {                                                // each: g = the picture, t = 0 to 1, r(x, y, w, h, colour) = a block
  broth(g, t, r) {                                            // lifted, tipped, emptied
    const up = soft(part(t, .15, .4))-soft(part(t, .82, 1)), left = 1-soft(part(t, .4, .8)); r(12, 46, 48, 2, '#9a8061')
    g.save(); g.translate(36, 38-up*12); g.rotate(-up*.55); r(-14, -8, 28, 3, INK); r(-13, -5, 26, 5, '#d9d2bd'); r(-10, 0, 20, 4, '#c3baa2'); r(-6, 4, 12, 3, '#9d947e'); r(-12, -7, 24*left, 2, '#c08a2e'); r(13, -6, 5, 2, INK); r(16, -6, 2, 6, INK); r(-13, -5, 3, 4, '#f2ecd9'); g.restore()
    if (left > .1) for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) { const y = 26-up*12-k*3-(t*40+i*5)%6; g.globalAlpha = .5*(1-k/5)*left; r(28+i*7+Math.round(Math.sin(t*18+k+i)*1.5), y, 2, 2, '#7d6f5c'); g.globalAlpha = 1 }
  },
  saline(g, t, r) {                                           // the bag runs dry into the line
    const left = 1-soft(part(t, .12, .9)); r(20, 2, 32, 2, INK); r(35, 2, 2, 5, INK); r(25, 7, 22, 28, INK); r(26, 8, 20, 26, '#e9eee6'); const h = Math.round(23*left); r(27, 33-h, 18, h, '#9fc4c9'); r(27, 33-h, 18, h ? 1 : 0, '#dff2f2'); r(29, 12, 13, 9, '#f7f3e4'); for (let i = 0; i < 3; i++) r(31, 14+i*2, 9-i*2, 1, RED); r(27, 9, 1, 24, '#ffffff')
    r(34, 35, 4, 5, INK); r(35, 36, 2, 3, '#dfe9e6'); r(35, 40, 1, 12, '#7d9a9c'); if (left > .03) { const d = (t*7)%1; r(35, 36+Math.round(d*14), 2, 2, '#4d8a94') }
  },
  salts(g, t, r) {                                            // the stopper comes out
    const pop = soft(part(t, .15, .3)); r(27, 26, 18, 20, INK); r(28, 27, 16, 18, '#6d8f7c'); r(30, 34, 12, 10, '#efe9d6'); r(29, 28, 2, 16, '#a9c7b3'); r(32, 21, 8, 6, INK); r(33, 22, 6, 5, '#6d8f7c'); g.save(); g.translate(36+pop*17, 20-pop*5+pop*pop*28); g.rotate(pop*2.4); r(-4, -3, 8, 5, INK); r(-3, -2, 6, 3, '#a9773d'); g.restore()
    const k = part(t, .22, 1); if (k > 0) for (let i = 0; i < 26; i++) { const a = (k*1.6+i/26)%1; g.globalAlpha = (1-a)*.85*Math.min(1, k*5)*(1-part(t, .9, 1)); r(35+Math.sin(a*7+i*2.4)*(3+a*20), 20-a*22, 2, 2, i%3 ? '#3f7a5c' : '#88a894') } g.globalAlpha = 1
  },
  wipe(g, t, r) {                                             // a print, rubbed out
    const k = part(t, .12, .85), x = 36+Math.sin(k*Math.PI*4)*20, y = 13+k*26; for (let a = 0; a < 7; a++) for (let q = 0; q < 26; q++) { const v = q/26*6.283, X = 36+Math.cos(v)*(2+a*2.1), Y = 26+Math.sin(v)*(3+a*2.9); if (Y < y-3 || (q*7+a*3)%9 === 0) continue; r(Math.round(X), Math.round(Y), 1, 2, a%2 ? '#6e1712' : RED) }
    if (t < .92) { g.save(); g.translate(x, y); g.rotate(Math.sin(k*12)*.12); r(-11, -7, 22, 14, '#8f9a96'); r(-10, -6, 20, 12, '#f4f6ef'); for (let i = 0; i < 4; i++) r(-8+i*5, -4+(i%2)*4, 3, 1, '#c6d2cc'); r(-9, 3, 18*k, 2, '#c78a80'); g.restore() }
  },
  slipper(g, t, r) {                                          // on. And off
    const on = soft(part(t, .12, .38))-soft(part(t, .62, .88)), x = 48-on*20; r(6, 46, 60, 2, '#9a8061'); r(20, 6, 11, 28, INK); r(21, 6, 9, 28, '#cfa88b'); r(20, 32, 26, 13, INK); r(21, 33, 24, 11, '#cfa88b'); r(40, 35, 4, 3, '#e8cdb8'); r(43, 39, 2, 2, '#8c6a55')
    r(x-7, 43, 30, 3, INK); r(x-6, 43, 28, 2, '#8a8f86'); r(x+5, 33, 17, 11, INK); r(x+6, 34, 15, 9, '#5f86a3'); r(x+8, 35, 9, 2, '#a4c0d2'); r(x+10, 38, 4, 1, '#f2ecd9')
  },
  form(g, t, r) {                                             // stamped, then filed on the floor
    const hit = part(t, .34, .42), away = part(t, .46, .6), gone = soft(part(t, .74, 1)); g.save(); g.translate(36+gone*4, 27+gone*44); g.rotate(gone*.5); r(-16, -22, 32, 42, INK); r(-15, -21, 30, 40, '#f4ecd6'); r(-12, -18, 16, 2, INK); for (let i = 0; i < 7; i++) r(-12, -12+i*4, i%3 === 1 ? 17 : 23, 1, '#9a8a72'); if (t >= .42) { g.rotate(-.2); r(-13, -6, 26, 11, RED); r(-12, -5, 24, 9, '#f4ecd6'); for (let i = 0; i < 6; i++) r(-10+i*3.5, -3, 2, 5, RED) } g.restore()
    if (t < .6) { const y = -26+soft(hit)*42-away*46; r(30, y-12, 12, 12, '#5a3a22'); r(27, y-1, 18, 4, INK); r(24, y+3, 24, 5, '#7a4d2b') }
  },
  sticker(g, t, r) {                                          // it does not stay on
    const on = soft(part(t, .1, .3)), off = part(t, .66, 1); r(0, 0, W, H, '#b9ad93'); for (let i = 0; i < 18; i++) r(i*4, 0, 1, H, '#a99d83'); r(8, 0, 3, H, '#8f836b'); for (let i = 0; i < 4; i++) r(8, 6+i*13, 3, 3, '#efe6cf')
    g.save(); g.translate(40, -20+on*46+off*off*46); g.rotate(-.12+off*1.3+(on === 1 && !off ? Math.sin(t*60)*.03 : 0)); const s = 1+(1-on)*.5; g.scale(s, s); g.beginPath(); for (let i = 0; i < 20; i++) { const a = i*Math.PI/10, q = i%2 ? 15 : 18; g.lineTo(Math.cos(a)*q, Math.sin(a)*q) } g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(0, 0, 13.5, 0, 7); g.fillStyle = '#ffd94a'; g.fill(); r(-6, -5, 3, 4, INK); r(3, -5, 3, 4, INK); r(-6, 5, 12, 2, INK); r(-8, 7, 3, 2, INK); r(5, 7, 3, 2, INK); g.restore()
  },
  transfusion(g, t, r) {                                      // the bag empties, the arm fills
    const k = soft(part(t, .12, .9)), h = Math.round(20*(1-k)); r(14, 2, 24, 2, INK); r(25, 2, 2, 5, INK); r(16, 6, 20, 25, INK); r(17, 7, 18, 23, '#f1e7dc'); r(18, 29-h, 16, h, '#a5140f'); r(18, 29-h, 16, h ? 1 : 0, '#d9483a'); r(20, 11, 11, 7, '#fbf5e6'); for (let i = 0; i < 3; i++) r(22, 12+i*2, 7-i*2, 1, INK); r(25, 31, 2, 6, '#a5140f'); for (let i = 0; i < 22; i++) r(26+i, 37+Math.round(Math.sin(i/7)*3), 1, 2, i/22 < part(t, .1, .3) ? '#a5140f' : '#c9bfb0')
    r(40, 30, 30, 15, INK); r(41, 31, 29, 13, '#d9b79c'); r(41, 31+Math.round(13*(1-k)), 29, Math.round(13*k), '#cf8d76'); r(45, 34, 5, 6, '#f7f3e8'); r(47, 36, 2, 2, RED)
  },
  ampoule(g, t, r) {                                          // snapped, then everything is very clear
    const snap = part(t, .2, .28), a = part(t, .4, 1); if (a > 0) for (let i = 0; i < 16; i++) { const v = i/16*6.283, l = 10+18*((a*2+i*.13)%1); g.globalAlpha = Math.max(0, 1-(a*2+i*.13)%1); r(Math.round(36+Math.cos(v)*l), Math.round(28+Math.sin(v)*l*.8), 2, 2, i%2 ? '#e8b93a' : '#c4611f') } g.globalAlpha = 1
    r(30, 20, 12, 26, INK); r(31, 21, 10, 24, '#e9d9a8'); const h = Math.round(18*(1-soft(part(t, .4, .85)))); r(31, 44-h, 10, h, '#e09a22'); r(32, 22, 1, 21, '#fffbe6'); g.save(); g.translate(36+snap*13, 16-snap*4+snap*snap*20); g.rotate(snap*1.5); r(-3, -10, 6, 13, INK); r(-2, -9, 4, 11, '#e9d9a8'); g.restore()
  },
  broad(g, t, r) {                                            // everything on the dish goes out, one by one
    g.fillStyle = INK; g.beginPath(); g.ellipse(36, 27, 27, 21, 0, 0, 7); g.fill(); g.fillStyle = '#efe6cd'; g.beginPath(); g.ellipse(36, 27, 25, 19, 0, 0, 7); g.fill(); const C = ['#ff4636', '#b98cff', '#5dffb0', '#ff8a2a', '#4fb4ff', '#c8ff4a', '#ff5fa8', '#d13cff', '#e8a33d']
    for (let i = 0; i < 26; i++) { const v = i*2.4, d = 3+i*.78, x = 36+Math.cos(v)*d*1.1, y = 27+Math.sin(v)*d*.82, gone = part(t, .2+d/22*.55, .3+d/22*.55), q = Math.round((3+i%3)*(1-gone)); if (q) { r(Math.round(x-q/2)-1, Math.round(y-q/2)-1, q+2, q+2, INK); r(Math.round(x-q/2), Math.round(y-q/2), q, q, C[i%9]) } } const w = part(t, .12, .3); r(32, Math.round(-14+w*36), 8, 8, INK); r(33, Math.round(-13+w*36), 6, 6, '#ffffff')
  },
  filter(g, t, r) {                                           // twisted on; the green stops at it
    const on = soft(part(t, .1, .35)); r(4, 0, 30, H, '#cdbf9e'); for (let i = 0; i < 24; i++) { const v = (t*1.4+rndo(i))%1, x = -6+v*44, stop = on > .9 && x > 26; if (stop) continue; g.globalAlpha = .6; r(Math.round(x), Math.round(6+rndo(i+9)*40), 4, 3, '#a8d62c') } g.globalAlpha = 1
    r(46, 10, 22, 32, INK); r(47, 11, 20, 30, '#7d8a8c'); r(52, 15, 12, 10, INK); r(53, 16, 10, 8, '#dfe9ea'); g.save(); g.translate(35+(1-on)*-24, 28); g.rotate((1-on)*3); r(-7, -10, 15, 20, INK); r(-6, -9, 13, 18, '#e9ecec'); for (let i = 0; i < 4; i++) r(-4, -7+i*4, 9, 2, '#98a5a8'); g.restore()
  },
  airjar(g, t, r) {                                           // opened. Closed
    const up = soft(part(t, .15, .35))-soft(part(t, .6, .8)); r(12, 47, 48, 2, '#9a8061'); r(24, 18, 24, 29, INK); r(25, 19, 22, 27, '#dfeaea'); r(26, 20, 2, 25, '#ffffff'); r(28, 28, 16, 9, '#fbf5e6'); r(31, 31, 2, 3, INK); r(35, 31, 2, 3, INK); r(39, 31, 2, 3, INK); r(23, 13-Math.round(up*9), 26, 6, INK); r(24, 14-Math.round(up*9), 24, 4, '#aab4b6')
    if (up > .2) for (let i = 0; i < 5; i++) { g.globalAlpha = up*.6; r(28+i*4, Math.round(12-((t*30+i*4)%10)), 1, 3, '#7d8a8c') } g.globalAlpha = 1
  },
  glove(g, t, r) {                                            // which hand
    const x = Math.round(Math.sin(part(t, .1, .9)*6.283*1.5)*17); for (const s of [-1, 1]) { r(36+s*17-7, 30, 14, 22, INK); r(36+s*17-6, 31, 12, 21, '#d9b79c'); for (let i = 0; i < 4; i++) { r(36+s*17-8+i*4, 21, 4, 10, INK); r(36+s*17-7+i*4, 22, 3, 10, '#d9b79c') } }
    r(36+x-8, 24, 16, 20, INK); r(36+x-7, 25, 14, 18, '#f1f1f4'); for (let i = 0; i < 5; i++) { r(36+x-9+i*4, 13+(i%4 ? 0 : 3), 4, 13, INK); r(36+x-8+i*4, 14+(i%4 ? 0 : 3), 2, 12, '#f1f1f4') } r(36+x-7, 40, 14, 2, '#b9b9c6')
  },
  control(g, t, r) {                                          // you look closely. Nothing
    g.fillStyle = INK; g.beginPath(); g.ellipse(36, 32, 25, 15, 0, 0, 7); g.fill(); g.fillStyle = '#e7ecea'; g.beginPath(); g.ellipse(36, 31, 23, 13, 0, 0, 7); g.fill(); g.fillStyle = '#f7faf8'; g.beginPath(); g.ellipse(36, 32, 19, 10, 0, 0, 7); g.fill(); const x = 36+Math.sin(part(t, .1, .9)*6.283)*13, y = 25+Math.cos(part(t, .1, .9)*6.283)*5
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); r(Math.round(x+7), Math.round(y+7), 4, 4, INK); r(Math.round(x+10), Math.round(y+10), 4, 4, INK); r(Math.round(x+13), Math.round(y+13), 4, 4, INK); r(Math.round(x-5), Math.round(y-5), 3, 2, '#d5e4e6')
  },
  hairnet(g, t, r) {                                          // on. It moves a little
    const on = soft(part(t, .12, .36)), y = -20+on*28; r(22, 18, 28, 34, INK); r(23, 19, 26, 33, '#d9b79c'); r(28, 31, 4, 3, INK); r(40, 31, 4, 3, INK); r(32, 42, 8, 1, '#8c6a55'); g.save(); g.translate(36, y+14); g.fillStyle = 'rgba(240,240,246,.75)'; g.beginPath(); g.arc(0, 0, 17, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i*5, 0); g.lineTo(i*2.6, -16); g.stroke() } g.beginPath(); g.arc(0, 0, 17, Math.PI, 0); g.stroke(); r(-18, -1, 36, 3, '#f1f1f4'); for (let i = 0; i < 9; i++) r(Math.round(-12+i*3+Math.sin(t*26+i*2)*1.6), Math.round(-9+Math.sin(t*19+i)*2), 1, 6, '#5b3a22'); g.restore()
  },
  dye(g, t, r) {                                              // drawn up, and it goes looking
    const k = soft(part(t, .15, .5)), v = part(t, .45, 1); r(4, 30, 64, 18, INK); r(4, 31, 64, 16, '#d9b79c'); g.save(); g.lineWidth = 2; g.lineCap = 'round'; const S = [[22,39],[34,36],[46,41],[66,37]]; g.strokeStyle = '#b98f78'; const P = new Path2D(); S.forEach(([x, y], i) => i ? P.lineTo(x, y) : P.moveTo(x, y)); P.moveTo(34, 36); P.lineTo(44, 32); P.moveTo(46, 41); P.lineTo(56, 45); g.stroke(P); if (v) { g.beginPath(); g.rect(20, 28, 48*v, 22); g.clip(); g.strokeStyle = '#ff9a2e'; g.lineWidth = 3; g.stroke(P); g.strokeStyle = '#fff0b8'; g.lineWidth = 1; g.stroke(P) } g.restore()
    g.save(); g.translate(22, 38); g.rotate(-.7); r(4, -1, 9, 2, '#cfd6d8'); r(12, -6, 26, 12, INK); r(13, -5, 24, 10, '#eef2ee'); r(13, -5, Math.round(22*(1-k)), 10, '#f08a22'); r(13+Math.round(22*(1-k)), -5, 2, 10, INK); r(38, -1, Math.round(12*(1-k))+2, 2, INK); r(39+Math.round(12*(1-k)), -5, 3, 10, INK); g.restore()
  },
  barium(g, t, r) {                                           // all of it, please
    const left = 1-soft(part(t, .15, .85)), h = Math.round(24*left); r(12, 47, 48, 2, '#9a8061'); g.fillStyle = INK; g.beginPath(); g.moveTo(21, 14); g.lineTo(51, 14); g.lineTo(47, 47); g.lineTo(25, 47); g.fill(); g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(22, 15); g.lineTo(50, 15); g.lineTo(46, 46); g.lineTo(26, 46); g.fill(); r(26, 44-h, 20, h, '#ffffff'); r(26, 44-h, 20, h ? 2 : 0, '#c9d3dc'); for (let i = 0; i < 7; i++) { const a = t*9+i*.9; if (h > 6) r(Math.round(36+Math.cos(a)*(2+i)), Math.round(44-h/2+Math.sin(a)*(1+i*.8)), 2, 1, '#8fa3b8') }
    r(40, 4, 3, 38, INK); r(41, 4, 1, 38, '#c65a4a'); r(41, 4, 16, 3, INK); r(42, 5, 15, 1, '#c65a4a'); if (left > .05) { const d = (t*9)%1; r(41, 42-Math.round(d*36), 1, 4, '#fff') }
  },
  dosimeter(g, t, r) {                                        // it looks at you. You look better
    const open = soft(part(t, .15, .35))*(t > .55 && t < .61 ? .1 : 1); r(31, 0, 10, 9, INK); r(32, 1, 8, 7, '#9aa1a3'); r(17, 7, 38, 43, INK); r(18, 8, 36, 41, '#cdbf9e'); r(22, 14, 28, 26, '#0d1319'); g.save(); g.beginPath(); g.ellipse(36, 27, 12, 7*open+.4, 0, 0, 7); g.fillStyle = '#dcecf6'; g.fill(); g.clip(); g.fillStyle = '#3f7fa8'; g.beginPath(); g.arc(36+Math.sin(t*9)*3*(1-part(t, .6, .7)), 27, 5, 0, 7); g.fill(); g.fillStyle = '#05080b'; g.beginPath(); g.arc(36+Math.sin(t*9)*3*(1-part(t, .6, .7)), 27, 2.4, 0, 7); g.fill(); g.restore(); const a = part(t, .65, 1); if (a) for (let i = 0; i < 12; i++) { const v = i/12*6.283, l = 16+a*22; g.globalAlpha = 1-a; r(Math.round(36+Math.cos(v)*l), Math.round(27+Math.sin(v)*l*.8), 2, 2, '#e8b93a') } g.globalAlpha = 1; r(24, 43, 24, 2, INK)
  },
  plugs(g, t, r) {                                            // in. In. Quiet
    const a = soft(part(t, .1, .3)), b = soft(part(t, .34, .54)), q = 1-part(t, .5, .62); r(24, 8, 24, 32, INK); r(25, 9, 22, 30, '#d9b79c'); r(21, 20, 4, 9, INK); r(22, 21, 3, 7, '#c99f84'); r(47, 20, 4, 9, INK); r(47, 21, 3, 7, '#c99f84'); r(30, 21, 3, t > .62 ? 1 : 3, INK); r(39, 21, 3, t > .62 ? 1 : 3, INK); r(33, 32, 6, 1, '#8c6a55'); r(28, 40, 16, 12, INK); r(29, 40, 14, 12, '#d9b79c'); r(Math.round(3+a*15), 22, 7, 5, INK); r(Math.round(4+a*15), 23, 5, 3, '#ee7a2c'); r(Math.round(62-b*15), 22, 7, 5, INK); r(Math.round(63-b*15), 23, 5, 3, '#ee7a2c')
    if (q > 0) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.globalAlpha = q*(.3+.7*((t*12+i)%1)); r(36+s*(19+i*3)-(s < 0 ? 1 : 0), 10-i, 1, 6+i*3, RED) } g.globalAlpha = 1
  },
  bulb(g, t, r) {                                             // squeezed. Somewhere else, a light comes on
    const k = Math.abs(Math.sin(part(t, .1, .55)*9.42)), on = t > .6 && Math.sin(t*60) > -.4; g.fillStyle = INK; g.beginPath(); g.ellipse(24, 30, 15+k*1.5, 13-k*5, 0, 0, 7); g.fill(); g.fillStyle = '#8b9092'; g.beginPath(); g.ellipse(24, 30, 14+k*1.5, 12-k*5, 0, 0, 7); g.fill(); r(16, 24+Math.round(k*4), 8, 2, '#c4c9ca'); r(38, 28, 5, 4, INK); r(43, 29, 9, 2, '#6d7274'); r(52, 26, 2, 8, INK); for (const y of [19+k*5, 38-k*4]) { r(14, Math.round(y), 20, 5, INK); r(15, Math.round(y)+1, 18, 3, '#d9b79c') } r(58, 6, 10, 10, INK); r(59, 7, 8, 8, on ? '#ff5a3c' : '#4a2a24'); if (on) { g.globalAlpha = .3; r(55, 3, 16, 16, '#ff5a3c'); g.globalAlpha = 1 }
  },
  ring(g, t, r) {                                             // on. The magnet notices
    const on = soft(part(t, .1, .4)), p = part(t, .6, 1), x = 58-on*28+p*p*4+(p ? Math.sin(t*80)*.8 : 0); r(0, 22, 46, 13, INK); r(0, 23, 45, 11, '#d9b79c'); r(39, 24, 6, 6, '#f0d8c6'); r(20, 24, 2, 8, '#b98f78'); g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.ellipse(x, 28, 4, 10, 0, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#e8b93a'; g.stroke(); r(Math.round(x-1), 18, 2, 2, '#fff6cf'); if (p) for (let i = 0; i < 4; i++) { g.globalAlpha = (1-((p*2+i*.25)%1))*.8; g.strokeStyle = '#7d3fb0'; g.lineWidth = 1; g.beginPath(); g.arc(74, 28, 6+((p*2+i*.25)%1)*26, 2.2, 4.1); g.stroke() } g.globalAlpha = 1
  },
  sixth(g, t, r) {                                            // one, two, three, four, five
    const n = Math.floor(part(t, .1, .8)*6.99); r(12, 1, 48, 50, INK); r(13, 2, 46, 48, '#0f1a22'); r(28, 32, 18, 12, '#9fbccb'); r(31, 43, 5, 7, '#9fbccb'); r(38, 43, 5, 7, '#9fbccb'); [[19,24,10],[25,10,22],[31,6,26],[37,8,24],[43,12,20],[49,17,14]].forEach(([x, y, h], i) => { const c = i < n ? (i === 5 ? '#ff5a3c' : '#ffffff') : '#7d9aaa'; for (let j = 0; j < 3; j++) r(x, y+Math.round(j*h/3), 3, Math.round(h/3)-1, c) })
  },
  band(g, t, r) {                                             // it doesn't close any more. The moon doesn't mind
    const k = Math.sin(part(t, .1, .7)*9.42), sq = Math.max(0, k)*5, m = part(t, .7, 1); g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.ellipse(36, 32, 21-sq, 12, 0, -.35+sq*.04, 5.6-sq*.04); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#efe9da'; g.stroke(); r(28, 40, 16, 5, '#ffffff'); r(30, 42, 10, 1, '#b9ad93'); const y = 28-m*26; g.fillStyle = INK; g.beginPath(); g.arc(36, y, 7, 0, 7); g.fill(); g.fillStyle = '#e4e6ea'; g.beginPath(); g.arc(36, y, 6, 0, 7); g.fill(); r(33, Math.round(y)-2, 2, 2, '#aab0ba'); r(37, Math.round(y)+1, 3, 2, '#aab0ba')
  },
  placebo(g, t, r) {                                          // swallowed. Then the light comes on
    const k = soft(part(t, .1, .45)), glow = soft(part(t, .5, .8)); if (glow) { const G = g.createRadialGradient(36, 26, 0, 36, 26, 38); G.addColorStop(0, `rgba(120,205,255,${.95*glow})`); G.addColorStop(1, 'rgba(120,205,255,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H) } r(24, 34, 24, 16, INK); r(25, 34, 22, 15, '#f4f6fa'); r(27, 39, 18, 6, '#2f8fd6'); r(29, 41, 14, 1, '#fff'); r(29, 43, 9, 1, '#fff'); const y = 28-k*18+Math.sin(t*14)*glow; r(30, y-1, 13, 8, INK); r(31, y, 6, 6, '#ffffff'); r(37, y, 5, 6, '#dfe6ee'); r(32, y+1, 3, 1, '#c9e8ff')
  },
  pill(g, t, r) {                                             // one, into the cup
    const tip = soft(part(t, .1, .35)), k = part(t, .38, .62), y = 14+k*k*24; g.save(); g.translate(24, 17); g.rotate(tip*1.9); r(-7, -9, 14, 22, INK); r(-6, -8, 12, 20, '#c9742c'); r(-5, -2, 10, 9, '#f4ecd6'); for (let i = 0; i < 3; i++) r(-3, i*2, 6-i, 1, RED); r(-8, -13, 16, 5, INK); if (tip < .3) r(-7, -12, 14, 3, '#efe9d6'); g.restore()
    r(39, 34, 20, 14, INK); r(40, 34, 18, 13, '#efe9d6'); r(42, 36, 2, 9, '#ffffff'); if (t > .36 && k < 1) { g.save(); g.translate(41+k*8, y); g.rotate(k*7); r(-4, -2, 4, 4, RED); r(0, -2, 4, 4, '#f4ecd6'); g.restore() } if (k === 1) { const j = Math.abs(Math.sin(part(t, .62, .8)*9))*(1-part(t, .62, .8))*3; r(46, 32-j, 4, 3, RED); r(50, 32-j, 4, 3, '#f7f0dc') }
  }
}
const CUES = {dye: [[.15, 'plastic'], [.5, 'lub']], barium: [[.15, 'plastic'], [.45, 'plastic']], dosimeter: [[.2, 'cursor_click'], [.6, 'button_press']], plugs: [[.28, 'plastic'], [.52, 'plastic']], bulb: [[.15, 'plastic'], [.32, 'plastic'], [.62, 'rejection']], ring: [[.38, 'tray'], [.7, 'mechanical_unlock']], sixth: [[.1, 'paper_turn'], [.78, 'cursor_click']], band: [[.2, 'plastic'], [.45, 'plastic']], placebo: [[.1, 'plastic'], [.5, 'restore']], transfusion: [[.1, 'plastic'], [.5, 'lub'], [.7, 'lub']], ampoule: [[.2, 'tray'], [.45, 'lub'], [.6, 'dub'], [.72, 'lub'], [.82, 'dub']], broad: [[.28, 'tray']], filter: [[.12, 'plastic'], [.34, 'button_press']], airjar: [[.16, 'tray'], [.78, 'tray']], glove: [[.2, 'plastic'], [.6, 'plastic']], control: [[.1, 'cursor_click']], hairnet: [[.3, 'plastic']], broth: [[.4, 'plastic']], saline: [[.08, 'plastic']], salts: [[.18, 'tray']], wipe: [[.12, 'paper_turn'], [.5, 'paper_turn']], slipper: [[.3, 'mara_shuffle'], [.8, 'mara_shuffle']], form: [[.4, 'button_press'], [.76, 'paper_turn']], sticker: [[.28, 'plastic'], [.7, 'paper_turn']], pill: [[.12, 'plastic'], [.6, 'tray']]}
return Object.assign((k, {el, calm, sfx, gain}) => {
  const cv = el('canvas', {width: W*2, height: H*2}), g = cv.getContext('2d'), bar = gain && el('i'), num = gain && el('b'), node = el('div', {className: 'using', role: 'img', 'aria-label': gain ? `${gain.name} ${gain.from} to ${gain.to}` : ''}, cv, ...(gain ? [el('p', {className: 'gain'}, el('span', {textContent: gain.name}), el('u', {}, bar), num)] : [])), cues = [...(CUES[k] || [])]
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }, show = (t, f) => { g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); g.save(); draw[k]?.(g, t, r); g.restore(); if (gain) { const v = gain.from+(gain.to-gain.from)*soft(f); bar.style.width = v/gain.max*100+'%'; num.textContent = `${Math.round(v)}/${gain.max}` } }
  let skip = false; node.onclick = () => { skip = true }; show(0, 0)
  const done = new Promise(ok => { let a, rang = false; const long = SECONDS+(gain ? FILL : 0); const go = ms => { a ??= ms; const s = calm.matches || skip ? long : (ms-a)/1000, t = clamp(s/SECONDS), f = clamp((s-SECONDS)/FILL); while (cues.length && t >= cues[0][0]) { const c = cues.shift(); if (!skip && !calm.matches) sfx(c[1], 1.2) } if (gain && !rang && f > 0) { rang = true; sfx('restore', 1.3) } show(t, gain ? f : 0); if (s >= long || (!node.isConnected && s > .2)) return ok(); requestAnimationFrame(go) }; requestAnimationFrame(go) })
  return {node, done}
}, {has: k => !!draw[k]})
})()
