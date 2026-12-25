#!/usr/bin/env python3
"""The people on level 1: everyone can be reached, says their piece, hurts, and brings the intercom on the fifth talk running. python3 tools/tests/people.py"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    g=Game(p,1,384,686,True); J=g.js; vit=lambda:J('__room.my.current_vitality'); idle=lambda:g.g.wait_for_function('!__room.busy',timeout=20000); g.tap('#snd'); J("__room.my.maximum_vitality=__room.my.current_vitality=200"); P=J('__room.C.people'); J('__room.C.people.moves=[1e9,1e9]')          # they hold still until the part about moving
    near=J("()=>{const L=LEVEL,C=__room.C,all=[...C.found.map(([k,a,b])=>[k,a,b]),...L.keys.map(k=>[k.id+' key',...k.at]),...L.looks,...L.mirrors.map(m=>['mirror',m.a,m.b+1.1])];return [...C.people.list,...[...C.people.spots,...C.people.gather.at].map(at=>({id:'spot '+at,at}))].flatMap(q=>all.filter(([,a,b])=>Math.hypot(a-q.at[0],b-q.at[1])<1.4).map(([k])=>q.id+' is on '+k))}"); check('nobody stands on anything',not near,near)
    home=lambda:J("__room.folks.forEach(q=>{q.at=q.home;[q.x,q.y]=__room.Ward.at(...q.at);q.met=false;q.away=0})")
    def go(q): J("k=>{__room.to(k)}",'who_'+q['id'])
    for q in P['list']:
        home(); near=J("q=>{const [x,y]=__room.Ward.at(...q.at),out=[];for(let i=0;i<16;i++){const t=i/16*6.283;out.push(__room.free(...__room.Ward.at(q.at[0]+Math.cos(t)*1.25,q.at[1]+Math.sin(t)*1.25)))}return [__room.free(x,y),out.filter(Boolean).length,__room.free(...__room.Ward.at(q.at[0]-.2,q.at[1]+1.25)),__room.Ward.space(...q.at)]}",q); check(f"{q['name']} is solid, with room around",not near[0] and near[1]>=6 and near[2],near)
        g.put(q['at'][0]-.2,q['at'][1]+1.6); g.wait(500); g.shot(f"people_{q['id']}"); n=len(q['says']); cost=[]; said=[]
        for i in range(n+1):
            v=vit(); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); cost.append(v-vit()); 
            if i==0: g.wait(300); g.shot(f"people_{q['id']}_talk")
            said.append(g.talk()); idle()
        check('  says everything, then repeats',said==q['says']+[[q['again']]]); check('  and it hurts',cost==[2]*n+[4],cost)
        v=vit(); was=J('__room.spoke'); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); g.wait(900); title=g.g.locator('.over.talk strong').text_content(); 
        if q['id'] in('orderly','oldman'): g.shot(f"people_intercom_{q['kind']}")
        spoke=J('__room.spoke')-was; o=g.talk(); idle(); check('  the fifth brings the intercom',title==P['notices'][q['kind']]['title'] and o==P['notices'][q['kind']]['pages'] and spoke==1 and v-vit()==10,(title,spoke,v-vit())); J("__room.my.current_vitality=200")
    a,b=P['list'][0],P['list'][1]; home()
    def talk(q): g.put(q['at'][0]-.2,q['at'][1]+1.6); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); o=g.talk(); idle(); return o
    for _ in range(4): talk(a)
    talk(b); check('someone else in between breaks the row',talk(a)==a['says'][0]); check('it goes on the bill',J('__room.my.log.talk')==36,J('__room.my.log.talk'))
    J('__room.my.rooms=true')
    # moving when nobody looks
    r=J('''()=>{const R=__room,W=R.Ward,P=R.C.people,L=LEVEL;R.folks.forEach(q=>{q.at=q.home;[q.x,q.y]=W.at(...q.at);q.met=false});const was=R.folks.map(q=>[...q.at]);for(let i=0;i<300;i++)R.drift(.5);const still=R.folks.filter((q,i)=>!R.inSight(q.x,q.y)&&(q.at[0]!==was[i][0]||q.at[1]!==was[i][1])).length;
      P.moves=[6,20];R.folks.forEach(q=>{q.met=true;q.wait=5});let blink=0,moves=0,unseen=0,close=0,ghost=0;const seen=L.spaces.filter(s=>!s.secret).map(s=>s.id);R.w.seen.clear();['ward','h5','h1'].forEach(k=>R.w.seen.add(k));
      for(let i=0;i<6000;i++){if(i===3000)seen.forEach(k=>R.w.seen.add(k));if(i%40===0){const c=[...P.spots,...P.list.map(q=>q.at)];const at=c[Math.floor(Math.random()*c.length)];[R.me.x,R.me.y]=W.at(at[0],at[1]+1.3);R.cam.x=R.me.x;R.cam.y=R.me.y-24}
        const b=R.folks.map(q=>[q.x,q.y]);R.drift(.5);R.folks.forEach((q,j)=>{if(q.x!==b[j][0]||q.y!==b[j][1]){moves++;if(R.inSight(...b[j])||R.inSight(q.x,q.y))blink++;if(!R.w.seen.has(W.space(...q.at)))unseen++;if(W.veil(...q.at))ghost++;if(R.folks.some(o=>o!==q&&Math.hypot(o.at[0]-q.at[0],o.at[1]-q.at[1])<4))close++}})}
      // could anyone, anywhere, shut a hall? the widest of them on every spot at once
      const keep=R.folks.map(q=>q.at),all=[...P.spots,...P.gather.at,...P.list.map(q=>q.at)],open=(a,b)=>W.free(...W.at(a,b),[])&&all.every(([c,d])=>Math.hypot(a-c,b-d)>.85),key=(i,j)=>i+','+j,got=new Set(),st=W.tile(...W.pt([985,655])),q0=[[Math.round(st[0]*4),Math.round(st[1]*4)]];got.add(key(...q0[0]));while(q0.length){const[i,j]=q0.pop();for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=key(i+u,j+v);if(!got.has(k)&&open((i+u)/4,(j+v)/4)){got.add(k);q0.push([i+u,j+v])}}}
      const shutOff=L.spaces.filter(s=>!s.secret&&!s.painted).filter(s=>![...got].some(k=>{const[i,j]=k.split(',').map(n=>n/4);return i>s.rect[0]+.5&&i<s.rect[2]-.5&&j>s.rect[1]+.5&&j<s.rect[3]-.5})).map(s=>s.id);P.moves=[1e9,1e9];R.folks.forEach(q=>q.wait=1e9);return{still,moves,blink,unseen,ghost,close,shutOff}}''')
    check('nobody moves before you have met them',r['still']==0); check('then they get about',r['moves']>200,r['moves']); check('never in view, before or after',r['blink']==0); check('only to places you have been, apart from each other',r['unseen']==r['ghost']==r['close']==0,r); check('nobody can shut a way off',not r['shutOff'],r['shutOff'])
    q=J("()=>{const q=__room.folks[3];q.met=true;q.at=__room.C.people.spots[17];[q.x,q.y]=__room.Ward.at(...q.at);return q.at}"); g.put(q[0]-.2,q[1]+1.6); g.shot('people_moved'); go(P['list'][3]); g.g.wait_for_selector('.over.talk',timeout=20000); check('you can talk to them where they turn up',g.g.locator('.over.talk strong').text_content()=='Old man'); g.talk(); idle(); home()
    def where(): return J("__room.folks.map((q,i)=>q.at===__room.C.people.gather.at[i])")
    J("__room.C.people.moves=[.5,1];__room.folks.forEach(q=>q.wait=.5);__room.my.fit=19;__room.my.spoke=63"); g.put(1,-1); g.wait(3500); check('they do not gather below high FIT',not any(where()))
    J("__room.my.fit=20;__room.my.spoke=0b011111"); g.put(33,5); g.wait(1500); g.put(-23,5); g.wait(4000); check('at high FIT, everyone you spoke to is at the landing, and only them',where()==[True]*5+[False],where())
    J("__room.my.spoke=63"); g.put(-23,5); g.wait(3000); g.put(-27,-32.6); g.wait(900); check('all six wait there, in plain view',all(where())); g.shot('people_gathered'); g.wait(2500); check('and they stay',all(where()))
    ride=J("()=>{const W=__room.Ward,L=LEVEL,go=[L.lift[0]+1,L.lift[1]],m=L.mirrors.find(q=>q.id==='lift');return [go,[m.a,m.b+1.1]].map(([a,b])=>__room.free(...W.at(a,b)))}"); check('the elevator and the mirror are still clear',ride==[True,True],ride)
    sv=J("()=>{const c=Files.pack({who:1,ward:1,name:'KC',level:1,xp:0,vitality:50,focus:1,money:0,fit:20,pills:0,treated:0,lift:0,items:{spoke:63,broth:2},log:{talk:9}}),f=Files.unpack(c);return [f.items.spoke,f.items.broth,f.log.talk]}"); check('who you spoke to is in the save code',sv==[63,2,9],sv)
    J("__room.my.current_vitality=200"); said=[]
    for q in P['list']: go(q); g.g.wait_for_selector('.over.talk',timeout=20000); q['id']=='oldman' and (g.wait(300),g.shot('people_leaving')); said.append(g.talk()); idle()
    check('spoken to all of them: all six say the same thing',said==[['Leaving so soon?']]*6,said); check('and it still hurts',J('__room.my.current_vitality')==188); J('__room.my.spoke=31')
    check('not all of them: the usual lines',(go(P['list'][3]),g.g.wait_for_selector('.over.talk',timeout=20000),g.talk(),idle())[2] in P['list'][3]['says'])
    J("__room.C.people.moves=[1e9,1e9];__room.my.fit=0"); home(); g.put(a['at'][0]-.2,a['at'][1]+1.6)
    J("__room.my.current_vitality=2"); go(a); g.g.wait_for_function('__room.w.here==="cell"||!document.querySelector("#op .room.wide")',timeout=20000); g.wait(1500); print('died talking:',g.talk() if g.g.locator('.over.talk').count() else ''); idle(); check('dying of a conversation wakes you up',vit()==100,vit())
    check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
