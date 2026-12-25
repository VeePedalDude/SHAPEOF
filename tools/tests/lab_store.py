"""Level 2's sample storeroom: the door at FIT 40, reading and opening jars, three only, the empty jar, saving, and the odds. python3 tools/tests/lab_store.py [who]. Pictures: .work/shots/store_*.png"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,who,384,686,True); g.g.set_default_timeout(60000); J=g.js; J("async()=>{await __room.dev.place2('south')}"); J("()=>{const m=__room.my;m.fit=38;const[a,b]=__room.lab.L.store;__room.enter(a,b+1.4)}"); g.wait(500); ok(J("!__room.THINGS.store.on()"),'below 40 there is only a wall')
    J("()=>{__room.my.fit=40}"); g.wait(500); g.shot('store_door'); g.tap('#op .act'); g.g.wait_for_selector('#op .room.twin'); g.g.wait_for_function('!__room.busy'); g.wait(800); g.shot('store_room')
    ok(not J("""()=>{const T=__room.THINGS,bad=[];for(const k in T){const[x,y]=T[k].go,n=T[k].near;if(!(x>=n[0]&&x<n[2]&&y>=n[1]&&y<n[3])||!__room.free(x,y))bad.push(k)}return bad.join()}"""),'everything can be reached and used')
    def at(k): J("k=>{const t=__room.THINGS[k];__room.me.x=t.go[0];__room.me.y=t.go[1]}",k); g.wait(350); return J("()=>document.querySelector('#op .act').textContent")
    ok(at('jar')=='Empty jar','the empty jar'); v=J("__room.my.current_vitality=60"); g.tap('#op .act'); g.wait(300); g.shot('store_empty'); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.talk button'); g.talk(); ok(J("__room.my.deposit===1&&__room.my.current_vitality===35"),'25 Vitality left in it')
    J("()=>{Math.real=Math.random}")
    for i,(k,name,luck) in enumerate((('old','Oldest samples',.01),('new','Newest samples',.99),('table','Set aside',.2))):
        ok(at(k)==name,name); g.tap('#op .act'); g.g.wait_for_selector('.jars .close'); g.wait(400); g.shot(f'store_{k}0'); q=J("k=>{const q=__room.JARS.filter(q=>q.at===k)[k==='table'?1:20];return[q.x,q.y]}",k)
        J("([x,y])=>{const b=document.querySelector('.jars .close'),i=document.querySelector('.jars img'),r=i.getBoundingClientRect(),s=r.width/1333;b.dispatchEvent(new MouseEvent('click',{clientX:r.left+x*s,clientY:r.top+y*s,bubbles:true}))}",q); g.wait(200); g.shot(f'store_{k}'); lab=g.g.locator('.jars .tag').inner_text(); a=J("({l:__room.my.level,s:__room.my.status.length,f:__room.my.fit})"); J("v=>{Math.random=()=>v}",luck); g.g.locator('.jars .row button').first.click(); t=[]; g.g.wait_for_selector('.over.talk button')
        for _ in range(60):
            if not J('__room.busy'): break
            if g.g.locator('.over.talk button').count(): t+=g.talk()
            g.wait(250)
        J("()=>{Math.random=Math.real}"); b=J("({l:__room.my.level,s:__room.my.status.length,f:__room.my.fit,n:__room.my.jars})"); print('     ',lab.replace(chr(10),' '),'|',t); ok(b['f']==a['f']+1 and b['n']==i+1,f'a jar opened, FIT +1 ({a} {b})')
        if k!='new': ok(b['l']==a['l']+1,'a whole level')
    at('mid'); g.tap('#op .act'); t=g.talk(); ok('not open any more' in t[0],f'three only ({t})'); f=J("()=>{const f=Files.unpack(__room.written());return[f.items.jars,f.items.deposit]}"); ok(f==[3,1],f'the code remembers {f}')
    J("()=>{__room.dev.quiet=false}"); at('door'); g.tap('#op .act'); g.g.wait_for_selector('#op .room.lab'); g.g.wait_for_function('!__room.busy'); g.wait(500); g.tap('#op .act'); t=g.talk(); ok('complete' in t[0],f'and the door stays shut ({t})')
    r=J("()=>{const m=__room.my;m.current_vitality=0;const a=__room.B.returned(m,__room.C);const v=m.current_vitality,d=m.deposit;m.current_vitality=0;return[a,v===Math.round(m.maximum_vitality/2),d,__room.B.returned(m,__room.C)]}"); ok(r==[True,True,2,False],f'the jar gives you back, once {r}')
    print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); print('ALL GOOD' if not fails else fails); sys.exit(bool(fails))
