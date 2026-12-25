"""Level 1's furniture, up close: every piece can be walked up to, all nine pictures move, hidden rooms stay hidden, and what you have seen on both floors is saved together. python3 tools/tests/ward_close.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
HASH="()=>{const c=document.querySelector('.closer canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=97)h=(h*31+d[i])|0;return h}"
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); J=g.js; L=J("LEVEL.looks"); T=J("Object.keys(__room.THINGS).filter(k=>k.startsWith('look'))")
    hid=J("Object.keys(__room.THINGS).filter(k=>k.startsWith('look')&&!__room.THINGS[k].on())"); print('      hidden for now',len(hid)); J("()=>{__room.dev.fit(100);__room.my.beaten=true;__room.my.met=true;__room.my.fit=100}"); lost=J("Object.keys(__room.THINGS).filter(k=>k.startsWith('look')&&!__room.THINGS[k].on())"); ok(not lost and len(hid)>5,f'hidden rooms keep theirs hidden; then all {len(T)} have a place to stand {lost}')
    J("()=>{const r=__room;const[x,y]=r.Ward.at(3,-32.5);r.idle(0)}"); seen={}; bad=[]; other=[]
    for k in T:
        J("k=>{const[x,y]=__room.THINGS[k].go;Object.assign(__room.me,{x,y});__room.cam.x=x;__room.cam.y=y-24;__room.idle(0)}",k); g.wait(130)
        while g.g.locator('.over.talk:not(.care)').count(): g.talk(); g.wait(200)
        l=g.g.locator('#op .act').text_content() if g.g.locator('#op .act').is_visible() else ''
        if l!='Look closer': other.append((L[int(k[4:])],l)); continue
        kind=L[int(k[4:])][0]; near=J("Object.keys(__room.THINGS).find(k=>__room.THINGS[k].on()&&__room.THINGS[k].near(__room.me.x,__room.me.y))"); kind=L[int(near[4:])][0]
        if kind in seen: continue
        g.tap('#op .act'); g.g.wait_for_selector('.closer canvas'); g.g.wait_for_function('window.Inspecting?.ready'); g.wait(1500); a=J(HASH); g.wait(200); b=J(HASH); seen[kind]=g.g.locator('.closer h3').inner_text()
        if a==b: bad.append(kind+' still')
        if J("()=>{const r=[...document.querySelectorAll('.closer .page>*')].map(e=>e.getBoundingClientRect());return r.some((q,i)=>i&&q.top<r[i-1].bottom-1)}"): bad.append(kind+' overlaps')
        if kind in('stool','jars'): g.wait(2200); g.shot('close_'+kind)
        g.g.locator('.closer button',has_text='Step back').click(); g.wait(200)
        if g.g.locator('.closer').count(): bad.append(kind+' stays open')
        if kind in('papers','under'): g.shot('spot_'+kind)
    ok(len(seen)==9,f'every kind: {seen}'); ok(not bad,f'they move, fit and close {bad}'); print('      something else comes first at',other)
    ok(J("__room.my.peeked")==(511<<9),'nine marked, after level 2\'s nine'); ok(J("()=>{__room.my.peeked|=511;return Files.unpack(__room.written()).items.peeked}")==2**18-1,'and both floors saved'); e=[q for q in g.errors if 'willReadFrequently' not in q]; ok(not e,f'no errors {e}'); print('ALL GOOD' if not fails else fails); g.close(); sys.exit(bool(fails))
