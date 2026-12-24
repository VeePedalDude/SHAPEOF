#!/usr/bin/env python3
"""Saving: at the nurses station, by Continue, by code, before and after the Charge Nurse, and with browser storage switched off. python3 tools/tests/saves.py"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got if not ok else ''); ok or bad.append(what)
STATE="""()=>{const {my,w,Ward}=__room,o={...my};for(const k of['bill','run','pending'])delete o[k];o.found=[...my.found].sort((a,b)=>a-b);o.log=Object.fromEntries(Object.entries(my.log).map(([k,v])=>[k,Math.floor(v)]).sort());o.items=Object.fromEntries(Object.entries(my.items).filter(([k,v])=>v).sort());o.status=[...my.status].sort();o.keys=[...my.keys].sort();for(const k of['met','beaten','improved','asked','rooms','directory','cup','itemized'])o[k]=!!my[k];o.seen=[...w.seen].sort();o.locked=w.doors.filter(d=>d.locked).map(d=>d.id);o.known=w.doors.filter(d=>d.known).map(d=>d.id);o.shown=[...Ward.shown].sort();o.plan=!!w.plan;o.owed=__room.owed();return JSON.parse(JSON.stringify(o,Object.keys(o).sort().concat(Object.keys(o.log),Object.keys(o.items))))}"""
def save(g,shot=None):                                      # at the desk: Save file, read the code, Done
    g.js("__room.to('desk')"); g.g.wait_for_selector('.over.care'); g.g.get_by_text('Save file').click(); g.wait(300)
    if g.g.get_by_text('Replace it',exact=True).count(): g.g.get_by_text('Replace it',exact=True).click()
    g.g.wait_for_selector('.over.slip'); g.wait(200); shot and g.shot(shot); c=g.g.locator('.slip .code').text_content(); words=g.g.locator('.slip p').first.text_content(); g.g.get_by_text('Done',exact=True).click(); g.wait(200); return c,words
def home(g): g.tap('.back'); g.wait(300); g.g.locator('.over.care').count() and g.g.get_by_text('Leave anyway').click(); g.g.wait_for_selector('#op',state='detached',timeout=20000); g.wait(300)
def files(g): g.g.wait_for_function("getComputedStyle(document.getElementById('ui')).visibility!=='hidden'"); g.tap('#cont'); g.g.wait_for_selector('#op .files.on .drawer',timeout=60000); g.wait(350)
def up(g): g.g.wait_for_selector('#op .room.on',timeout=30000); g.wait(500)
def alter(g,who,done):                                       # a run with something in every corner
    g.js("""([who,done])=>{const r=__room,m=r.my;Object.assign(m,{called:true,lamp:true,xp:17+who,money:40,fit:who?12:6,pills:1,treated:1,improved:true,met:true,rooms:true,directory:true,itemized:true,cup:false,asked:true});r.w.plan=true;r.B.levelUp(m,r.C);r.B.levelUp(m,r.C);m.current_vitality=61;m.current_focus=9;m.status.push('carried','review','uneven','brave');m.keys.push('supply');m.items={broth:2,sticker:1};[0,3,16].forEach(i=>m.found.add(i));['h1','med','med_in','boss'].forEach(q=>r.w.seen.add(q));r.w.doors[3].locked=true;r.w.doors[7].locked=true;for(const q of LEVEL.secrets)if(q.fit<=m.fit)r.Ward.shown.add(q.id);m.log={...m.log,step:321,won:4,mirror:2};if(done){m.beaten=true;m.lift=2}}""",[who,done])
with sync_playwright() as p:
    for who in (0,1,2):
        print(['Mara','Daniel','Morgan'][who]); g=Game(p,who,390,780,True); alter(g,who,who>0); g.put(*g.js("(()=>{const[x,y]=__room.Ward.pt(__room.Ward.PAINTED.desk.go);return __room.Ward.tile(x,y)})()"))
        code,words=save(g,f'save_code{who}'); was=g.js(STATE); check('kept on this device','Retain this code' in words and 'not kept' not in words,words); check('nothing covers the code',g.js("document.documentElement.scrollWidth<=innerWidth"))
        g.tap('.back'); g.wait(500); check('leaving right after a save asks nothing',g.g.locator('.over.care').count()==0); g.g.wait_for_selector('#op',state='detached',timeout=20000)
        g.g.reload(); g.wait(500); files(g); g.shot(f'save_files{who}'); check('one file listed',g.g.locator('.file:not(:disabled)').count()==1)
        g.tap('.file:not(:disabled)'); up(g); now=g.js(STATE); diff={k:(was.get(k),now.get(k)) for k in {*was,*now} if was.get(k)!=now.get(k)}; check('everything came back by Continue',not diff,diff); g.shot(f'save_back{who}')
        check('you are at the desk',g.js("(()=>{const[x,y]=__room.Ward.pt(__room.Ward.PAINTED.desk.go);return Math.hypot(x-__room.me.x,y-__room.me.y)<30&&__room.ward})()"))
        gone=g.js("LEVEL.planes[LEVEL.nurse_i[0]][1]<-1e8"); check('the Charge Nurse is '+('gone' if who else 'still there'),gone==(who>0))
        g.js("__room.my.bill('mirror')"); g.tap('.back'); g.g.wait_for_selector('.over.care'); g.shot(f'save_leave{who}'); check('leaving unsaved warns','will not be kept' in g.g.locator('.over.care p').text_content()); g.g.get_by_text('Stay',exact=True).click(); g.wait(200); check('Stay stays',g.g.locator('#op .room').count()==1)
        home(g); files(g); g.tap('.choose'); g.wait(100); a=g.g.locator('.files>p').text_content(); g.g.fill('.files textarea',code[:8]+('A' if code[8]!='A' else 'B')+code[9:]); g.tap('.choose'); g.wait(100); check('empty and wrong codes are refused','required' in a and 'not recognized' in g.g.locator('.files>p').text_content())
        g.tap('.files .out'); g.g.wait_for_selector('#op',state='detached'); check('Return to title works',True); g.js("localStorage.clear()"); files(g); check('empty drawer',g.g.locator('.file:not(:disabled)').count()==0)
        g.g.fill('.files textarea',code.lower().replace('0','o')); g.tap('.choose'); up(g); now=g.js(STATE); diff={k:(was.get(k),now.get(k)) for k in {*was,*now} if was.get(k)!=now.get(k)}; check('everything came back by code alone',not diff,diff)
        if who==1:                                           # a different run over an old file, then a new game with the Charge Nurse back
            save(g); g.js("__room.my.run='other'"); g.js("__room.to('desk')"); g.g.wait_for_selector('.over.care'); g.g.get_by_text('Save file').click(); g.g.wait_for_selector('text=Keep it'); g.wait(200); g.g.get_by_text('Keep it').click(); g.g.wait_for_selector('.over.slip'); check('keeping the old file still gives a code','not kept' in g.g.locator('.slip p').first.text_content()); g.g.get_by_text('Done',exact=True).click(); g.wait(200)
        check('no errors',not g.errors,g.errors)
        if who==2:
            home(g); g.g.wait_for_function("getComputedStyle(document.getElementById('ui')).visibility!=='hidden'"); g.tap('#new'); g.g.wait_for_selector('#op .form.on',timeout=60000); check('a new game puts her back',g.js("(Ward.start(),LEVEL.planes[LEVEL.nurse_i[0]][1]>-1e8)"))
        g.close()
    g=Game(p,0,390,780,True); f=g.js("c=>Files.unpack(c)",'NNCDG54DTBWKKPMDMEDX3JMXXD7DAG5PB39NF0HKBT99GA7YC'); check('a code from the first version still loads',f and f['level']==3 and f['status']==['review'] and f['items']=={'broth':2,'sticker':1} and f['log']=={'step':321,'statement':1,'save':2} and f['seen']==['ward','far'],f); g.close()
    print('Storage switched off'); g=Game(p,0,844,390,True); g.js("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no')}})"); code,words=save(g,'save_blocked'); check('says to write it down','Write this code down' in words,words); home(g); files(g); g.shot('save_files_side'); g.g.fill('.files textarea',code); g.tap('.choose'); up(g); check('the code still works',g.js('__room.ward')); check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
