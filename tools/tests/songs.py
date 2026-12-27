"""With the sound on: which song plays on which floor, up and down again. python3 tools/tests/songs.py"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,0,384,686,True); g.g.get_by_text('Sound off').first.click(); now=lambda:g.js("Opening.now()")
    def plays(n,why):
        for _ in range(60):
            if now()==n: break
            g.wait(250)
        ok(now()==n,f'{why}: {now()}')
    plays('room','level 1'); g.js("async()=>{await __room.dev.place2('south')}"); plays('returning','level 2')
    g.js("()=>{__room.dev.fight('kin')}"); g.g.wait_for_selector('.over.battle'); g.wait(1500); ok(now() in('battle','battle_back'),f'a level 1 enemy up here: {now()}'); b=g.js("async()=>{const b=__room.beat,a=b?.();await new Promise(r=>setTimeout(r,1000));return b?[a,b()]:null}"); print('beats in a second',b); g.js("__fight.end()"); plays('returning','back in the halls'); got=set()
    for _ in range(6):
        g.js("()=>{__room.dev.fight('kin')}"); g.g.wait_for_selector('.over.battle'); g.wait(900); got.add(now()); g.js("__fight.end()"); g.g.wait_for_function('!__room.busy',timeout=20000)
    ok(got=={'battle','battle_back'},f'both versions turn up: {got}')
    plays('returning','back to walking'); g.wait(1500); q=g.js("Opening.pos()"); g.js("()=>{__room.dev.fight('director')}"); plays('weight','the Lab Director'); g.wait(1200); w=g.js("Opening.pos()"); ok(abs(w['clock']-q['clock'])<1e-6 and abs(w['t']-w['clock'])%w['lap']<1e-3,f'his song takes over where the walking song was {q} {w}'); g.js("__fight.end()"); g.g.wait_for_function('!__room.busy',timeout=60000); print('after him',now())
    for who in ('assistant','suit','tank','scope','glovebox','slides','three','fridge'): plays('returning','walking'); g.js("i=>{__room.dev.fight(i)}",who); plays('weight',who); g.js("__fight.end()"); g.g.wait_for_function('!__room.busy',timeout=60000)
    for who in ('technician','radiologist'): g.js("i=>{__room.dev.fight(i)}",who); plays('orders',who); g.js("__fight.end()"); g.g.wait_for_function('!__room.busy',timeout=60000); plays('returning','walking on level 3')
    g.js("async()=>{await __room.dev.place2('south')}")
    g.js("()=>{__room.dev.elevator()}"); g.ride(1); g.g.wait_for_function('__room.floor===1',timeout=60000); plays('room','down again'); g.g.wait_for_function('!__room.busy',timeout=30000); g.js("()=>{__room.dev.fight('kin')}"); g.g.wait_for_selector('.over.battle'); g.wait(1500); ok(now() in('battle','battle_back'),f'a fight on level 1: {now()}'); g.js("__fight.end()")
    print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); sys.exit(bool(fails))
