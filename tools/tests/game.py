"""Starts the game in a headless browser. Shared by the tests here. Run them from the repo root after sh tools/setup.sh.
The page puts window.__room in reach once the first room is up: my (the patient), me (where they stand), w (doors), C (combat.json), place(true) to jump to the ward, to('desk') to walk to something."""
import base64, functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; N=ROOT/'.work/node/node_modules'; SHOTS=ROOT/'.work/shots'; SHOTS.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(): s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'game/title'))); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_port
face=lambda fam,f,w:f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode((N/'@fontsource'/f).read_bytes()).decode()})}}"
CSS=lambda:face('Silkscreen','silkscreen/files/silkscreen-latin-400-normal.woff2',400)+face('Silkscreen','silkscreen/files/silkscreen-latin-700-normal.woff2',700)+face('VT323','vt323/files/vt323-latin-400-normal.woff2',400)+face('Cinzel','cinzel/files/cinzel-latin-700-normal.woff2',700)
class Game:
    """who: 0 Mara, 1 Daniel, 2 Morgan. Stops in the first room, or in the ward with ward=True (doors open, no random fights)."""
    def __init__(s,p,who=0,w=820,h=620,touch=False,ward=True):
        s.b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); g=s.g=s.b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch).new_page(); s.touch=touch; s.errors=[]
        g.on('pageerror',lambda e:s.errors.append(str(e)[:300])); g.on('console',lambda m:s.errors.append(m.text[:200]) if m.type in('error','warning') and 'GL Driver' not in m.text and 'GPU stall' not in m.text else None)
        g.route('**/three.min.js',lambda r:r.fulfill(path=str(N/'three/build/three.min.js'),content_type='text/javascript')); g.route('**/fonts.g*/**',lambda r:r.fulfill(body=CSS(),content_type='text/css',headers={'access-control-allow-origin':'*'}))
        g.goto(f'http://127.0.0.1:{serve()}/index.html'); s.tap('#new'); g.wait_for_selector('#op .form.on',timeout=60000); s.wait(300); s.js("document.querySelectorAll('#op .keys button')[10].click();document.querySelector('#op .go').click()"); g.wait_for_selector('#op .pick.on',timeout=30000); s.wait(300)
        if who: s.tap(f'#op .trio button:nth-child({who+1})')
        s.tap('#op .choose'); g.wait_for_selector('#op .room.on'); s.wait(400)
        if ward: s.js("__room.my.open=true;__room.place(true);__room.w.left=true;__room.C.tuning.walk_chance=0;__room.w.doors.forEach(d=>d.locked=false)"); s.wait(300)
    def js(s,code,arg=None): return s.g.evaluate(code,arg)
    def wait(s,ms): s.g.wait_for_timeout(ms)
    def tap(s,sel): q=s.g.locator(sel).first; q.tap() if s.touch else q.click()
    def shot(s,name): s.g.screenshot(path=str(SHOTS/f'{name}.png'))
    def put(s,a,b): s.js("([a,b])=>{const[x,y]=__room.Ward.at(a,b);__room.me.x=__room.cam.x=x;__room.me.y=y;__room.cam.y=y-24}",[a,b]); s.wait(400)          # tiles, as in tools/level/plan.json
    def talk(s):                                         # reads a clipboard message to the end
        q='.over.talk:not(.care)'; s.g.wait_for_selector(q,timeout=60000); o=[]
        while s.g.locator(q).count(): o.append(s.g.locator('.over.talk p').text_content()); s.tap('.over.talk>button'); s.wait(140)
        return o
    def ride(s,n):                                       # inside the elevator: press a floor and arrive
        s.g.wait_for_selector('.over.cabin .near',timeout=60000); s.wait(900); s.g.locator(f'.cabin .dot[data-floor="{n}"]').click()
    def more(s): s.wait(450); return s.talk() if s.g.locator('.over.talk:not(.care)').count() else []
    def board(self):                                     # solves a lever board the short way and throws the big switch
        self.g.wait_for_selector('.over.levers .flip'); 
        for i in self.js("Levers.fewest(__board.b,__board.at)"): self.g.locator('.levers .flip').nth(i).click(); self.wait(60)
        self.g.wait_for_selector('.levers.ready'); self.g.locator('.levers .big').click(); self.g.wait_for_selector('.over.levers',state='detached')
    def win(s):                                          # plays a fight with right answers and never runs out of Vitality
        s.g.wait_for_selector('.over.battle',timeout=20000)
        for _ in range(500):
            if not s.g.locator('.over.battle').count(): return
            s.js("()=>{const m=__room.my;m.current_vitality=m.maximum_vitality;const o=document.querySelector('.over.battle');if(!o)return;const v=[...o.querySelectorAll('.answers button:not(:disabled)')];if(v.length){v.find(b=>b.dataset.i===o.dataset.right).click();return}const t=o.querySelector('.tiers button:not(:disabled)');if(t){t.click();return}o.querySelector('.acts button:not(:disabled)')?.click()}"); s.wait(250)
        raise SystemExit('the fight never ended')
    def close(s): s.b.close()
