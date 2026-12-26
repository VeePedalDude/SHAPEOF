#!/usr/bin/env python3
"""The other side of level 2's mirrors, the lab: every place can be reached and searched, the bill (new, or revised if you have it), the gas, getting out on level 2, only once. python3 tools/tests/hunt2.py [0 1 2]"""
import sys,time; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got,flush=True); ok or bad.append(what)
WALK=__import__('re').search(r'WALK="""(.*?)"""',open(__file__.replace('hunt2','hunt')).read(),16).group(1)
with sync_playwright() as p:
    for who in map(int,sys.argv[1:] or '0'):
        had=who%2==0; print(['Mara','Daniel','Morgan'][who],'with the bill already' if had else 'without a bill'); g=Game(p,who,390,780,True); J=g.js
        J("had=>{const m=__room.my;m.beaten=true;m.met=true;__room.dev.lie();m.lift=2;m.fit=10;m.itemized=had}",had); J("async()=>{await __room.dev.place2('south');__room.dev.gas(false);__room.C.tuning.walk_chance=0}"); g.wait(400)
        def enter(): J("()=>{const[x,y]=__room.THINGS.glass0.go;Object.assign(__room.me,{x,y});__room.cam.x=x;__room.cam.y=y}"); g.wait(300); g.tap('#op .act'); g.g.wait_for_selector('.through'); g.tap('.through')
        t=time.time(); enter(); g.g.wait_for_function('window.__h&&document.querySelector(".hunt.lab2")&&!__h.busy',timeout=60000); check('it is the lab',True,f'{time.time()-t:.1f}s, {J("__h.count()")} triangles'); g.wait(1600); g.shot(f'lab_hunt{who}'); z=J('__h.me.z')
        g.g.keyboard.down('ArrowUp'); g.wait(1500); g.g.keyboard.up('ArrowUp'); check('you can walk',J('__h.me.z')<z-.5); ways=J(WALK); check('every place can be walked to',all(d<1.3 for _,d,_ in ways),[(k,round(d,2)) for k,d,_ in ways]); order=[4,0,3,1,2][who:]+[4,0,3,1,2][:who]; said=[]
        for n,i in enumerate(order):
            k,d,(x,z)=ways[i]; J("([i,x,z])=>{const s=__h.spots[i];Object.assign(__h.me,{x,z,yaw:Math.atan2(-(s.x-x),-(s.z-z)),pitch:-.25})}",[i,x,z]); g.wait(500); lab=g.g.locator('.hunt .act').text_content(); check('  '+k,lab==J('i=>__h.spots[i].label',i),lab); g.shot(f'lab_spot_{k}')
            g.tap('.hunt .act'); g.wait(300); said.append(g.g.locator('.hunt .line').text_content())
        check('the bill is in the last place, '+('revised' if had else 'new'),('something else' in said[-1])==had and 'last place' in said[-1] and not any('last place' in s for s in said[:-1]),said[-1]); g.g.wait_for_selector('.over.talk' if had else '.over.invoice',timeout=9000); g.wait(400); g.shot('hunt2_find')
        if had: t=g.talk(); check('the second floor you finish gives the Portable File','saved anywhere' in t[1],t)
        else: g.g.get_by_text('Fold',exact=True).click()
        g.g.wait_for_function('!__h.busy')
        J("Object.assign(__h.me,{x:1.3,z:-6,yaw:Math.PI})"); a=J('__h.them.position.z'); g.wait(3500); b=J('__h.them.position.z'); J("__h.me.yaw=0"); g.wait(500); c=J('__h.them.position.z'); g.wait(1500); e=J('__h.them.position.z'); g.shot(f'lab_them{who}'); check('it comes while you look away, and stops when you look',b>a+.3 and abs(e-c)<.05,[round(v,2) for v in(a,b,c,e)]); check('the gas comes',J('__h.U.gas.value')>.1 and J('__h.U.blood.value')==0)
        J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(400); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(1000); near=J("()=>{const t=__room.THINGS.glass2.go;return Math.hypot(t[0]-__room.me.x,t[1]-__room.me.y)<40}"); check('out at the Wash Station with the bill',near and J('__room.floor')==2 and J('__room.my.itemized&&__room.my.revised'))
        enter(); g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=60000); g.wait(900); g.shot('hunt2_again'); check('red still leads there, the way you left it',J('__h.them.visible&&__h.got&&__h.U.gas.value===1')); J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(400); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(1000); chart=lambda: (g.g.locator('.open-chart').first.click(),g.g.wait_for_selector('.over.chart'),g.tap('.paper nav button:nth-child(2)'),g.wait(200))
        chart(); n=g.g.locator('.over.chart').get_by_text('Portable File').count(); check('it is in Belongings only if you have both',n==had)
        if had:
            g.g.locator('.over.chart').get_by_text('Portable File').click(); g.wait(200); g.shot('portable'); J("()=>{__room.my.current_vitality=40}"); L=J('__room.my.log.save||0'); g.g.get_by_text('Save file',exact=True).click(); g.g.wait_for_selector('.over.slip'); g.wait(200); g.shot('portable_slip'); check('it saves from anywhere, for 5 Vitality, and it is on the bill',J('__room.my.current_vitality')==35 and J('__room.my.log.save||0')==L+1); g.g.get_by_text('Done',exact=True).click(); g.g.wait_for_function('!__room.busy')
            f=J('Files.unpack(__room.written())'); check('floors finished are kept','revised' in f['flags'] and 'itemized' in f['flags']); J("()=>{__room.my.current_vitality=5}"); chart(); g.g.locator('.over.chart').get_by_text('Portable File').click(); g.g.get_by_text('Save file',exact=True).click(); t=g.talk(); check('it cannot kill you','not enough' in t[0] and J('__room.my.current_vitality')==5); g.g.wait_for_function('!__room.busy'); chart(); g.g.get_by_text('Itemized Bill').click(); g.g.wait_for_selector('.over.invoice'); r=g.g.locator('.slip-long li').all_text_contents(); check('the bill says it was received',sum(q.endswith('NOT RECEIVED') for q in r)==3 and sum('Portable file' in q and 'NOT' not in q for q in r)==1); g.shot('bill_received'); g.g.get_by_text('Fold',exact=True).click(); g.wait(300)
        else:                                                                    # the bill came from level 2: level 1 still has something to give
            J("()=>{__room.dev.place('ward')}"); g.wait(900); check('level 1 is still unfinished after that',J("!__room.my.cleared"))
            check('the save keeps it','revised' in  J('Files.unpack(__room.written()).flags')); check('no errors',not g.errors,g.errors[:3]); g.close()
print('all good' if not bad else bad); sys.exit(bool(bad))
