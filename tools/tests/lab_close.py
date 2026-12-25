"""Level 2's furniture, up close: every piece can be walked up to, all nine pictures move, a basin washes first and then shows the drain, and what you have seen is saved. python3 tools/tests/lab_close.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
HASH="()=>{const c=document.querySelector('.closer canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=97)h=(h*31+d[i])|0;return h}"
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); J=g.js; J("()=>{const m=__room.my;m.beaten=true;m.met=true;__room.dev.lie();m.lift=2}"); J("async()=>{await __room.dev.place2('south');__room.dev.gas(false);__room.C.tuning.walk_chance=0}"); g.wait(500)
    T=J("Object.keys(__room.THINGS).filter(k=>k.startsWith('look'))"); P=J("__room.lab.L.props"); ok(len(T)==len(P),f'{len(T)} of {len(P)} pieces have a place to stand'); seen={}; bad=[]; other=[]
    for k in T:
        J("k=>{const[x,y]=__room.THINGS[k].go;Object.assign(__room.me,{x,y});__room.cam.x=x;__room.cam.y=y-24;__room.idle(0)}",k); g.wait(130); l=g.g.locator('#op .act').text_content() if g.g.locator('#op .act').is_visible() else ''
        if l!='Look closer': other.append((k,l)); continue
        kind=P[int(k[4:])][0]
        if kind in seen: continue
        g.tap('#op .act'); g.g.wait_for_selector('.closer canvas'); g.g.wait_for_function('window.Inspecting?.ready'); g.wait(1500); a=J(HASH); g.wait(200); b=J(HASH); name=g.g.locator('.closer h3').inner_text(); seen[kind]=name
        if a==b: bad.append(kind+' still')
        if J("()=>{const r=[...document.querySelectorAll('.closer .page>*')].map(e=>e.getBoundingClientRect());return r.some((q,i)=>i&&q.top<r[i-1].bottom-1)}"): bad.append(kind+' overlaps')
        if kind in('bench','rack','bed'): g.wait(900); g.shot('close_'+kind)
        g.g.locator('.closer button',has_text='Step back').click(); g.wait(200)
        if g.g.locator('.closer').count(): bad.append(kind+' stays open')
    ok(len(seen)==8,f'every kind: {seen}'); ok(not bad,f'they move, fit and close {bad}'); print('      something else comes first at',other)
    J("()=>{const r=__room;r.my.status.push('carried');const[x,y]=r.THINGS.sink0.go;Object.assign(r.me,{x,y})}"); g.wait(300); g.shot('close_sink_spot'); g.tap('#op .act'); t=g.talk(); ok('removed' in t[0],f'the basin washes first: {t}'); g.wait(300); g.tap('#op .act'); g.g.wait_for_selector('.closer canvas'); g.g.keyboard.press('Escape'); g.wait(300)
    if g.g.locator('.closer').count(): g.g.locator('.closer button').first.click()
    ok(J("__room.my.peeked")==511,'all nine marked'); ok(J("Files.unpack(__room.written()).items.peeked")==511,'and saved'); e=[q for q in g.errors if 'willReadFrequently' not in q]; ok(not e,f'no errors {e}'); print('ALL GOOD' if not fails else fails); g.close(); sys.exit(bool(fails))
