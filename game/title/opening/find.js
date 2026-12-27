// What you find on the other side of a mirror comes up and floats in the middle of the screen until you take it (KC).
// Find({el, parent, id, name, take, calm, sfx}) puts it there and resolves when it has been taken. The pictures are drawn here in blocks, 72 x 92; a picture of KC's can take their place.
window.Find = (() => {
const W = 72, H = 92, INK = '#1b1410', RED = '#a01c14', rnd = i => { const v = Math.sin(i*91.7+4.1)*43758.5; return v-Math.floor(v) }
const lines = (r, x, y, w, n, gap, c, seed = 0) => { for (let i = 0; i < n; i++) r(x, y+i*gap, Math.round(w*(.55+.45*rnd(i+seed))), 1, c) }
const draw = {
  bill(r, g) {                                                // far too long, and still going
    r(17, 2, 38, 86, INK); r(18, 3, 36, 84, '#f2ead6'); for (let i = 0; i < 9; i++) r(18+i*4, 86+(i%2), 2, 2, '#f2ead6'); r(18, 3, 2, 84, '#fffaf0'); r(52, 3, 2, 84, '#cfc3a6'); r(24, 8, 24, 3, INK); r(28, 13, 16, 1, '#7d705c'); for (let i = 0; i < 13; i++) { r(22, 19+i*4, 9+Math.round(9*rnd(i)), 1, '#6d6152'); r(44, 19+i*4, 5, 1, i === 7 ? RED : '#6d6152') } r(21, 71, 30, 1, INK); r(22, 75, 11, 3, INK); r(36, 74, 14, 5, RED); r(38, 76, 10, 1, '#f2ead6'); r(18, 46, 36, 1, '#ddd0b2'); r(18, 47, 36, 1, '#fbf5e6')
  },
  portable(r, g) {                                            // your file, in a size you can carry
    r(9, 20, 26, 8, INK); r(10, 21, 24, 8, '#c99a55'); r(7, 26, 58, 52, INK); r(12, 22, 48, 8, '#f4eedd'); r(14, 24, 44, 1, '#b9ad93'); r(8, 29, 56, 48, '#d8aa63'); r(8, 29, 56, 2, '#efc988'); r(8, 74, 56, 3, '#a97a3c'); r(14, 36, 20, 24, INK); r(15, 37, 18, 22, '#e9e2cf'); r(20, 41, 8, 9, '#3a2f28'); r(17, 51, 14, 8, '#3a2f28'); r(22, 44, 1, 1, '#fff'); r(25, 44, 1, 1, '#fff'); r(39, 38, 19, 9, '#f4eedd'); lines(r, 41, 40, 15, 3, 2, '#7d705c'); r(39, 52, 16, 2, '#8d6630'); r(39, 56, 12, 2, '#8d6630'); r(35, 26, 2, 52, RED); r(7, 65, 58, 2, RED); r(32, 62, 8, 8, INK); r(33, 63, 6, 6, '#d6b04a'); r(35, 65, 2, 2, INK)
  },
  visitors(r, g) {                                            // everyone who came to see you, crossed out
    r(12, 9, 48, 78, INK); r(13, 10, 46, 76, '#7a4f2e'); r(13, 10, 46, 2, '#9c6b41'); r(17, 17, 38, 65, INK); r(18, 18, 36, 63, '#efe8d4'); r(27, 5, 18, 10, INK); r(28, 6, 16, 8, '#a9b0b2'); r(33, 2, 6, 5, INK); r(34, 3, 4, 4, '#a9b0b2'); r(22, 22, 22, 2, INK); for (let i = 0; i < 8; i++) { const w = 14+Math.round(12*rnd(i+3)); r(22, 30+i*6, w, 2, '#4b4038'); if (i < 7) r(20, 31+i*6, w+5, 1, RED) } r(48, 71, 3, 3, RED)
  },
  pass(r, g) {                                                // it knows where it is going
    r(33, 2, 6, 14, '#2f5a78'); r(10, 15, 52, 66, INK); r(11, 16, 50, 64, '#dfe6e6'); r(11, 16, 50, 12, '#2f6f92'); r(30, 19, 12, 3, INK); r(18, 33, 22, 26, INK); r(19, 34, 20, 24, '#b9c6c8'); r(25, 38, 8, 9, '#26323a'); r(21, 48, 16, 10, '#26323a'); for (let i = 0; i < 6; i++) r(50-i, 34+i, 1+i*2, 1, RED); r(48, 40, 5, 6, RED); for (let i = 0; i < 6; i++) r(45+i, 58-6+i, 11-i*2, 1, '#8b989b'); lines(r, 18, 64, 34, 3, 4, '#5b6a6e')
  },
  dispute(r, g) {                                             // denied, in advance
    r(10, 8, 52, 78, INK); r(11, 9, 50, 76, '#f1e6cf'); r(16, 14, 30, 3, INK); for (let i = 0; i < 6; i++) { r(16, 23+i*7, 5, 5, INK); r(17, 24+i*7, 3, 3, '#f1e6cf'); r(25, 25+i*7, 14+Math.round(14*rnd(i)), 1, '#6d6152') } g.save(); g.translate(37, 68); g.rotate(-.18); g.strokeStyle = RED; g.lineWidth = 2; g.strokeRect(-20, -7, 40, 14); g.fillStyle = RED; for (let i = 0; i < 6; i++) g.fillRect(-16+i*6, -3, 4, 7); g.restore()
  }
}
return ({el, parent, id, name, take, calm, sfx}) => new Promise(ok => {
  const cv = el('canvas', {width: W*4, height: H*4, role: 'img', 'aria-label': name}), g = cv.getContext('2d'), r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }; g.scale(4, 4); g.imageSmoothingEnabled = false; (draw[id] || draw.bill)(r, g)
  const motes = Array.from({length: calm.matches ? 0 : 14}, (_, i) => el('i', {style: `--a:${Math.round(rnd(i)*360)}deg;--d:${(2.4+rnd(i+9)*2.6).toFixed(2)}s;--w:${(-rnd(i+20)*5).toFixed(2)}s;--r:${Math.round(90+rnd(i+31)*70)}px`})), go = el('button', {textContent: take}), o = el('div', {className: 'find'+(calm.matches ? ' still' : ''), role: 'dialog', 'aria-label': name}, el('div', {className: 'halo'}), ...motes, el('div', {className: 'rise'}, el('div', {className: 'float'}, el('div', {className: 'turn'}, cv))), el('p', {textContent: name}), go)
  parent.append(o); sfx('restore', 1.5); setTimeout(() => o.isConnected && go.focus({preventScroll: true}), calm.matches ? 0 : 900); let done = false
  go.onclick = () => { if (done) return; done = true; sfx('plastic', 1.4); o.classList.add('taken'); setTimeout(() => { o.remove(); ok() }, calm.matches ? 60 : 480) }
})
})()
