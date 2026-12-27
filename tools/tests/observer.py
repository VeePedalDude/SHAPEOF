"""The Observer is in every mirror room: far off and still from the start, closer after the find. Pictures in .work/shots/obs*. python3 tools/tests/observer.py far near"""
import sys; sys.path.insert(0,'tools/tests')
from playwright.sync_api import sync_playwright; from game import Game
with sync_playwright() as p:
    g=Game(p,1,384,686,True); J=g.js
    for f,cmd in ((1,"hunt"),(2,"hunt2"),(3,"hunt3")):
        J("()=>{const m=__room.my;m.fit=30}"); J("c=>{__room.dev[c]()}",cmd); g.g.wait_for_function("window.__h&&document.querySelector('.hunt')&&!__h.busy",timeout=90000); g.wait(900); J('Object.assign(__h.me,{x:1.3,z:-1,yaw:0})'); g.wait(300); g.shot(f'obs{f}_start'); J('Object.assign(__h.me,{x:1.3,z:-5,yaw:Math.PI})'); g.wait(2500); print(f,'before',J('[__h.them.visible,__h.them.position.z,__h.free(1.3,-14.2),__h.free(1.3,-12)]'))
        for i in range(5): J("i=>{__h.search(__h.spots[i])}",i); g.wait(200)
        g.g.wait_for_selector('.find button'); g.wait(300); g.shot(f'find{f}_a'); g.wait(1500); g.shot(f'find{f}_b'); g.wait(1400); g.shot(f'find{f}_c'); g.tap('.find button'); g.wait(900)
        if g.js("!!document.querySelector('.over.invoice')"): g.g.get_by_text('Fold',exact=True).click()
        else: print(g.talk())
        g.g.wait_for_function('!__h.busy'); 
        for q in __import__('sys').argv[1:] or ['far','near']:
            if q=='near': J("Object.assign(__h.me,{x:1.3,z:-5,yaw:Math.PI})"); g.wait(9000)
            J("Object.assign(__h.me,{x:1.3,z:-5,yaw:0})"); g.wait(700); print(f,q,J("[__h.them.visible,__h.them.position.toArray().map(v=>+v.toFixed(1)),__h.them.scale.toArray()]")); g.shot(f'obs{f}_{q}')
        J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(400); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(900)
    print(g.errors)
