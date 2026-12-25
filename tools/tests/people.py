#!/usr/bin/env python3
"""The people on level 1: everyone can be reached, says their piece, hurts, and brings the intercom on the fifth talk running. python3 tools/tests/people.py"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    g=Game(p,1,384,686,True); J=g.js; vit=lambda:J('__room.my.current_vitality'); idle=lambda:g.g.wait_for_function('!__room.busy',timeout=20000); g.tap('#snd'); J("__room.my.maximum_vitality=__room.my.current_vitality=200"); P=J('__room.C.people')
    near=J("()=>{const L=LEVEL,C=__room.C,all=[...C.found.map(([k,a,b])=>[k,a,b]),...L.keys.map(k=>[k.id+' key',...k.at]),...L.looks,...L.mirrors.map(m=>['mirror',m.a,m.b+1.1])];return C.people.list.flatMap(q=>all.filter(([,a,b])=>Math.hypot(a-q.at[0],b-q.at[1])<1.4).map(([k])=>q.id+' is on '+k))}"); check('nobody stands on anything',not near,near)
    def go(q): J("k=>{__room.to(k)}",'who_'+q['id'])
    for q in P['list']:
        near=J("q=>{const [x,y]=__room.Ward.at(...q.at),out=[];for(let i=0;i<16;i++){const t=i/16*6.283;out.push(__room.free(...__room.Ward.at(q.at[0]+Math.cos(t)*1.25,q.at[1]+Math.sin(t)*1.25)))}return [__room.free(x,y),out.filter(Boolean).length,__room.free(...__room.Ward.at(q.at[0]-.2,q.at[1]+1.25)),__room.Ward.space(...q.at)]}",q); check(f"{q['name']} is solid, with room around",not near[0] and near[1]>=6 and near[2],near)
        g.put(q['at'][0]-.2,q['at'][1]+1.6); g.wait(500); g.shot(f"people_{q['id']}"); n=len(q['says']); cost=[]; said=[]
        for i in range(n+1):
            v=vit(); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); cost.append(v-vit()); 
            if i==0: g.wait(300); g.shot(f"people_{q['id']}_talk")
            said.append(g.talk()); idle()
        check('  says everything, then repeats',said==q['says']+[[q['again']]]); check('  and it hurts',cost==[2]*n+[4],cost)
        v=vit(); was=J('__room.spoke'); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); g.wait(900); title=g.g.locator('.over.talk strong').text_content(); 
        if q['id'] in('orderly','oldman'): g.shot(f"people_intercom_{q['kind']}")
        spoke=J('__room.spoke')-was; o=g.talk(); idle(); check('  the fifth brings the intercom',title==P['notices'][q['kind']]['title'] and o==P['notices'][q['kind']]['pages'] and spoke==1 and v-vit()==10,(title,spoke,v-vit())); J("__room.my.current_vitality=200")
    a,b=P['list'][0],P['list'][1]
    def talk(q): g.put(q['at'][0]-.2,q['at'][1]+1.6); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); o=g.talk(); idle(); return o
    for _ in range(4): talk(a)
    talk(b); check('someone else in between breaks the row',talk(a)==a['says'][0]); check('it goes on the bill',J('__room.my.log.talk')==36,J('__room.my.log.talk'))
    J("__room.my.current_vitality=2"); go(a); g.g.wait_for_function('__room.w.here==="cell"||!document.querySelector("#op .room.wide")',timeout=20000); g.wait(1500); print('died talking:',g.talk() if g.g.locator('.over.talk').count() else ''); idle(); check('dying of a conversation wakes you up',vit()==100,vit())
    check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
