#!/usr/bin/env python3
"""Level 2's creature in the tank, The Applicant: the lever with no handle, the room, that it copies whatever you do, winning, saving. python3 tools/tests/lab_tank.py [who]. Pictures: .work/shots/tank_*.png"""
import sys; from game import *
who=int(sys.argv[1]) if len(sys.argv)>1 else 1; bad=[]
def ok(c,m,got=''): print('ok   ' if c else 'FAIL ',m,got); c or bad.append(m)
with sync_playwright() as p:
    g=Game(p,who,384,686,True); J=g.js; J("async()=>{await __room.dev.place2('observe')}"); g.wait(1500); J("()=>{__room.C.people2.moves=[1e9,1e9];__room.my.rooms2=true;__room.my.maximum_vitality=__room.my.current_vitality=300}")
    J("()=>{const t=__room.THINGS.lever_g4;[__room.me.x,__room.me.y]=t.go;__room.cam.x=t.go[0];__room.cam.y=t.go[1]-24}"); g.wait(800); g.shot('tank_lever'); g.tap('#op .act'); t=g.talk(); ok('gone' in t[0],'the lever has no handle',t); ok(J("__room.lab.gas[3].on"),'and does nothing')
    at=lambda:J("()=>{const t=__room.THINGS.applicant;[__room.me.x,__room.me.y]=t.go;__room.cam.x=t.go[0];__room.cam.y=t.go[1]-24}")
    J("async()=>{await __room.dev.place2('specimen')}"); g.wait(500); at(); g.wait(900); g.shot('tank_room'); ok(J("(()=>{const R=__room,[a,b]=R.C.applicant.at;return !R.free(...R.lab.at(a,b))&&R.free(...R.THINGS.applicant.go)})()"),'it is solid, and can be reached')
    J("()=>{const[x,y]=__room.lab.at(37.4,3.9);__room.me.x=x;__room.me.y=y}"); g.wait(500); g.shot('tank_behind'); at(); g.wait(400)
    g.tap('#op .act'); g.g.wait_for_selector('.over.care'); g.shot('tank_ask'); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.battle'); g.wait(2600); g.shot('tank_fight')
    foe=lambda:J("__fight.foe.hp"); me=lambda:J("__room.my.current_vitality"); ready=lambda:g.g.wait_for_function("()=>{const b=document.querySelectorAll('.acts button');return b.length>=4&&!b[0].disabled&&!b[0].classList.contains('on')&&!document.querySelector('.tiers')}",timeout=30000); said=lambda:J("document.querySelector('.ask').innerText")
    def act(tier,right):
        ready(); J("()=>{__room.my.current_focus=200;__room.my.status.length=0}"); g.g.locator('.acts button').nth(0).click(); g.g.locator('.tiers button').nth(tier).click(); g.g.wait_for_selector('.answers'); n=int(J("document.querySelector('.over.battle').dataset.right")); k=n if right else (n+1)%J("document.querySelectorAll('.answers button').length"); g.g.locator(f".answers button[data-i='{k}']").click()
    C=J("__room.C.enemies.applicant.copy"); lost={}
    for t in (0,1,2):
        J("()=>{__fight.foe.hp=120}"); v=me(); act(t,True); g.g.wait_for_function("t=>document.querySelector('.ask').innerText.includes(t)",arg=C['tiers'][t],timeout=20000); g.wait(500); g.shot(f'tank_copy{t}'); ready(); lost[t]=v-me()
    ok(0<lost[0]<lost[1]<lost[2],'a harder answer comes back harder',lost)
    v=me(); act(0,False); g.g.wait_for_function("t=>document.querySelector('.ask').innerText.includes(t)",arg=C['wrong'][0],timeout=20000); g.shot('tank_wrong'); a=me(); ready(); ok(me()==a,'get it wrong, and so does it',v-me())
    ready(); v=me(); g.g.locator('.acts button').nth(1).click(); g.g.wait_for_function("t=>document.querySelector('.ask').innerText.includes(t)",arg=C['guard'][0],timeout=20000); g.wait(300); g.shot('tank_guard'); ok(J("__fight.foe.held") and me()==v,'guard, and it guards')
    J("()=>{__room.my.items.saline=1;__room.my.current_vitality=100;__fight.foe.hp=60}"); ready(); g.g.locator('.acts button').nth(2).click(); g.g.locator('.tiers.bag button',has_text='Saline').click(); g.g.wait_for_function("t=>document.querySelector('.ask').innerText.includes(t)",arg=C['item'][0],timeout=20000); ok(foe()==72,'heal, and it heals',foe()); ready()
    for i in range(3): g.g.locator('.acts button').nth(1).click(); g.wait(1500); ready()
    top=1 if who==2 else 2; act(top,True); g.g.wait_for_function("t=>document.querySelector('.ask').innerText.includes(t)",arg=C['tiers'][top],timeout=20000); g.wait(450); g.shot('tank_face'); ready()
    b=J("__room.my.items.transfusion||0"); J("()=>{__fight.foe.hp=1;__room.my.current_vitality=300}"); act(0,True); g.wait(2600); g.shot('tank_gone')
    if J("__fight.foe.hp")>0: J("__fight.foe.hp=1")
    g.win(); t=g.talk(); ok('empty' in t[0] and J("__room.my.hired"),'it is gone, and you have the handle',t); ok(J("__room.my.items.transfusion")==b+1,'it leaves whole blood'); g.wait(700); g.shot('tank_after')
    at(); g.wait(400); g.tap('#op .act'); t=g.talk(); ok('handprint' in t[0],'only once',t); code=J("__room.written()"); ok('hired' in J("c=>Files.unpack(c).flags",code),f'the code remembers ({len(code)} characters)')
    J("()=>{const t=__room.THINGS.lever_g4;[__room.me.x,__room.me.y]=t.go;__room.cam.x=t.go[0];__room.cam.y=t.go[1]-24}"); g.wait(600); g.tap('#op .act'); t=g.talk(); ok('fits' in t[0],'the handle fits',t); g.board(); g.wait(3500); ok(not J("__room.lab.gas[3].on"),'and Area 4 clears')
    ok(not g.errors,'no errors',g.errors); g.close()
print('ALL GOOD' if not bad else bad); sys.exit(bool(bad))
