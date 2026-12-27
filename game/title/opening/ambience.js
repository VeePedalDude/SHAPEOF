// What the ward sounds like when nobody is speaking: lamps, air, water, footsteps, doors, and whoever is in the next room.
// Sounds come from where they are: left or right, near or far, and dull when there is a wall between. Made by tools/opening/make_ambience.py.
window.Ambience = ({ctx, isOn, file, sig}) => {
// ---- values to tweak ----
const LOUD = .55                              // the whole ward against the music
const HUM = .30, AIR = .22                    // lamps, and the ventilation
const STEP = .42                              // what the floor adds to a footstep
const FAR = [14, 34]                          // seconds between things you hear but never see
const DUCK = {walk: 1, menu: .45, fight: 0}   // how much of it stays while a menu or a fight is open
// -------------------------
let bits, cues, c, master, room, hum, air, dull, last = 0, next = 9, me = [0, 0], mode = 'walk', dead = false
const make = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }
async function load() {                       // the first time the sound is on
  if (bits || !isOn()) return; bits = 'loading'; try { const [b, q] = await Promise.all([fetch(file('ambience.wav')).then(r => r.arrayBuffer()), fetch(file('ambience.json')).then(r => r.json())]); c = ctx(); cues = q; bits = await c.decodeAudioData(b) } catch (e) { bits = null; return console.warn(e) } if (dead) return
  master = make(0, c.destination); const wet = c.createConvolver(), n = Math.round(c.sampleRate*1.7), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random()*2-1)-y)*(.55-.4*i/n); d[i] = y*Math.exp(-i/n*6.5)*(i < 300 ? i/300 : 1) } } wet.buffer = ir; room = make(.5, wet); wet.connect(master)          // tiled halls ring
  const long = (k, x) => { const s = c.createBufferSource(), g = make(0, x || master); s.buffer = bits; s.loop = true; s.loopStart = cues[k][0]; s.loopEnd = cues[k][0]+cues[k][1]; s.connect(g); s.start(0, cues[k][0]); return {s, g} }
  dull = c.createStereoPanner ? c.createStereoPanner() : make(1, master); dull.connect(master); hum = long('hum', dull); air = long('vent'); air.g.gain.setTargetAtTime(AIR, c.currentTime, 2)
}
const pan = x => Math.max(-.85, Math.min(.85, (x-me[0])/150)), far = (x, y) => Math.hypot((x-me[0])/12, (y-me[1])/6)/1.42
function at(k, x, y, {v = 1, wall = false, wet = .35, rate = 1, reach = 4} = {}) {          // one sound at a place (level pixels)
  if (!isOn() || !master || mode === 'fight' || !cues[k]) return; const s = c.createBufferSource(), d = far(x, y), g = make(v/(1+(d/reach)**2), master), f = c.createBiquadFilter(); s.buffer = bits; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = wall ? 520 : Math.max(1800, 11000-d*700); s.connect(f)
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan(x); f.connect(p); p.connect(g) } else f.connect(g); const r = make(wet, room); g.connect(r); s.start(0, ...cues[k]); s.onended = () => { g.disconnect(); r.disconnect() }
}
function step(kind, wet) { at(kind, me[0], me[1], {v: STEP*(.85+Math.random()*.3), wet: .22, rate: .93+Math.random()*.14}); if (wet > .15) at('wet', me[0], me[1], {v: .5*wet, wet: .1, rate: .9+Math.random()*.2}) }
function hear(t, x, y, how, tubes, rooms, own) {   // own: this floor has its own air (sounds.js), so no vents and nobody in the next room
    // every frame. tubes = [x, y, brightness] of the lamps near you; rooms() gives a place somebody could be
  me = [x, y]; mode = how; if (!isOn()) { if (master) master.gain.setTargetAtTime(0, c.currentTime, .1); return } load(); if (!master || t-last < .09 && t >= last) return; last = t
  let n = 0, side = 0; for (const [a, b, k] of tubes) { const q = k*(1+(k < .9 ? .5 : 0))/(1+(far(a, b)/2.4)**2); n += q; side += q*pan(a) } const T = c.currentTime
  master.gain.setTargetAtTime(LOUD*DUCK[how], T, .25); hum.g.gain.setTargetAtTime(HUM*Math.min(1, n*.55), T, .06); if (dull.pan) dull.pan.setTargetAtTime(n ? side/n*.8 : 0, T, .15)
  air.g.gain.setTargetAtTime(own ? 0 : AIR, T, .6); if (how === 'walk' && !own && (next -= .1) < 0) { next = FAR[0]+Math.random()*(FAR[1]-FAR[0]); const p = rooms(), k = ['door_far', 'drag', 'knock', 'pace', 'pace', 'drag'][Math.floor(Math.random()*6)]; if (p) at(k, p[0], p[1], {v: k === 'door_far' ? 1.1 : 1.5, wall: true, wet: .8, reach: 9, rate: .88+Math.random()*.2}) }
}
sig.addEventListener('abort', () => { dead = true; if (!master) return; const T = c.currentTime; master.gain.cancelScheduledValues(T); master.gain.setTargetAtTime(0, T, .12); for (const q of [hum, air]) q.s.stop(T+.8) })
return {hear, at, step, get ready() { return !!master }}
}
