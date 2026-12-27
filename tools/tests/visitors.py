#!/usr/bin/env python3
"""The Visitor List: reading it from Belongings, people coming closer while it is open, closing it in time, being caught, and nobody left in the way. python3 tools/tests/visitors.py [0 1 2]"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    g=Game(p,int((sys.argv[1:] or ['1'])[0]),384,686,True); J=g.js; q=g.g
    idle=lambda:q.wait_for_function('!__room.busy',timeout=90000)
    J("()=>{const m=__room.my;m.itemized=m.cleared=m.revised=true;m.imaged=false;m.maximum_vitality=m.current_vitality=200}")
    names=lambda:(q.keyboard.press('c'),q.wait_for_selector('.over.chart'),q.get_by_role('button',name='Belongings').click(),q.locator('.chart .page button').all_text_contents())[-1]
    check('not there with two finds','Visitor List' not in names()); q.keyboard.press('c'); idle(); J("__room.my.imaged=true")
    dist="()=>{const r=__room,[a,b]=(r.floor===1?r.Ward:r.floor===2?r.lab:r.isles).tile(r.me.x,r.me.y);return r.folks.map(q=>Math.hypot(q.at[0]-a,q.at[1]-b))}"
    for f in (1,2):
        if f==1: g.put(-29.2,-24.9); check('standing somewhere real',J('__room.free(__room.me.x,__room.me.y)'))
        else: J("()=>{__room.dev.place2('observe')}"); q.wait_for_function('__room.floor===2&&!__room.busy',timeout=90000); g.wait(500); J("__room.my.maximum_vitality=__room.my.current_vitality=200")
        check('in Belongings','Visitor List' in names()); q.get_by_role('button',name='Visitor List').click(); g.wait(400); g.shot(f'guests{f}_page'); q.get_by_role('button',name='Read it').click(); q.wait_for_selector('.over.visitors'); a=J(dist); g.wait(700); g.shot(f'guests{f}_open')
        g.wait(6500); b=J(dist); g.shot(f'guests{f}_later'); check('they come closer, nobody goes further off',all(y<=x+.01 for x,y in zip(a,b)) and sum(b)<sum(a)-3,[[round(v) for v in d] for d in (a,b)])
        hp=J('__room.my.current_vitality'); q.get_by_role('button',name='Put it away').click(); q.wait_for_selector('.over.visitors',state='detached'); idle(); check('closing it in time costs nothing',J('__room.my.current_vitality')==hp)
        times=[]
        for n in range(3):
            J("()=>{__room.dev.visitors()}"); q.wait_for_selector('.over.visitors'); t=J('performance.now()'); q.wait_for_selector('.guests .note-line.due',timeout=90000); n or g.shot(f'guests{f}_due'); q.wait_for_selector('.over.talk',timeout=20000); times.append(round((J('performance.now()')-t)/1000)); n or g.shot(f'guests{f}_caught'); g.talk(); idle()
            d=J(dist); r=J("()=>{const r=__room;return [r.free(r.me.x,r.me.y),r.folks.filter(q=>r.inSight(q.x,q.y)).length]}"); check('caught, spoken to, and then they are gone',min(d)>2 and r[0],[times[-1],round(min(d)),r])
        check('it costs what talking costs',J('__room.my.current_vitality')<hp,[hp,J('__room.my.current_vitality')]); check('it takes a while',min(times)>=5,times)
    J("()=>{__room.dev.place3('scrub')}"); q.wait_for_function('__room.floor===3&&!__room.busy',timeout=90000); J("()=>{__room.dev.visitors()}"); q.wait_for_selector('.over.visitors'); g.wait(700); g.shot('guests3_open'); q.get_by_role('button',name='Put it away').click(); idle()
    q.set_viewport_size({'width':780,'height':360}); J("()=>{__room.dev.place2('observe')}"); q.wait_for_function('__room.floor===2&&!__room.busy',timeout=90000); J("()=>{__room.dev.visitors()}"); q.wait_for_selector('.over.visitors'); g.wait(700); g.shot('guests_wide')
    check('no errors',not g.errors,g.errors); g.close()
print('FAILED: '+', '.join(bad) if bad else 'all good'); sys.exit(bool(bad))
