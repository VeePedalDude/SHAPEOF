"""Level 2's lever boards: fair and solvable, running out resets the same board, stepping back keeps it, each lever once, harder as you go, areas that come back only need the lever, saving, and it all shows sideways. python3 tools/tests/levers.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); J=g.js; J("()=>{const m=__room.my;m.beaten=true;m.met=true;__room.dev.lie();m.lift=2}"); J("async()=>{await __room.dev.place2('south');__room.C.tuning.walk_chance=0}"); g.wait(400)
    r=J("()=>[0,1,2,3,4].map(t=>{let bad=0;for(let i=0;i<150;i++){const b=Levers.make(t),w=Levers.fewest(b,b.start);let s=b.start;w.forEach(k=>s^=b.moves[k]);if(!Levers.lit(b,s).every(Boolean)||w.length>=b.flips||Levers.lit(b,b.start).some(Boolean))bad++}return bad})"); ok(not any(r),f'150 boards of each kind: all solvable, with flips to spare, no light on at the start {r}')
    def go(i): J("i=>{const l=__room.lab,t=__room.THINGS['lever_'+l.gas[i].id];const[a,b]=l.tile(...t.go);__room.enter(a,b)}",i); g.wait(300); g.tap('#op .act')
    J("()=>{__room.my.hired=true}")          # level 2's tank has been dealt with, so every lever has its handle
    go(0); g.g.wait_for_selector('.levers .flip'); s=J('__board.b.start'); fit=J("(()=>{const o=document.querySelector('.levers');return o.scrollHeight<=o.clientHeight&&[...o.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})})()"); ok(fit,'fits the phone'); ok(g.g.locator('.levers .big').is_disabled(),'the big switch waits for all three lights')
    v=J('__room.my.current_vitality'); g.g.locator('.levers .flip').nth(0).click(); l=J('__board.left'); g.g.locator('.levers .quit').click(); g.wait(300); g.tap('#op .act'); g.g.wait_for_selector('.levers .flip'); ok(J('__board.left')==l,'walking away does not give the flips back')
    while not J('__board.busy'): g.g.locator('.levers .flip').nth(0).click(); g.wait(40)
    ok(J('__room.my.current_vitality')==v-10,'running out costs 10 Vitality'); g.shot('levers_hurt')
    ok('Out of flips' in g.g.locator('.levers .word').inner_text(),'you can run out'); g.wait(1800); ok(J('__board.at===__board.b.start&&__board.left===__board.b.flips&&!__board.busy'),'and it goes back to how it was'); g.g.locator('.levers .quit').click(); g.wait(300); ok(J('__room.lab.gas[0].on'),'stepping back changes nothing'); g.tap('#op .act'); g.g.wait_for_selector('.levers .flip'); ok(J('__board.b.start')==s,'the same board is waiting')
    g.g.set_viewport_size({'width':820,'height':390}); g.wait(400); w=J("(()=>{const o=document.querySelector('.levers').getBoundingClientRect(),q=[...document.querySelectorAll('.levers button')].map(b=>b.getBoundingClientRect());return[o.height,q.every(r=>r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth)]})()"); ok(w==[390,True],f'fits sideways {w}'); g.shot('levers_wide'); g.g.set_viewport_size({'width':384,'height':686}); g.wait(200); tiers=[]
    for i in(0,1,3,2,4):
        if i: go(i); g.g.wait_for_selector('.levers .flip')
        tiers.append(J('__board.b.tier')); g.board(); g.wait(900); g.g.wait_for_function('!__room.busy',timeout=20000); ok(not J(f'__room.lab.gas[{i}].on'),f'lever {i+1}, board {tiers[-1]+1}: gas off')
    ok(tiers==[0,1,2,3,4],'each one harder, in whatever order you do them'); f=J("Files.unpack(__room.written())"); ok(not [k for k in f['locked'] if k in('g1','g2','g3','g4','g5')],f'the save has all five off {f["locked"]}')
    J("()=>{for(let i=0;i<3000;i++)__room.lab.tick(.1,0,0,true)}"); ok(not J("__room.lab.gas.some(q=>q.on)"),'five minutes later nothing has come back')
    J("()=>{const q=__room.lab.gas[3];q.on=true;__room.my.current_vitality=5}"); go(3); g.g.wait_for_selector('.levers .flip')
    while not J('__board.busy'): g.g.locator('.levers .flip').nth(0).click(); g.wait(40)
    g.g.wait_for_selector('.over.levers',state='detached',timeout=9000); t=g.talk(); g.g.wait_for_function('!__room.busy',timeout=30000); ok(J('__room.my.current_vitality')>0 and J('__room.floor')==2,f'it can knock you out, and you wake up {t}')
    ok(not g.errors,f'no errors {g.errors[:3]}'); print('ALL GOOD' if not fails else fails); g.close(); sys.exit(bool(fails))
