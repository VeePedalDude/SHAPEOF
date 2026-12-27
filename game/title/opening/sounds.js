// KC's own sounds (docs/SOUNDS.md), a set for each floor that has them. Made small by tools/sound/make_sounds.py. Until a set is loaded, or with the sound off, play() says no and the caller uses the old sound.
window.Sounds = ({ctx, isOn, file, sig}) => {
// ---- values to tweak ----
const BED = .6, SHOT = .55                    // the sound of the place itself; anything short, before its own loudness
const DUCK = {walk: 1, menu: .5, fight: 0}    // how much of the place stays while a menu or a fight is open
const LOUD = {RADIOLOGY_VESSEL_FLOW_LOOP: [.6, 95], RADIOLOGY_MRI_IDLE_LOOP: [.55, 120], RADIOLOGY_VESSEL_RIDE_LOOP: [.8]}          // loops: how loud right beside it, and how many pixels away it has halved
const EACH = {RADIOLOGY_STONETILE_STEP: .34, RADIOLOGY_GUIDEWIRE_ADVANCE: .7, RADIOLOGY_BLOCKAGE_CLEAR: 1.1}                       // short ones that need to be softer or louder than the rest
// -------------------------
const sets = {}, last = {}; let c, out, live = null, going = {}, dead = false
const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, get = async f => c.decodeAudioData(await (await fetch(file('sound/'+f))).arrayBuffer())
function load(n) { if (sets[n] || !isOn()) return; const q = sets[n] = {}; (async () => { c = ctx(); out ||= gain(1, c.destination); const s = await (await fetch(file(`sound/${n}.json`))).json(); q.shots = s.shots; q.bits = await get(n+'.wav'); q.loops = {}; await Promise.all(Object.entries(s.loops).map(async ([k, [f, a, len]]) => { q.loops[k] = {bits: await get(f), a, len} })); q.ready = true })().catch(e => { console.warn(e); setTimeout(() => { delete sets[n] }, 5000) }) }
const now = () => live && sets[live]?.ready && isOn() ? sets[live] : null
function start(k, v = 0) { const q = now()?.loops[k]; if (!q) return null; const s = c.createBufferSource(), p = c.createStereoPanner ? c.createStereoPanner() : gain(1, out), g = gain(v, p); p.connect(out); s.buffer = q.bits; s.loop = true; s.loopStart = q.a; s.loopEnd = q.a+q.len; s.connect(g); s.start(0, q.a+Math.random()*q.len*.9); return {s, g, p} }
const stop = (h, t = .3) => { const T = c.currentTime; h.g.gain.cancelScheduledValues(T); h.g.gain.setTargetAtTime(0, T, t/3); h.s.stop(T+t*2); h.s.onended = () => h.p.disconnect() }
function play(k, v = 1, pan = 0) {                      // one short sound, never the same take twice running. false = not there, use the old one
  const q = now(), all = q?.shots[k]; if (!all) return false; let i = Math.floor(Math.random()*all.length); if (all.length > 1 && i === last[k]) i = (i+1)%all.length; last[k] = i; const [a, len, even] = all[i], s = c.createBufferSource(), g = gain(SHOT*(EACH[k] || 1)*even*v, out); s.buffer = q.bits; s.playbackRate.value = all.length > 1 ? .97+Math.random()*.06 : 1; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; s.connect(p).connect(g) } else s.connect(g); s.start(0, a, len); s.onended = () => g.disconnect(); return true
}
function hear(n, bed, how, x, y, places) {              // every frame. n = the floor's set, or nothing; places = {name of a loop: [[x, y, how strong], ...]}
  if (n !== live) { for (const k in going) stop(going[k]); going = {}; live = n } if (!n) return; load(n); if (!now()) { for (const k in going) stop(going[k], .1); going = {}; return }
  const T = c.currentTime; going[bed] ||= start(bed); going[bed].g.gain.setTargetAtTime(BED*DUCK[how], T, .5)
  for (const [k, list] of Object.entries(places)) { const [v, half] = LOUD[k]; let sum = 0, side = 0; for (const [a, b, s] of list) { const w = s/(1+(Math.hypot(a-x, (b-y)*1.6)/half)**2); sum += w; side += w*Math.max(-.8, Math.min(.8, (a-x)/260)) } const on = Math.min(1, sum)*v*DUCK[how]; if (!going[k] && on < .012) continue; going[k] ||= start(k); going[k].g.gain.setTargetAtTime(on < .012 ? 0 : on, T, .12); going[k].p.pan?.setTargetAtTime(sum ? side/sum : 0, T, .12) }
}
function during(k, secs) { const h = start(k); if (!h) return false; const T = c.currentTime, v = LOUD[k][0]; h.g.gain.setValueAtTime(0, T); h.g.gain.linearRampToValueAtTime(v, T+Math.min(.35, secs*.3)); h.g.gain.setValueAtTime(v, T+Math.max(.36, secs-.35)); h.g.gain.linearRampToValueAtTime(0, T+secs); h.s.stop(T+secs+.05); h.s.onended = () => h.p.disconnect(); return true }
sig.addEventListener('abort', () => { dead = true; if (c) for (const k in going) stop(going[k], .4); going = {} })
return {play, hear, during, get ready() { return !!now() }, get going() { return Object.fromEntries(Object.entries(going).map(([k, h]) => [k, h.g.gain.value])) }, sets}
}
