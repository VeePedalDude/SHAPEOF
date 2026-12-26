"""Level 2's mirrors: shut below FIT 10, then every trip goes to the other side and out of the next of the four. python3 tools/tests/lab_mirror.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); J=g.js; J("()=>{const m=__room.my;m.beaten=true;m.met=true;__room.dev.lie();m.lift=2;m.fit=5}"); J("async()=>{await __room.dev.place2('south');__room.dev.gas(false);__room.C.tuning.walk_chance=0}"); g.wait(500)
    def at(i): J("k=>{const[x,y]=__room.THINGS[k].go;Object.assign(__room.me,{x,y});__room.cam.x=x;__room.cam.y=y-60}",f'glass{i}'); g.wait(300)
    here=lambda:J("()=>{const t=__room.THINGS,d=[0,1,2,3].map(i=>Math.hypot(t['glass'+i].go[0]-__room.me.x,t['glass'+i].go[1]-__room.me.y));return d.indexOf(Math.min(...d))+(Math.min(...d)<30?0:100)}")
    at(0); g.tap('#op .act'); g.g.wait_for_selector('.over.mirror .row button'); ok(g.g.locator('.through').count()==0,'shut below FIT 10'); g.g.locator('.over.mirror button',has_text='Return').click(); g.wait(300)
    J("__room.my.fit=10;0"); at(0); J("__room.me.x-=60;__room.me.y+=90"); g.wait(700); g.shot('mir_open'); at(0); g.tap('#op .act'); g.g.wait_for_selector('.through'); g.shot('mir_face'); g.tap('.through')
    g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=60000); ok(True,'the first trip leads to the other side'); g.wait(1500); g.shot('mir_hunt'); J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(500); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(1000)
    ok(J('__room.floor')==2 and here()==2,f'out on level 2, at the Wash Station ({here()})'); J("__room.my.itemized=__room.my.revised=true;0"); seen=[here()]
    for _ in range(4): g.wait(300); g.tap('#op .act'); g.g.wait_for_selector('.through'); g.tap('.through'); g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=60000); J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(500); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(1000); seen.append(here()); g.shot(f'mir{seen[-1]}')
    ok(seen==[2,3,1,0,2],f'a loop of all four {seen}'); ok(J("__room.Ward&&!document.querySelector('.dark')&&__room.busy===0"),'you can walk again'); ok(not g.errors,f'no errors {g.errors}'); print('ALL GOOD' if not fails else fails); g.close(); sys.exit(bool(fails))
