#!/usr/bin/env python3
"""The other side of the mirror: getting in, reaching and searching every place, the bill, the Observer, getting out. python3 tools/tests/hunt.py [0 1 2]"""
import sys; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
WALK="""()=>{const h=__h,S=.12,k=(x,z)=>Math.round(x/S)+','+Math.round(z/S),q=[[h.me.x,h.me.z]],seen=new Set([k(h.me.x,h.me.z)]);for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[a,b]of[[S,0],[-S,0],[0,S],[0,-S]]){const X=x+a,Z=z+b,c=k(X,Z);if(!seen.has(c)&&h.free(X,Z)){seen.add(c);q.push([X,Z])}}}return h.spots.map(p=>{let b=null,d=9;for(const[x,z]of q){const e=Math.hypot(x-p.x,z-p.z);if(e<d&&e>.35){d=e;b=[x,z]}}return[p.id,d,b]})}"""
with sync_playwright() as p:
    for who in map(int,sys.argv[1:] or '0'):
        print(['Mara','Daniel','Morgan'][who]); g=Game(p,who,390,780,True); J=g.js; J("__room.my.fit=10;0"); m=J("LEVEL.mirrors[0]"); to=J("LEVEL.mirrors.find(q=>q.id===LEVEL.mirrors[0].to)")
        def enter(): g.put(m['a'],m['b']+1.3); J("__room.to('mirror_'+LEVEL.mirrors[0].id)"); g.g.wait_for_selector('.through'); g.tap('.through')
        def inside(): g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=60000)
        def out(): J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(400); lab=g.g.locator('.hunt .act').text_content(); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.wait(900); return lab
        there=lambda:J("t=>{const q=__room.Ward.tile(__room.me.x,__room.me.y);return Math.hypot(q[0]-t.a,q[1]-t.b)<2.5}",to)
        enter(); inside(); check('an open mirror leads to the other side',True); g.wait(1500); g.shot(f'hunt_in{who}'); z=J('__h.me.z'); q=g.g.mouse
        g.g.keyboard.down('ArrowUp'); g.wait(1500); g.g.keyboard.up('ArrowUp'); check('you can walk',J('__h.me.z')<z-.5,J('__h.me.z')); lab=out(); check('you can leave with nothing',there() and not J('!!__room.my.itemized'),lab)
        enter(); inside(); s=J('__h.spots[4]'); J("([x,z])=>{const s=__h.spots[4];Object.assign(__h.me,{x,z,yaw:Math.atan2(-(s.x-x),-(s.z-z)),pitch:-.4})}",J(WALK)[4][2]); g.wait(500); g.tap('.hunt .act'); g.wait(300); out(); enter(); inside(); check('leave halfway, and it remembers where you looked',J('__h.spots.map(q=>q.seen)')==[False]*4+[True]); J("__h.spots[4].seen=false"); ways=J(WALK); check('every place can be walked to',all(d<1.3 for _,d,_ in ways),[(k,round(d,2)) for k,d,_ in ways]); order=[4,0,3,1,2][who:]+[4,0,3,1,2][:who]; said=[]
        for n,i in enumerate(order):
            k,d,(x,z)=ways[i]; J("([i,x,z])=>{const s=__h.spots[i];Object.assign(__h.me,{x,z,yaw:Math.atan2(-(s.x-x),-(s.z-z)),pitch:-.4})}",[i,x,z]); g.wait(500); lab=g.g.locator('.hunt .act').text_content(); assert lab==J('i=>__h.spots[i].label',i),(lab,k)
            if n<2: g.shot(f'hunt_spot{who}{n}')
            g.tap('.hunt .act'); g.wait(300); said.append(g.g.locator('.hunt .line').text_content())
        check('the bill is in the last place you look','last place' in said[-1] and not any('last place' in s for s in said[:-1]),k); g.g.wait_for_selector('.over.invoice',timeout=9000); g.wait(300); g.shot(f'hunt_bill{who}'); rows=g.g.locator('.slip-long li').all_text_contents(); owed=J('__room.owed()'); check('the bill adds up',sum(int(r) for r in g.g.locator('.slip-long ul:first-of-type li:not(.sum) b').all_text_contents())==owed,owed); check('and names four things not received',sum('NOT RECEIVED' in r for r in rows)==4)
        g.g.get_by_text('Fold',exact=True).click(); g.g.wait_for_function('!__h.busy'); J("Object.assign(__h.me,{x:1.3,z:-6,yaw:Math.PI})"); a=J('__h.them.position.z'); g.wait(3500); b=J('__h.them.position.z'); J("__h.me.yaw=0"); g.wait(500); c=J('__h.them.position.z'); g.wait(1500); e=J('__h.them.position.z'); g.shot(f'hunt_them{who}'); check('it comes while you look away, and stops when you look',b>a+.3 and abs(e-c)<.05 and e<J('__h.me.z')-1.5,[round(v,2) for v in(a,b,c,e)])
        out(); check('you come out of the next mirror with the bill',there() and J('__room.my.itemized')); enter(); inside(); g.wait(900); g.shot(f'hunt_again{who}'); check('red still leads there, the way you left it',J('__h.them.visible&&__h.got&&__h.U.blood.value===1')); out(); check('and out of the next mirror again',there())
        g.tap('.open-chart:not(.open-map)'); g.g.wait_for_selector('.over.chart'); g.tap('.paper nav button:nth-child(2)'); g.wait(200); g.g.get_by_text('Itemized Bill').click(); g.g.wait_for_selector('.over.invoice'); check('it opens from Belongings',True); g.g.get_by_text('Fold',exact=True).click(); g.wait(300); check('the save keeps it','itemized' in J('Files.unpack(__room.written()).flags')); check('the ward still runs',J('__room.busy')==0); check('no errors',not g.errors,g.errors[:3]); g.close()
print('all good' if not bad else f'{len(bad)} failed: {bad}'); sys.exit(bool(bad))
