// Saving, the old way: only at a nurses station, and it gives you a code. The browser keeps the last file for each patient too, so on the same device you only need Continue.
// A code holds the whole run: letters and numbers, no I, L, O or U, scrambled so nobody can read the debt out of it. It works in any browser, on any address.
window.Files = (() => {
// ---- what a code can hold ----
// Codes people wrote down must keep working. Only ever ADD to the END of these lists; the code says how long each one was. Never touch FIRST, the lengths in version 1. If anything else has to change, raise VERSION and keep reading the old kinds.
const VERSION = 3, FIRST = {flags: 7, status: 8, keys: 3, locked: 11, known: 11, seen: 34, found: 17, items: 15, log: 20}
const ITEMS = ['broth', 'saline', 'salts', 'wipe', 'opinion', 'slip', 'block', 'badge', 'tooth', 'shard', 'clip', 'token', 'slipper', 'form', 'sticker', 'transfusion', 'ampoule', 'adrenaline', 'broad', 'filter', 'airjar', 'glove', 'control', 'hairnet', 'cooldown', 'placebo', 'spent', 'jars', 'deposit', 'looked', 'peeked', 'spoke', 'gathered', 'dye', 'collar', 'barium', 'dosimeter', 'plugs', 'bulb', 'ring', 'sixth', 'band']
const STATUS = ['carried', 'visiting', 'incomplete', 'clean', 'measured', 'outvoted', 'pending', 'review', 'uneven', 'unfiled', 'hold', 'complaint', 'brave', 'placebo', 'lightheaded', 'metal']
const COSTS = ['step', 'keypad', 'key', 'lift', 'act', 'guard', 'item', 'won', 'fled', 'lost', 'pickup', 'care', 'wash', 'treatment', 'mirror', 'chart', 'survey', 'call', 'statement', 'save', 'talk', 'ride']
const spare = (list, n) => [...list, ...Array.from({length: n-list.length}, (_, i) => 'spare'+(list.length+i))]
const LEVELS = {1: {keys: ['supply', 'medication', 'office'], doors: ['north', 'med', 'treat', 'boss', 'lift', 'conta', 'maint', 'supply', 'contb', 'east', 'west'], found: 17,
  rooms: ['ward', 'h1', 'med_in', 'med', 'h2', 'treat_in', 'treat', 'boss_in', 'boss', 'lift_in', 'lift', 'h3', 'conta_in', 'conta', 'maint_in', 'maint', 'wait_in', 'wait', 'assess_in', 'assess', 'h5', 'h6', 'supply_in', 'supply', 'h7', 'h9', 'contb_in', 'contb', 'h10', 'pat_in', 'pat', 'unl_in', 'unl', 'far']},
  2: {keys: spare([], 3), doors: spare(['g1', 'g2', 'g3', 'g4', 'g5', 'b2', 'b3'], 11), found: 17, rooms: spare(['reception', 'arrive', 'south', 'records', 'west', 'gown', 'wash', 'glove', 'east', 'specimen', 'cold', 'north', 'observe', 'treat', 'quar', 'office', 'lift', 'pn', 'pw', 'pe', 'sc', 'wc', 'ec', 'nc', 'dc'], 34)},
  3: {keys: spare([], 3), doors: spare(['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12', 'v13', 'v14'], 18), found: 17, rooms: spare(['arrive', 'proc', 'desk', 'scrub', 'ct', 'echo', 'store', 'films', 'wait', 'mri', 'shield', 'reading'], 34)}}          // level 3: doors are its vessels (locked = blocked, known = ridden once), rooms its islands. Level 2:          // level 2: doors are its gas areas; b2 and b3 are no longer used: areas used to come back. Name a spare when something new needs a place; never reorder
const FLAGS = ['met', 'beaten', 'improved', 'asked', 'rooms', 'directory', 'cup', 'itemized', 'split', 'asleep', 'dosed', 'rooms2', 'gold', 'revised', 'hired', 'cleared', 'imaged', 'exposed', 'read']
// ------------------------------
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ', KEY = 'shape-file-'
const mix = list => { let h = 0x811c9dc5; for (const v of list) { h ^= v+1; h = Math.imul(h, 0x01000193); h ^= h >>> 13 } return h >>> 0 }
const noise = seed => { let s = seed*2654435761+0x5ba9e >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s >>> 9 & 31 } }
function layout(b, f, kind = VERSION) {                       // one walk through everything, for writing and for reading. b.n(value, bits), b.v(value, bits per step) for numbers of any size
  f.who = b.n(f.who, 2); f.ward = b.n(f.ward, 3); let L = LEVELS[f.ward]; if (!L || f.who > 2) throw Error('unknown')
  const n = b.n(f.name?.length, 4); f.name = Array.from({length: n}, (_, i) => LETTERS[b.n(LETTERS.indexOf(f.name?.[i]), 5)]).join('')
  f.level = b.v(f.level, 3); f.xp = b.v(f.xp, 5); f.vitality = b.v(f.vitality, 6); f.focus = b.v(f.focus, 5); f.money = b.v(f.money, 5); f.fit = b.n(f.fit, 7); f.pills = b.v(f.pills, 1); f.treated = b.n(f.treated, 2); f.lift = b.n(f.lift, 3)
  const upTo = (k, all) => all.slice(0, FIRST[k]+(kind > 1 ? b.v(all.length-FIRST[k], 2) : 0)), set = (k, list, o = f) => { const all = upTo(k, list), had = new Set(o[k]); o[k] = all.filter(q => b.n(had.has(q) ? 1 : 0, 1)) }, count = (k, list, by) => { const all = upTo(k, list), had = f[k] || {}, o = {}; for (const q of all) { const v = b.n(had[q] ? 1 : 0, 1) && b.v(had[q]-1, by)+1; if (v) o[q] = v } f[k] = o }
  set('flags', FLAGS); set('status', STATUS); set('keys', L.keys); set('locked', L.doors); set('known', L.doors); set('seen', L.rooms); set('found', Array.from({length: L.found}, (_, i) => i)); count('items', ITEMS, 1); count('log', COSTS, 4)
  if (kind > 2) { const m = b.n(f.others?.length, 3); f.others = Array.from({length: m}, (_, i) => { const o = {...f.others?.[i]}; o.ward = b.n(o.ward, 3); L = LEVELS[o.ward]; if (!L) throw Error('unknown'); o.treated = b.n(o.treated, 2); o.improved = !!b.n(o.improved ? 1 : 0, 1); set('keys', L.keys, o); set('locked', L.doors, o); set('known', L.doors, o); set('seen', L.rooms, o); set('found', Array.from({length: L.found}, (_, j) => j), o); return o }) } else f.others = []          // the other floors you have been on
  return f
}
function pack(f) {                            // a run, as a code
  const bits = [], n = (v, k) => { v = Math.max(0, Math.min(2**k-1, Math.floor(v) || 0)); for (let i = k; i--;) bits.push(Math.floor(v/2**i)%2); return v }, v = (x, k) => { x = Math.max(0, Math.floor(x) || 0); let q = x; do { n(q%2**k, k); q = Math.floor(q/2**k); n(q ? 1 : 0, 1) } while (q); return x }
  n(VERSION, 3); layout({n, v}, {...f}); while (bits.length%5) bits.push(0); const body = []; for (let i = 0; i < bits.length; i += 5) body.push(bits.slice(i, i+5).reduce((a, q) => a*2+q, 0))
  const sum = mix(body)&0x7fff, r = noise(sum); return [sum >> 10, sum >> 5&31, sum&31, ...body.map(q => q^r())].map(q => ABC[q]).join('')
}
const tidy = t => t.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '')
function unpack(text) {                       // a code, as a run. null if it isn't one
  const q = [...tidy(text)].map(c => ABC.indexOf(c)); if (q.length < 12 || q.includes(-1)) return null; const sum = q[0]*1024+q[1]*32+q[2], r = noise(sum), body = q.slice(3).map(v => v^r()); if ((mix(body)&0x7fff) !== sum) return null
  let i = 0; const n = (_, k) => { let v = 0; while (k--) { if (i >= body.length*5) throw Error('short'); v = v*2+(body[Math.floor(i/5)]>>4-i%5&1); i++ } return v }, v = (_, k) => { let x = 0, m = 1, more; do { x += n(0, k)*m; m *= 2**k; more = n(0, 1) } while (more); return x }
  try { const kind = n(0, 3); return kind >= 1 && kind <= VERSION ? layout({n, v}, {}, kind) : null } catch { return null }
}
const pretty = c => c.match(/.{1,4}/g).join(' ')
// ---- this browser's copies ----
const read = who => { try { const q = JSON.parse(localStorage.getItem(KEY+who)), f = q && unpack(q.code); return f && {...q, file: f} } catch { return null } }
const keep = (who, code, run) => { try { localStorage.setItem(KEY+who, JSON.stringify({code, run, when: Date.now()})); return read(who)?.code === code } catch { return false } }          // false = this browser won't, so the code is all there is
return {pack, unpack, pretty, read, keep, lists: {ITEMS, STATUS, COSTS, LEVELS}}
})()
