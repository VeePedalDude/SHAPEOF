// What using something from Belongings looks like: a small drawn picture that moves, then the bar it changed. Drawn in code at 72 x 52 and shown large.
// UseItem(k, {el, calm, sfx, gain}) gives {node, done}. gain = {name, from, to, max} or nothing. A tap skips to the end.
window.UseItem = (() => {
const SECONDS = 1.9, FILL = .8                                // how long the picture takes, then the bar
const W = 72, H = 52, INK = '#241a13', RED = '#8d1a14', clamp = v => Math.max(0, Math.min(1, v)), part = (t, a, b) => clamp((t-a)/(b-a)), soft = k => k*k*(3-2*k)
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
  pill(g, t, r) {                                             // one, into the cup
    const tip = soft(part(t, .1, .35)), k = part(t, .38, .62), y = 14+k*k*24; g.save(); g.translate(24, 17); g.rotate(tip*1.9); r(-7, -9, 14, 22, INK); r(-6, -8, 12, 20, '#c9742c'); r(-5, -2, 10, 9, '#f4ecd6'); for (let i = 0; i < 3; i++) r(-3, i*2, 6-i, 1, RED); r(-8, -13, 16, 5, INK); if (tip < .3) r(-7, -12, 14, 3, '#efe9d6'); g.restore()
    r(39, 34, 20, 14, INK); r(40, 34, 18, 13, '#efe9d6'); r(42, 36, 2, 9, '#ffffff'); if (t > .36 && k < 1) { g.save(); g.translate(41+k*8, y); g.rotate(k*7); r(-4, -2, 4, 4, RED); r(0, -2, 4, 4, '#f4ecd6'); g.restore() } if (k === 1) { const j = Math.abs(Math.sin(part(t, .62, .8)*9))*(1-part(t, .62, .8))*3; r(46, 32-j, 4, 3, RED); r(50, 32-j, 4, 3, '#f7f0dc') }
  }
}
const CUES = {broth: [[.4, 'plastic']], saline: [[.08, 'plastic']], salts: [[.18, 'tray']], wipe: [[.12, 'paper_turn'], [.5, 'paper_turn']], slipper: [[.3, 'mara_shuffle'], [.8, 'mara_shuffle']], form: [[.4, 'button_press'], [.76, 'paper_turn']], sticker: [[.28, 'plastic'], [.7, 'paper_turn']], pill: [[.12, 'plastic'], [.6, 'tray']]}
return Object.assign((k, {el, calm, sfx, gain}) => {
  const cv = el('canvas', {width: W*2, height: H*2}), g = cv.getContext('2d'), bar = gain && el('i'), num = gain && el('b'), node = el('div', {className: 'using', role: 'img', 'aria-label': gain ? `${gain.name} ${gain.from} to ${gain.to}` : ''}, cv, ...(gain ? [el('p', {className: 'gain'}, el('span', {textContent: gain.name}), el('u', {}, bar), num)] : [])), cues = [...(CUES[k] || [])]
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }, show = (t, f) => { g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); g.save(); draw[k]?.(g, t, r); g.restore(); if (gain) { const v = gain.from+(gain.to-gain.from)*soft(f); bar.style.width = v/gain.max*100+'%'; num.textContent = `${Math.round(v)}/${gain.max}` } }
  let skip = false; node.onclick = () => { skip = true }; show(0, 0)
  const done = new Promise(ok => { let a, rang = false; const long = SECONDS+(gain ? FILL : 0); const go = ms => { a ??= ms; const s = calm.matches || skip ? long : (ms-a)/1000, t = clamp(s/SECONDS), f = clamp((s-SECONDS)/FILL); while (cues.length && t >= cues[0][0]) { const c = cues.shift(); if (!skip && !calm.matches) sfx(c[1], 1.2) } if (gain && !rang && f > 0) { rang = true; sfx('restore', 1.3) } show(t, gain ? f : 0); if (s >= long || (!node.isConnected && s > .2)) return ok(); requestAnimationFrame(go) }; requestAnimationFrame(go) })
  return {node, done}
}, {has: k => !!draw[k]})
})()
