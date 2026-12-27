"""Level 3's machines up close, its mirrors, and the other side of them (hunt3.js). python3 tools/tests/isles_look.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
HASH="()=>{const c=document.querySelector('.closer canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=97)h=(h*31+d[i])|0;return h}"
with sync_playwright() as p:
    g=Game(p,who,384,686,True); J=g.js; J("async()=>{__room.my.fit=5;await __room.dev.place3('arrive');__room.dev.vessels(true)}"); g.wait(500); seen={}; bad=[]; hidden=[]
    def stand(k):                                       # its island, and the spot you use it from
        J("k=>{const r=__room,go=r.THINGS[k].go;r.enter3(r.isles.on(...go));const[x,y]=r.THINGS[k].go;Object.assign(r.me,{x,y});r.cam.x=x;r.cam.y=y-24}",k); g.wait(230); return g.g.locator('#op .act').text_content() if g.g.locator('#op .act').is_visible() else ''
    for k in J("Object.keys(__room.THINGS).filter(k=>/^(look|proc_)/.test(k))"):
        l=stand(k)
        if l!='Look closer': hidden.append((k,l)); continue
        g.tap('#op .act')
        try: g.g.wait_for_selector('.closer canvas',timeout=1500)
        except Exception: t=g.talk(); seen['words: '+t[0][:20]]=k; continue
        g.g.wait_for_function('window.Inspecting?.ready'); name=J('Inspecting.now')
        if name not in seen:
            g.wait(900); a=J(HASH); g.wait(200); a==J(HASH) and bad.append(name+' is still'); g.g.wait_for_function('()=>Inspecting.e>.5',timeout=12000); g.g.locator('.closer canvas').screenshot(path=f'.work/shots/near_{name}.png'); s=J('Inspecting.slow'); s>16 and bad.append(f'{name} slow {s:.0f} ms')
            if J("()=>{const r=[...document.querySelectorAll('.closer .page>*')].map(e=>e.getBoundingClientRect());return r.some((q,i)=>i&&q.top<r[i-1].bottom-1)}"): bad.append(name+' overlaps')
        seen[name]=k; g.g.locator('.closer button',has_text='Step back').click(); g.wait(150)
    ok(set('tunnel lightbox sono glass eye syringe aprons sheet hand'.split())<=set(seen),f'all nine pictures, and {[k for k in seen if k.startswith("words")]}'); ok(not bad,f'they move and fit {bad}'); ok(not hidden,f'every machine offers it {hidden}')
    J("()=>{__room.my.status.push('carried')}"); stand('sink3'); g.tap('#op .act'); t=g.talk(); g.wait(200); g.tap('#op .act'); g.g.wait_for_selector('.closer canvas'); ok('removed' in t[0],'the sink washes first, then shows the drain'); g.g.locator('.closer button',has_text='Step back').click(); n=J("__room.my.peeked"); ok(J("Files.unpack(__room.written()).items.peeked")==n and bin(n).count('1')==10,f'what you have seen is saved ({n})')
    # mirrors
    shots=[]; J("()=>{__room.w.seen.clear();__room.dev.vessels(false)}")
    for i,k in enumerate(J("Object.keys(__room.THINGS).filter(k=>k.startsWith('mirror3'))")):
        l=stand(k); l=='Mirror' or ok(False,f'{k} says {l}'); g.shot(f'glass3_{i}')
    stand('mirror3_0'); J("()=>{__room.w.seen.clear()}"); g.tap('#op .act'); g.g.wait_for_selector('.over.mirror .row button'); ok(g.g.locator('.through').count()==0,'shut below FIT 10'); g.g.locator('.over.mirror button',has_text='Return').click(); g.wait(300)
    J("()=>{const m=__room.my;m.fit=30;m.itemized=m.cleared=m.revised=true}"); g.wait(200); g.shot('glass3_open'); g.tap('#op .act'); g.g.wait_for_selector('.through'); g.tap('.through'); g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=90000); g.wait(1500); g.shot('h3_start')
    r=J("""()=>{const h=__h,G=.12,K=(x,z)=>Math.round(x/G)+','+Math.round(z/G),s=[h.me.x,h.me.z],from=new Set([K(...s)]),todo=[s],pts=[s];while(todo.length){const[x,z]=todo.pop();for(const[a,b]of[[G,0],[-G,0],[0,G],[0,-G]]){const n=K(x+a,z+b);if(!from.has(n)&&h.free(x+a,z+b)){from.add(n);todo.push([x+a,z+b]);pts.push([x+a,z+b])}}}return h.spots.map(q=>{const p=pts.map(p=>[Math.hypot(p[0]-q.x,p[1]-q.z),p]).sort((a,b)=>a[0]-b[0]).find(p=>p[0]>.25);return[q.id,+p[0].toFixed(2),p[1],[q.x,q.z]]})}"""); ok(all(q[1]<.9 for q in r),f'all five places can be reached {[(q[0],q[1]) for q in r]}')
    views=[('hall',1.3,-3.6,0),('left',1.5,-3.4,1.35),('right',1.0,-10.6,-1.4),('up',1.3,-6.2,.1),('back',1.3,-9,3.14),('A',3.3,-4.7,-1.9),('A2',6.0,-3.6,.35),('B',-.6,-10.3,1.9),('B2',-2.6,-9.9,.5),('B3',-3.2,-10.6,3.4)]
    for n,x,z,yaw in views: J("([x,z,yaw,p])=>{Object.assign(__h.me,{x,z,yaw,pitch:p})}",[x,z,yaw,.45 if n=='up' else -.03]); g.wait(350); g.shot('h3_'+n)
    print('triangles',J('__h.count()'))
    for i,(id,_,p1,at) in enumerate(r):
        J("([p,q])=>{Object.assign(__h.me,{x:p[0],z:p[1],yaw:Math.atan2(-(q[0]-p[0]),-(q[1]-p[1])),pitch:-.03})}",[p1,at]); g.wait(350); u=J('__h.use?.id'); u==id or bad.append(f'{id}: offers {u}'); g.shot('h3_at_'+id); g.tap('.hunt .act'); g.wait(300)
    ok(not bad,f'each can be searched {bad}'); g.g.wait_for_selector('.hunt .find button',timeout=9000); g.wait(1500); g.shot('find_visitors'); g.tap('.hunt .find button'); g.wait(900); t=g.talk(); ok('Visitor List' in str(t) or 'Still to come' in str(t) or len(t)>0,f'the find: {t}'); g.g.wait_for_function('!__h.busy',timeout=9000); J("()=>Object.assign(__h.me,{x:1.3,z:-3,yaw:0})"); g.wait(4000); g.shot('h3_after'); J("()=>{__h.U.gas.value=1}"); g.wait(200); g.shot('h3_later'); J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(500); g.shot('h3_mirror'); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.g.wait_for_function('!__room.busy'); g.wait(900)
    ok(J("__room.where()")=='Arrivals','with nowhere else visited you come out where you went in'); ok(J("__room.my.imaged&&Files.unpack(__room.written()).flags.includes('imaged')"),'and it is saved')
    J("()=>{__room.w.seen.add('scrub')}"); stand('mirror3_0'); g.tap('#op .act'); g.g.wait_for_selector('.through'); g.tap('.through'); g.g.wait_for_function('window.__h&&document.querySelector(".hunt")&&!__h.busy',timeout=90000); J("Object.assign(__h.me,{x:1.3,z:-1,yaw:Math.PI})"); g.wait(500); g.tap('.hunt .act'); g.g.wait_for_selector('.hunt',state='detached',timeout=20000); g.g.wait_for_function('!__room.busy'); g.wait(900); ok(J("__room.where()")=='Scrub Room','then out of the next one you have been to')
    e=[q for q in g.errors if 'willReadFrequently' not in q]; ok(not e,f'no errors {e}'); g.close(); print('ALL GOOD' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
