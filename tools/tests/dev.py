#!/usr/bin/env python3
"""Developer mode: turning it on, notes (with a stand-in for the saved list), every jump, the switches, the pause. python3 tools/tests/dev.py"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
FAKE="""window.__docs={};const subs=[];const fire=()=>subs.forEach(f=>f({metadata:{fromCache:false},docs:Object.entries(__docs).map(([k,v])=>({id:k,data:()=>v}))}));window.__fire=fire;
window.claude={use:async n=>n==='db'?{doc:p=>({set:async v=>{__docs[p.split('/')[1]]=v;fire()},delete:async()=>{delete __docs[p.split('/')[1]];fire()}}),collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(fire,50);return()=>{}}})}:null}"""
with sync_playwright() as p:
    g=Game(p,0,390,780,True,ward=False); J=g.js; q=g.g
    def ready(): q.wait_for_function("getComputedStyle(document.getElementById('ui')).visibility!=='hidden'&&!Opening.active")
    btn=lambda t:q.locator('#dev').get_by_role('button',name=t,exact=True)
    def panel(t=None):
        if q.locator('#dev').is_hidden(): q.locator('#dev-tab').tap()
        if t: q.locator('#dev nav button').filter(has_text=t).tap()
        g.wait(120)
    def jump(t): panel('Jump'); btn(t).tap()
    q.reload(); g.wait(600); check('off for players',q.locator('#dev-tab').count()==0); b=q.locator('#logo').bounding_box(); [(q.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2),g.wait(90)) for _ in range(5)]; g.wait(1500); check('five taps on the logo turn it on',q.locator('#dev-tab').count()==1 and q.locator('#dev').is_visible())
    q.locator('#dev textarea').fill('a note with no connection'); btn('Save note').tap(); g.wait(150); panel('List'); check('kept on this device','on this device' in q.locator('#dev article small').first.text_content()); g.shot('dev_list')
    q.add_init_script(FAKE); q.reload(); g.wait(900); check('stays on, and the waiting note is sent',J("Object.values(__docs).map(d=>d.text)")==['a note with no connection'])
    jump('Next of Kin'); q.wait_for_selector('.over.battle .acts button',timeout=60000); check('from the title straight into a fight',True)
    hp=J('__fight.foe.hp'); panel('Note'); q.locator('#dev textarea').fill('too long, wasd aei'); btn('Too hard').tap(); check('the words survive choosing a tag',q.locator('#dev textarea').input_value()=='too long, wasd aei'); g.shot('dev_note'); btn('Save note').tap(); g.wait(200); d=J("Object.values(__docs).find(d=>d.tag==='Too hard')"); check('it says where you were',d['at']['place']=='Fight: Next of Kin' and d['at']['patient']=='Mara' and len(d['at']['code'])>40,{k:v for k,v in d['at'].items() if k!='code'})
    J("(()=>{const k=Object.keys(__docs)[1];__docs[k]={...__docs[k],answer:'Shortened it.',done:true};__fire()})()"); panel('List'); check('my answers show up','Shortened it.' in q.locator('#dev').text_content()); panel('Cheats'); btn('Weaken the enemy').tap(); check('weaken',J('__fight.foe.hp')==1,hp); g.shot('dev_cheats')
    btn('Can’t be hurt').tap(); J("__room.my.current_vitality=7"); g.wait(500); check('can\u2019t be hurt',J('__room.my.current_vitality==__room.my.maximum_vitality')); btn('Can’t be hurt').tap(); btn('No surprise fights').tap()
    for t,sel in [('The Unanimous','.over.battle .acts button'),('The Charge Nurse','.over.nurse'),('The bill','.over.invoice'),('Mirror hunt','.hunt'),('Call box notice','.over.talk'),('Treatment escape',None),('The Examiner','.over.battle .acts button')]:
        jump(t); q.wait_for_selector(sel,timeout=60000) if sel else q.wait_for_function('__room&&__room.dev.escaping',timeout=60000); g.wait(900); check('jump: '+t,True)
        if t in('Mirror hunt','Treatment escape'): panel('Note'); check('  noted as',J('Dev.where().place') in('Behind the mirror','Treatment escape'),J('Dev.where().place'))
    names=J("LEVEL.spaces.filter(s=>s.name).map(s=>[s.id,s.name])"); lost=[]
    jump("First room"); g.wait(900); J("__room.my.rooms=true;0")
    for k,n in names:
        jump(n); g.wait(500); q.wait_for_function('__room&&!__room.busy',timeout=30000); here=J("(()=>{const r=__room,[a,b]=r.Ward.tile(r.me.x,r.me.y);return[r.Ward.space(a,b),r.Ward.free(r.me.x,r.me.y,[])]})()"); here!=[k,True] and lost.append((n,here))
    check('every place can be reached',not lost,lost); J("__room.my.fit=0")
    for t,js in [('25%','__room.my.fit===25&&__room.Ward.shown.size===2'),('Every status','__room.my.status.length===Object.keys(__room.C.statuses).length'),('Clear statuses','__room.my.status.length===0'),('Level up','__room.my.level===2'),('Unlock doors','__room.w.doors.every(d=>!d.locked)'),('All keys','__room.my.keys.length===3'),('Every item','Object.keys(__room.my.items).length===Object.keys(__room.C.items).length'),('Full map','__room.w.plan'),('Almost dead','__room.my.current_vitality===5')]: panel('Cheats'); btn(t).tap(); g.wait(200); check('cheat: '+t,J(js))
    btn('Full health').tap(); x=J('__room.me.x'); panel('Note'); v=J("(__room.idle(59),__room.my.current_vitality)"); q.keyboard.press('ArrowRight'); g.wait(2500); check('the game waits while the panel is open',J('__room.me.x')==x and J('__room.my.current_vitality')==v)
    q.keyboard.press('Escape'); g.wait(100); check('Escape closes it',q.locator('#dev').is_hidden()); jump('After the boss'); q.wait_for_selector('.over.falls',timeout=30000); check('jump: After the boss',True); panel('Jump'); btn('Morgan').tap(); q.wait_for_function("window.__room&&__room.who===2&&Opening.active",timeout=60000); check('switching patient, even in the middle of a scene',True); g.wait(1500); jump('First room'); g.wait(800); check('first room',not J('__room.ward')); panel('Jump'); btn('Back to title').tap(); ready(); check('back to title',True)
    q.locator('#dev').is_visible() and q.locator('#dev-tab').tap(); g.tap('#new'); q.wait_for_selector('#op .form.on',timeout=60000); check('a normal new game still starts at the form',True); check('no errors',not g.errors,g.errors[:4]); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
