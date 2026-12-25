// Level 2's levers (KC, 2026-12-25): a logic gate game. Three rows of switches, each running through gates to a light. Light all three and the big switch can be thrown. You only get so many flips an attempt; run out and the board goes back to how it was.
// Levers.make(tier) invents a board that can be solved, tier 0 (first lever) to 4 (last). Levers.play(o, ok, {...}) puts it on the screen and gives back true once the big switch is thrown.
window.Levers = (() => {
// ---- values to tweak, one for each lever in the order they are done ----
const TIERS = [                                 // switches per row; gates it may use; fewest flips the answer needs [least, most]; flips you get beyond that; how many pairs of switches move together
  {switches: 2, gates: ['AND', 'OR', 'XOR'],                 need: [3, 4], extra: 2, linked: 0},
  {switches: 3, gates: ['AND', 'OR', 'XOR'],                 need: [4, 5], extra: 2, linked: 0},
  {switches: 3, gates: ['AND', 'XOR', 'NAND', 'NOR'],        need: [4, 5], extra: 1, linked: 1},
  {switches: 4, gates: ['AND', 'OR', 'XOR', 'NAND', 'NOR'],  need: [5, 6], extra: 1, linked: 1},
  {switches: 4, gates: ['AND', 'XOR', 'NAND', 'NOR', 'XNOR'], need: [5, 7], extra: 1, linked: 2}]
const GATES = {AND: [(a, b) => a && b, 'both on'], OR: [(a, b) => a || b, 'one or both on'], XOR: [(a, b) => a !== b, 'only one on'], NAND: [(a, b) => !(a && b), 'anything but both'], NOR: [(a, b) => !(a || b), 'both off'], XNOR: [(a, b) => a === b, 'both the same']}
// ------------------------------
const R = Math.random, any = a => a[Math.floor(R()*a.length)]
// a row's signal runs left to right: the first two switches meet at the first gate, and every later switch joins at the next one
const run = (gates, on) => { let v = on[0]; return gates.map((g, i) => v = !!GATES[g][0](!!v, !!on[i+1])) }
const lit = (b, at) => b.rows.map((g, r) => run(g, b.slots(r).map(i => at >> i & 1)).at(-1))
function fewest(b, from) {                      // the shortest way to light everything, by trying everything. Gives back the switches to flip
  const seen = new Map([[from, null]]); let edge = [from]; while (edge.length) { const next = []; for (const s of edge) { if (lit(b, s).every(Boolean)) { const way = []; for (let q = s; seen.get(q); q = seen.get(q)[0]) way.unshift(seen.get(q)[1]); return way } b.moves.forEach((m, i) => { const t = s^m; if (!seen.has(t)) { seen.set(t, [s, i]); next.push(t) } }) } edge = next } return null
}
function make(tier) {
  const T = TIERS[Math.max(0, Math.min(4, tier))], n = T.switches; for (let tries = 0; ; tries++) {
    const b = {tier, n, rows: [0, 1, 2].map(() => Array.from({length: n-1}, () => any(T.gates))), slots: r => Array.from({length: n}, (_, i) => r*n+i), tags: {}}; if (new Set(b.rows.flat()).size < Math.min(3, T.gates.length)) continue
    b.moves = Array.from({length: n*3}, (_, i) => 1 << i); const free = [0, 1, 2].flatMap(r => b.slots(r).map(i => [r, i])); let ok = true
    for (let k = 0; k < T.linked; k++) { const a = any(free), c = any(free.filter(q => q[0] !== a[0] && !b.tags[q[1]])); if (!c || b.tags[a[1]]) { ok = false; break } b.tags[a[1]] = b.tags[c[1]] = 'AB'[k]; b.moves[a[1]] = b.moves[c[1]] = 1 << a[1] | 1 << c[1] } if (!ok) continue
    b.start = Math.floor(R()*2**(n*3)); if (lit(b, b.start).some(Boolean)) continue; const way = fewest(b, b.start); if (!way || way.length < T.need[0] || way.length > T.need[1]) continue; return Object.assign(b, {way, flips: way.length+T.extra})
  }
}
// ---- the look: enamel, and the lab's blue lines ----
const W = 360, H = 110, X = (n, i) => n < 4 ? 34+i*(n < 3 ? 104 : 88) : 27+i*70, GX = (n, k) => X(n, k+1)+(n < 4 ? 40 : 35), LAMP = 332, Y = 30
const shape = (k, x) => { const p = {AND: 'M-17-14H-1A14 14 0 0 1-1 14H-17Z', OR: 'M-19-14Q3-14 16 0Q3 14-19 14Q-10 0-19-14Z'}, base = /N?AND/.test(k) ? 'AND' : 'OR'; return `<g transform="translate(${x} ${Y})"><path class="body" d="${p[base]}"/>${/X/.test(k) ? '<path class="arc" d="M-24-14Q-15 0-24 14"/>' : ''}${/^(NAND|NOR|XNOR)$/.test(k) ? `<circle class="body" cx="${base === 'AND' ? 17 : 19}" cy="0" r="3.4"/>` : ''}</g>` }
const key = k => `<svg viewBox="-28 -18 54 36" aria-hidden="true"><g transform="translate(0 ${-Y})">${shape(k, 0)}</g></svg>`
function play(o, ok, {el, wait, sfx, calm, board: b, area}) {
  let at = b.start, left = b.flips, busy = false, done = false; const used = [...new Set(b.rows.flat())], count = el('div', {className: 'flips', role: 'status'}), word = el('p', {className: 'word'}), rows = b.rows.map(() => el('div', {className: 'gates'})), big = el('button', {className: 'big', 'aria-label': 'Main switch', innerHTML: '<svg viewBox="0 0 120 150" aria-hidden="true"><rect class="slab" x="14" y="6" width="92" height="138" rx="5"/><g class="clip"><rect x="34" y="20" width="12" height="20"/><rect x="74" y="20" width="12" height="20"/><rect x="34" y="112" width="12" height="20"/><rect x="74" y="112" width="12" height="20"/></g><g class="arm"><rect x="37" y="22" width="6" height="56"/><rect x="77" y="22" width="6" height="56"/><rect x="33" y="28" width="54" height="9"/><rect class="grip" x="51" y="2" width="18" height="40" rx="4"/></g><g class="clip"><rect x="30" y="70" width="20" height="14" rx="3"/><rect x="70" y="70" width="20" height="14" rx="3"/></g></svg>'})
  const toggles = []; b.rows.forEach((g, r) => { const lines = el('div', {className: 'wires'}); rows[r].append(lines, ...b.slots(r).map((i, k) => toggles[i] = el('button', {className: 'flip', style: `left:${X(b.n, k)/W*100}%`, onclick: () => flip(i)}, el('i'), ...(b.tags[i] ? [el('b', {textContent: b.tags[i]})] : [])))) })
  function draw() {
    const on = lit(b, at); b.rows.forEach((g, r) => { const v = b.slots(r).map(i => at >> i & 1), out = run(g, v), w = (d, live) => `<path class="wire${live ? ' live' : ''}" d="${d}"/>`; let s = w(`M${X(b.n, 0)} 78V${Y-7}H${GX(b.n, 0)-14}`, v[0])
      g.forEach((q, k) => { const x = GX(b.n, k), end = k === g.length-1; s += w(`M${X(b.n, k+1)} 78V${Y+7}H${x-14}`, v[k+1])+(end ? w(`M${x+15} ${Y}H${LAMP-15}`, out[k]) : w(`M${x+15} ${Y}H${x+22}V${Y-7}H${GX(b.n, k+1)-14}`, out[k])) }); g.forEach((q, k) => { s += `<g class="${out[k] ? 'yes' : ''}">${shape(q, GX(b.n, k))}<text x="${GX(b.n, k)}" y="${Y+28}">${q}</text></g>` })
      rows[r].firstChild.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}<circle class="bezel" cx="${LAMP}" cy="${Y}" r="17"/><circle class="lamp${on[r] ? ' on' : ''}" cx="${LAMP}" cy="${Y}" r="12"/></svg>`; rows[r].classList.toggle('on', on[r]); b.slots(r).forEach((i, k) => { toggles[i].setAttribute('aria-pressed', !!v[k]); toggles[i].setAttribute('aria-label', `Row ${r+1}, switch ${k+1}, ${v[k] ? 'on' : 'off'}${b.tags[i] ? ', linked '+b.tags[i] : ''}. Row light ${on[r] ? 'on' : 'off'}`) }) })
    count.replaceChildren(el('span', {textContent: 'FLIPS'}), ...Array.from({length: b.flips}, (_, i) => el('i', {className: i < left ? 'have' : ''}))); count.setAttribute('aria-label', `${left} flips left`); const all = on.every(Boolean); big.disabled = !all || done; o.classList.toggle('ready', all); return all
  }
  async function flip(i) {
    if (busy || done || left < 1) return; const was = lit(b, at); at ^= b.moves[i]; left--; const now = lit(b, at), all = draw(); sfx('button_press', 1.1); if (now.some((v, r) => v && !was[r])) sfx('success', .6)
    if (all) { word.textContent = 'Circuit complete.'; busy = true; sfx('mechanical_unlock', 1.2); big.focus({preventScroll: true}); return } word.textContent = ''
    if (left < 1) { busy = true; word.textContent = 'Out of flips. The board has been returned to its original condition.'; o.classList.add('dead'); sfx('rejection', 1.3); await wait(calm.matches ? 1.2 : 1.5); if (!o.isConnected) return; at = b.start; left = b.flips; o.classList.remove('dead'); sfx('plastic', 1.1); draw(); busy = false }
  }
  big.onclick = async () => { if (big.disabled) return; done = true; big.disabled = true; o.classList.add('thrown'); sfx('mechanical_unlock', 1.6); sfx('dub', 1.4); await wait(calm.matches ? .3 : .75); ok(true) }
  const quit = el('button', {className: 'quit', textContent: 'Step back', onclick: () => { if (!done) { sfx('cursor_click'); ok(false) } }})
  o.append(el('div', {className: 'boards'}, el('div', {className: 'top'}, el('h2', {textContent: area}), count), ...rows, el('ul', {className: 'key'}, ...used.map(k => el('li', {innerHTML: `${key(k)}<span><b>${k}</b> ${GATES[k][1]}</span>`})), ...(Object.keys(b.tags).length ? [el('li', {className: 'link', textContent: 'Switches with the same letter move together.'})] : [])), el('div', {className: 'base'}, big, el('div', {}, word, quit))))
  draw(); word.textContent = 'Light all three. Then throw the switch.'; toggles[0].focus({preventScroll: true})
  o.onkeydown = e => { const i = toggles.indexOf(document.activeElement), d = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -b.n, ArrowDown: b.n}[e.key]; if (d && i >= 0) { e.preventDefault(); toggles[(i+d+toggles.length)%toggles.length].focus({preventScroll: true}) } }
  window.__board = {b, toggles, big, get at() { return at }, get left() { return left }, get busy() { return busy }}; return () => quit.click()
}
return {TIERS, GATES, make, play, fewest, lit}
})()
