// The treatment room escape. Played from the ward (room.js); a stand-alone copy for trying ideas is in tools/challenge_sample.
// It returns {won, level}, or null if the patient backs out.
window.Challenge = ({who, parent, file, ctx, isOn, sig, floor = 1}) => new Promise(done => {
const PAGE = `<style>:host{position:fixed;inset:0;z-index:4;background:#050505;color:#e0ddc5;font:22px/1.2 VT323,ui-monospace,monospace;user-select:none;-webkit-user-select:none}*{box-sizing:border-box}
#view{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:0}[hidden]{display:none!important}
#hud{position:fixed;left:max(14px,env(safe-area-inset-left));right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:14px;align-items:center;font-size:26px;color:#eef4f4;background:#0a0812;padding:3px 10px;pointer-events:none}#hud i{width:13px;height:13px;border-radius:50%;background:#ff3a2c;animation:b 1.1s steps(2) infinite}@keyframes b{to{opacity:0}}
#bar{flex:1;height:14px;border:2px solid #eef4f4;padding:2px}#bar b{display:block;height:100%;width:100%;background:#e8352a;transform-origin:0 0}
#say{position:fixed;left:50%;transform:translateX(-50%);bottom:max(26px,env(safe-area-inset-bottom));width:min(92%,560px);border:2px solid #cfc9ae;background:#08090bee;padding:12px 16px;font-size:24px;text-align:center;pointer-events:none}
#card{position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:16px;text-align:center;padding:24px;background:#050505c4}#card h1{margin:0;font:400 clamp(20px,6vw,38px)/1.1 Silkscreen,monospace;text-transform:uppercase;max-width:16em}#card.bad h1{color:#ff5042}#card.good h1{color:#8fe6c2}#card p{margin:0;max-width:30em;color:#c9c3a8}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;touch-action:manipulation}#go{border:2px solid #9e2f25;background:#5b1812;min-height:54px;padding:0 26px;font:400 18px Silkscreen,monospace;text-transform:uppercase}#over{min-height:44px;padding:0 14px;color:#8f8a76;text-decoration:underline}button:focus-visible{outline:3px solid #f3cd92;outline-offset:3px}
#stick{position:fixed;width:110px;height:110px;margin:-55px;border:2px solid #ffffff88;border-radius:50%;pointer-events:none}#stick b{position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px;border-radius:50%;background:#ffffffaa}
@media(prefers-reduced-motion:reduce){#hud i{animation:none}}</style><canvas id="view" tabindex="0" aria-label="First-person view of the ward"></canvas>
<div id="hud" hidden><i></i><span>REC</span><div id="bar"><b></b></div><span id="clock">2:00</span><span id="got" aria-label="Level-up item">\u25C7</span></div><div id="say" role="status" hidden></div><div id="stick" hidden><b></b></div>
<div id="card"><h1 id="head">Treatment room</h1><p id="text">Get out before the time runs out. You will see the map once, for a moment. After that, follow the red light. A whole level-up is hidden far from it.</p><button id="go">Begin treatment</button><p id="how"></p><button id="over">Not now</button></div>`
// The treatment room escape: the patient is strapped in, the picture breaks down, and they run the ward through a bad camera.
// ---- values to tweak ----
const TIME = 120                                 // seconds to get out
const WALK = 4.3, TURN = 2.3                     // metres a second, radians a second
const LOCK_EVERY = [11, 19]                      // a door somewhere locks this often, in seconds
const LONGEST = 7                                // at the start, the shortest way out passes through at least this many places
const MAP = 3.5                                  // seconds the map flashes before the run. 0 = no map at all
const ITEM_TRIP = 270, ITEM_AWAY = 45            // metres: the whole trip with the level-up is never longer than the first, and going for it is always at least the second out of your way
const RED_DOT = .055                             // size of the red light over the right way out, in metres. 0 = none
const GRAIN = .26, TEAR = .5                     // how noisy the camera is, and how often the picture slips
const DOTS = 200                                 // dots across the short side of the screen: fewer = coarser
const LAB = floor === 2, PLAN = LAB ? LEVEL2.escape : LEVEL.escape, START_ROOM = PLAN.start || 'treat', EXIT_ROOM = PLAN.exit || 'lift'   // where it begins, and the way out: the elevator (stand-in choice). On level 2 the ways fill with gas instead of locking
const CELL = 1.4, TALL = 2.9
// the same level as the game, from tools/level/plan.json: [name, column, row, width, depth, furniture], and the ways between
const ESC = PLAN, ROOMS = ESC.rooms, LINKS = ESC.ways.map(w => [w.a, w.b]), START = ROOMS.findIndex(r => r[0] === START_ROOM), EXIT = ROOMS.findIndex(r => r[0] === EXIT_ROOM)
// what is shown before the run: picture, where it looks and how close (start, end), seconds, how far the picture has broken down (start, end), words
const WHO = who || 'mara', WORDS = 'Your position has been accommodated.', SHOTS = {        // each patient has their own set of KC's pictures (tools/opening/make_scenes.py)
  mara: [['positioning',[.5,.5,1],[.46,.42,.6],3.2,0,0,''],['monitoring',[.46,.55,1],[.5,.34,.5],3.4,0,.12,WORDS],['beam',[.45,.5,1],[.32,.6,.66],2.2,.12,.5,''],['eye',[.4,.55,.8],[.262,.84,.2],2.8,.5,1,'']],
  daniel: [['positioning',[.42,.5,1],[.63,.5,.8],3.2,0,0,''],['monitoring',[.45,.5,1],[.4,.26,.5],3.4,0,.12,WORDS],['beam',[.45,.5,1],[.36,.5,.66],2.2,.12,.5,''],['eye',[.4,.6,.8],[.41,.83,.2],2.8,.5,1,'']],
  morgan: [['positioning',[.5,.5,1],[.42,.36,.6],3.2,0,0,''],['monitoring',[.46,.5,1],[.41,.25,.5],3.4,0,.12,WORDS],['beam',[.45,.5,1],[.42,.44,.66],2.2,.12,.5,''],['eye',[.4,.6,.8],[.37,.78,.2],2.8,.5,1,'']]}[WHO]
// level 2: KC's four panels each. The last two are the same view, so the picture turns into the next one (mix), or plays the frames between (swing)
const LABS = {mara: [[.5,.5,1],[.5,.42,.6],[.5,.5,1],[.5,.36,.62],[.5,.5,1],[.5,.45,.7],[.5,.45,.7],[.5,.42,.34]], daniel: [[.5,.5,1],[.54,.34,.5],[.5,.5,1],[.5,.24,.6],[.45,.5,1],[.45,.62,.8],[.45,.62,.8],[.40,.82,.36]], morgan: [[.5,.5,1],[.5,.36,.5],[.5,.5,1],[.5,.34,.6],[.45,.5,1],[.40,.5,.7],[.40,.5,.7],[.36,.47,.32]]}[WHO]
if (LAB) SHOTS.splice(0, 9, ...[[3.2,0,0,''],[3.4,0,.10,WORDS],[2.4,.10,.22,''],[3.4,.22,1,'']].map((q, i) => ['lab'+(i+1), LABS[i*2], LABS[i*2+1], ...q]))
const SWING = LAB && WHO === 'daniel' ? 7 : 0
// -------------------------
const holder = document.createElement('div'), R = holder.attachShadow({mode: 'open'}), off = new AbortController(), life = {signal: off.signal}; R.innerHTML = PAGE; parent.append(holder)
const $ = s => R.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)'), [GW, GH] = ESC.size, T = THREE, cv = $('#view'), rnd = Math.random
const ren = new T.WebGLRenderer({canvas: cv, antialias: false}), load = new T.TextureLoader(), tex = n => { const t = load.load(file('challenge/'+n+'.webp')); t.wrapS = t.wrapT = T.RepeatWrapping; return t }
const cam = new T.PerspectiveCamera(74, 1, .05, 60), scene = new T.Scene(), rt = new T.WebGLRenderTarget(64, 64); rt.texture.minFilter = rt.texture.magFilter = T.LinearFilter; cam.rotation.order = 'YXZ'; scene.background = new T.Color(0)
// ---- the camera's eye: dots, grain, slips ----
const post = new T.ShaderMaterial({depthTest: false, uniforms: {pic: {value: null}, res: {value: new T.Vector2()}, cell: {value: 4}, amt: {value: 0}, t: {value: 0}, crop: {value: new T.Vector4(.5, .5, 1, 1)}, red: {value: 0}, slip: {value: 0}, grain: {value: GRAIN}, led: {value: 0}, shut: {value: 0}, flash: {value: 0}, pic2: {value: null}, fade: {value: 0}},
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;uniform sampler2D pic,pic2;uniform float fade;uniform vec2 res;uniform float cell,amt,t,red,slip,grain,shut,flash,led;uniform vec4 crop;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bayer(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y,r;vec2 a=mod(p,2.),b=floor(p/2.);float m=a.x<.5?(a.y<.5?0.:3.):(a.y<.5?2.:1.),n=b.x<.5?(b.y<.5?0.:3.):(b.y<.5?2.:1.);return (4.*m+n+.5)/16.;}
vec3 look(vec2 q){vec2 k=crop.xy+(q-.5)*crop.zw;vec3 a=texture2D(pic,k).rgb;return fade>0.?mix(a,texture2D(pic2,k).rgb,fade):a;}
void main(){vec2 f=gl_FragCoord.xy,uv=f/res;float band=step(.86,h(vec2(floor(uv.y*22.),floor(t*9.))))*slip;uv.x+=band*(h(vec2(floor(uv.y*22.),floor(t*17.)))-.5)*.16;
vec2 c=floor(uv*res/cell),m=(c+.5)*cell/res;vec3 full=look(uv);const vec3 Y=vec3(.3,.59,.11);vec2 z=.25*cell/res;float a1=dot(look(m+z),Y),a2=dot(look(m-z),Y),a3=dot(look(m+vec2(z.x,-z.y)),Y),a4=dot(look(m+vec2(-z.x,z.y)),Y);float l=mix((a1+a2+a3+a4)*.25,max(max(a1,a2),max(a3,a4)),.55);
l=clamp(l,0.,1.);l=mix(l,l*l*(3.-2.*l),.6)*1.14-.05*amt;float roll=fract(uv.y*.7+t*.07);l*=1.-.22*smoothstep(.0,.08,roll)*smoothstep(.2,.08,roll);
float n=h(c+mod(floor(t*15.),97.)*vec2(17.,31.));l+=(n-.5)*grain*(.35+l)+step(.9965,n)*.7*grain/.3;vec2 v=uv-.5;l*=1.-dot(v,v)*.75;l+=flash;
float on=step(bayer(c),l);vec2 g=abs(fract(uv*res/cell)-.5);on*=cell>2.9?smoothstep(.5,.4,max(g.x,g.y)):1.;
vec3 dark=mix(vec3(.105,.09,.165),vec3(.33,.07,.07),clamp(red*.75+.55*smoothstep(.55,1.25,uv.x*.6+uv.y*.62),0.,1.))*(.75+.5*n*.4),lit=mix(vec3(.87,.92,.93),vec3(1.,.72,.66),red*.6);
vec3 o=mix(full,mix(dark,lit,on),smoothstep(0.,1.,amt));vec3 q1=look(m+z),q2=look(m-z),q3=look(m+vec2(z.x,-z.y)),q4=look(m+vec2(-z.x,z.y));float rd=max(max(q1.r-q1.g,q2.r-q2.g),max(q3.r-q3.g,q4.r-q4.g));o=mix(o,vec3(1.,.13,.08),led*step(.35,rd));float e=abs(uv.y-.5)*2.;o*=smoothstep(0.,.04,(1.-shut)*1.05-e+.0);gl_FragColor=vec4(o,1.);}`})
const flat = new T.Scene(), eye = new T.Camera(); flat.add(new T.Mesh(new T.PlaneGeometry(2, 2), post))
// ---- surfaces: lit by the camera itself and by whatever lamps still work ----
const ready = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t }
function blocksOf(cols, rows, shift, joint, lo, hi, base) {   // every block its own shade, with pale joints, chips and stains
  const S = 512, c = document.createElement('canvas'), g = c.getContext('2d'), q = rng(cols*91+rows), w = S/cols, h = S/rows, grey = v => { v = Math.round(Math.max(0, Math.min(1, v))*255); return `rgb(${v},${v},${v})` }; c.width = c.height = S; g.fillStyle = grey(joint); g.fillRect(0, 0, S, S)
  for (let y = 0; y < rows; y++) for (let x = -1; x <= cols; x++) { const X = (x+(y%2)*shift)*w, id = ((x+cols)%cols)+y*cols, v = lo+(hi-lo)*((Math.sin(id*127.1+rows)*43758.5)%1+1)%1; g.fillStyle = grey(y >= rows-base ? v*.55 : v); g.fillRect(X+3, y*h+3, w-6, h-6); g.fillStyle = grey(v+.16); g.fillRect(X+3, y*h+3, w-6, 5) }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${q() < .5 ? '0,0,0' : '255,255,255'},${.05+q()*.22})`; const z = 2+q()*7; g.fillRect(q()*S, q()*S, z, z) }
  for (let k = 0; k < 7; k++) { let x = q()*S, y = q()*S*.6; g.fillStyle = 'rgba(0,0,0,.5)'; for (let j = 0; j < 40; j++) { g.fillRect(x, y, 3, 7); y += 6; x += (q()-.5)*7 } } return ready(c)
}
const beat = {value: 0}, skin = (t, gain = 1) => new T.ShaderMaterial({side: T.DoubleSide, uniforms: {map: {value: typeof t === 'string' ? tex(t) : t}, gain: {value: gain}, t: beat},
  vertexShader: 'attribute float lamp;attribute float ph;varying vec2 u;varying vec3 p;varying float l,k;void main(){u=uv;l=lamp;k=ph;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
  extensions: {derivatives: true}, fragmentShader: 'uniform sampler2D map;uniform float gain,t;varying vec2 u;varying vec3 p;varying float l,k;void main(){float d=length(p);vec3 n=normalize(cross(dFdx(p),dFdy(p)));float a=abs(dot(n,p/d)),f=.25+.75*a;float w=sin(t*(3.+k*5.)+k*40.)*sin(t*7.3+k*17.)>.6*k+.35?.25:1.;float c=texture2D(map,u).r;c=clamp((c-.36)*1.75+.42,0.,1.);gl_FragColor=vec4(vec3(c*gain*(min(1.05,f*1.5/(1.+d*d*.05))+l*w*.5)*smoothstep(24.,7.,d)),1.);}'})
const SKIN = {wallA: LAB ? skin(blocksOf(2, 2, 0, .12, .56, .72, 0), 1) : skin(blocksOf(3, 6, .5, .95, .12, .74, 1), 1), floor: skin(blocksOf(2, 2, 0, .1, .2, .62, 0), .9), concrete: skin('concrete', .3), metal: skin('metal', 1.9), sheet: skin('sheet', 1.25), doorR: skin('doorR', 1.7)}
// a way filled with gas: thick, rolling upward. You can't get through it here
const GASSED = new T.ShaderMaterial({side: T.DoubleSide, transparent: true, uniforms: {t: beat}, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);d=length(q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float t;varying vec2 u;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=u*vec2(3.,5.)-vec2(0.,t*.9);float v=n(p)*.55+n(p*2.3+7.)*.3+n(p*5.1)*.15;v=smoothstep(.22,.72,v)*(1.2-u.y*.12);gl_FragColor=vec4(vec3(v*1.25*smoothstep(26.,5.,d)),.94);}'})
const glow = new T.MeshBasicMaterial({color: 0xffffff, side: T.DoubleSide})
let grid, blocks, doors, world, lamps, spots, item, plan, leds, led, ledT = 0
const LINE = new T.ShaderMaterial({vertexShader: 'varying float d;void main(){vec4 q=modelViewMatrix*vec4(position,1.);d=length(q.xyz);q.xyz*=.996;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float d;void main(){gl_FragColor=vec4(vec3(1.5/(1.+d*d*.012)),1.);}'})
let edges = []; const rim = (x, y, z, w, h, d) => { const X = x+w, Y = y+h, Z = z+d; for (const [a, b] of [[[x,Y,z],[X,Y,z]],[[x,Y,Z],[X,Y,Z]],[[x,Y,z],[x,Y,Z]],[[X,Y,z],[X,Y,Z]],[[x,y,z],[x,Y,z]],[[X,y,z],[X,Y,z]],[[x,y,Z],[x,Y,Z]],[[X,y,Z],[X,Y,Z]],[[x,y,z],[X,y,z]],[[x,y,Z],[X,y,Z]],[[x,y,z],[x,y,Z]],[[X,y,z],[X,y,Z]]]) edges.push(...a, ...b) }
const at = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH ? grid[y*GW+x] : 0, mid = i => { const [, x0, y0, w, h] = ROOMS[i]; return {x0, y0, w, h, cx: x0+(w-1)/2, cy: y0+(h-1)/2} }
function rng(s) { return () => (s = (s*16807)%2147483647)/2147483647 }
const lampAt = (x, y, z) => { let v = 0, k = 0, m = 0; for (const [a, b, p] of lamps) { const d = 1.5/(1+((x-a)**2+(z-b)**2+(TALL-y)**2)*.16); v += d; if (d > m) { m = d; k = p } } return [Math.min(1.1, v*.62), k] }
const pile = {}, quad = (m, a, b, c, d, [u0, v0, u1, v1] = [0,0,1,1]) => { const q = pile[m] ||= {p: [], u: [], l: [], k: []}; for (const [i, u, v] of [[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]) { q.p.push(...i); q.u.push(u, v); const [l, k] = lampAt(...i); q.l.push(l); q.k.push(k) } }
const box = (m, x, y, z, w, h, d, solid, s = 1.2) => { const X = x+w, Y = y+h, Z = z+d; quad(m, [x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],[0,0,w/s,h/s]); quad(m, [x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,w/s,h/s]); quad(m, [x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],[0,0,d/s,h/s]); quad(m, [X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[0,0,d/s,h/s]); quad(m, [x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,0,w/s,d/s]); if (Math.max(w, h, d) > .3) rim(x, y, z, w, h, d); if (solid) blocks.push([x-.28, z-.28, X+.28, Z+.28]) }
const geo = m => { const g = new T.BufferGeometry(), q = pile[m]; for (const [n, k, s] of [['position','p',3],['uv','u',2],['lamp','l',1],['ph','k',1]]) g.setAttribute(n, new T.Float32BufferAttribute(q[k], s)); return g }
// plain furniture, so rooms can be told apart
const bed = (x, z, turn) => { const [w, d] = turn ? [2, .95] : [.95, 2]; box('metal', x, .28, z, w, .1, d, 1); box('sheet', x+.05, .38, z+.05, w-.1, .2, d-.1, 0, 1.6); for (const [a, b] of [[0,0],[w-.06,0],[0,d-.06],[w-.06,d-.06]]) box('metal', x+a, 0, z+b, .06, .95, .06); if (turn) for (const a of [0, w-.05]) { box('metal', x+a, .9, z, .05, .06, d); box('metal', x+a, .62, z, .05, .04, d) } else for (const b of [0, d-.05]) { box('metal', x, .9, z+b, w, .06, .05); box('metal', x, .62, z+b, w, .04, .05) } }
const cart = (x, z) => { for (const y of [.25, .8]) box('metal', x, y, z, .8, .05, .5, y > .5); for (const [a, b] of [[0,0],[.76,0],[0,.46],[.76,.46]]) box('metal', x+a, 0, z+b, .04, .85, .04); box('sheet', x+.1, .85, z+.1, .2, .18, .2); box('sheet', x+.45, .85, z+.2, .14, .26, .14) }
const drip = (x, z) => { box('metal', x, 0, z, .05, 1.9, .05); box('metal', x-.2, 1.88, z, .45, .04, .05); box('sheet', x-.2, 1.5, z-.02, .16, .32, .08) }
const FURNISH = {
  beds: (X, Z, W, D) => { bed(X+.25, Z+.2); drip(X+1.45, Z+.4); bed(X+W-1.2, Z+D-2.25); cart(X+W-1.3, Z+.3); for (let i = 0; i < 14; i++) box('sheet', X+W-2.5+(i%2)*.07, .25, Z+D-2.4+i*.16, .04, 1.9, .17, i === 6) },
  station: (X, Z, W, D) => { box('concrete', X+W*.6, 0, Z+D*.36, W*.4, 1.05, .45, 1, 2); box('concrete', X+W*.6, 0, Z+.6, .45, 1.05, D*.36-.6, 1, 2); box('sheet', X+W*.6-.06, 1.05, Z+D*.36-.06, W*.4+.06, .06, .58); box('metal', X+W*.75, 1.1, Z+D*.37, .5, .4, .35); box('metal', X+.1, 0, Z+D-1.2, .6, 1.8, 1, 1) },
  waiting: (X, Z, W, D) => { for (const z of [Z+.3, Z+D-.95]) for (let i = 0; i < 3; i++) { const x = X+.3+i*.75; box('metal', x, .42, z, .6, .07, .6, 1); box('metal', x, .5, z < Z+1 ? z : z+.55, .6, .6, .06); box('metal', x+.27, 0, z+.27, .06, .42, .06) } },
  desk: (X, Z, W, D) => { box('metal', X+.4, .72, Z+.5, 2, .07, .9, 1); for (const [a, b] of [[0,0],[1.92,0],[0,.82],[1.92,.82]]) box('metal', X+.4+a, 0, Z+.5+b, .08, .72, .08); box('sheet', X+.9, .79, Z+.7, .5, .06, .4); box('metal', X+W-.8, 0, Z+D-1.5, .7, 1.5, 1.1, 1) },
  shelves: (X, Z, W, D) => { for (const x of [X+.15, X+W-.65]) { for (let k = 0; k < 4; k++) box('metal', x, .1+k*.58, Z+.3, .5, .05, D*.3, !k); for (const b of [0, D*.3-.06]) for (const a of [0, .44]) box('metal', x+a, 0, Z+.3+b, .06, 2, .06); for (let k = 0; k < 9; k++) box(k%2 ? 'sheet' : 'metal', x+.08, .15+(k%3)*.58, Z+.45+Math.floor(k/3)*.95, .32, .22+k%2*.12, .4) } },
  pipes: (X, Z, W, D) => { for (let k = 0; k < 4; k++) box('metal', X+.1+k*.24, 0, Z+.1, .13, TALL, .13, k === 1, .6); for (let k = 0; k < 3; k++) box('metal', X, TALL-.5-k*.22, Z+.3+k*.2, W, .12, .12, 0, .6); box('metal', X+W-1.3, 0, Z+D-1.4, 1.1, 1.3, 1.1, 1) },
  treatment: (X, Z, W, D) => { for (const a of [-.75, .7]) box('sheet', X+W/2+a, 0, Z+D/2-2.1, .09, TALL, .09, 1); box('sheet', X+W/2-.75, 2.3, Z+D/2-2.1, 1.54, .12, .09); for (const z of [.4, 1.6, 2.8, D-3.4, D-2.2]) box('metal', X+.1, 0, Z+z, .7, .9+z%3*.4, 1, 1); cart(X+W-1.2, Z+.4); cart(X+W-1.2, Z+D-1.2) },
  passage: (X, Z, W, D, i) => { const long = Math.max(W, D), ways = ESC.ways.filter(w => w.a === i || w.b === i); for (let k = 5; k < long/CELL-4; k += 11) { const x = W > D ? X+k*CELL : X+.12, z = W > D ? Z+.12 : Z+k*CELL; if (ways.every(w => Math.abs((W > D ? (w.x+.5)*CELL-x : (w.y+.5)*CELL-z)) > 2.6)) (k%2 ? cart(x, z) : box('metal', x, 0, z, .6, .8, .6, 1)) } },
}
const reach = (from, shut) => { const d = Array(ROOMS.length).fill(-1), q = [from]; d[from] = 0; while (q.length) { const r = q.shift(); LINKS.forEach(([a, b], i) => { if (shut.has(i)) return; const o = a === r ? b : b === r ? a : -1; if (o >= 0 && d[o] < 0) { d[o] = d[r]+1; q.push(o) } }) } return d }
const LOCKS = ESC.ways.flatMap((w, i) => w.door ? [i] : [])      // only real doors can shut; where halls simply meet there is nothing to lock
function steps(x, y, shut) {                     // walking distance in cells from one spot to everywhere, doors shut as given
  const d = new Int32Array(GW*GH).fill(-1), bar = new Set(ESC.ways.flatMap((w, i) => shut.has(i) ? [w.y*GW+w.x] : [])), s = y*GW+x, q = [s]; d[s] = 0
  for (let n = 0; n < q.length; n++) { const c = q[n]; for (const o of [c+1, c-1, c+GW, c-GW]) if (grid[o] && d[o] < 0 && !bar.has(o)) { d[o] = d[c]+1; q.push(o) } } return d
}
const heart0 = i => { const m = mid(i); return [Math.round(m.cx), Math.round(m.cy)] }, cellOf = i => { const [x, y] = heart0(i); return y*GW+x }
function deal() {                                // which doors are shut this time: always a way out, never a short one
  let best = null; for (let n = 0; n < 60; n++) { const shut = new Set(); for (const i of [...LOCKS].sort(() => rnd()-.5)) { shut.add(i); const d = reach(START, shut); if (d[EXIT] < 0 || d[EXIT] > 10 || d.filter(v => v < 0).length > 2 || shut.size > 4) shut.delete(i) } const far = reach(START, shut)[EXIT]; if (!best || far > best.far) best = {shut, far}; if (far >= LONGEST) break } return best.shut
}
function build() {
  if (world) { scene.remove(world); world.traverse(o => o.geometry?.dispose()) } world = new T.Group(); scene.add(world); grid = new Uint8Array(GW*GH); blocks = []; doors = []; lamps = []; edges = []; for (const k in pile) delete pile[k]; const r = rng(77), shut = deal()
  ROOMS.forEach((_, i) => { const m = mid(i); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) grid[(m.y0+y)*GW+m.x0+x] = 1; const nx = Math.max(1, Math.round(m.w/10)), ny = Math.max(1, Math.round(m.h/10)); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if ((i+x+y)%3 !== 1) lamps.push([(m.x0+m.w*(x+.5)/nx)*CELL, (m.y0+m.h*(y+.5)/ny)*CELL, r()]) })
  ESC.ways.forEach((w, i) => { for (const [x, y] of w.cells) if (!grid[y*GW+x]) grid[y*GW+x] = 2; doors.push({i, a: w.a, b: w.b, x: w.x, y: w.y, across: w.across, gate: !!w.door, locked: shut.has(i), swing: shut.has(i) ? 0 : 1}) })
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { if (!grid[y*GW+x]) continue; const X = x*CELL, Z = y*CELL, C = CELL, H = TALL, q = [x%2/2, y%2/2, x%2/2+.5, y%2/2+.5]
    quad('floor', [X,0,Z],[X+C,0,Z],[X+C,0,Z+C],[X,0,Z+C],q); quad('concrete', [X,H,Z],[X+C,H,Z],[X+C,H,Z+C],[X,H,Z+C],[0,0,.7,.7])
    const u = k => [k%2/2, 0, k%2/2+.5, 1]
    if (!at(x, y-1)) quad('wallA', [X,0,Z],[X+C,0,Z],[X+C,H,Z],[X,H,Z],u(x)); if (!at(x, y+1)) quad('wallA', [X,0,Z+C],[X+C,0,Z+C],[X+C,H,Z+C],[X,H,Z+C],u(x)); if (!at(x-1, y)) quad('wallA', [X,0,Z],[X,0,Z+C],[X,H,Z+C],[X,H,Z],u(y)); if (!at(x+1, y)) quad('wallA', [X+C,0,Z],[X+C,0,Z+C],[X+C,H,Z+C],[X+C,H,Z],u(y)) }
  ROOMS.forEach((q, i) => { const m = mid(i); FURNISH[q[5]](m.x0*CELL, m.y0*CELL, m.w*CELL, m.h*CELL, i) })
  const lampMesh = []; for (const [x, z] of lamps) { const m = new T.Mesh(new T.BoxGeometry(1.3, .06, .22), glow); m.position.set(x, TALL-.06, z); world.add(m) }
  for (const d of doors) { if (!d.gate) continue; const X = (d.x+.5)*CELL, Z = (d.y+.5)*CELL, w = CELL, f = d.across ? (a, y, b, c, h, e) => box('metal', X+b, y, Z+a, e, h, c) : (a, y, b, c, h, e) => box('metal', X+a, y, Z+b, c, h, e); f(-w/2, 0, -.12, .16, TALL, .24); f(w/2-.16, 0, -.12, .16, TALL, .24); f(-w/2, 2.3, -.12, w, TALL-2.3, .24)
    const g = new T.PlaneGeometry(w-.32, 2.3); g.translate((w-.32)/2, 1.15, 0); const n = g.attributes.position.count, l = lampAt(X, 1.4, Z); g.setAttribute('lamp', new T.Float32BufferAttribute(Array(n).fill(l[0]), 1)); g.setAttribute('ph', new T.Float32BufferAttribute(Array(n).fill(l[1]), 1)); d.leaf = new T.Mesh(g, LAB ? GASSED : SKIN.doorR); d.leaf.position.set(d.across ? X : X-w/2+.16, 0, d.across ? Z+w/2-.16 : Z); d.turn = d.across ? Math.PI/2 : 0; world.add(d.leaf) }
  // the way out: the elevator doors, with light behind them
  const e = mid(EXIT), X = e.x0*CELL+.04, Z = (e.y0+e.h/2)*CELL, sign = document.createElement('canvas'); sign.width = 256; sign.height = 96; const g = sign.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 96); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 84); g.font = '84px VT323,monospace'; g.textAlign = 'center'; g.fillText('EXIT', 128, 74)
  const s = new T.Mesh(new T.PlaneGeometry(1.5, .56), new T.MeshBasicMaterial({map: new T.CanvasTexture(sign), side: T.DoubleSide})); s.rotation.y = Math.PI/2; s.position.set(X+.1, 2.6, Z); world.add(s); for (const k of [-.62, .62]) { const m = new T.Mesh(new T.PlaneGeometry(1.12, 2.2), glow); m.rotation.y = Math.PI/2; m.position.set(X, 1.1, Z+k); world.add(m) } box('metal', X, 0, Z-.06, .08, 2.2, .12); box('metal', X, 1, Z-1.3, .1, .1, 2.6); box('metal', X, 2.2, Z-1.35, .1, .1, 2.7); spots = {x: X, z: Z}
  const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(edges, 3)); world.add(new T.LineSegments(eg, LINE))
  // the red light: one over the opening you should take, one over the door beyond it
  leds = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(RED_DOT, 10, 8), new T.MeshBasicMaterial({color: 0xff0000})); m.visible = false; world.add(m); return m }); led = -1
  // the special item, a stand-in shape: always reachable, never on the shortest way out
  { const s = new Set(doors.filter(d => d.locked).map(d => d.i)), from = steps(...heart0(START), s), to = steps(...heart0(EXIT), s), trip = i => (from[cellOf(i)]+to[cellOf(i)])*CELL, extra = i => trip(i)-from[cellOf(EXIT)]*CELL, ok = ROOMS.map((_, i) => i).filter(i => i !== START && i !== EXIT && ROOMS[i][5] !== 'passage' && from[cellOf(i)] > 0 && trip(i) <= ITEM_TRIP); let can = ok.filter(i => extra(i) >= ITEM_AWAY); if (!can.length) { const m = Math.max(...ok.map(extra)); can = ok.filter(i => extra(i) === m) }
    const room = can[Math.floor(rnd()*can.length)], m = mid(room); let x, z; for (let k = 0; k < 80; k++) { x = (m.x0+.8+rnd()*(m.w-1.6))*CELL; z = (m.y0+.8+rnd()*(m.h-1.6))*CELL; if (free(x, z) && free(x+.5, z) && free(x-.5, z) && free(x, z+.5) && free(x, z-.5)) break }
    const g = new T.OctahedronGeometry(.24), o = new T.Mesh(g, glow); o.add(new T.Mesh(new T.OctahedronGeometry(.25), new T.MeshBasicMaterial({color: 0, wireframe: true}))); const post = new T.Mesh(new T.BoxGeometry(.05, .75, .05), glow); post.position.set(x, .375, z); o.position.set(x, 1.15, z); world.add(o, post); item = {room, x, z, o, post, got: false} }
  plan = drawPlan()
  for (const m in pile) world.add(new T.Mesh(geo(m), SKIN[m]))
}
// ---- the map, seen once ----
function drawPlan() {
  const c = document.createElement('canvas'), k = post.uniforms.cell.value; c.width = Math.ceil(cv.width/k)*2; c.height = Math.ceil(cv.height/k)*2; const g = c.getContext('2d'), z = Math.min(c.width/(GW+3), c.height*.84/(GH+2)), X = x => (c.width-GW*z)/2+x*z, Y = y => c.height*.55-GH*z/2+y*z, L = Math.max(3, z*.55); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y*GW+x]) g.fillRect(X(x)-L/2, Y(y)-L/2, z+L, z+L); g.fillStyle = '#4a4a4a'; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y*GW+x]) g.fillRect(X(x)-.5, Y(y)-.5, z+1, z+1)
  for (const d of doors) if (d.locked) { const x = X(d.x+.5), y = Y(d.y+.5), q = z*1.5; g.fillStyle = '#000'; g.fillRect(x-q, y-q, 2*q, 2*q); g.strokeStyle = '#fff'; g.lineWidth = L; g.beginPath(); g.moveTo(x-q, y-q); g.lineTo(x+q, y+q); g.moveTo(x+q, y-q); g.lineTo(x-q, y+q); g.stroke() }
  const a = mid(START), e = mid(EXIT), ax = X(a.cx+.5), ay = Y(a.cy+.5), q = z*2.4; g.fillStyle = '#000'; g.fillRect(X(a.x0)+L/2, Y(a.y0)+L/2, a.w*z-L, a.h*z-L); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(ax, ay-q); g.lineTo(ax+q, ay+q); g.lineTo(ax-q, ay+q); g.fill()
  g.fillRect(X(e.x0), Y(e.y0), e.w*z, e.h*z); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${Math.max(34, z*8)}px VT323,monospace`; g.fillText('EXIT', X(e.x0+1), Y(LAB ? e.y0+e.h+5 : e.y0-4.5)); const t = new T.CanvasTexture(c); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; return t
}
// ---- sound ----
let ac, bits, song, hiss, vol, loading = false, tune = ''; const CUE = {step: [.43,.105], lock: [1.665,.3], lub: [2.73217,.18], dub: [2.96217,.18], zap: [2.41,.11], ok: [1.425,.19]}
async function audio() { if (ac || loading || !isOn()) return; loading = true; try { const c = ctx(), get = n => fetch(file(n)).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)); [bits, song] = await Promise.all([get('sfx.wav'), get('keypad.mp3')]); const b = c.createBuffer(1, c.sampleRate*2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd()*2-1; hiss = b; vol = c.createGain(); vol.connect(c.destination); ac = c; if (dead) vol.disconnect() } catch (e) { console.warn(e) } loading = false }
const cue = (n, v = 1, slow = 1) => { if (!bits) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bits; s.playbackRate.value = slow; g.gain.value = v; s.connect(g).connect(vol); s.start(0, ...CUE[n]) }
let beds = []; const loop = (b, v, cut, a, z) => { if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; if (z) { s.loopStart = a; s.loopEnd = z } f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = .4; g.gain.value = 0; g.gain.setTargetAtTime(v, ac.currentTime, .6); s.connect(f).connect(g).connect(vol); s.start(0, a || 0); beds.push([s, g]) }, quiet = () => { tune = ''; for (const [s, g] of beds) { g.gain.setTargetAtTime(0, ac.currentTime, .2); s.stop(ac.currentTime+1) } beds = [] }
function hum(kind) { if (kind && tune === kind) return; quiet(); if (!ac) return; tune = kind; if (kind === 'map') loop(hiss, .09, 2600); if (kind === 'run') { loop(hiss, .05, 2600); loop(song, .5, 1500, .5, .5+160/3) } }
// ---- the run ----
const me = {x: 0, z: 0, yaw: 0, pitch: 0, dist: 0}, keys = new Set(); let dead = false, got = null, mode = 'card', clock = 0, left = TIME, nextLock = 0, heart = 0, step = 0, shot = 0, hold = null, slip = 0, last = 0, shotT = 0, flash = 0, shut = 0
const pics = Object.fromEntries([...SHOTS.map(q => q[0]), ...Array.from({length: SWING}, (_, i) => 'swing'+i)].map(n => [n, load.load(file('challenge/'+(LAB ? `lab_${WHO}${n.startsWith('swing') ? '_'+n : n.slice(3)}` : WHO+'_'+n)+'.webp'))])); const roomAt = (x, z) => { const a = x/CELL, b = z/CELL; return ROOMS.findIndex((_, i) => { const m = mid(i); return a >= m.x0 && b >= m.y0 && a < m.x0+m.w && b < m.y0+m.h }) }
const near = () => { const r = roomAt(me.x, me.z); if (r >= 0) return r; let b = 0, d = 1e9; ROOMS.forEach((_, i) => { const m = mid(i), k = Math.abs(m.cx*CELL-me.x)+Math.abs(m.cy*CELL-me.z); if (k < d) { d = k; b = i } }); return b }
function free(x, z) { const R = .32; for (const [a, b] of [[-R,-R],[R,-R],[-R,R],[R,R]]) { const cx = Math.floor((x+a)/CELL), cz = Math.floor((z+b)/CELL); if (!at(cx, cz)) return false } for (const d of doors) if (d.locked) { const X = (d.x+.5)*CELL, Z = (d.y+.5)*CELL; if (Math.abs((d.across ? x-X : z-Z)) < .42 && Math.abs(d.across ? z-Z : x-X) < CELL) return false } return !blocks.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) }
function begin() { $('#over').hidden = true; build(); mode = 'shots'; shot = 0; shotT = 0; left = TIME; $('#card').hidden = true; $('#card').className = ''; post.uniforms.red.value = 0; const m = mid(START); me.x = (m.cx+.5)*CELL; me.z = (m.cy+.5)*CELL+.4; me.yaw = 0; me.pitch = 0; me.dist = 0; hold = null; keys.clear(); nextLock = LOCK_EVERY[0]+rnd()*(LOCK_EVERY[1]-LOCK_EVERY[0]); cv.focus({preventScroll: true}) }
function end(won) { mode = 'over'; got = {won, level: won && item.got}; quiet(); $('#hud').hidden = true; $('#stick').hidden = true; $('#card').className = won ? 'good' : 'bad'; $('#head').textContent = won ? 'Participation retained.' : 'Participation terminated.'; $('#text').textContent = won ? `Out with ${Math.ceil(left)} seconds left. ${item.got ? 'You gained a whole level.' : 'The level-up is still in there.'}` : item.got ? 'You found the level-up, but you lose it if you don\u2019t get out.' : 'You did not find the way out.'; $('#go').textContent = 'Continue'; $('#how').textContent = ''; $('#card').hidden = false; $('#go').focus(); if (ac) cue(won ? 'ok' : 'zap', 1.4, won ? 1 : .5) }
function rightWay() {                            // which door leads out from here, as things stand now
  const r = near(), d = reach(EXIT, new Set(doors.filter(q => q.locked).map(q => q.i))); return r === EXIT ? null : doors.find(q => !q.locked && (q.a === r || q.b === r) && d[q.a === r ? q.b : q.a] === d[r]-1)
}
function light() {
  const d = rightWay(), r = near(); led = d ? d.i : -1; leds[0].visible = leds[1].visible = !!d && RED_DOT > 0; if (!d) return
  const m = mid(r), k = d.across ? Math.sign(d.x-m.cx) : Math.sign(d.y-m.cy), edge = d.across ? (k > 0 ? m.x0+m.w : m.x0)*CELL-k*.12 : (k > 0 ? m.y0+m.h : m.y0)*CELL-k*.12
  leds[0].position.set(d.across ? edge : (d.x+.5)*CELL, 2.42, d.across ? (d.y+.5)*CELL : edge); leds[1].position.set((d.x+.5)*CELL-(d.across ? k*.2 : 0), 2.42, (d.y+.5)*CELL-(d.across ? 0 : k*.2))
}
function launch() { shut = 1; slip = 1; $('#hud').hidden = false; $('#got').textContent = '\u25C7'; }
function lockOne() {                             // never the door you're at, and never one that would leave no way out
  const here = near(), can = doors.filter(d => d.gate && !d.locked && Math.hypot((d.x+.5)*CELL-me.x, (d.y+.5)*CELL-me.z) > 4), shutNow = new Set(doors.filter(d => d.locked).map(d => d.i))
  can.sort(() => rnd()-.5); const ends = r => { const inHall = roomAt(me.x, me.z) < 0; return inHall ? doors.filter(d => (d.a === r || d.b === r)).flatMap(d => [d.a, d.b]) : [r] }
  const cell = [Math.floor(me.x/CELL), Math.floor(me.z/CELL)]
  for (const d of can) { const s = new Set(shutNow).add(d.i), home = steps(...cell, s)[cellOf(EXIT)]*CELL; if (home > left*WALK*.62) continue; if (ends(here).every(r => reach(r, s)[EXIT] >= 0 || reach(r, shutNow)[EXIT] < 0) && reach(here, s)[EXIT] >= 0 && (item.got || reach(here, s)[item.room] >= 0 || reach(here, shutNow)[item.room] < 0)) { d.locked = true; if (ac) { const far = Math.hypot((d.x+.5)*CELL-me.x, (d.y+.5)*CELL-me.z); cue('lock', Math.max(.35, 2-far*.05), .7) } slip = 1; return d.i } } return -1
}
function frame(ms) {
  if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (ms-last)/1000 || 0); last = ms; if (!window.Dev?.open) tick(dt)
}
function size() { const W = innerWidth, H = innerHeight, D = Math.min(2, devicePixelRatio || 1); ren.setPixelRatio(D); ren.setSize(W, H, false); const c = Math.max(2, Math.round(Math.min(W, H)*D/DOTS)); post.uniforms.cell.value = c; post.uniforms.res.value.set(cv.width, cv.height); rt.setSize(Math.ceil(cv.width/c)*2, Math.ceil(cv.height/c)*2); cam.aspect = W/H; cam.fov = W > H ? 68 : 84; cam.updateProjectionMatrix() }
function tick(dt) {
  if (isOn()) audio(); if (vol) vol.gain.value = isOn() ? 1 : 0; if (ac && (mode === 'map' || mode === 'run')) hum(mode)
  clock += dt; const u = post.uniforms; u.t.value = clock%600; beat.value = clock%600; slip = Math.max(0, slip-dt*1.6); if (!calm.matches && mode === 'run' && rnd() < dt*TEAR) slip = Math.max(slip, .6+rnd()*.4); u.slip.value = calm.matches ? 0 : Math.min(1, slip*1.5); flash = Math.max(0, flash-dt*1.5); u.flash.value = flash; u.shut.value = shut
  if (mode !== 'run') u.led.value = 0
  if (mode === 'card' || mode === 'shots') {
    const q = SHOTS[mode === 'card' ? 0 : shot], [n, a, b, secs, k0, k1, words] = q, k = mode === 'card' ? 0 : Math.min(1, shotT/secs), e = k*k*(3-2*k), z = a[2]*Math.pow(b[2]/a[2], e), im = pics[n].image, W = cv.width/cv.height, I = im ? im.width/im.height : 1, cap = 1-.16*e, w = Math.min(z, cap*W/I, 1), h = w*I/W, f = (v, s) => Math.max(s/2, Math.min(1-s/2, v))
    u.pic.value = pics[n]; u.fade.value = 0; if (LAB && shot === 3 && mode === 'shots') { if (SWING) u.pic.value = shotT < .5 ? pics.lab3 : pics['swing'+Math.min(SWING-1, Math.floor((shotT-.5)/.13))]; else { u.pic.value = pics.lab3; u.pic2.value = pics.lab4; u.fade.value = Math.max(0.001, Math.min(1, (shotT-.4)/.8)) } } u.crop.value.set(f(a[0]+(b[0]-a[0])*e, w), 1-f(a[1]+(b[1]-a[1])*e, h), w, h); u.amt.value = k0+(k1-k0)*k; u.grain.value = GRAIN; ren.render(flat, eye)
    if (mode === 'shots') { shotT += dt; $('#say').hidden = !words || shotT < .5; if (words) $('#say').textContent = words; if (shot === SHOTS.length-1) shut = Math.max(0, (k-.86)/.14); if (k >= 1) { shot++; shotT = 0; $('#say').hidden = true; if (shot === 2) { cue('zap', 1.3, .6); slip = 1 } if (shot >= SHOTS.length) { mode = MAP ? 'map' : 'run'; shut = 1; if (!MAP) launch() } } }
    return
  }
  u.fade.value = 0
  if (mode === 'map') {                          // the whole level, once, and gone
    shotT += dt; shut = shotT < .25 ? 1-shotT/.25 : shotT > MAP-.12 ? 1 : 0; u.pic.value = plan; u.crop.value.set(.5, .5, 1, 1); u.amt.value = 1; u.grain.value = GRAIN*.8; u.slip.value = !calm.matches && shotT > MAP-.7 ? 1 : 0; ren.render(flat, eye)
    if (shotT >= MAP) { mode = 'run'; launch() } return
  }
  if (mode === 'run') {
    shut = Math.max(0, shut-dt*1.3); left -= dt
    let go = (keys.has('ArrowUp') || keys.has('w'))-(keys.has('ArrowDown') || keys.has('s')), side = keys.has('d')-keys.has('a'), turn = keys.has('ArrowLeft')-keys.has('ArrowRight')
    if (hold?.stick) { go = Math.max(-1, Math.min(1, (hold.y0-hold.y)/48)); turn = -Math.max(-1, Math.min(1, (hold.x-hold.x0)/52)); turn *= Math.abs(turn); if (Math.abs(go) < .15) go = 0 }
    me.yaw += turn*TURN*dt; const n = Math.max(1, Math.hypot(go, side)), v = WALK*dt/n*(go < 0 ? .7 : 1), sx = -Math.sin(me.yaw), sz = -Math.cos(me.yaw), dx = (sx*go-sz*side)*v, dz = (sz*go+sx*side)*v, ox = me.x, oz = me.z
    if (free(me.x+dx, me.z)) me.x += dx; if (free(me.x, me.z+dz)) me.z += dz; const moved = Math.hypot(me.x-ox, me.z-oz); me.dist += moved; if (me.dist-step > 1.5) { step = me.dist; if (ac) cue('step', .5, .8+rnd()*.15) }
    nextLock -= dt; if (nextLock <= 0) { lockOne(); nextLock = LOCK_EVERY[0]+rnd()*(LOCK_EVERY[1]-LOCK_EVERY[0]) }
    const p = left/TIME, gap = .42+.55*p; heart -= dt; if (heart <= 0) { heart = gap; if (ac) { cue('lub', 1.5); setTimeout(() => mode === 'run' && cue('dub', 1.2), gap*280) } }
    u.red.value = Math.max(0, 1-left/45)*.9; u.grain.value = GRAIN*(1+Math.max(0, 1-left/30)); $('#bar b').style.transform = `scaleX(${Math.max(0, p)})`; $('#clock').textContent = Math.floor(Math.max(0, left)/60)+':'+String(Math.floor(Math.max(0, left)%60)).padStart(2, '0')
    for (const m of leds) m.scale.setScalar(Math.max(.25, Math.min(1, Math.hypot(m.position.x-me.x, m.position.z-me.z)/4))); ledT -= dt; if (ledT <= 0) { ledT = .2; light() } u.led.value = 1
    item.o.rotation.y += dt*2.4; if (!item.got && Math.hypot(me.x-item.x, me.z-item.z) < 1) { item.got = true; item.o.visible = item.post.visible = false; flash = .5; $('#got').textContent = '\u25C6'; $('#say').textContent = 'Level up. Now get out.'; $('#say').hidden = false; setTimeout(() => { $('#say').hidden = true }, 2200); if (ac) cue('ok', 1.6, .8) }
    if (Math.hypot(me.x-spots.x, me.z-spots.z) < 1.25) { flash = 1; end(true) } else if (left <= 0) end(false)
  }
  for (const d of doors) { if (!d.leaf) continue; d.swing += ((d.locked ? 0 : 1)-d.swing)*Math.min(1, dt*14); if (LAB) { d.leaf.rotation.y = d.turn; d.leaf.visible = d.swing < .9; d.leaf.scale.y = Math.max(.01, 1-d.swing) } else d.leaf.rotation.y = d.turn+d.swing*1.5 }
  const bob = calm.matches ? 0 : Math.sin(me.dist*4.2)*.045; cam.position.set(me.x, 1.55+bob, me.z); cam.rotation.set(me.pitch, me.yaw, calm.matches ? 0 : Math.sin(me.dist*2.1)*.012)
  ren.setRenderTarget(rt); ren.render(scene, cam); ren.setRenderTarget(null); u.pic.value = rt.texture; u.crop.value.set(.5, .5, 1, 1); u.amt.value = 1; ren.render(flat, eye)
}
// ---- input ----
const touch = matchMedia('(pointer:coarse)').matches; $('#how').textContent = touch ? 'Drag anywhere: up to walk, sideways to turn.' : 'Arrow keys or W A S D to walk and turn. Drag the mouse to look.'
cv.onpointerdown = e => { if (hold) return; try { cv.setPointerCapture(e.pointerId) } catch {} hold = {id: e.pointerId, stick: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY}; if (hold.stick && mode === 'run') { const s = $('#stick'); s.hidden = false; s.style.left = e.clientX+'px'; s.style.top = e.clientY+'px'; s.firstChild.style.transform = '' } }
cv.onpointermove = e => { if (!hold || e.pointerId !== hold.id) return; if (!hold.stick) { me.yaw -= (e.clientX-hold.x)*.005; me.pitch = Math.max(-.7, Math.min(.7, me.pitch-(e.clientY-hold.y)*.004)) } hold.x = e.clientX; hold.y = e.clientY; const c = v => Math.max(-50, Math.min(50, v)); $('#stick').firstChild.style.transform = `translate(${c(hold.x-hold.x0)}px,${c(hold.y-hold.y0)}px)` }
cv.onpointerup = cv.onpointercancel = e => { if (hold?.id === e.pointerId) { hold = null; $('#stick').hidden = true } }
const key = e => e.key.length === 1 ? e.key.toLowerCase() : e.key; addEventListener('keydown', e => { if (mode !== 'run' || e.ctrlKey || e.metaKey) return; keys.add(key(e)); if (e.key.startsWith('Arrow')) e.preventDefault(); e.stopPropagation() }, life); addEventListener('keyup', e => keys.delete(key(e)), life); addEventListener('blur', () => { keys.clear(); hold = null; $('#stick').hidden = true }, life)
const leave = v => { dead = true; off.abort(); quiet(); vol?.disconnect(); holder.remove(); ren.dispose(); ren.forceContextLoss(); done(v) }
$('#go').onclick = () => mode === 'over' ? leave(got) : begin(); $('#over').onclick = () => leave(null); sig.addEventListener('abort', () => dead || leave(null), life)
addEventListener('resize', size, life); size(); $('#go').focus({preventScroll: true}); requestAnimationFrame(frame)
window.__c = {me, ren, tick, begin,  get item() { return item }, get led() { return led }, rightWay, light, lockOne, reach, free, get doors() { return doors }, get mode() { return mode }, set mode(m) { mode = m }, get left() { return left }, set left(v) { left = v }, near, mid, keys, START, EXIT, LINKS, CELL, get spots() { return spots }, set shut(v) { shut = v }}
})
