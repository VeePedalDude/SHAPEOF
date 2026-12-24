#!/usr/bin/env python3
"""Plays level 1's main line and checks it: The Examiner, FIT, hidden rooms, footprints, the Charge Nurse, the guard, the debt, losing a fight. python3 tools/tests/playthrough.py [0 1 2]"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    for who in map(int,sys.argv[1:] or '0'):
        print(['Mara','Daniel','Morgan'][who]); g=Game(p,who,390,780,True); J=g.js; J("__room.my.burden=300"); fit=lambda:J('__room.my.fit')
        cols=set(); [(cols.add(J("__room.step()")),g.wait(130)) for _ in range(16)]; check('stands breathing',len(cols)>5 and max(cols)<12,sorted(cols))
        s=J("LEVEL.stains.filter(s=>s[0]>21&&s[0]<24&&s[1]<6).pop()"); g.put(*s[:2]); [g.g.keyboard.down(k) for k in('ArrowLeft','ArrowDown')]; g.wait(700); c=J("__room.step()"); g.wait(1500); [g.g.keyboard.up(k) for k in('ArrowLeft','ArrowDown')]; check('walking frames',c>=12,c); check('footprints after a stain',J('__room.prints.length')>4); g.shot(f'prints{who}')
        g.put(-14.5,-25); J("__room.to('special')"); g.win(); g.talk(); g.more(); check('The Examiner forces FIT 5',fit()==5); check('the hidden room opens',J("[...__room.Ward.shown]")==['unlisted'])
        for k,want in(('tooth',10),('shard',13)):
            i,a,b=J("k=>{const i=__room.C.found.findIndex(q=>q[0]===k);return[i,...__room.C.found[i].slice(1)]}",k); g.put(a-(k=='tooth'),b+1); was=fit(); J("i=>__room.to('item'+i)",i); g.g.wait_for_selector('.over.care'); g.tap('.care .row button:nth-child(2)'); g.wait(300); check(f'{k} can be left',fit()==was); J("i=>__room.to('item'+i)",i); g.g.wait_for_selector('.over.care'); g.tap('.care .row button:nth-child(1)'); g.talk(); g.more(); check(f'{k} taken',fit()==want,fit())
        J("LEVEL.spaces.filter(q=>q.name&&!q.secret&&q.id!=='ward').forEach(q=>__room.w.seen.add(q.id));{const[x,y]=__room.Ward.pt([960,672]);__room.me.x=__room.cam.x=x;__room.me.y=__room.cam.y=y}"); g.talk(); check('every room seen',fit()==15,fit())
        J("__room.my.fit+=5"); g.put(*J("[LEVEL.nurse[0]+2,LEVEL.nurse[1]+2.5]")); J("__room.to('nurse')"); g.g.wait_for_selector('.over.nurse'); g.shot(f'nurse{who}'); g.tap('.over.nurse .two button:nth-child(1)'); g.win(); o=g.talk(); g.wait(500); g.g.locator('.behold').count() and (g.wait(3000),g.shot('keepsake_first'),g.tap('.behold>button')); o+=g.more(); g.g.wait_for_selector('.over.mirror'); g.tap('.over.mirror .row button:nth-child(2)'); g.wait(300)
        check('elevator key after the guard',J('__room.my.lift')==2); check('level 1 holds FIT 25',fit()==25,fit()); check('woke with a tenth of Vitality',J('__room.my.current_vitality/__room.my.maximum_vitality')<=.11)
        g.tap('.open-chart:not(.open-map)'); g.g.wait_for_selector('.over.chart'); g.tap('.paper nav button:nth-child(2)'); g.wait(200); g.tap('.fine'); g.wait(200); g.g.keyboard.press('Escape'); g.wait(300); J("__room.to('desk')"); g.g.wait_for_selector('.over.care'); g.g.get_by_text('Request statement').click(); o=g.talk(); check('the statement adds up',sum(int(x.split(': ')[1]) for x in o[:-2])==int(o[-2].split(': ')[1][:-1]),o[-2])
        J("__room.my.xp=22;__room.my.current_vitality=1;__room.battle('kin');0")
        for _ in range(80):
            if g.g.locator('.over.talk').count(): break
            J("()=>{const o=document.querySelector('.over.battle');if(!o)return;const v=[...o.querySelectorAll('.answers button:not(:disabled)')];if(v.length){v.find(b=>b.dataset.i!==o.dataset.right).click();return}const t=o.querySelector('.tiers button:not(:disabled)');if(t){t.click();return}o.querySelector('.acts button:not(:disabled)')?.click()}"); g.wait(400)
        g.talk(); lost=J('Math.ceil(__room.B.next(__room.my,__room.C)*__room.C.tuning.lost_xp)'); check('losing costs a little XP',J('__room.my.xp')==max(0,22-lost),f'-{lost}'); check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
