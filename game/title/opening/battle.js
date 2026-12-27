// Fights, laid out like KC's battle pictures: the enemy, your own hands, and Act / Guard / Item / Flee.
// Each patient fights their own way, from their biographies:
//   Mara finishes patterns. Three in a row and the appendage corrects something. A wrong one builds pressure inside her.
//   Daniel calculates. A wrong answer stays with him as burden, and the next right one hands all of it over.
//   Morgan testifies. A right answer withdraws the enemy's reason to exist, or shelters her. A contradiction suspends her.
// Names, numbers, statuses, items and questions are in battle/combat.json.
window.Battle = ({el, wait, sfx, music, art, calm, beat, star}) => {
const show_ = window.Stage?.({art, calm, el, beat})          // the moving picture: stage.js
const R = Math.random, int = (a, b) => a+Math.floor(R()*(b-a+1)), pick = a => a[Math.floor(R()*a.length)], mix = a => { a = [...a]; for (let i = a.length-1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }
const asked = (words, right, wrong) => { const o = mix([right, ...wrong]); return {words, options: o, answer: o.indexOf(right)} }

// ---- the three kinds of question; tier 0 to 2 ----
function sums(t) {
  const near = (n, ...d) => { const s = new Set(); for (const x of mix(d)) if (x && n+x !== n && s.size < 2) s.add(n+x); return [...s].map(String) }
  if (t === 0) { const k = int(0, 2), a = int(2, 6), x = int(2, 9), b = int(1, 9)
    if (k === 0) return asked([`${a}x + ${b} = ${a*x+b}`, 'x = ?'], String(x), near(x, -2, -1, 1, 2))
    if (k === 1) return asked([`${a} × ${x} + ${b} = ?`], String(a*x+b), near(a*x+b, -a, a, 1, -2, 10))
    return asked([`${a*x} ÷ ${a} + ${b} = ?`], String(x+b), near(x+b, 1, -1, 2, a)) }
  if (t === 1) { const k = int(0, 2)
    if (k === 0) { const c = int(2, 4), a = c+int(1, 4), x = int(3, 9), b = int(1, 9), d = (a-c)*x+b; return asked([`${a}x + ${b} = ${c}x + ${d}`, 'x = ?'], String(x), near(x, -2, -1, 1, 2, 3)) }
    if (k === 1) { const p = pick([15, 20, 25, 30, 35, 40, 60, 75]), n = int(2, 12)*20, r = p*n/100; return asked([`${p}% of ${n}`, '= ?'], String(r), near(r, 4, -4, 6, 10, -2)) }
    const a = int(6, 14), b = int(3, 30); return asked([`${a}² − ${b} = ?`], String(a*a-b), near(a*a-b, 10, -10, 2, -2, a)) }
  const k = int(0, 2)
  if (k === 0) { const p = int(2, 8), q = p+int(1, 6); return asked([`x² − ${p+q}x + ${p*q} = 0`, 'larger x = ?'], String(q), near(q, p-q, 1, -1, 2)) }
  if (k === 1) { const x = int(4, 12), y = int(2, x-1); return asked([`x + y = ${x+y}`, `x − y = ${x-y}`, 'x × y = ?'], String(x*y), near(x*y, x, -x, y, -y, 2)) }
  const a = int(2, 9), d = int(2, 6), n = int(8, 12), s = n*(2*a+(n-1)*d)/2; return asked([`${a} + ${a+d} + ${a+2*d} + … + ${a+(n-1)*d}`, `${n} numbers. Total = ?`], String(s), near(s, d*2, -d*2, a+d, n))
}
const SHAPES = ['M12 34V10l18 8-18 8', 'M10 10h9v17h15v8H10z', 'M22 8l12 26H10z M22 20a4 4 0 110 .1', 'M8 14h28v7H26v15h-8V21H8z'], TURNS = ['up', 'right', 'down', 'left']
const tile = q => `<svg viewBox="0 0 44 44" aria-hidden="true"><g transform="rotate(${q.turn*90} 22 22)"><path d="${SHAPES[q.shape]}" fill="${q.full ? '#e9dcc0' : 'none'}" stroke="#e9dcc0" stroke-width="2.6" fill-rule="evenodd"/></g>${Array.from({length: q.dots || 0}, (_, i) => `<circle cx="${7+i*7}" cy="40" r="2.4" fill="#d0493a"/>`).join('')}</svg>`
const told = q => `${['flag', 'hook', 'wedge', 'post'][q.shape]} ${TURNS[q.turn]}${q.full ? ', filled' : ''}${q.dots ? ', '+q.dots+' marks' : ''}`
function pattern(t) {
  const same = (a, b) => ['shape', 'turn', 'full', 'dots'].every(k => (a[k] || 0) === (b[k] || 0)), shape = int(0, 3), s = int(0, 3), step = pick([1, 3]); let row, right, grid = false
  if (t === 0) { const k = int(0, 1), at = i => k ? {shape, turn: s, full: false, dots: i+1} : {shape, turn: (s+i*step)%4, full: false}; row = [0, 1, 2].map(at); right = at(3) }
  else if (t === 1) { const f = int(0, 1), k = int(0, 1), at = i => ({shape: k ? (shape+i%2)%4 : shape, turn: (s+i*step)%4, full: (i+f)%2 === 1, dots: 0}); row = [0, 1, 2, 3].map(at); right = at(4) }
  else { grid = true; const a = mix([0, 1, 2, 3]).slice(0, 3), at = (r, c) => ({shape: a[(r+c)%3], turn: (s+c*step)%4, full: r === 1, dots: r+1}); row = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => at(r, c))); right = row.pop() }
  const wrong = [], tries = mix([q => ({...q, turn: (q.turn+2)%4}), q => ({...q, turn: (q.turn+1)%4}), q => ({...q, turn: (q.turn+3)%4}), ...(t ? [q => ({...q, full: !q.full}), q => ({...q, shape: (q.shape+1)%4})] : []), ...(right.dots ? [q => ({...q, dots: q.dots === 4 ? 3 : q.dots+1}), q => ({...q, dots: Math.max(1, q.dots-1)})] : [])])
  for (const f of tries) { const q = f(right); if (wrong.length < 3 && !same(q, right) && !wrong.some(o => same(o, q))) wrong.push(q) }
  const o = mix([right, ...wrong]); return {words: ['Finish the pattern.'], row, grid, tiles: true, options: o, answer: o.indexOf(right)}
}
let left = [[], [], []]
const testimony = (t, bank) => { left[t].length || (left[t] = mix(bank[t])); const [q, right, ...wrong] = left[t].pop(); return asked([q], right, wrong) }

// ---- levels ----
const next = (my, C) => C.tuning.first_level+(my.level-1)*C.tuning.each_level
function levelUp(my, C) { const T = C.tuning; my.level++; my.maximum_vitality += T.level_vitality; my.current_vitality = Math.min(my.maximum_vitality, my.current_vitality+Math.round(my.maximum_vitality/2)); my.maximum_focus += T.level_focus; my.current_focus = my.maximum_focus; for (const k of ['containment', 'burden', 'doubt']) my[k] += k === my.gift ? 2 : 1 }

// The fight music, or the same notes backwards: by luck, but never the same one three times running. Level 2's own enemies have level 2's battle music; level 1's keep theirs wherever you meet them (KC)
let tunes = []; const tune = E => { if (E.floor === 3) return 'orders'; if (E.floor > 1 || E.room === 'lab') return 'weight'; const [a, b] = tunes, back = a !== undefined && a === b ? !a : Math.random() < .5; tunes = [back, a]; return 'battle'+(back ? '_back' : '') }

// ---- a fight. Gives back 'won', 'lost' or 'fled' ----
async function fight({s, sig, my, who, id, layer, C, room, keep = 0, picture = null}) {
  const E = C.enemies[id], T = C.tuning, foe = {hp: E.hp, full: E.hp, held: false}, st = {streak: 0, carry: 0, shelter: 0, turns: 0, glass: 0, again: false, suspended: 0, guard: false, slip: 0, opinion: false, bleed: 1, way: 'Withdraw', hid: false, part: null, second: false, table: null, taken: []}, has = k => my.status.includes(k), low = who.toLowerCase(), VERB = {Mara: 'Complete', Daniel: 'Calculate', Morgan: 'Recall'}[who]
  const song = tune(E); music(song); sfx('damage', .9); window.__fight = {foe, name: E.name}
  return layer('battle', (o, done) => {
    const S = show_({who, id, boss: id === 'boss', my, foe, full: E.hp, room: E.room || room}), stage = Math.floor(my.fit/25)
    const plate = el('span', {textContent: E.titles ? E.titles[0][1] : E.name}), hp = el('i'), pop = el('b', {className: 'pop'}), scene = el('div', {className: 'scene2'}, S.canvas, pop, el('div', {className: 'plaque'}, plate, el('div', {className: 'ehp'}, hp)))
    const stats = el('div', {className: 'stats'}), ask = el('div', {className: 'ask', role: 'status'}), row = el('div', {className: 'acts'}), clock = el('i'), timer = el('div', {className: 'timer', hidden: true}, clock)
    o.append(scene, el('div', {className: 'desk2'}, stats, el('div', {className: 'side'}, ask, timer), row), ...(my.gold ? [star()] : []))          // the gold star, for having looked at everything (KC)
    const show = () => { hp.style.width = foe.hp/foe.full*100+'%'; const f = my.current_vitality/my.maximum_vitality; stats.classList.toggle('low', f < .26)
      const extra = who === 'Mara' ? ['Closure', st.streak+' / '+T.mara_streak] : who === 'Daniel' ? ['Carried', st.carry] : ['Shelter', st.shelter]
      stats.replaceChildren(el('strong', {textContent: who}), ...[['Vitality', my.current_vitality+'/'+my.maximum_vitality], ['Focus', my.current_focus], ['FIT', my.fit+'%'], extra, ...(st.table === null ? [] : [['Table', '▮'.repeat(Math.max(0, st.table))+'▯'.repeat(Math.max(0, E.second.table+1-st.table))]])].map(([a, b]) => el('p', {}, a, el('span', {textContent: b}))), ...my.status.map(k => el('em', {textContent: C.statuses[k]?.name || k, style: `--ill:${C.statuses[k]?.color}`}))) }
    const say = (...t) => { ask.replaceChildren(...t.map(x => el('p', {textContent: x}))) }, tell = async (secs, ...t) => { say(...t); await wait(secs, sig) }
    const move = (n, f, ms) => { if (!calm.matches) n.animate(f, {duration: ms, easing: 'ease-out'}) }, desk = () => move(o.querySelector('.desk2'), [{transform: 'translate(5px,4px)'}, {transform: 'translate(-4px,-2px)'}, {transform: 'none'}], 240)
    const number = (n, mine) => { pop.textContent = (n > 0 ? '+' : '-')+Math.abs(n); pop.className = 'pop now '+(mine ? 'mine ' : '')+(n > 0 ? 'good' : ''); pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '' }
    const choose = (nodes, box, start = 0) => new Promise((ok, no) => {                       // buttons, arrow keys or a finger
      const end = i => { box.onkeydown = null; nodes.forEach(b => b.disabled = true); ok(i) }; nodes.forEach((b, i) => b.onclick = () => { sfx('button_press'); end(i) }); box.end = end; nodes[start]?.focus({preventScroll: true}); sig.addEventListener('abort', () => no(sig.reason), {once: true})
      box.onkeydown = e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key], on = nodes.filter(b => !b.disabled && !b.hidden), i = on.indexOf(document.activeElement); if (d) { e.preventDefault(); sfx('cursor_click', .6); on[(i+d+on.length)%on.length].focus() } } })
    const hurtFoe = async (n, pure) => { if (pure) foe.held = false; if (foe.held) { n = Math.ceil(n/2); foe.held = false } let line = ''; if (E.trait === 'glass' && st.glass < 3 && !pure) { n = Math.max(3, Math.round(n*.5)); st.glass++; line = st.glass === 3 ? 'The glass gives way.' : E.quirk; sfx('plastic', 1.6) } if (E.trait === 'slices' && n > T.slice && !pure) { n = T.slice; line = E.quirk } if (st.hid && !pure) { n *= E.behind; line = E.quirk; sfx('plastic', 1.6) } n = Math.min(foe.hp, Math.max(1, Math.round(n))); foe.hp -= n; sfx('morgan_plate', 1.6); number(-n); S.foeHit(n); show(); await wait(.7, sig); if (line && foe.hp > 0) await tell(.9, line) }
    const hurtMe = async n => { n = Math.max(1, Math.round(n)); const real = Math.min(n, my.current_vitality); my.current_vitality -= real; sfx('damage', 1.8); number(-n, true); S.meHit(n); desk(); show(); await wait(.65, sig); if (returned(my, C)) { sfx('restore', 1.8); S.heal(); desk(); show(); await tell(2.2, ...C.store.back) } }
    const caught = async k => { if (has(k)) return false; my.status.push(k); S.curse(); sfx('rejection', 1.2); show(); await tell(1.9, C.statuses[k].name, C.statuses[k].text); return true }

    async function act() {                               // false = changed your mind
      let t; for (;;) {
        const tiers = T.tiers.map((q, i) => { const b = el('button', {}, el('span', {textContent: q.name}), el('small', {textContent: q.focus ? `Focus ${q.focus}` : 'Free'})); b.disabled = q.focus > my.current_focus || (st.suspended > 0 && i === 2); return b }), back = el('button', {textContent: 'Back', className: who === 'Morgan' ? 'half' : ''}), way = who === 'Morgan' ? [el('button', {className: 'half', textContent: 'Aim: '+(st.way === 'Withdraw' ? 'Harm' : 'Shelter')})] : []
        if (way[0] && st.suspended) { st.way = 'Withdraw'; way[0].textContent = 'Suspended'; way[0].disabled = true }
        ask.replaceChildren(el('p', {textContent: VERB}), el('div', {className: 'tiers'}, ...tiers, ...way, back)); const i = await choose([...tiers, ...way, back], ask)
        if (i < 3) { t = i; break } if (way[0] && i === 3) { st.way = st.way === 'Withdraw' ? 'Shelter' : 'Withdraw'; continue } return false }
      const tier = T.tiers[t]; my.bill('act'); my.current_focus -= tier.focus; show()
      const q = who === 'Daniel' ? sums(t) : who === 'Mara' ? pattern(t) : testimony(t, C.morgan), n = q.options.length, seconds = (tier.seconds+my.doubt*T.doubt_seconds)*(has('review') ? 2/3 : 1)*(E.trait === 'clock' ? Math.max(.6, 1-.07*st.turns) : 1)+st.slip; st.slip = 0
      const buttons = q.options.map((v, i) => { const b = el('button', q.tiles ? {'aria-label': told(v)} : {textContent: v}); if (q.tiles) b.innerHTML = tile(v); b.dataset.i = i; return b }), black = has('incomplete') ? int(0, n-1) : -1; if (black >= 0) { buttons[black].textContent = '■■■■'; buttons[black].setAttribute('aria-label', 'Blacked out') }
      if (st.opinion) { st.opinion = false; const w = pick([...Array(n).keys()].filter(i => i !== q.answer)); buttons[w].hidden = true }
      const answers = el('div', {className: 'answers'+(q.tiles ? ' tiles' : who === 'Daniel' ? ' sums' : '')}, ...buttons), rows = q.row && el('div', {className: q.grid ? 'pat grid' : 'pat'}); if (rows) { rows.innerHTML = q.row.map(tile).join('')+'<b>?</b>'; rows.setAttribute('role', 'img'); rows.setAttribute('aria-label', 'Pattern: '+q.row.map(told).join('; ')) }
      ask.replaceChildren(el('p', {textContent: VERB}), ...q.words.map(x => el('p', {className: 'q', textContent: x})), ...(rows ? [rows] : []), answers); if (E.trait === 'fog') { answers.classList.add('fogged'); setTimeout(() => answers.classList.remove('fogged'), 3200) } timer.hidden = false; o.dataset.right = q.answer
      let t0 = performance.now(), then = t0; let swap = 3, tock = 0; const tick = setInterval(() => { const n0 = performance.now(); if (window.Dev?.open) t0 += n0-then; then = n0; const u = (performance.now()-t0)/1000; clock.style.width = Math.max(0, 1-u/seconds)*100+'%'; timer.classList.toggle('late', u > seconds*.7); if (u > seconds*.7 && Math.floor(u) !== tock) { tock = Math.floor(u); sfx('lub', 1) } if (has('outvoted') && u > swap) { swap += 3; const f = document.activeElement; answers.append(...mix(buttons)); if (buttons.includes(f)) f.focus({preventScroll: true}); sfx('cursor_click', .5) } if (u > seconds) ask.end?.(-1) }, 60)
      let i; try { i = await choose(buttons, ask) } finally { clearInterval(tick); timer.hidden = true }
      const right = i === q.answer; did = {k: 'act', t, right}; buttons[q.answer].hidden = false; if (black === q.answer) { q.tiles ? buttons[black].innerHTML = tile(q.options[black]) : buttons[black].textContent = q.options[black] } buttons.forEach((b, j) => b.classList.add(j === q.answer ? 'yes' : j === i ? 'no' : 'dim')); sfx(right ? 'success' : 'rejection'); await wait(right ? .7 : 1.5, sig)
      const surge = right && st.surge ? 2 : 1; if (right) st.surge = false
      const numb = right && st.numb ? st.numb : 1; if (right && st.numb) { st.numb = 0; if (st.way !== 'Shelter' || who !== 'Morgan') await tell(1, E.numb) }
      const power = numb*surge*tier.power*(1+my.burden*T.burden_power)*(1+stage*C.fit.stage_power)          // FIT: stronger, and easier to afflict
      const go = async special => { S.mine(t, special); sfx('tray', 1.1); await wait(S.LAND, sig) }
      if (right) {
        if (who === 'Daniel') { const c = st.carry; st.carry = 0; if (c) await tell(.9, 'The burden is transferred.'); await go(c > 0); await hurtFoe(power+c) }
        else if (who === 'Mara') { st.streak++; await go(); await hurtFoe(power); if (st.streak >= T.mara_streak && foe.hp > 0) { st.streak = 0; show(); await tell(.9, 'Closure. The appendage is authorized.'); await go(true); await hurtFoe(T.mara_bonus+my.burden) } }
        else if (st.way === 'Shelter') { st.shelter += Math.round(power*1.2); S.shelter(); sfx('restore'); show(); await tell(1, `Shelter holds for ${st.shelter}.`) } else { await go(); await hurtFoe(power); st.weak = true }
        if (who === 'Morgan' && st.suspended) st.suspended--
        if (st.table !== null && foe.hp > 0) { st.table = Math.min(E.second.table+1, st.table+(t === 2 ? 2 : 1)); S.near(1-st.table/(E.second.table+1)); sfx('daniel_step', 1.2); show() }          // a right answer pushes the table back out
      } else {
        if (who === 'Daniel') { st.carry = Math.min(T.daniel_carry_most, st.carry+T.daniel_carry+t*3); show(); await tell(1.1, i < 0 ? 'Out of time.' : 'Incorrect.', `The remainder stays with him: ${st.carry}.`) }
        else if (who === 'Mara') { st.streak = 0; await tell(.9, i < 0 ? 'Left unfinished.' : 'It does not close.', 'Pressure builds inside the suit.'); await hurtMe(T.mara_pressure+t) }
        else { st.suspended = T.morgan_suspended; st.shelter = 0; show(); await tell(1.2, i < 0 ? 'No testimony given.' : 'Contradictory testimony.', 'Permissions suspended.') }
      }
      if (!right && E.trait === 'marks' && my.current_vitality > 0) { sfx('pen_scratch', 1.3); await tell(.8, E.quirk); await hurtMe(7) }
      return true
    }
    async function unleash() {                           // the thing they carry, once in a long while (KC)
      const K = C.keepsakes; my.bill('item'); my.cool = K.rest; st.cooled = true; row.replaceChildren(); say(K[who]); music(''); sfx('mechanical_unlock', 1.4); S.keepsake(picture, keep); for (const [secs, n] of [[.5, 'lub'], [.45, 'dub'], [.4, 'lub'], [.3, 'dub'], [.25, who === 'Daniel' ? 'pen_scratch' : 'tray']]) { await wait(secs, sig); sfx(n, 1.8) } await wait(.35, sig)
      say(K[who], K.use[who]); sfx('damage', 2.6); await hurtFoe((K.power+K.each*(keep-1))*(1+my.burden*T.burden_power/2), true); music(song); await tell(.6, K.use[who]); return true
    }
    async function items() {
      if (has('clean')) { await tell(1.6, C.statuses.clean.text); return false }
      const own = Object.keys(my.items).filter(k => my.items[k] && (C.items[k].vitality || C.items[k].focus || C.items[k].cure || C.items[k].fight || C.items[k].gag)); if (!own.length) { await tell(1.1, 'Nothing here would help.'); return false }
      const b = own.map(k => el('button', {}, el('span', {textContent: C.items[k].name}), el('small', {textContent: 'x'+my.items[k]}))), back = el('button', {textContent: 'Back'}); ask.replaceChildren(el('p', {textContent: 'Item'}), el('div', {className: 'tiers bag'}, ...b, back)); const i = await choose([...b, back], ask); if (i >= own.length) return false
      my.bill('item'); const got = use(my, own[i], C, st); if (got.n) number(got.n, true); if (got.good) S.heal(); sfx(got.good ? 'restore' : 'paper_turn', 1.4); show(); await tell(1.4, ...got.lines); return !!(got.good || C.items[own[i]].gag)
    }
    async function copied() {                            // The Applicant: whatever you did last, it does
      const K = E.copy, d = did, T2 = d?.k === 'act' && d.right ? d.t : -1; foe.held = false; st.turns++; S.grow?.(Math.min(1, st.turns/7))
      if (d?.k === 'act' && !d.right) { S.mimic?.(); sfx('rejection', .8); return tell(1.4, ...K.wrong) }
      if (d?.k === 'guard') { foe.held = true; S.mimic?.(); S.hold(); sfx('plastic', 1.2); return tell(1.3, ...K.guard) }
      if (d?.k === 'keep') { S.mimic?.(); sfx('tray', .8); return tell(1.6, ...K.keep) }
      if (d?.k === 'item') { const a = Math.min(E.hp-foe.hp, K.heal); S.mimic?.(); if (a) { foe.hp += a; number(a); show() } sfx('restore', .8); return tell(1.4, ...K.item) }
      say(E.name, T2 >= 0 ? K.tiers[T2] : d ? K.flee : K.first); S.foeAct(T2 === 2 ? 'special' : 'hit'); await wait(.72, sig)
      let n = Math.max(1, Math.round(int(...E.damage)*(T2 >= 0 ? K.power[T2] : .6)*Math.max(.4, 1-my.containment*T.containment_soften)*(has('measured') ? 1.25 : 1)*(st.weak ? T.morgan_weaken : 1))); st.weak = false; if (st.shelter) { const a = Math.min(st.shelter, n); st.shelter -= a; n -= a; sfx('plastic', 1.5); show(); await tell(.8, `Shelter takes ${a}.`) }
      if (n) await hurtMe(n); if (T2 === 2 && my.current_vitality > 0) await caught(E.status)
    }
    // ---- level 3's bosses ----
    async function blow(m, line, kind, dmg = E.damage) {  // one hit of theirs, m times as hard as usual
      say(E.name, line); S.foeAct(kind); await wait(.72, sig); let n = Math.max(1, Math.round(int(...dmg)*m*Math.max(.4, 1-my.containment*T.containment_soften)*(has('measured') ? 1.25 : 1)*(st.guard ? .5 : 1)*(st.weak ? T.morgan_weaken : 1))); st.weak = false
      if (st.shelter) { const a = Math.min(st.shelter, n); st.shelter -= a; n -= a; sfx('plastic', 1.5); show(); await tell(.8, `Shelter takes ${a}.`) } if (n) await hurtMe(n); return my.current_vitality > 0
    }
    async function shielded() {                          // The Technician: leaning out, he can be hit. Behind the shield he hardly can, and then he presses the button
      if (!st.hid) { if (!await blow(E.look, E.hit, 'hit')) return; st.hid = true; S.pose('duck'); sfx('mechanical_unlock', 1.6); return tell(1.7, ...E.duck) }
      if (!await blow(E.press, E.special, 'special')) return; if (R() < T.status_chance) await caught(E.status); st.hid = false; S.pose(''); sfx('plastic', 1.2); await tell(1.1, E.out)
    }
    async function film() {                              // The Radiologist: he circles a part of you, and that is where the next one lands
      if (!st.part) { if (!await blow(E.read, E.hit, 'hit')) return; st.part = pick(E.parts.filter(q => q !== st.was)); S.pose('mark'); S.circle(); sfx('pen_scratch', 1.6); return tell(1.8, E.circle[0], E.circle[1].replace('{part}', st.part.name)) }
      const q = st.was = st.part; st.part = null; if (!await blow(q.power, q.line, 'special')) return; S.pose('')
      if (q.focus) { const a = Math.min(my.current_focus, st.guard ? Math.ceil(q.focus/2) : q.focus); if (a) { my.current_focus -= a; show(); await tell(.9, `Focus -${a}.`) } } if (q.hand && !st.guard) st.numb = q.hand; if (R() < T.status_chance) await caught(pick(E.statuses))
    }
    async function turning() {                           // and what he is under it
      const Q = E.second; st.second = true; st.part = null; st.numb = 0; row.replaceChildren(); music(''); S.quiet(true); S.pose('up'); sfx('damage', 1.6); await tell(2.6, ...E.turning[0])
      for (const [i, snd, secs] of [[1, 'plastic', 3.2], [2, 'morgan_plate', 2.6], [3, 'mechanical_unlock', 2.6]]) { S.pose('turn'+i); sfx(snd, 2.2); sfx('dub', 2); await tell(secs, ...E.turning[i]) }
      foe.full = Q.hp; foe.hp = 0; S.pose('bore'); S.quiet(false); sfx('damage', 2.4); music(song); for (let i = 1; i <= 14; i++) { foe.hp = Math.round(Q.hp*i/14); show(); await wait(.05, sig) } st.table = Q.table; S.near(1-st.table/(Q.table+1)); show(); await tell(1.4, Q.slide)
    }
    async function bore() {                              // the machine: the table takes you a step closer every turn
      const Q = E.second; st.table -= has('metal') && st.table > 1 ? 2 : 1; S.near(1-st.table/(Q.table+1)); show(); sfx('daniel_step', 1.6)
      if (st.table <= 0) { say(E.name, Q.special); await wait(.7, sig); S.bite(); if (!await blow(Q.bite, Q.special, 'bite', Q.damage)) return; if (R() < T.status_chance) await caught(pick(E.statuses)); st.table = Q.table; S.near(1-st.table/(Q.table+1)); S.pose('bore'); show(); return tell(1.3, Q.after) }
      const k = R() < Q.magnet && Q.pulls.find(k => my.items[k] > 0); if (k) { say(E.name, Q.pull); S.pose('open'); S.pull(); sfx('dub', 2); await wait(1, sig); my.items[k]--; st.taken.push(k); sfx('morgan_plate', 1.8); await tell(1.5, Q.gone.replace('{item}', C.items[k].name)); S.pose('bore') } else if (!await blow(Q.power, Q.hit, 'hit', Q.damage)) return
      if (st.table === 1) await tell(1, Q.near)
    }
    const returnAll = () => { const any = st.taken.length; for (const k of st.taken.splice(0)) my.items[k] = (my.items[k] || 0)+1; return any }
    let did = null                                       // what you did last, for something that copies you
    async function enemy() {
      if (E.trait === 'copy') return copied(); if (E.trait === 'shield') return shielded(); if (E.trait === 'film') return st.second ? bore() : film(); foe.held = false; let kind = R() < T.status_chance+stage*C.fit.stage_status ? 'special' : 'hit'; if (E.hold && R() < .18 && foe.hp < E.hp*.8) kind = 'hold'; if (kind === 'special' && !E.boss && has(E.status)) kind = 'hit'
      if (kind === 'hold') { foe.held = true; foe.hp = Math.min(E.hp, foe.hp+6); S.hold(); sfx('restore'); show(); return tell(1.5, E.hold, E.holds || 'She does not move. Your next hit does half.') }
      st.turns++; for (let again = E.trait === 'twice' ? 2 : 1; again-- && my.current_vitality > 0;) {
      say(E.name, kind === 'special' ? E.special : E.hit); S.foeAct(kind); await wait(.72, sig)
      const stare = E.trait === 'eyes' && st.turns%3 === 0
      let n = int(...E.damage)*(kind === 'special' ? .55 : 1)*(E.trait === 'study' ? 1+.14*(st.turns-1) : E.trait === 'duties' ? 1+.05*(st.turns-1) : 1)*(stare ? 2.1 : 1)*Math.max(.4, 1-my.containment*T.containment_soften)*(has('measured') ? 1.25 : 1)*(st.guard ? .5 : 1)*(st.weak ? T.morgan_weaken : 1); st.weak = false; n = Math.max(1, Math.round(n)); if (st.shelter) { const a = Math.min(st.shelter, n); st.shelter -= a; n -= a; sfx('plastic', 1.5); show(); await tell(.8, `Shelter takes ${a}.`) }
      if (n) await hurtMe(n); if (my.current_vitality <= 0) return
      if (again) { await tell(.5, E.quirk); continue }
      if (E.trait === 'even' && n > 1 && foe.hp < E.hp) { const a = Math.min(E.hp-foe.hp, Math.round(n/2)); foe.hp += a; number(a); sfx('restore', .8); show(); await tell(.9, E.quirk) }
      if (E.trait === 'sign') { const a = Math.min(my.money, 3+int(0, 3)); if (a) { my.money -= a; sfx('pen_scratch', 1.2); await tell(1, E.quirk, `Money -${a}.`) } }
      if (E.trait === 'hollow') { const a = Math.min(my.current_focus, 5); if (a) { my.current_focus -= a; show(); await tell(.9, E.quirk, `Focus -${a}.`) } }
      if (E.trait === 'study') await tell(.7, E.quirk)
      if (E.trait === 'duties' && E.titles[st.turns]) { const [line, title] = E.titles[st.turns]; plate.textContent = title; plate.classList.toggle('long', st.turns > 3); S.press?.(st.turns/(E.titles.length-1)); sfx('pen_scratch', 1.2); await tell(1.3, line) }          // her title grows, and so does what she does to you
      if (E.trait === 'eyes') S.look?.([0, .45, 1][st.turns%3])
      if (E.trait === 'eyes' && !stare) await tell(1.1, st.turns%3 === 2 ? 'The eyes are open.' : E.quirk, ...(st.turns%3 === 2 ? ['Brace yourself.'] : []))
      if ((E.trait === 'clock' || E.trait === 'fog') && st.turns === 1) await tell(1, E.quirk)
      if (E.trait === 'revise' && kind === 'special' && (who === 'Morgan' || st.streak || st.carry)) { st.streak = st.carry = st.shelter = 0; if (who === 'Morgan') st.suspended = Math.max(st.suspended, 1); show(); await tell(1.1, E.quirk) }
      }
      if (kind === 'special' && my.current_vitality > 0) await caught(E.boss ? pick(E.statuses || ['review', 'outvoted', 'incomplete']) : E.status)
    }
    (async () => {
      show(); await tell(1.3, E.start ? E.start : E.boss ? 'Your discharge requires her consent.' : `${E.name} would like a word.`)
      if (has('hold')) { await tell(1.4, C.statuses.hold.name, 'They go first.'); await enemy(); if (my.current_vitality <= 0) return lose() }
      for (;;) {
        st.guard = false; let used = false
        while (!used) {
          say('What will you do?'); const names = ['Act', 'Guard', 'Item', 'Flee'], b = names.map(n => el('button', {textContent: n})); if (E.boss) b[3].disabled = true; if (E.trait === 'grip' && st.turns) { b[1+st.turns%2].disabled = true; say(E.quirk, 'What will you do?') } if (keep) { const k = el('button', {className: 'keepsake'}, el('span', {textContent: C.keepsakes[who]}), el('small', {textContent: my.cool ? `Ready after ${my.cool} more ${my.cool === 1 ? 'win' : 'wins'}` : 'Ready'})); k.disabled = !!my.cool; b.push(k) } row.replaceChildren(...b); const i = await choose(b, row); b[i].classList.add('on')
          if (i) did = {k: ['', 'guard', 'item', 'flee', 'keep'][i]}; if (i === 0) used = await act(); else if (i === 1 && has('brave')) { await tell(1.4, C.statuses.brave.text) } else if (i === 1) { my.bill('guard'); st.guard = true; S.guard(); my.current_focus = Math.min(my.maximum_focus, my.current_focus+T.guard_focus); sfx('plastic'); show(); await tell(.8, 'You hold still.', `Focus +${T.guard_focus}.`); used = true } else if (i === 2) used = await items(); else if (i === 4) used = await unleash()
          else if (has('visiting')) await tell(1.5, C.statuses.visiting.text); else if (R() < T.flee_chance) { sfx('daniel_step', 1.4); S.run(); await tell(.9, 'You leave. This is noted.'); return done('fled') } else { await tell(1, 'The way out is occupied.'); used = true }
        }
        if (foe.hp <= 0 && E.trait === 'again' && !st.again) { st.again = true; S.back?.(); await wait(.9, sig); foe.hp = Math.round(E.hp*.4); show(); sfx('dub', 1.6); await tell(1.3, E.quirk) }
        if (foe.hp <= 0 && E.second && !st.second) { await turning(); continue }
        if (foe.hp <= 0) break; if (my.current_vitality <= 0) return lose()
        await wait(.25, sig); await enemy(); if (my.current_vitality <= 0) return lose()
        if (has('carried')) { await tell(.6, 'Carried Over'); await hurtMe(st.bleed++); if (my.current_vitality <= 0) return lose() }
      }
      // won
      if (my.cool && !st.cooled) my.cool--; music(''); sfx('success'); S.die(); row.replaceChildren()
      const money = int(...E.money), xp = has('unfiled') ? Math.ceil(E.xp/2) : E.xp, lines = [`XP +${xp}`]; my.xp += xp; my.money += money; if (money) lines.push(`Money +${money}`); if (E.drop && R() < E.drop[1]) { my.items[E.drop[0]] = (my.items[E.drop[0]] || 0)+1; lines.push(C.items[E.drop[0]].name, ...afflict(my, C, E.drop[0])); show() }
      await tell(E.trait === 'film' || E.trait === 'shield' ? 2.2 : 1.2, E.end); if (returnAll()) { sfx('tray', 1.6); await tell(1.6, E.second.back) } const go = async (...t) => { say(...t); const b = el('button', {textContent: 'Continue'}); row.replaceChildren(b); await choose([b], row); row.replaceChildren() }; await go(...lines)
      while (my.xp >= next(my, C)) { my.xp -= next(my, C); levelUp(my, C); sfx('restore', 1.6); show(); await go(`Level ${my.level}`, `Vitality +${T.level_vitality}, Focus +${T.level_focus}, ${my.gift[0].toUpperCase()+my.gift.slice(1)} +2`, 'Improvement has been recorded.') }
      done('won')
    })().catch(e => { if (!sig.aborted) { console.error(e); done('fled') } })
    async function lose() { returnAll(); music(''); row.replaceChildren(); S.fall(); o.classList.add('out'); await tell(1.8, 'Participation interrupted.'); done('lost') }
    window.__fight.end = () => { S.die(); done('fled') }; return () => {}
  }).finally(() => { if (!sig.aborted) music('room') })
}
// ---- using something, in a fight or from the chart ----
function use(my, k, C, st) {
  const q = C.items[k], half = my.status.includes('pending') ? .5 : 1; if (q.gag) return (!st && gamble(my, k, C)) || {lines: q.gag}
  if (q.level) { if (st) return {lines: ['Not while anyone is watching.']}; my.items[k]--; my.status.splice(0); for (let i = 0; i < q.level; i++) levelUp(my, C); my.current_vitality = my.maximum_vitality; my.current_focus = my.maximum_focus; return {lines: [`Level ${my.level}.`, 'All of your Vitality. All of your Focus.', 'It worked because you read the label.'], good: true} }
  if (q.fight) { if (!st) return {lines: ['This is for a fight.']}; my.items[k]--; if (q.fight === 'slip') st.slip = 15; else if (q.fight === 'surge') st.surge = true; else if (q.fight === 'shelter') { st.shelter += q.shelter; return {lines: [q.name, `Shelter ${st.shelter}.`], good: true} } else st.opinion = true; return {lines: [q.name, 'Applied to your next question.'], good: true} }
  if (q.mask) { my.items[k]--; my.mask = (my.mask || 0)+q.mask; return {lines: ['The gas can\u2019t reach you for a while.'], good: true} }
  if (q.dye) { my.items[k]--; my.dye = (my.dye || 0)+1; return {lines: ['It finds a vein by itself.', 'The next blockage will stay lit much longer.'], good: true} }
  if (q.hush) { my.items[k]--; my.hush = (my.hush || 0)+q.hush; return {lines: ['Everything goes a long way away.'], good: true} }
  if (q.cure > 1 && my.status.length) { my.items[k]--; const all = my.status.splice(0).map(s => C.statuses[s]?.name || s); return {lines: [all.join(', ')+' removed.'], good: true} }
  if (q.cure) { if (!my.status.length) return {lines: ['No negative status to remove.']}; my.items[k]--; const s = my.status.pop(); return {lines: [(C.statuses[s]?.name || s)+' removed.'], good: true} }
  const dud = () => my.status.includes('placebo') && R() < .5 && (my.items[k]--, true), NOTHING = {lines: ['Nothing happens.', 'You may be in the control group.'], good: true}
  if (q.vitality) { const n = Math.min(my.maximum_vitality-my.current_vitality, Math.round((q.full ? my.maximum_vitality : q.vitality)*half)); if (!n) return {lines: ['Your Vitality is already full.']}; if (dud()) return NOTHING; my.items[k]--; my.current_vitality += n; return {n, lines: [`Vitality +${n}.`], good: true} }
  if (q.focus) { const n = Math.min(my.maximum_focus-my.current_focus, Math.round((q.full ? my.maximum_focus : q.focus)*half)); if (!n) return {lines: ['Your Focus is already full.']}; if (dud()) return NOTHING; my.items[k]--; my.current_focus += n; return {n, lines: [`Focus +${n}.`], good: true} }
  return {lines: ['It has no use here.']}
}
const gain = (my, C, x) => { my.xp += x; let up = 0; while (my.xp >= next(my, C)) { my.xp -= next(my, C); levelUp(my, C); up++ } return up }
const returned = (my, C) => { if (my.current_vitality > 0 || my.deposit !== 1) return false; my.deposit = 2; my.current_vitality = Math.round(my.maximum_vitality*C.store.returns); return true }          // the jar you left some of yourself in
// The gamble (KC): once for each useless item, its first use may pay out. my.spent remembers which have had their chance, one bit each, in the order they stand in combat.json: new ones go last
function gamble(my, k, C) {
  const G = C.gamble, bit = 1 << Object.keys(C.items).filter(i => C.items[i].gag).indexOf(k); if ((my.spent || 0) & bit) return null; my.spent = (my.spent || 0) | bit; if (R() >= G.chance) return null
  const all = Object.entries(G.wins); let n = R()*all.reduce((a, [, w]) => a+w, 0); const what = all.find(([, w]) => (n -= w) < 0)[0], fill = () => { my.status.splice(0); my.current_vitality = my.maximum_vitality; my.current_focus = my.maximum_focus }
  if (what === 'level') { levelUp(my, C); fill(); return {lines: [...G.lines, `Level ${my.level}.`], good: true} }
  if (what === 'xp') { const x = Math.ceil(next(my, C)*.6); const lines = [...G.lines, `XP +${x}`]; if (gain(my, C, x)) lines.push(`Level ${my.level}.`); return {lines, good: true} }
  fill(); return {lines: [...G.lines, 'All of your Vitality. All of your Focus. Nothing is wrong with you.'], good: true}
}
// Useless items each leave a negative status on whoever picks them up ("gives" in combat.json)
const afflict = (my, C, k) => { const s = C.items[k].gives; if (!s || my.status.includes(s)) return []; my.status.push(s); return [`${C.statuses[s].name}. ${C.statuses[s].text}`] }
return {fight, use, afflict, levelUp, gain, returned, next, sums, pattern}
}
