// Developer mode, for testing. Tap the title's logo five times to turn it on (or add #dev to the address); a DEV tab then sits on the left edge, everywhere.
// Note: write down what you notice; the game waits, and where you were goes with it. In KC's private copy the notes are saved where Claude can read them (collection "notes"). Anywhere else, Copy all.
// Jump: straight to any place, fight or scene. Cheats: the switches. Loaded before everything else, so its keys come first.
window.Dev = (() => {
const TAGS = ['Bug', 'Looks', 'Sound', 'Too hard', 'Too easy', 'Words', 'Idea'], KEEP = 'shape-dev', NAMES = ['Mara', 'Daniel', 'Morgan'], BUILD = new URL(document.currentScript.src).searchParams.get('v') || '?'
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e }, sleep = ms => new Promise(r => setTimeout(r, ms))
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(KEEP+k)) ?? d } catch { return d } }, keep = (k, v) => { try { localStorage.setItem(KEEP+k, JSON.stringify(v)) } catch {} }
let on = false, open = false, tab = 'Note', who = read('-who', 0), skip = null, notes = read('-notes', []), db = null, tag = '', draft = read('-draft', ''), fps = 60, message = ''
const cheat = {god: false, calm: false, fps: false}, faults = [], fail = t => { faults.push(String(t).slice(0, 200)); if (faults.length > 5) faults.shift() }
addEventListener('error', e => fail(e.message)); addEventListener('unhandledrejection', e => fail(e.reason?.message || e.reason))
const room = () => window.Opening?.active && document.querySelector('#op .room') && window.__room || null

// ---- notes ----
function where() {                                       // what the game was doing when you opened this
  const r = room(), q = document.querySelector('#op .scene.on'), size = `${innerWidth}x${innerHeight}`, base = {build: BUILD, screen: size, fps: Math.round(fps), errors: [...faults]}; if (!r) return {...base, place: window.Opening?.active ? 'Opening: '+(q?.className.replace(/scene|on\b/g, '').trim() || 'loading') : 'Title'}
  const m = r.my, shut = document.querySelector('#op .over:last-of-type'), hunt = document.querySelector('#op .hunt') && window.__h, foe = window.__fight && document.querySelector('#op .battle') ? window.__fight.name : ''
  return {...base, place: hunt ? 'Behind the mirror' : foe ? 'Fight: '+foe : r.dev.escaping ? 'Treatment escape' : r.ward ? (r.floor > 1 ? `Level ${r.floor}: ` : '')+r.where() : 'First room', menu: shut && !foe ? shut.className.replace('over', '').trim() : '', patient: ['Mara', 'Daniel', 'Morgan'][r.who], level: m.level, vitality: `${m.current_vitality}/${m.maximum_vitality}`, fit: m.fit, status: m.status.join(', '), x: Math.round(hunt ? hunt.me.x*100 : r.me.x), y: Math.round(hunt ? hunt.me.z*100 : r.me.y), code: r.written()}
}
const brief = q => [q.place, q.patient, q.fit !== undefined && `FIT ${q.fit}%`].filter(Boolean).join(' / ')
function save(text) { notes.unshift({id: Date.now().toString(36)+Math.random().toString(36).slice(2, 6), when: new Date().toISOString(), text, tag, at: spot, sent: false}); tag = ''; draft = ''; keep('-draft', ''); keep('-notes', notes); send() }
let sending = false; async function send() {                // one at a time; what doesn't go now goes next time
  if (!db || sending) return draw(); sending = true; try { for (const q of notes.filter(q => !q.sent)) { const {sent, ...d} = q; await db.doc('notes/'+q.id).set(JSON.parse(JSON.stringify(d))); q.sent = true; keep('-notes', notes) } } catch (e) { console.warn(e) } finally { sending = false; draw() }
}
async function connect() {
  try { db = await window.claude?.use('db') || null; if (!db) return; db.collection('notes').onSnapshot(s => { if (s.metadata?.fromCache) return; const have = new Map(notes.map(q => [q.id, q])); for (const d of s.docs) { const v = d.data(); have.set(d.id, {...v, id: d.id, sent: true}) } notes = [...have.values()].filter(q => !q.sent || s.docs.some(d => d.id === q.id)).sort((a, b) => a.when < b.when ? 1 : -1); keep('-notes', notes); if (open && tab === 'List') draw() }, e => console.warn(e)); send() } catch (e) { console.warn(e) }
}
async function drop(q) { notes = notes.filter(n => n !== q); keep('-notes', notes); draw(); if (q.sent && db) try { await db.doc('notes/'+q.id).delete() } catch (e) { console.warn(e) } }
const asText = () => notes.filter(q => !q.done).map(q => `- ${q.tag ? '['+q.tag+'] ' : ''}${q.text}\n  (${brief(q.at)}; ${q.at.screen}, ${q.at.fps} fps, build ${q.at.build}${q.at.code ? '; code '+q.at.code : ''})`).join('\n')
async function copy(b) { const t = asText(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true } catch { const a = el('textarea', {value: t}); panel.append(a); a.select(); try { ok = document.execCommand('copy') } catch {} a.remove() } b.textContent = ok ? 'Copied' : 'Could not copy' }

// ---- jumping ----
async function ready(again) {                                 // a game in the ward's data, with nothing open. From the title it starts one
  if (!window.Opening?.active) { for (let i = 0; i < 60 && getComputedStyle(document.getElementById('ui')).visibility === 'hidden'; i++) await sleep(100); skip = who; window.__room = null; document.getElementById('new').click(); for (let i = 0; i < 400 && !room(); i++) await sleep(100); await sleep(500) }
  for (let i = 0; i < 12 && room()?.busy; i++) { if (window.__h && document.querySelector('#op .hunt')) window.__h.leave(); else if (document.querySelector('#op .battle') && window.__fight?.end) window.__fight.end(); else [...document.querySelectorAll('#op .over .shut')].pop()?.click(); await sleep(350) }
  const r = room(); if (!r) throw Error('The game did not start.'); if (r.busy) { if (again) throw Error('Something is still running.'); who = r.who; await title(); await sleep(900); return ready(true) } return r
}
async function jump(name, f) { shut(); try { const r = await ready(); await f(r.dev, r) } catch (e) { console.warn(e); show('Jump', `${name}: ${e.message}`) } }
const title = async () => { shut(); window.Opening?.stop?.(); await sleep(500) }

// ---- the panel ----
const tabB = el('button', {id: 'dev-tab', textContent: 'DEV', 'aria-label': 'Developer mode', onclick: () => open ? shut() : show()}), panel = el('div', {id: 'dev', role: 'dialog', 'aria-label': 'Developer mode', hidden: true}), meter = el('output', {id: 'dev-fps', hidden: true}); let spot = {}
const button = (t, f, o = {}) => el('button', {textContent: t, onclick: f, ...o}), row = (...k) => el('div', {className: 'row'}, ...k), group = (t, ...k) => el('section', {}, el('h3', {textContent: t}), row(...k))
const pages = {
  Note() {
    const box = el('textarea', {rows: 4, value: draft, placeholder: 'What did you notice?', 'aria-label': 'Note', oninput: () => { draft = box.value; keep('-draft', draft) }}), go = button('Save note', () => { if (!box.value.trim()) return box.focus(); save(box.value.trim()); message = 'Saved.'; draw() }, {className: 'main'})
    setTimeout(() => open && tab === 'Note' && box.focus(), 50)
    return [el('p', {textContent: brief(spot)}), box, row(...TAGS.map(t => button(t, () => { tag = tag === t ? '' : t; draw() }, {'aria-pressed': tag === t}))), row(go, button('Back to the game', shut)), el('p', {className: 'dim', role: 'status', textContent: message || (db ? 'Notes go straight to Claude.' : 'Notes stay on this device. Use Copy all in List.')})]
  },
  List: () => { const c = button('Copy all', () => copy(c)); return [row(c), ...(notes.length ? notes.map(q => el('article', {className: q.done ? 'done' : ''}, el('p', {textContent: (q.tag ? q.tag+': ' : '')+q.text}), el('small', {textContent: `${brief(q.at || {})} / ${q.sent ? 'sent' : 'on this device'}`}), ...(q.answer ? [el('p', {className: 'answer', textContent: 'Claude: '+q.answer})] : []), button('Delete', () => drop(q)))) : [el('p', {className: 'dim', textContent: 'No notes yet.'})])] },
  Jump() {
    const live = room(), C = live?.C, L = window.LEVEL, foes = C ? Object.entries(C.enemies).filter(q => q[1].name).map(([k, v]) => [k, v.name]) : FOES, go = (t, f) => button(t, () => jump(t, f))
    return [el('p', {className: 'dim', role: 'status', textContent: message || 'Anything you jump to starts a test game if none is running.'}), group('Patient', ...NAMES.map((n, i) => button(n, async () => { who = i; keep('-who', i); if (window.Opening?.active) { await title(); await sleep(900); jump(n, () => {}) } else draw() }, {'aria-pressed': (live ? live.who : who) === i})), button('Back to title', title)),
      group('Scenes', go('Mirror hunt', d => d.hunt()), go('Mirror hunt, level 2', d => d.hunt2()), go('Treatment escape', d => d.escape()), go('After the boss', d => d.after()), go('Level 2 treatment', d => d.escape2()), go('After the Director', d => d.after2()), go('Call box notice', d => d.notice()), go('The bill', d => d.bill()), go('Special item, all stages', d => d.keep()), go('Elevator', (d, r) => d.elevator(r)), go('White room', d => d.white()), go('Storeroom', d => d.store()), go('First room', d => d.first())),
      group('Lever boards, easy to hard', ...[0, 1, 2, 3, 4].map(n => go('Board '+(n+1), d => d.board(n)))),
      group('Fights', ...foes.map(([k, n]) => go(n, d => d.fight(k)))),
      group('Places', ...L.spaces.filter(q => q.name).map(q => go(q.name, d => d.place(q.id)))), group('Level 2', ...LEVEL2.spaces.filter((q, i, all) => q.name && all.findIndex(k => k.name === q.name) === i).map(q => go('2: '+q.name, d => d.place2(q.id)))), group('Level 3', ...LEVEL3.islands.map(q => go('3: '+q.name, d => d.place3(q.id)))), group('Blockages, easy to hard', ...[0, 1, 2, 3, 4, 5].map(n => go('Wire '+(n+1), d => d.wire(n)))) ]
  },
  Cheats() {
    const live = room(), t = (n, k) => button(n, () => { cheat[k] = !cheat[k]; apply(); draw() }, {'aria-pressed': cheat[k]}), act = (n, f) => button(n, async () => { const r = room(); if (!r) { message = 'Start a game first.'; return draw() } await f(r.dev, r.my, r); message = n+': done.'; draw() })
    return [el('p', {className: 'dim', role: 'status', textContent: message || (live ? brief(where()) : 'Start a game first.')}), group('Switches', t('Can\u2019t be hurt', 'god'), t('No surprise fights', 'calm'), t('Show speed', 'fps')),
      group('FIT', ...[0, 5, 10, 25, 50, 75, 100].map(v => act(v+'%', d => d.fit(v)))), group('Patient', act('Full health', d => d.heal()), act('Almost dead', d => d.heal(5)), act('Level up', d => d.level()), act('Clear statuses', (d, m) => { m.status.splice(0) }), act('Every status', (d, m, r) => { m.status.splice(0, 99, ...Object.keys(r.C.statuses)) })),
      group('Ward', act('Unlock doors', d => d.unlock()), act('All keys', d => d.keys()), act('Every item', d => d.items()), act('Full map', d => d.map())), group('Level 2', act('Gas off', d => d.gas(false)), act('Gas on', d => d.gas(true))), group('Level 3', act('Clear every vessel', d => d.vessels(true)), act('Block them again', d => d.vessels(false))), group('Fight', button('Weaken the enemy', () => { if (window.__fight) window.__fight.foe.hp = 1; message = window.__fight ? 'One more hit.' : 'No fight running.'; draw() }))]
  }
}
const FOES = [['remainder', 'The Remainder'], ['kin', 'Next of Kin'], ['piece', 'Missing Piece'], ['absolution', 'Absolution'], ['suitable', 'Suitable Patient'], ['unanimous', 'The Unanimous'], ['discharged', 'The Discharged'], ['examiner', 'The Examiner'], ['boss', 'The Charge Nurse'], ['director', 'The Lab Director'], ['assistant', 'Director\u2019s Assistant'], ['applicant', 'The Applicant'], ['revision', 'The Revision'], ['appointment', 'The Appointment'], ['balance', 'The Balance'], ['consent', 'The Consent'], ['fasting', 'The Fasting'], ['reassurance', 'The Reassurance'], ['return', 'The Return'], ['suit', 'One Size'], ['tank', 'The Specimen'], ['scope', 'The Close Study'], ['glovebox', 'Both Hands'], ['slides', 'The Cross Section'], ['three', 'The Peer Review'], ['fridge', 'Best Before']]
function draw() { if (!open) return; const y = panel.scrollTop; panel.replaceChildren(el('nav', {}, ...Object.keys(pages).map(t => button(t === 'List' ? `List (${notes.filter(q => !q.done).length})` : t, () => { tab = t; message = ''; draw() }, {'aria-current': tab === t})), button('\u2715', shut, {'aria-label': 'Close'})), ...pages[tab]()); panel.scrollTop = y }
function show(t, m = '') { if (!open) spot = where(); open = true; tab = t || 'Note'; message = m; panel.hidden = false; tabB.setAttribute('aria-expanded', true); draw() }
function shut() { open = false; message = ''; panel.hidden = true; tabB.setAttribute('aria-expanded', false); (document.querySelector('#op .over:last-of-type button:not(.shut)') || document.querySelector('#op .hunt canvas') || document.querySelector('#op .room canvas'))?.focus({preventScroll: true}) }
function apply() { const r = room(); if (r) r.dev.quiet = cheat.calm; meter.hidden = !cheat.fps }
function start() {
  if (on) return; on = true; keep('', true); document.head.append(el('style', {textContent: CSS})); document.body.append(tabB, panel, meter); connect()
  setInterval(() => { const r = room(); if (!r) return; r.dev.quiet = cheat.calm; if (cheat.god && r.my.current_vitality < r.my.maximum_vitality) r.dev.heal() }, 150)
  let a = 0; const beat = t => { requestAnimationFrame(beat); if (a) fps = fps*.95+1000/Math.max(1, t-a)*.05; a = t; if (cheat.fps) meter.textContent = Math.round(fps)+' fps' }; requestAnimationFrame(beat)
}
const CSS = `#dev-tab{position:fixed;left:0;top:44%;z-index:61;writing-mode:vertical-rl;font:700 13px/1 system-ui,sans-serif;letter-spacing:.12em;padding:14px 7px;min-width:32px;background:#1d6b4fd9;color:#fff;border:0;border-radius:0 8px 8px 0;cursor:pointer;pointer-events:auto}#dev-fps{position:fixed;left:4px;bottom:4px;z-index:61;font:700 13px system-ui,sans-serif;color:#7dffb8;background:#000a;padding:2px 6px;pointer-events:none}#dev[hidden],#dev-fps[hidden]{display:none}
#dev{position:fixed;left:0;top:0;bottom:0;z-index:62;width:min(100%,430px);overflow:auto;overscroll-behavior:contain;background:#101614;color:#e8f0ec;font:16px/1.4 system-ui,sans-serif;padding:max(10px,env(safe-area-inset-top)) 14px 40px;box-sizing:border-box;box-shadow:8px 0 40px #000c;text-align:left;user-select:text;-webkit-user-select:text;touch-action:pan-y}#dev *{box-sizing:border-box}
#dev nav{all:unset;display:flex;gap:4px;position:sticky;top:-10px;background:#101614;padding:6px 0;margin-bottom:6px;z-index:1}#dev button{all:unset;box-sizing:border-box;cursor:pointer;min-height:42px;padding:8px 12px;border-radius:8px;background:#24322d;color:#e8f0ec;font:500 15px/1.2 system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center}#dev button::before{content:none!important}#dev nav button{flex:1;padding:8px 4px;background:none;color:#a9bbb3}#dev nav button[aria-current=true]{background:#24322d;color:#fff}#dev button[aria-pressed=true],#dev .main{background:#2f9e74;color:#fff}#dev button:focus-visible,#dev textarea:focus-visible{outline:2px solid #7dffb8;outline-offset:2px}
#dev textarea{width:100%;font:17px/1.4 system-ui,sans-serif;background:#0a0e0c;color:#fff;border:1px solid #3b4f47;border-radius:8px;padding:10px;resize:vertical;margin:4px 0 8px}#dev .row{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}#dev h3{all:unset;display:block;font:600 14px system-ui,sans-serif;color:#a9bbb3;margin:8px 0 6px}#dev p{margin:4px 0 8px;font:16px/1.4 system-ui,sans-serif}#dev .dim,#dev small{color:#a9bbb3;font-size:14px}#dev article{border-top:1px solid #2b3a34;padding:10px 0}#dev article.done>p:first-child{color:#a9bbb3;text-decoration:line-through}#dev article small{display:block;margin-bottom:8px}#dev .answer{color:#7dffb8}`
// ---- turning it on, and keeping the game's keys out of the way while you write ----
for (const k of ['keydown', 'keyup']) addEventListener(k, e => { if (!open) return; e.stopImmediatePropagation(); if (e.type === 'keydown' && e.key === 'Escape') { e.preventDefault(); shut() } }, true)
let taps = []; addEventListener('pointerdown', e => { const q = document.getElementById('logo')?.getBoundingClientRect(); if (on || window.Opening?.active || !q || e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return; const t = e.timeStamp; taps = t-(taps.at(-1) ?? t) < 2000 ? [...taps, t] : [t]; if (taps.length >= 5) { start(); show('Note', 'Developer mode is on. It stays on, on this device.') } }, true)
if (location.hash === '#dev' || read('', false)) start()
return {get open() { return open }, take() { const v = skip; skip = null; return v }, show, get notes() { return notes }, set db(v) { db = v }, where}
})()
