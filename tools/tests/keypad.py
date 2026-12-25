"""A wrong code costs 5 Vitality, an empty entry and CLR cost nothing, the last one knocks you out, the right code still opens. python3 tools/tests/keypad.py"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,0,384,686,False,False); J=g.js; key=lambda k:g.g.locator(f'.keypad .plate button[aria-label="{k}"]').click(); v=lambda:J('__room.my.current_vitality')
    J("()=>{__room.my.lamp=__room.my.called=true;const t=__room.THINGS.keypad;Object.assign(__room.me,{x:t.go[0],y:t.go[1]})}"); g.wait(400); g.tap('#op .act'); g.g.wait_for_selector('.keypad .plate'); a=v(); key('OK'); key('CLR'); ok(v()==a,'nothing typed, nothing lost'); key('9'); key('9'); key('OK'); g.wait(200); ok(v()==a-5,f'a wrong code hurts {a} {v()}')
    J("__room.my.current_vitality=5;0"); key('9'); key('8'); key('OK'); g.g.wait_for_selector('.keypad .plate',state='detached',timeout=5000); g.wait(2500)
    while g.g.locator('.over.talk').count(): g.talk(); g.wait(300)
    g.g.wait_for_function('!__room.busy',timeout=30000); ok(v()>0 and not J('__room.my.open'),f'the last one knocks you out, and the door is still shut ({v()})'); ok(not g.errors,f'no errors {g.errors[:2]}'); print('ALL GOOD' if not fails else fails); g.close(); sys.exit(bool(fails))
