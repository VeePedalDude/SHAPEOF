#!/usr/bin/env python3
"""The gags: the call box and its robot voice, useless items and the status they leave, the aura, standing still. python3 tools/tests/gags.py"""
import sys, json; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    g=Game(p,0,390,780,True,ward=False); J=g.js; vit=lambda:J('__room.my.current_vitality'); go=lambda k:J("k=>__room.to(k)",k); idle=lambda:g.g.wait_for_function('!__room.busy&&__room.my')
    g.tap('#snd'); g.wait(300); go('call'); o=g.talk(); check('the first call is still the message, and free',len(o)==12 and vit()==50)
    def press(): n=vit(); go('call'); g.g.wait_for_function(f"__room.my.current_vitality<{n}",timeout=15000); idle(); return n-vit()
    costs=[press() for _ in range(4)]; check('each press after that costs 1',costs==[1]*4,costs)
    go('cup'); g.talk(); check('using something else breaks the row',J('__room.nags')==0); costs=[press() for _ in range(9)]; was=vit(); go('call'); g.g.wait_for_selector('.over.talk'); g.wait(900); g.shot('gag_callbox'); spoke=J('__room.spoke'); o=g.talk(); g.wait(1200); check('the tenth in a row brings the notice',len(o)==4,o[3][:60]); check('it is spoken',spoke==1); check('and takes 10',costs==[1]*9 and was-vit()==10,was-vit()); check('then it starts over',press()==1)
    d=[]
    for _ in range(24): n=vit(); J("__room.my.current_vitality=60;__room.idle(61);0"); g.g.wait_for_function('__room.my.current_vitality!==60'); d.append(vit()-60); idle()
    check('standing still gives or takes 1 to 3',min(d)<0<max(d) and max(map(abs,d))<=3 and 0 not in d,d); g.close()
    g=Game(p,1,390,780,True); J=g.js; useless=J("Object.entries(__room.C.items).filter(([k,q])=>q.gives).map(([k,q])=>[k,q.gives])"); check('every useless item leaves something',len(useless)==13 and J("Object.values(__room.C.items).filter(q=>q.gag&&!q.gives).length")==0,useless); n=0
    for k,s in useless:
        i,a,b=J("k=>{const i=__room.C.found.findIndex(q=>q[0]===k);return i<0?[-1,0,0]:[i,...__room.C.found[i].slice(1)]}",k)
        if i<0: print('   note  not lying around on this level:',k); continue
        g.put(a,b+1); J("i=>__room.to('item'+i)",i); o=g.talk(); n+=1; check(f'{k} leaves {s}',s in J('__room.my.status') and len(o)==3,o[-1])
    g.wait(900); names=g.g.locator('.ills span').all_text_contents(); check('the list under the bar',len(names)==n,names); g.put(26,3); g.wait(300); [(g.wait(420),g.shot(f'gag_aura{q}')) for q in range(4)]
    def walked(): J("(()=>{const[x,y]=__room.Ward.pt([960,672]);__room.me.x=x;__room.me.y=y})()"); x=J('__room.me.x'); g.g.keyboard.down('ArrowRight'); g.wait(1200); g.g.keyboard.up('ArrowRight'); return J('__room.me.x')-x
    slow=walked(); J("__room.my.status=__room.my.status.filter(k=>k!=='uneven')"); fast=walked(); check('Uneven Footing is slower',0<slow<fast*.8,(round(slow),round(fast)))
    g.tap('.ills'); g.g.wait_for_selector('.over.chart'); rows=g.g.locator('ul.effects li').all_text_contents(); check('the chart explains every status',len(rows)==J('__room.my.status.length') and all(len(r)>25 for r in rows),len(rows))
    J("__room.my.current_vitality=20;__room.my.items={broth:1,sticker:1}")
    J("()=>{__room.my.spent=0xffff}")          # their one gamble is already behind them, or a win would fill the bar
    for name,want in (('Lukewarm Broth',45),('Participation Sticker',45)): g.g.locator('.paper nav button').nth(1).tap(); g.g.locator('.page').get_by_role('button',name=name).tap(); g.g.locator('.page').get_by_role('button',name='Use',exact=True).tap(); h=g.g.locator('.using canvas').bounding_box()['height']; g.g.wait_for_function("document.querySelectorAll('.page p:not(.gain)').length>0",timeout=9000); check(f'using {name} shows it happening',h>100 and J('__room.my.current_vitality')==want,round(h))
    g.g.locator('.paper nav button').last.tap(); g.wait(300); J("__room.dev.lie()"); check('nobody can stand on the Charge Nurse',J("LEVEL.lying.length>30&&LEVEL.lying.every(b=>!__room.Ward.free(...__room.Ward.at(b[0],b[1]),[]))"))
    J("__room.my.current_vitality=100;__room.my.status=['hold','brave','unfiled'];__room.battle('kin');0"); g.g.wait_for_selector('.over.battle .acts button',timeout=30000); check('On Hold: they went first',vit()<100,vit()); g.shot('gag_fight'); f=J('__room.my.current_focus'); g.g.locator('.over.battle .acts button').nth(1).click(); g.wait(500); check('Very Brave: no guarding','brave' in g.g.locator('.over.battle').text_content().lower() and J('__room.my.current_focus')==f)
    J("__room.my.xp=0"); g.win(); xp=J("Math.ceil(__room.C.enemies.kin.xp/2)"); check('Unfiled: half the XP',J('__room.my.xp')==xp,xp); g.wait(600)
    J("__room.my.status=['uneven','brave','complaint'];__room.to('desk')"); J("(()=>{const[x,y]=__room.Ward.pt(__room.Ward.PAINTED.sink.go);__room.me.x=x;__room.me.y=y;__room.to('sink')})()"); g.talk(); g.wait(200); check('a wash basin clears it all',J('__room.my.status.length')==0 and g.g.locator('.ills span').count()==0); check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
