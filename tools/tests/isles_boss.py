"""Level 3's two bosses: how every move looks, the technician behind his shield, the radiologist's circles, the change, the table, the bite, the magnet, both endings, losing, and that a code remembers. python3 tools/tests/isles_boss.py [who] [looks]. Pictures: .work/shots/iboss_*.png"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; looks='looks' in sys.argv; fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m); c or fails.append(m)
RING="""([id,full])=>{document.getElementById('ring')?.remove();window.S?.stop();const d=document.createElement('div');d.id='ring';d.style.cssText='position:fixed;left:0;top:0;width:384px;height:400px;z-index:99;background:#000';document.body.append(d);const R=__room;window.foe={hp:full,held:false};window.S=Stage({art:R.art,calm:{matches:false},el:R.el,beat:()=>null})({who:['Mara','Daniel','Morgan'][R.who],id,boss:false,foe,full,room:'isles',my:{...R.my,fit:30,current_vitality:80,maximum_vitality:100}});S.canvas.style.cssText='width:100%;height:100%';d.append(S.canvas)}"""
STAND="k=>{const q=__room.THINGS[k].go;__room.me.x=__room.cam.x=q[0];__room.me.y=q[1];__room.cam.y=q[1]-24}"
# one turn of yours, the right answer (or a guard), with Vitality kept up
TURN="""g=>{const m=__room.my,o=document.querySelector('.over.battle');if(!o)return 'over';m.current_vitality=m.maximum_vitality;m.status.length=0;m.current_focus=m.maximum_focus;const v=[...o.querySelectorAll('.answers button:not(:disabled)')];if(v.length){v.find(b=>b.dataset.i===o.dataset.right).click();return 'answered'}const t=o.querySelector('.tiers button:not(:disabled)');if(t){t.click();return 'tier'}const b=[...o.querySelectorAll('.acts button:not(:disabled)')];const c=b.find(b=>b.textContent===(g?'Guard':'Act'))||b.find(b=>b.textContent==='Continue');if(c){c.click();return c.textContent}return ''}"""
with sync_playwright() as p:
    g=Game(p,who,384,686,True); g.g.set_default_timeout(90000); g.js("async()=>{await __room.dev.place3('shield')}"); g.wait(900); J=g.js
    J(STAND,'technician'); g.wait(700); g.shot('iboss_shield'); ok(J("()=>{const q=__room.isles.here.technician;return !__room.isles.free(q.x,q.y-8)}"),"you can't walk through him")
    if looks:
        J(RING,['technician',190]); g.wait(1500); g.shot('iboss_t1'); J("S.foeAct('hit')"); g.wait(800); g.shot('iboss_t2'); g.wait(900); J("S.pose('duck')"); g.wait(900); g.shot('iboss_t3'); J("S.foeAct('special')"); 
        g.wait(480); g.shot('iboss_t4'); g.wait(1300); J("S.pose('')"); g.wait(900); J("S.die()"); g.wait(900); g.shot('iboss_t5')
        J(RING,['radiologist',170]); g.wait(1500); g.shot('iboss_r1'); J("()=>{S.pose('mark');S.circle()}"); g.wait(900); g.shot('iboss_r2'); g.wait(1000); J("S.foeAct('special')"); g.wait(620); g.shot('iboss_r3'); g.wait(1200)
        J("()=>{S.quiet(true);S.pose('up')}"); g.wait(1500); g.shot('iboss_r4')
        for i in (1,2,3): J("i=>S.pose('turn'+i)",i); g.wait(1500); g.shot(f'iboss_r{4+i}')
        J("()=>{S.pose('bore');S.quiet(false);S.near(.25)}"); g.wait(1600); g.shot('iboss_b1'); J("S.near(.75)"); g.wait(1500); g.shot('iboss_b2'); J("()=>{S.pose('open');S.pull()}"); g.wait(500); g.shot('iboss_b3'); g.wait(1200); J("()=>{S.pose('bore')}"); g.wait(700); J("()=>{S.near(1);S.bite()}"); g.wait(480); g.shot('iboss_b4'); g.wait(260); g.shot('iboss_b5'); g.wait(1500); J("S.die()"); g.wait(1200); g.shot('iboss_b6'); J("()=>{S.stop();document.getElementById('ring').remove()}")
    # ---- the technician, for real
    J("Math.random_=Math.random"); g.tap('#op .act'); g.wait(400); g.shot('iboss_ask'); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.battle'); g.wait(2500); g.shot('iboss_tfight')
    seen=set(); hits={}; last=190; behind=False
    for _ in range(900):
        r=J("()=>({t:document.querySelector('.over.battle .ask')?.innerText||'',hp:__fight.foe.hp})")
        if 'steps behind' in r['t']: behind=True; seen.add('duck')
        if 'leans out' in r['t']: behind=False; seen.add('out')
        if r['hp']<last: hits.setdefault(behind,[]).append(last-r['hp']); last=r['hp']
        if len(hits.get(True,[]))>1 and len(hits.get(False,[]))>1: break
        J(TURN,False); g.wait(90)
    ok(seen=={'duck','out'} and max(hits[True])<min(hits[False]),f'he ducks and leans out; hits on him {hits[False]}, on the shield {hits[True]}')
    n=J("__room.my.items.dosimeter||0"); J("__fight.foe.hp=2"); g.win(); t=g.talk(); ok('light on the shield' in t[0] and 'FIT' in t[-1],f'he goes out ({t})'); ok(J("__room.my.items.dosimeter")==n+1,'he leaves a film badge'); J(STAND,'technician'); g.wait(700); g.shot('iboss_tdown'); g.tap('#op .act'); t=g.talk(); ok('black' in ' '.join(t),f'only once ({t})')
    ok('exposed' in J("Files.unpack(__room.written()).flags"),'the code remembers him')
    # ---- the radiologist: lose first, in the second phase, with the magnet holding something
    J("async()=>{await __room.dev.place3('reading')}"); J(STAND,'radiologist'); g.wait(900); g.shot('iboss_reading'); J("()=>{const m=__room.my;m.items.ring=1;m.items.clip=2;__room.C.enemies.radiologist.second.magnet=1}")
    g.tap('#op .act'); g.wait(400); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.battle'); seen=set()
    for _ in range(900):
        t=J("()=>document.querySelector('.over.battle .ask')?.innerText||''")
        for k in('circles your','Impression','No'): k in t and seen.add(k)
        if 'circles your' in t and 'c' not in seen: seen.add('c'); g.shot('iboss_circle')
        if 'Impression' in seen: break
        J(TURN,True); g.wait(90)
    ok({'circles your','Impression'}<=seen,'he circles a part, then hits there'); J("__fight.foe.hp=2"); shots=set(); steps=[]
    for _ in range(1500):
        t=J("()=>document.querySelector('.over.battle .ask')?.innerText||''")
        for k,n in(('looks up','turn0'),('opens it','turn1'),('makes room','turn2'),('lie on the table','turn3'),('table slides in','bore'),('goes in ahead','magnet'),('nearly inside','near'),('slides back out','after')):
            if k in t and n not in shots: shots.add(n); steps.append(n); g.wait(350); g.shot('iboss_f_'+n)
        if {'after','magnet'}<=shots: break
        J(TURN,'bore' in shots); g.wait(90)
    ok(steps[:5]==['turn0','turn1','turn2','turn3','bore'],f'he turns into the machine ({steps})'); ok('after' in shots,'guarding only, the table goes all the way in, and he bites'); r=J("__room.my.items"); ok('magnet' in shots and not r['ring'],f'the magnet takes the ring first ({r["ring"]}, clips {r["clip"]})')
    # right answers push the table out
    J("__room.C.enemies.radiologist.second.magnet=0"); tab=[]
    for _ in range(400):
        s=J("()=>[...document.querySelectorAll('.over.battle .stats p')].map(p=>p.innerText).find(t=>t.startsWith('Table'))||''"); s and (not tab or tab[-1]!=s) and tab.append(s); J("__fight.foe.hp=170")
        if len(tab)>5: break
        J(TURN,False); g.wait(90)
    print('table',tab)
    for _ in range(600):                                  # and now do nothing right
        if not g.g.locator('.over.battle').count(): break
        J("()=>{const m=__room.my,o=document.querySelector('.over.battle');m.current_vitality=Math.min(m.current_vitality,3);const b=[...o.querySelectorAll('.acts button:not(:disabled)')].find(b=>b.textContent==='Guard');b?.click();const a=[...o.querySelectorAll('.answers button:not(:disabled)')];a.find(b=>b.dataset.i!==o.dataset.right)?.click()}"); g.wait(90)
    g.wait(900); t=g.talk() if g.g.locator('.over.talk').count() else []; r=J("({i:__room.my.items,at:__room.isles.name(__room.me.x,__room.me.y),read:__room.my.read})"); ok(r['i']['ring']==1 and r['i']['clip']==2 and not r['read'],f'losing: everything comes back, you wake in {r["at"]} ({t})')
    # ---- and win
    g.g.wait_for_function('!__room.busy'); J("()=>{__room.C.enemies.radiologist.second.magnet=.4;__room.dev.heal()}"); J("async()=>{await __room.dev.place3('reading')}"); J(STAND,'radiologist'); g.wait(600); k=J("__room.my.lift"); g.tap('#op .act'); g.wait(400); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.battle'); J("__fight.foe.hp=2"); g.win(); g.wait(1500); g.shot('iboss_end0'); g.wait(2000); g.shot('iboss_end1'); g.wait(2000); g.shot('iboss_end2'); g.wait(2900); g.shot('iboss_guard')
    t=g.talk(); g.wait(3800); g.shot('iboss_keep'); g.tap('.behold>button'); g.wait(300); u=g.talk(); r=J("({at:__room.isles.name(__room.me.x,__room.me.y),v:__room.my.current_vitality,lift:__room.my.lift,read:__room.my.read,free:__room.isles.free(__room.me.x,__room.me.y)})")
    ok(r['at']=='Control Room' and r['lift']==4 and r['read'] and r['free'],f'you come to by the station with a key ({r}; {t}; {u})'); g.wait(500); g.shot('iboss_wake'); J("async()=>{await __room.dev.place3('reading')}"); J(STAND,'radiologist'); g.wait(700); g.shot('iboss_rdown'); g.tap('#op .act'); t=g.talk(); ok('teeth are shut' in t[0],f'only once ({t})')
    f=J("Files.unpack(__room.written())"); ok({'exposed','read'}<=set(f['flags']) and f['lift']==4,'the code remembers both, and the key')
    J("async()=>{await __room.dev.place3('arrive')}"); J(STAND,'lift3'); g.wait(500); g.tap('#op .act'); g.wait(1700); g.ride(4); g.wait(300); t=g.g.locator('.cabin p').text_content(); ok('Level 4 is not built' in t,f'the key: {t}'); g.g.locator('.cabin .cage-foot button').click(); g.g.wait_for_function('!__room.busy',timeout=20000)
    print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); print('ALL GOOD' if not fails else fails); sys.exit(bool(fails))
