#!/usr/bin/env python3
"""The people on level 2: reached, heard, hurt by, the intercom, moving out of sight. python3 tools/tests/lab_people.py"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
with sync_playwright() as p:
    g=Game(p,2,384,686,True); J=g.js; g.tap('#snd'); J("()=>__room.dev.place2('south')"); g.wait(2500); P=J('__room.C.people2'); vit=lambda:J('__room.my.current_vitality'); idle=lambda:g.g.wait_for_function('!__room.busy',timeout=20000)
    J("__room.C.people2.moves=[1e9,1e9];__room.folks.forEach(q=>q.wait=1e9);__room.my.rooms2=true;__room.my.maximum_vitality=__room.my.current_vitality=200")
    def put(a,b): J("([a,b])=>{const[x,y]=__room.lab.at(a,b);__room.me.x=__room.cam.x=x;__room.me.y=y;__room.cam.y=y-24}",[a,b]); g.wait(500)
    def go(q): J("k=>{__room.to(k)}",'who_'+q['id'])
    home=lambda:J("__room.folks.forEach(q=>{q.at=q.home;[q.x,q.y]=__room.lab.at(...q.at)})")
    for q in P['list']:
        home(); a,b=q['at']; put(a-.2,b+1.9); g.shot('lp_'+q['id']); n=len(q['says']); cost=[]; said=[]
        near=J("q=>{const B=__room.lab;let n=0;for(let i=0;i<16;i++){const t=i/16*6.283;n+=__room.free(...B.at(q.at[0]+Math.cos(t)*1.3,q.at[1]+Math.sin(t)*1.3))?1:0}return[__room.free(...B.at(...q.at)),n]}",q); check(f"{q['name']} is solid, with room around",not near[0] and near[1]>=10,near)
        for i in range(n+1):
            v=vit(); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); cost.append(v-vit())
            if i==(1 if q['id']=='pair' else 0): g.wait(300); g.shot(f"lp_{q['id']}_talk")
            said.append(g.talk()); idle()
        check('  says everything, repeats, and it hurts',said==q['says']+[[q['again']]] and cost==[2]*n+[4],cost)
        v=vit(); was=J('__room.spoke'); go(q); g.g.wait_for_selector('.over.talk',timeout=20000); g.wait(900); title=g.g.locator('.over.talk strong').text_content(); spoke=J('__room.spoke')-was; o=g.talk(); idle(); N=P['notices'][q['kind']]; check('  the fifth brings the intercom',title==N['title'] and o==N['pages'] and spoke==1 and v-vit()==10,(title,spoke,v-vit())); J("__room.my.current_vitality=200")
    check('they are remembered apart from level 1\'s',J('__room.my.spoke')==63<<6,J('__room.my.spoke'))
    r=J('''()=>{const R=__room,B=R.lab,P=R.C.people2,L=B.L,C=R.C;R.folks.forEach(q=>{q.at=q.home;[q.x,q.y]=B.at(...q.at);q.met=true;q.away=0});P.moves=[6,20];R.folks.forEach(q=>q.wait=5);const kept=[...R.w.seen];let moves=0,blink=0,close=0,unseen=0;
      for(let i=0;i<6000;i++){if(i===2000)L.spaces.forEach(s=>R.w.seen.add(s.id));if(i%40===0){const c=[...P.spots,...P.list.map(q=>q.at)],at=c[Math.floor(Math.random()*c.length)];[R.me.x,R.me.y]=B.at(at[0],at[1]+1.3);R.cam.x=R.me.x;R.cam.y=R.me.y-24}
        const b=R.folks.map(q=>[q.x,q.y]);R.drift(.5);R.folks.forEach((q,j)=>{if(q.x!==b[j][0]||q.y!==b[j][1]){moves++;if(R.inSight(...b[j])||R.inSight(q.x,q.y))blink++;if(!R.w.seen.has(B.space(...q.at)))unseen++;if(R.folks.some(o=>o!==q&&Math.hypot(o.at[0]-q.at[0],o.at[1]-q.at[1])<4))close++}})}
      P.moves=[1e9,1e9];R.folks.forEach(q=>q.wait=1e9);
      const all=[...P.spots,...P.list.map(q=>q.at)],items=[...C.floor2.found.map(([k,a,b])=>[k,a,b]),...L.gas.map(q=>['lever',...q.lever]),...L.sinks.map(q=>['basin',q[0],q[1]]),...L.mirrors.map(q=>['mirror',q[0],q[1]])],on=all.flatMap(s=>items.filter(([,a,b])=>Math.hypot(a-s[0],b-s[1])<1.5).map(k=>s+' '+k[0]));
      const open=(a,b)=>B.free(...B.at(a,b))&&all.every(([c,d])=>Math.hypot(a-c,b-d)>.6),got=new Set(),q0=[[Math.round(L.start[0]*4),Math.round(L.start[1]*4)]];got.add(q0[0].join());while(q0.length){const[i,j]=q0.pop();for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+u)+','+(j+v);if(!got.has(k)&&open((i+u)/4,(j+v)/4)){got.add(k);q0.push([i+u,j+v])}}}
      const shut=L.spaces.filter(s=>!s.id.endsWith('_in')).filter(s=>![...got].some(k=>{const[i,j]=k.split(',').map(n=>n/4);return i>s.rect[0]+.3&&i<s.rect[2]-.3&&j>s.rect[1]+.3&&j<s.rect[3]-.3})).map(s=>s.id);return{moves,blink,close,unseen,on,shut}}''')
    check('they get about, never in view, only where you have been',r['moves']>200 and r['blink']==r['close']==r['unseen']==0,r['moves']); check('nobody stands on anything',not r['on'],r['on']); check('nobody can shut a way off',not r['shut'],r['shut'])
    home(); where=lambda:J("__room.folks.map((q,i)=>q.at===__room.C.people2.gather.at[i])"); J("__room.C.people2.moves=[.5,1];__room.folks.forEach(q=>q.wait=.5);__room.my.fit=39"); put(-3,45); g.wait(3000); check('below 40 FIT they wander',not any(where()))
    J("__room.my.fit=40"); put(16,43); g.wait(2500); put(-24,10); g.wait(2500); put(28.6,-39.6); g.wait(900); check('at 40 they are all at the elevator to level 3',all(where()),where()); g.shot('lp_gathered'); idle(); J("__room.my.current_vitality=200"); said=[]
    for q in P['list']: go(q); g.g.wait_for_selector('.over.talk',timeout=20000); said.append(g.talk()); idle()
    check('all six: Leaving so soon?',said==[['Leaving so soon?']]*6,said); check('this floor counts towards the badge, and is in the code',J('__room.my.gathered')==2 and J("()=>Files.unpack(Files.pack({who:1,ward:1,name:'KC',level:1,xp:0,vitality:50,focus:1,money:0,fit:20,pills:0,treated:0,lift:0,items:{spoke:4095,gathered:3},log:{}})).items.gathered")==3)
    check('the elevator is still clear',J("__room.free(...__room.lab.at(28.6,-42))")); check('nobody stands in the way there',J('''()=>{const B=__room.lab,L=B.L,got=new Set(),q0=[[Math.round(4*18),-154]];while(q0.length){const[i,j]=q0.pop(),k=i+','+j;if(got.has(k)||!__room.free(...B.at(i/4,j/4)))continue;got.add(k);if(i/4>28&&i/4<29.2&&j/4<-41.7)return true;q0.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}return false}'''))
    J("__room.C.people2.moves=[1e9,1e9];__room.my.fit=0;__room.folks.forEach(q=>q.wait=1e9)")
    if len(sys.argv)>1:
        for i,(a,b) in enumerate(P['spots']): J("([i,a,b])=>{const q=__room.folks[i%6];q.at=[a,b];[q.x,q.y]=__room.lab.at(a,b)}",[i,a,b]); put(a-.2,b+1.9); g.shot(f'lpspot{i}')
    home(); idle(); g.wait(300); idle(); J("()=>{__room.dev.elevator()}"); g.ride(1); g.g.wait_for_function('__room.floor===1',timeout=60000); idle(); check('downstairs, the first six again',J('__room.folks[0].id')=='orderly' and J("__room.folks.length")==6)
    check('no errors',not g.errors,g.errors); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
