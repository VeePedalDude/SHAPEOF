// What you find on the other side of a mirror comes up and floats in the middle of the screen until you take it (KC).
// Find({el, parent, id, name, take, calm, sfx, pic}) puts it there and resolves when it has been taken. pic is KC's picture of it, find/ID.webp (cut out by tools/opening/make_finds.py).
window.Find = (() => {
const rnd = i => { const v = Math.sin(i*91.7+4.1)*43758.5; return v-Math.floor(v) }
return ({el, parent, id, name, take, calm, sfx, pic}) => new Promise(async ok => {
  pic = pic || el('img', {}); pic.alt = name; pic.draggable = false; await Promise.race([pic.decode().catch(() => {}), new Promise(r => setTimeout(r, 4000))])   // never hold the game up for a picture
  const motes = Array.from({length: calm.matches ? 0 : 14}, (_, i) => el('i', {style: `--a:${Math.round(rnd(i)*360)}deg;--d:${(2.4+rnd(i+9)*2.6).toFixed(2)}s;--w:${(-rnd(i+20)*5).toFixed(2)}s;--r:${Math.round(90+rnd(i+31)*70)}px`})), go = el('button', {textContent: take}), o = el('div', {className: 'find'+(calm.matches ? ' still' : ''), role: 'dialog', 'aria-label': name}, el('div', {className: 'halo'}), ...motes, el('div', {className: 'rise'}, el('div', {className: 'float'}, el('div', {className: 'turn'}, pic))), el('p', {textContent: name}), go)
  parent.append(o); sfx('restore', 1.5); setTimeout(() => o.isConnected && go.focus({preventScroll: true}), calm.matches ? 0 : 900); let done = false
  go.onclick = () => { if (done) return; done = true; sfx('plastic', 1.4); o.classList.add('taken'); setTimeout(() => { o.remove(); ok() }, calm.matches ? 60 : 480) }
})
})()
