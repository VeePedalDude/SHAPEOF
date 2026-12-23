// Fights, laid out like KC's battle pictures: the enemy, your own hands, and Act / Guard / Item / Flee.
// Each patient fights their own way, from their biographies:
//   Mara finishes patterns. Three in a row and the appendage corrects something. A wrong one builds pressure inside her.
//   Daniel calculates. A wrong answer stays with him as burden, and the next right one hands all of it over.
//   Morgan testifies. A right answer withdraws the enemy's reason to exist, or shelters her. A contradiction suspends her.
// Names, numbers, statuses, items and questions are in battle/combat.json.
window.Battle = ({el, wait, sfx, music, art, calm}) => {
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

// ---- a fight. Gives back 'won', 'lost' or 'fled' ----
async function fight({s, sig, my, who, id, layer, C}) {
  const E = C.enemies[id], T = C.tuning, foe = {hp: E.hp, held: false}, st = {streak: 0, carry: 0, shelter: 0, suspended: 0, guard: false, slip: 0, opinion: false, bleed: 1, way: 'Withdraw'}, has = k => my.status.includes(k), low = who.toLowerCase(), VERB = {Mara: 'Complete', Daniel: 'Calculate', Morgan: 'Recall'}[who], P = n => art['bt_'+n].src
  music('battle'); sfx('damage', .9)
  return layer('battle', (o, done) => {
    const room = el('img', {className: 'bg', src: P(E.boss ? 'boss' : 'room'), alt: ''}), en = el('img', {className: 'foe', src: P(E.boss ? 'boss' : id), alt: E.name, hidden: !!E.boss}), strike = el('img', {className: 'strike', alt: '', hidden: true}), bands = Math.min(2, Math.floor(my.fit/25))
    const hands = el('div', {className: 'hands '+low}, ...(who === 'Daniel' ? ['hand_daniel_l', 'hand_daniel_r'] : who === 'Mara' ? ['hand_mara'] : ['hand_morgan'+bands]).map((n, i) => el('img', {src: P(n), alt: '', className: i || who !== 'Daniel' ? 'r' : 'l'})))
    const hp = el('i'), pop = el('b', {className: 'pop'}), scene = el('div', {className: 'scene2'+(E.boss ? ' bossy' : '')}, room, en, strike, hands, pop, el('div', {className: 'plaque'}, el('span', {textContent: E.name}), el('div', {className: 'ehp'}, hp)))
    const stats = el('div', {className: 'stats'}), ask = el('div', {className: 'ask', role: 'status'}), row = el('div', {className: 'acts'}), clock = el('i'), timer = el('div', {className: 'timer', hidden: true}, clock)
    o.append(scene, el('div', {className: 'desk2'}, stats, el('div', {className: 'side'}, ask, timer), row))
    const show = () => { hp.style.width = foe.hp/E.hp*100+'%'; const f = my.current_vitality/my.maximum_vitality; stats.classList.toggle('low', f < .26)
      const extra = who === 'Mara' ? ['Closure', st.streak+' / '+T.mara_streak] : who === 'Daniel' ? ['Carried', st.carry] : ['Shelter', st.shelter]
      stats.replaceChildren(el('strong', {textContent: who}), ...[['Vitality', my.current_vitality+'/'+my.maximum_vitality], ['Focus', my.current_focus], ['FIT', my.fit+'%'], extra].map(([a, b]) => el('p', {}, a, el('span', {textContent: b}))), ...my.status.map(k => el('em', {textContent: C.statuses[k]?.name || k}))) }
    const say = (...t) => { ask.replaceChildren(...t.map(x => el('p', {textContent: x}))) }, tell = async (secs, ...t) => { say(...t); await wait(secs, sig) }
    const move = (n, f, ms) => { if (!calm.matches) n.animate(f, {duration: ms, easing: 'ease-out'}) }
    const number = (n, mine) => { pop.textContent = (n > 0 ? '+' : '-')+Math.abs(n); pop.className = 'pop now '+(mine ? 'mine ' : '')+(n > 0 ? 'good' : ''); pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '' }
    const choose = (nodes, box, start = 0) => new Promise((ok, no) => {                       // buttons, arrow keys or a finger
      const end = i => { box.onkeydown = null; nodes.forEach(b => b.disabled = true); ok(i) }; nodes.forEach((b, i) => b.onclick = () => { sfx('button_press'); end(i) }); box.end = end; nodes[start]?.focus({preventScroll: true}); sig.addEventListener('abort', () => no(sig.reason), {once: true})
      box.onkeydown = e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key], on = nodes.filter(b => !b.disabled && !b.hidden), i = on.indexOf(document.activeElement); if (d) { e.preventDefault(); sfx('cursor_click', .6); on[(i+d+on.length)%on.length].focus() } } })
    const hurtFoe = async n => { if (foe.held) { n = Math.ceil(n/2); foe.held = false } n = Math.min(foe.hp, Math.max(1, Math.round(n))); foe.hp -= n; sfx('morgan_plate', 1.6); number(-n); move(hands, [{transform: 'none'}, {transform: 'translate(-3%,-9%) scale(1.06)', offset: .3}, {transform: 'none'}], 420); move(E.boss ? room : en, [{filter: 'brightness(2.4) saturate(2)', translate: '10px 0'}, {translate: '-8px 0'}, {filter: 'none', translate: '0 0'}], 360); show(); await wait(.7, sig) }
    const hurtMe = async n => { n = Math.max(1, Math.round(n)); const real = Math.min(n, my.current_vitality); my.current_vitality -= real; sfx('damage', 1.8); number(-n, true); move(scene, [{transform: 'translate(8px,-6px)'}, {transform: 'translate(-7px,5px)'}, {transform: 'none'}], 260); scene.classList.add('red'); show(); await wait(.65, sig); scene.classList.remove('red') }
    const caught = async k => { if (has(k)) return false; my.status.push(k); sfx('rejection', 1.2); show(); await tell(1.9, C.statuses[k].name, C.statuses[k].text); return true }

    async function act() {                               // false = changed your mind
      let t; for (;;) {
        const tiers = T.tiers.map((q, i) => { const b = el('button', {}, el('span', {textContent: q.name}), el('small', {textContent: q.focus ? `Focus ${q.focus}` : 'Free'})); b.disabled = q.focus > my.current_focus || (st.suspended > 0 && i === 2); return b }), back = el('button', {textContent: 'Back', className: who === 'Morgan' ? 'half' : ''}), way = who === 'Morgan' ? [el('button', {className: 'half', textContent: 'Aim: '+(st.way === 'Withdraw' ? 'Harm' : 'Shelter')})] : []
        if (way[0] && st.suspended) { st.way = 'Withdraw'; way[0].textContent = 'Suspended'; way[0].disabled = true }
        ask.replaceChildren(el('p', {textContent: VERB}), el('div', {className: 'tiers'}, ...tiers, ...way, back)); const i = await choose([...tiers, ...way, back], ask)
        if (i < 3) { t = i; break } if (way[0] && i === 3) { st.way = st.way === 'Withdraw' ? 'Shelter' : 'Withdraw'; continue } return false }
      const tier = T.tiers[t]; my.current_focus -= tier.focus; show()
      const q = who === 'Daniel' ? sums(t) : who === 'Mara' ? pattern(t) : testimony(t, C.morgan), n = q.options.length, seconds = (tier.seconds+my.doubt*T.doubt_seconds)*(has('review') ? 2/3 : 1)+st.slip; st.slip = 0
      const buttons = q.options.map((v, i) => { const b = el('button', q.tiles ? {'aria-label': told(v)} : {textContent: v}); if (q.tiles) b.innerHTML = tile(v); b.dataset.i = i; return b }), black = has('incomplete') ? int(0, n-1) : -1; if (black >= 0) { buttons[black].textContent = '■■■■'; buttons[black].setAttribute('aria-label', 'Blacked out') }
      if (st.opinion) { st.opinion = false; const w = pick([...Array(n).keys()].filter(i => i !== q.answer)); buttons[w].hidden = true }
      const answers = el('div', {className: 'answers'+(q.tiles ? ' tiles' : who === 'Daniel' ? ' sums' : '')}, ...buttons), rows = q.row && el('div', {className: q.grid ? 'pat grid' : 'pat'}); if (rows) { rows.innerHTML = q.row.map(tile).join('')+'<b>?</b>'; rows.setAttribute('role', 'img'); rows.setAttribute('aria-label', 'Pattern: '+q.row.map(told).join('; ')) }
      ask.replaceChildren(el('p', {textContent: VERB}), ...q.words.map(x => el('p', {className: 'q', textContent: x})), ...(rows ? [rows] : []), answers); timer.hidden = false; o.dataset.right = q.answer
      const t0 = performance.now(); let swap = 3, tock = 0; const tick = setInterval(() => { const u = (performance.now()-t0)/1000; clock.style.width = Math.max(0, 1-u/seconds)*100+'%'; timer.classList.toggle('late', u > seconds*.7); if (u > seconds*.7 && Math.floor(u) !== tock) { tock = Math.floor(u); sfx('lub', 1) } if (has('outvoted') && u > swap) { swap += 3; const f = document.activeElement; answers.append(...mix(buttons)); if (buttons.includes(f)) f.focus({preventScroll: true}); sfx('cursor_click', .5) } if (u > seconds) ask.end?.(-1) }, 60)
      let i; try { i = await choose(buttons, ask) } finally { clearInterval(tick); timer.hidden = true }
      const right = i === q.answer; buttons[q.answer].hidden = false; if (black === q.answer) { q.tiles ? buttons[black].innerHTML = tile(q.options[black]) : buttons[black].textContent = q.options[black] } buttons.forEach((b, j) => b.classList.add(j === q.answer ? 'yes' : j === i ? 'no' : 'dim')); sfx(right ? 'success' : 'rejection'); await wait(right ? .7 : 1.5, sig)
      const power = tier.power*(1+my.burden*T.burden_power)
      if (right) {
        if (who === 'Daniel') { const c = st.carry; st.carry = 0; if (c) await tell(.9, 'The burden is transferred.'); await hurtFoe(power+c) }
        else if (who === 'Mara') { st.streak++; await hurtFoe(power); if (st.streak >= T.mara_streak && foe.hp > 0) { st.streak = 0; show(); await tell(.9, 'Closure. The appendage is authorized.'); await hurtFoe(T.mara_bonus+my.burden) } }
        else if (st.way === 'Shelter') { st.shelter += Math.round(power*1.2); sfx('restore'); show(); await tell(1, `Shelter holds for ${st.shelter}.`) } else { await hurtFoe(power); st.weak = true }
        if (who === 'Morgan' && st.suspended) st.suspended--
      } else {
        if (who === 'Daniel') { st.carry = Math.min(T.daniel_carry_most, st.carry+T.daniel_carry+t*3); show(); await tell(1.1, i < 0 ? 'Out of time.' : 'Incorrect.', `The remainder stays with him: ${st.carry}.`) }
        else if (who === 'Mara') { st.streak = 0; await tell(.9, i < 0 ? 'Left unfinished.' : 'It does not close.', 'Pressure builds inside the suit.'); await hurtMe(T.mara_pressure+t) }
        else { st.suspended = T.morgan_suspended; st.shelter = 0; show(); await tell(1.2, i < 0 ? 'No testimony given.' : 'Contradictory testimony.', 'Permissions suspended.') }
      }
      return true
    }
    async function items() {
      if (has('clean')) { await tell(1.6, C.statuses.clean.text); return false }
      const own = Object.keys(my.items).filter(k => my.items[k] && (C.items[k].vitality || C.items[k].focus || C.items[k].cure || C.items[k].fight || C.items[k].gag)); if (!own.length) { await tell(1.1, 'Nothing here would help.'); return false }
      const b = own.map(k => el('button', {}, el('span', {textContent: C.items[k].name}), el('small', {textContent: 'x'+my.items[k]}))), back = el('button', {textContent: 'Back'}); ask.replaceChildren(el('p', {textContent: 'Item'}), el('div', {className: 'tiers bag'}, ...b, back)); const i = await choose([...b, back], ask); if (i >= own.length) return false
      const got = use(my, own[i], C, st); if (got.n) number(got.n, true); sfx(got.good ? 'restore' : 'paper_turn', 1.4); show(); await tell(1.4, ...got.lines); return !!(got.good || C.items[own[i]].gag)
    }
    async function enemy() {
      foe.held = false; let kind = R() < T.status_chance ? 'special' : 'hit'; if (E.hold && R() < .18 && foe.hp < E.hp*.8) kind = 'hold'; if (kind === 'special' && !E.boss && has(E.status)) kind = 'hit'
      if (kind === 'hold') { foe.held = true; foe.hp = Math.min(E.hp, foe.hp+6); sfx('restore'); show(); return tell(1.5, E.hold, 'She does not move. Your next hit does half.') }
      say(E.name, kind === 'special' ? E.special : E.hit); if (E.boss) { strike.src = P(kind === 'special' ? 'boss_recount' : 'boss_line'); strike.hidden = false; move(strike, [{opacity: 0, transform: 'translateX(-50%) scale(.8)'}, {opacity: 1, transform: 'translateX(-50%) scale(1.04)'}], 260) } else move(en, [{transform: 'translateX(-50%)'}, {transform: 'translateX(-50%) scale(.95)', offset: .4}, {transform: 'translateX(-50%) translateY(5%) scale(1.22)', offset: .75}, {transform: 'translateX(-50%)'}], 760); await wait(.75, sig)
      let n = int(...E.damage)*(kind === 'special' ? .55 : 1)*Math.max(.4, 1-my.containment*T.containment_soften)*(has('measured') ? 1.25 : 1)*(st.guard ? .5 : 1)*(st.weak ? T.morgan_weaken : 1); st.weak = false; n = Math.max(1, Math.round(n)); if (st.shelter) { const a = Math.min(st.shelter, n); st.shelter -= a; n -= a; sfx('plastic', 1.5); show(); await tell(.8, `Shelter takes ${a}.`) }
      if (n) await hurtMe(n); strike.hidden = true; if (kind === 'special' && my.current_vitality > 0) await caught(E.boss ? pick(['review', 'outvoted', 'incomplete']) : E.status)
    }
    (async () => {
      show(); await tell(1.3, E.boss ? 'Your discharge requires her consent.' : `${E.name} would like a word.`)
      for (;;) {
        st.guard = false; let used = false
        while (!used) {
          say('What will you do?'); const names = ['Act', 'Guard', 'Item', 'Flee'], b = names.map(n => el('button', {textContent: n})); if (E.boss) b[3].disabled = true; row.replaceChildren(...b); const i = await choose(b, row); b[i].classList.add('on')
          if (i === 0) used = await act(); else if (i === 1) { st.guard = true; my.current_focus = Math.min(my.maximum_focus, my.current_focus+T.guard_focus); sfx('plastic'); show(); await tell(.8, 'You hold still.', `Focus +${T.guard_focus}.`); used = true } else if (i === 2) used = await items()
          else if (has('visiting')) await tell(1.5, C.statuses.visiting.text); else if (R() < T.flee_chance) { sfx('daniel_step', 1.4); await tell(.9, 'You leave. This is noted.'); return done('fled') } else { await tell(1, 'The way out is occupied.'); used = true }
        }
        if (foe.hp <= 0) break; if (my.current_vitality <= 0) return lose()
        await wait(.25, sig); await enemy(); if (my.current_vitality <= 0) return lose()
        if (has('carried')) { await tell(.6, 'Carried Over'); await hurtMe(st.bleed++); if (my.current_vitality <= 0) return lose() }
      }
      // won
      music(''); sfx('success'); move(E.boss ? room : en, [{opacity: 1, filter: 'none'}, {opacity: 0, filter: 'brightness(3) blur(6px)'}], 900); if (!E.boss) setTimeout(() => en.style.opacity = 0, 860); row.replaceChildren()
      const money = int(...E.money), lines = [`XP +${E.xp}`]; my.xp += E.xp; my.money += money; if (money) lines.push(`Money +${money}`); if (E.drop && R() < E.drop[1]) { my.items[E.drop[0]] = (my.items[E.drop[0]] || 0)+1; lines.push(C.items[E.drop[0]].name) }
      await tell(1.2, E.end); const go = async (...t) => { say(...t); const b = el('button', {textContent: 'Continue'}); row.replaceChildren(b); await choose([b], row); row.replaceChildren() }; await go(...lines)
      while (my.xp >= next(my, C)) { my.xp -= next(my, C); levelUp(my, C); sfx('restore', 1.6); show(); await go(`Level ${my.level}`, `Vitality +${T.level_vitality}, Focus +${T.level_focus}, ${my.gift[0].toUpperCase()+my.gift.slice(1)} +2`, 'Improvement has been recorded.') }
      const was = Math.floor(my.fit/25); my.fit = Math.min(100, my.fit+(E.boss ? T.fit_boss : T.fit_per_win)); if (Math.floor(my.fit/25) > was) { sfx('mechanical_unlock', 1.4); show(); await go(`FIT ${my.fit}%`, 'A red wristband has been issued.') }
      done('won')
    })().catch(e => { if (!sig.aborted) { console.error(e); done('fled') } })
    async function lose() { music(''); row.replaceChildren(); o.classList.add('out'); await tell(1.8, 'Participation interrupted.'); done('lost') }
    return () => {}
  }).finally(() => { if (!sig.aborted) music('room') })
}
// ---- using something, in a fight or from the chart ----
function use(my, k, C, st) {
  const q = C.items[k], half = my.status.includes('pending') ? .5 : 1; if (q.gag) return {lines: q.gag}
  if (q.fight) { if (!st) return {lines: ['This is for a fight.']}; my.items[k]--; if (q.fight === 'slip') st.slip = 15; else st.opinion = true; return {lines: [q.name, 'Applied to your next question.'], good: true} }
  if (q.cure) { if (!my.status.length) return {lines: ['No negative status to remove.']}; my.items[k]--; const s = my.status.pop(); return {lines: [(C.statuses[s]?.name || s)+' removed.'], good: true} }
  if (q.vitality) { const n = Math.min(my.maximum_vitality-my.current_vitality, Math.round(q.vitality*half)); if (!n) return {lines: ['Your Vitality is already full.']}; my.items[k]--; my.current_vitality += n; return {n, lines: [`Vitality +${n}.`], good: true} }
  if (q.focus) { const n = Math.min(my.maximum_focus-my.current_focus, Math.round(q.focus*half)); if (!n) return {lines: ['Your Focus is already full.']}; my.items[k]--; my.current_focus += n; return {n, lines: [`Focus +${n}.`], good: true} }
  return {lines: ['It has no use here.']}
}
return {fight, use, levelUp, next, sums, pattern}
}
