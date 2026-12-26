"""Every item, the pill cup and the elevator key can be inspected; the pictures move; Back goes where it should; the 27th gives FIT once and a gold star that shows in fights and survives saving. python3 tools/tests/inspect_items.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
def check(n,ok,x=''): print('ok  ' if ok else 'FAIL',n,x if not ok else ''); fails.extend([] if ok else [n])
HASH="()=>{const c=document.querySelector('.chart canvas.inspected');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=97)h=(h*31+d[i])|0;return h}"
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); B=lambda t:g.g.locator('.chart .page button',has_text=t)
    def battle(star):
        g.g.wait_for_function('!__room.busy'); g.js("()=>{__room.dev.fight('remainder')}"); g.g.wait_for_selector('.over.battle',timeout=20000); g.wait(2600)
        q=g.js("()=>{const s=document.querySelector('.battle>.goldstar');if(!s)return null;const a=s.getBoundingClientRect(),hit=[...document.querySelectorAll('.battle button,.battle .stats')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top});return{x:a.left,y:innerHeight-a.bottom,w:s.naturalWidth,hit:hit.map(h=>h.className+h.textContent)}}")
        check('star in the fight' if star else 'no star before',bool(q) and q['w']>0 and 0<=q['x']<30 and 0<=q['y']<30 and not q['hit'] if star else q is None,q); star and g.shot('goldstar_fight'); g.win(); g.wait(600)
        while g.g.locator('.over.talk:not(.care)').count(): g.talk(); g.wait(300)
    battle(False); g.js("()=>{const r=__room,m=r.my;r.dev.items();m.pills=1;m.lift=3}"); g.tap('#op .open-chart'); names=g.js("(()=>{const C=__room.C,later='dye collar barium dosimeter plugs bulb ring sixth band'.split(' ');return[...Object.keys(C.items).filter(k=>!later.includes(k)).map(k=>[k,C.items[k].name]),['pill','Unlabeled Pill Cup'],['lift','Elevator key']]})()"); was=g.js('__room.my.fit'); bad=[]; slow={}
    for i,(k,n) in enumerate(names):
        g.g.locator('.chart nav button',has_text='Belongings').click(); B(n).first.click(); B('Inspect').click(); t=g.g.locator('.chart .page').inner_text(); lore=g.js("k=>__room.C.lore[k]",k)
        g.g.wait_for_function("k=>window.Inspecting?.now===k&&Inspecting.ready",arg=k); g.wait(1100); a=g.js(HASH); g.wait(200); b=g.js(HASH); slow[k]=round(g.js('Inspecting.slow'),1)
        if not all(q in t for q in lore): bad.append(k+' lore')
        if g.js("()=>{const r=[...document.querySelectorAll('.chart .page>*')].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect());return r.some((q,i)=>i&&q.top<r[i-1].bottom-1)}"): bad.append(k+' overlaps')
        if a==b: bad.append(k+' still')
        if f'{i+1} of 27' not in t and i<26: bad.append(k+' count')
        if i in(0,7): g.g.wait_for_function('Inspecting.e>.3',timeout=9000)          # the rare thing does happen
        if i==0: B('Back').click(); B('Inspect').click(); (f'1 of 27' in g.g.locator('.chart .page').inner_text()) or bad.append('counted twice')
        if k in('broth','lift'): g.wait(700); g.shot('inspect_'+k)
        if k=='broth': g.g.set_viewport_size({'width':820,'height':390}); g.wait(300); g.shot('inspect_wide'); g.g.set_viewport_size({'width':384,'height':686}); g.wait(200)
        B('Back').click()
        if not g.g.locator('.chart nav').is_visible() or not B('Inspect').count(): bad.append(k+' back')
    check(f'{len(names)} pictures',not bad,bad); print('ms a frame, worst:',sorted(slow.items(),key=lambda q:-q[1])[:4]); check('gold, FIT not yet',g.js('__room.my.gold&&__room.my.fit')==was)
    g.g.locator('.chart nav button',has_text='Return').click(); said=g.talk(); check('FIT once',g.js('__room.my.fit')==was+2,said); g.wait(500); check('loop stops',g.js('Inspecting.now')is None)
    g.tap('#op .open-chart'); g.g.locator('.chart nav button',has_text='Belongings').click(); B(names[0][1]).first.click(); B('Inspect').click(); check('says all of them','All of them' in g.g.locator('.chart .page').inner_text()); B('Back').click(); g.g.locator('.chart nav button',has_text='Return').click(); g.wait(500); check('FIT not twice',g.js('__room.my.fit')==was+2)
    battle(True); f=g.js("Files.unpack(__room.written())"); check('gold is saved','gold' in f['flags'] and not f['items'].get('looked'),f['flags'])
    n=g.js("()=>{const m=__room.my,a=Files.unpack(__room.written()).items.looked;m.gold=false;const o=[];for(const v of[1,0x5555555,0x7fffffe]){m.looked=v;o.push(Files.unpack(__room.written()).items.looked===v)}m.gold=true;return o}"); check('half way is saved',all(n),n)
    g.errors=[e for e in g.errors if 'willReadFrequently' not in e]; print('errors',g.errors)          # that one is this test reading the picture back; g.close(); sys.exit(bool(fails or g.errors))
