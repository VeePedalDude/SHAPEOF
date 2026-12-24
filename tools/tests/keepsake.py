"""The special item in a fight: that it hits hard, rests, is saved, and what it looks like. python3 tools/tests/keepsake.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 1; fails=[]; N=['Mara','Daniel','Morgan'][who]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,who,384,686,True); J=g.js; ready="()=>{const b=document.querySelector('.over.battle .acts button');return b&&!b.disabled}"
    J("async()=>{await __room.dev.place2('south');__room.dev.fight('slides')}"); g.g.wait_for_function(ready,timeout=60000); ok(g.g.locator('.acts .keepsake').count()==0,'not there before the first boss'); J("__fight.end()"); g.g.wait_for_function("!__room.busy",timeout=20000); g.wait(400)
    J("()=>{const m=__room.my;m.beaten=m.split=true;m.current_vitality=m.maximum_vitality;__room.dev.fight('slides')}"); g.g.wait_for_function(ready,timeout=60000); ok('Ready' in g.g.locator('.acts .keepsake').inner_text(),'ready in a fight after a boss'); g.shot('keep_button'); hp=J("__fight.foe.hp"); g.tap('.acts .keepsake')
    for i in range(7): g.wait(380); g.shot(f'keep_{i}')
    g.g.wait_for_function("h=>__fight.foe.hp<h",arg=hp,timeout=20000); d=hp-J("__fight.foe.hp"); ok(d>=58,f'one blow of {d}, past the slides that stop big hits'); g.win(); g.wait(500); ok(J("__room.my.cool")==6,'then it rests; the fight it was used in does not count'); 
    ok(J("Files.unpack(__room.written()).items.cooldown")==6,'the code remembers'); left=[]
    for i in range(6):
        J("()=>{const m=__room.my;m.current_vitality=m.maximum_vitality;__room.dev.fight('tank')}"); g.g.wait_for_function(ready,timeout=60000); left.append(g.g.locator('.acts .keepsake').inner_text().split('\n')[-1]); (i==0) and g.shot('keep_rest'); J("__fight.foe.hp=1"); g.win(); g.wait(400)
    ok(left[0]=='Ready after 6 more wins' and left[-1]=='Ready after 1 more win' and J("__room.my.cool")==0,f'six wins and it is ready again {left}'); print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); print('ALL GOOD' if not fails else fails); sys.exit(bool(fails))
