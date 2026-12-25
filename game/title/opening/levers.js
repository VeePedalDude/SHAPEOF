// Level 2's levers (KC, 2026-12-25): a logic gate game. Three rows of switches, wired through gates and into each other, with a light at the end of each. Light all three and the big switch can be thrown. You only get so many flips an attempt, and running out hurts.
// Levers.make(tier) invents a board that can be solved, tier 0 (first lever) to 4 (last). Levers.play(o, ok, {...}) puts it on the screen and gives back true once the big switch is thrown.
window.Levers = (() => {
// ---- values to tweak, one for each lever in the order they are done ----
const TIERS = [                                 // switches per row; gates it may use; crossed: rows that also need a signal from inside another row; nots: switches that work upside down; linked: pairs that move together
                                                // need: fewest flips the answer takes [least, most]; extra: flips you get beyond that; hurt: Vitality it takes when you run out
  {switches: 3, gates: ['AND', 'OR', 'XOR'],                 crossed: 1, nots: 0, linked: 0, need: [4, 5], extra: 2, hurt: 10},
  {switches: 4, gates: ['AND', 'OR', 'XOR', 'NAND'],         crossed: 2, nots: 1, linked: 0, need: [5, 6], extra: 2, hurt: 12},
  {switches: 4, gates: ['AND', 'XOR', 'NAND', 'NOR'],        crossed: 3, nots: 2, linked: 1, need: [5, 6], extra: 1, hurt: 14},
  {switches: 4, gates: ['AND', 'OR', 'XOR', 'NAND', 'NOR'],  crossed: 3, nots: 3, linked: 2, need: [6, 7], extra: 1, hurt: 16},
  {switches: 4, gates: ['AND', 'XOR', 'NAND', 'NOR', 'XNOR'], crossed: 3, nots: 4, linked: 3, need: [6, 8], extra: 1, hurt: 18}]
const GATES = {AND: [(a, b) => a && b, 'both on'], OR: [(a, b) => a || b, 'one or both on'], XOR: [(a, b) => a !== b, 'only one on'], NAND: [(a, b) => !(a && b), 'not both on'], NOR: [(a, b) => !(a || b), 'both off'], XNOR: [(a, b) => a === b, 'both the same']}
// ------------------------------
const any = a => a[Math.floor(Math.random()*a.length)], mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random()*i--); [a[i], a[j]] = [a[j], a[i]] } return a }
// what every wire carries. A row runs left to right: two switches meet at the first gate, each later switch joins at the next. A crossed row has one more gate, fed from the middle of another row
function flow(b, at) {
  const v = b.rows.map((q, r) => { const on = b.slots(r).map(i => !!(at >> i & 1)), sent = on.map((s, k) => s !== !!b.nots[b.slots(r)[k]]); let u = sent[0]; return {on, sent, mid: q.gates.map((g, k) => u = !!GATES[g][0](u, sent[k+1]))} })
  b.rows.forEach((q, r) => { v[r].fed = q.feed ? v[q.feed.row].mid[q.feed.gate] : null; v[r].lit = q.feed ? !!GATES[q.feed.by][0](v[r].mid.at(-1), v[r].fed) : v[r].mid.at(-1) }); return v
}
const lit = (b, at) => flow(b, at).map(v => v.lit)
const solved = (b, at) => { b.memo ||= new Int8Array(b.moves.length > 12 ? 1 << 15 : 1 << b.moves.length); return (b.memo[at] ||= lit(b, at).every(Boolean) ? 1 : -1) > 0 }
function fewest(b, from) {                      // the shortest way to light everything, by trying everything. Gives back the switches to flip
  const seen = new Map([[from, null]]); let edge = [from]; while (edge.length) { const next = []; for (const s of edge) { if (solved(b, s)) { const way = []; for (let q = s; seen.get(q); q = seen.get(q)[0]) way.unshift(seen.get(q)[1]); return way } b.moves.forEach((m, i) => { const t = s^m; if (!seen.has(t)) { seen.set(t, [s, i]); next.push(t) } }) } edge = next } return null
}
function make(tier) {
  tier = Math.max(0, Math.min(4, tier)); const T = TIERS[tier], n = T.switches; for (;;) {
    const b = {tier, n, hurt: T.hurt, nots: {}, tags: {}, slots: r => Array.from({length: n}, (_, i) => r*n+i), rows: [0, 1, 2].map(() => ({gates: Array.from({length: n-1}, () => any(T.gates)), feed: null}))}, spin = any([1, 2])
    for (const r of mix([0, 1, 2]).slice(0, T.crossed)) b.rows[r].feed = {row: (r+spin)%3, gate: Math.floor(Math.random()*(n-1)), by: any(T.gates)}
    if (new Set(b.rows.flatMap(q => q.gates)).size < 3) continue; for (const i of mix(Array.from({length: n*3}, (_, i) => i)).slice(0, T.nots)) b.nots[i] = true
    b.moves = Array.from({length: n*3}, (_, i) => 1 << i); let ok = true
    for (let k = 0; k < T.linked; k++) { const free = [0, 1, 2].flatMap(r => b.slots(r).filter(i => !b.tags[i]).map(i => [r, i])), a = any(free), c = any(free.filter(q => q[0] !== a[0])); if (!c) { ok = false; break } b.tags[a[1]] = b.tags[c[1]] = 'ABC'[k]; b.moves[a[1]] = b.moves[c[1]] = 1 << a[1] | 1 << c[1] } if (!ok) continue
    for (let go = 0; go < 6; go++) { b.start = Math.floor(Math.random()*2**(n*3)); if (lit(b, b.start).some(Boolean)) continue; const way = fewest(b, b.start); if (!way) break; if (way.length >= T.need[0] && way.length <= T.need[1]) return Object.assign(b, {way, flips: way.length+T.extra, at: b.start, left: way.length+T.extra}) }
  }
}
// ---- the look: enamel, and the lab's blue lines ----
const W = 360, H = 114, TALL = H*3+5, Y = 36, LAMP = 341, Z = 298, X = (n, i) => n < 4 ? 30+i*76 : 26+i*58, GX = (n, k) => X(n, k+1)+(n < 4 ? 38 : 31), COL = r => 254+r*8
const shape = (k, x, y) => { const p = {AND: 'M-17-13H-1A13 13 0 0 1-1 13H-17Z', OR: 'M-19-13Q3-13 16 0Q3 13-19 13Q-10 0-19-13Z'}, base = /N?AND/.test(k) ? 'AND' : 'OR'; return `<g transform="translate(${x} ${y})"><path class="body" d="${p[base]}"/>${/X/.test(k) ? '<path class="arc" d="M-24-13Q-15 0-24 13"/>' : ''}${/^(NAND|NOR|XNOR)$/.test(k) ? `<circle class="body" cx="${base === 'AND' ? 16 : 19}" cy="0" r="3.3"/>` : ''}</g>` }
const not = (x, y) => `<path class="body" d="M${x-7} ${y+6}H${x+7}L${x} ${y-6}Z"/><circle class="body" cx="${x}" cy="${y-9}" r="2.8"/>`
const key = k => `<svg viewBox="${k === 'NOT' ? '-16 -8 32 21' : '-28 -18 54 36'}" aria-hidden="true">${k === 'NOT' ? not(0, 6) : shape(k, 0, 0)}</svg>`
function drawing(b, v) {                        // the whole circuit as one picture. Wires that carry something are drawn last, on top
  const wires = [], parts = [], w = (d, live) => wires.push([!!live, d]), n = b.n
  b.rows.forEach((q, r) => { const y = r*H+Y, f = v[r], end = q.gates.length-1; b.slots(r).forEach((i, k) => { const x = X(n, k), top = k ? `V${y+7}H${GX(n, k-1)-14}` : `V${y-7}H${GX(n, 0)-14}`; if (b.nots[i]) { w(`M${x} ${y+46}V${y+34}`, f.on[k]); w(`M${x} ${y+18}${top}`, f.sent[k]); parts.push(`<g class="${f.sent[k] ? 'yes' : ''}">${not(x, y+27)}</g>`) } else w(`M${x} ${y+46}${top}`, f.on[k]) })
    q.gates.forEach((g, k) => { const x = GX(n, k); w(k < end ? `M${x+15} ${y}H${x+22}V${y-7}H${GX(n, k+1)-14}` : q.feed ? `M${x+15} ${y}H277V${y-7}H${Z-14}` : `M${x+15} ${y}H${LAMP-15}`, f.mid[k]); parts.push(`<g class="${f.mid[k] ? 'yes' : ''}">${shape(g, x, y)}<text x="${x}" y="${y+26}">${g}</text></g>`) })
    if (q.feed) { const p = q.feed, x = GX(n, p.gate)+22, from = p.row*H+Y, node = p.gate < end ? from-7 : from, c = COL(r); w(`M${x} ${node}V${from-24}H${c}V${y+7}H${Z-14}`, f.fed); parts.push(`<circle class="node${f.fed ? ' live' : ''}" cx="${x}" cy="${node}" r="3.6"/>`); w(`M${Z+15} ${y}H${LAMP-15}`, f.lit); parts.push(`<g class="${f.lit ? 'yes' : ''}">${shape(p.by, Z, y)}<text x="${Z}" y="${y+26}">${p.by}</text></g>`) }
    parts.push(`<circle class="bezel" cx="${LAMP}" cy="${y}" r="15"/><circle class="lamp${f.lit ? ' on' : ''}" cx="${LAMP}" cy="${y}" r="10.5"/>`) })
  return `<svg viewBox="0 0 ${W} ${TALL}" aria-hidden="true">${[1, 2].map(r => `<path class="rule" d="M0 ${r*H+3}H${W}"/>`).join('')}${wires.sort((a, c) => a[0]-c[0]).map(([live, d]) => `<path class="gap" d="${d}"/><path class="wire${live ? ' live' : ''}" d="${d}"/>`).join('')}${parts.join('')}</svg>`
}
function play(o, ok, {el, wait, sfx, calm, board: b, area, hurt, vitality}) {          // hurt(n) takes Vitality and says whether you are still standing. b.at and b.left stay with the board, so walking away doesn't undo anything
  let busy = false, done = false; const used = [...new Set([...b.rows.flatMap(q => [...q.gates, ...(q.feed ? [q.feed.by] : [])]), ...(Object.keys(b.nots).length ? ['NOT'] : [])])], count = el('div', {className: 'flips', role: 'status'}), word = el('p', {className: 'word', role: 'status'}), vit = el('p', {className: 'life'}), wires = el('div', {className: 'wires'}), big = el('button', {className: 'big', 'aria-label': 'Main switch', innerHTML: '<svg viewBox="0 0 120 150" aria-hidden="true"><rect class="slab" x="14" y="6" width="92" height="138" rx="5"/><g class="clip"><rect x="34" y="20" width="12" height="20"/><rect x="74" y="20" width="12" height="20"/><rect x="34" y="112" width="12" height="20"/><rect x="74" y="112" width="12" height="20"/></g><g class="arm"><rect x="37" y="22" width="6" height="56"/><rect x="77" y="22" width="6" height="56"/><rect x="33" y="28" width="54" height="9"/><rect class="grip" x="51" y="2" width="18" height="40" rx="4"/></g><g class="clip"><rect x="30" y="70" width="20" height="14" rx="3"/><rect x="70" y="70" width="20" height="14" rx="3"/></g></svg>'})
  const toggles = Array.from({length: b.n*3}, (_, i) => { const r = Math.floor(i/b.n); return el('button', {className: 'flip', style: `left:${X(b.n, i%b.n)/W*100}%;top:${(r*H+Y+58)/TALL*100}%`, onclick: () => flip(i)}, el('i'), ...(b.tags[i] ? [el('b', {textContent: b.tags[i]})] : [])) }), panel = el('div', {className: 'gates'}, wires, ...toggles, el('div', {className: 'puff'}))
  function draw() {
    const v = flow(b, b.at), all = v.every(q => q.lit); wires.innerHTML = drawing(b, v); toggles.forEach((q, i) => { const r = Math.floor(i/b.n), on = v[r].on[i%b.n]; q.setAttribute('aria-pressed', on); q.setAttribute('aria-label', `Row ${r+1}, switch ${i%b.n+1}, ${on ? 'on' : 'off'}${b.nots[i] ? ', inverted' : ''}${b.tags[i] ? ', linked '+b.tags[i] : ''}. Row light ${v[r].lit ? 'on' : 'off'}`) })
    count.replaceChildren(el('span', {textContent: 'FLIPS'}), ...Array.from({length: b.flips}, (_, i) => el('i', {className: i < b.left ? 'have' : ''}))); count.setAttribute('aria-label', `${b.left} flips left`); vit.textContent = 'Vitality '+vitality(); big.disabled = !all || done; o.classList.toggle('ready', all); return all
  }
  async function flip(i) {
    if (busy || done || b.left < 1) return; const was = lit(b, b.at); b.at ^= b.moves[i]; b.left--; const now = lit(b, b.at), all = draw(); sfx('button_press', 1.1); if (now.some((v, r) => v && !was[r])) sfx('success', .6)
    if (all) { word.textContent = 'Circuit complete.'; busy = true; sfx('mechanical_unlock', 1.2); big.focus({preventScroll: true}); return } word.textContent = b.left === 1 ? 'One flip left.' : ''
    if (b.left < 1) {
      busy = true; b.at = b.start; b.left = b.flips; const alive = hurt(b.hurt); word.textContent = `Out of flips. The board has objected. ${b.hurt} Vitality.`; vit.textContent = 'Vitality '+vitality(); o.classList.add('dead'); sfx('rejection', 1.3); sfx('damage', 1.5); sfx('vent', 1)
      await wait(calm.matches ? 1.4 : 1.8); if (!o.isConnected) return; if (!alive) return ok('down'); o.classList.remove('dead'); sfx('plastic', 1.1); draw(); busy = false
    }
  }
  big.onclick = async () => { if (big.disabled) return; done = true; big.disabled = true; o.classList.add('thrown'); sfx('mechanical_unlock', 1.6); sfx('dub', 1.4); await wait(calm.matches ? .3 : .75); ok(true) }
  const quit = el('button', {className: 'quit', textContent: 'Step back', onclick: () => { if (!done && !o.classList.contains('dead')) { sfx('cursor_click'); ok(false) } }})
  o.append(el('div', {className: 'boards'}, el('div', {className: 'top'}, el('h2', {textContent: area}), count), panel, el('ul', {className: 'key'}, ...used.map(k => el('li', {innerHTML: `${key(k)}<span><b>${k}</b> ${k === 'NOT' ? 'the opposite' : GATES[k][1]}</span>`})), ...(Object.keys(b.tags).length ? [el('li', {className: 'link', textContent: 'Same letter: they move together.'})] : [])), el('div', {className: 'base'}, big, el('div', {}, word, el('div', {className: 'pair'}, quit, vit)))))
  if (draw()) { busy = true; word.textContent = 'Circuit complete.' } else word.textContent = b.left < b.flips ? 'It is how you left it.' : 'Light all three. Then throw the switch.'; toggles[0].focus({preventScroll: true})
  o.onkeydown = e => { const i = toggles.indexOf(document.activeElement), d = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -b.n, ArrowDown: b.n}[e.key]; if (d && i >= 0) { e.preventDefault(); toggles[(i+d+toggles.length)%toggles.length].focus({preventScroll: true}) } }
  window.__board = {b, toggles, big, get at() { return b.at }, get left() { return b.left }, get busy() { return busy }}; return () => quit.click()
}
return {TIERS, GATES, make, play, fewest, lit}
})()
