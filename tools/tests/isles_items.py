"""Level 3's things to pick up: all of them are there and can be walked to and taken, what each does, using and inspecting the nine new ones, saving. python3 tools/tests/isles_items.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; fails=[]; NEW='dye collar barium dosimeter plugs bulb ring sixth band'.split()
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m,flush=True); c or fails.append(m)
with sync_playwright() as p:
    g=Game(p,who,384,686,True); J=g.js; J("async()=>{await __room.dev.place3('arrive')}"); g.wait(500); F=J("__room.C.floor3.found"); bad=[]
    for i,(k,isle,x,y) in enumerate(F):
        J("q=>__room.enter3(q)",isle); g.wait(200); g.wait(350)
        if i in(1,3,5,7,9,11): g.shot('isles_item_'+isle)
        if not J("i=>{const l=__room.isles,t=__room.THINGS['item'+i],G=7,k=(x,y)=>Math.round(x/G)+','+Math.round(y/G),s=[__room.me.x,__room.me.y],from=new Set([k(...s)]),todo=[s];while(todo.length){const[x,y]=todo.pop();if(Math.hypot(x-t.go[0],y-t.go[1])<14)return true;for(const[a,b]of[[G,0],[-G,0],[0,G],[0,-G]]){const n=k(x+a,y+b);if(!from.has(n)&&l.free(x+a,y+b)){from.add(n);todo.push([x+a,y+b])}}}return false}",i): bad.append((k,'out of reach')); continue
        J("i=>{const[x,y]=__room.THINGS['item'+i].go;__room.me.x=x;__room.me.y=y+4}",i); g.wait(260); a=g.g.locator('#op .act').inner_text(); a.strip().upper()=='PICK UP' or bad.append((k,isle,'the button says '+a)); g.tap('#op .act'); t=g.talk(); 'added to Belongings' in t[0] or bad.append((k,t)); g.wait(150)
    ok(not bad and J("__room.my.found.size")==len(F),f'all {len(F)} can be picked up {bad}'); st=J("__room.my.status"); ok({'complaint','metal','review','pending'}<=set(st),f'the useless ones leave something: {st}')
    # what they do
    J("()=>{__room.my.status.splice(0);__room.enter3('arrive')}"); v=J("__room.my.current_vitality"); J("()=>{const v=__room.isles.vessels[0];v.ridden=true;__room.my.status.push('metal');const[x,y]=__room.THINGS.vein_v1_0.go;__room.me.x=x;__room.me.y=y;__room.to('vein_v1_0')}"); g.wait(400); g.js("!!document.querySelector('.over.talk')") and g.talk(); g.g.wait_for_function("!__room.busy",timeout=20000); ok(J("__room.my.current_vitality")==v-1,'metal on you: a ride you have paid for hurts again')
    r=J("""()=>{const {B,C,my}=__room,o={};my.status.splice(0);my.current_vitality=5;my.items.barium=1;o.bar=B.use(my,'barium',C).n;my.current_focus=0;my.items.dosimeter=1;o.foc=B.use(my,'dosimeter',C).n;my.items.collar=1;const st={shelter:0};o.no=B.use(my,'collar',C).lines[0];o.kept=my.items.collar;B.use(my,'collar',C,st);o.sh=st.shelter;o.left=my.items.collar;my.items.dye=1;B.use(my,'dye',C);o.dye=my.dye;return o}"""); ok(r['bar']==75 and r['foc']>0 and r['sh']==30 and r['kept']==1 and r['left']==0 and r['dye']==1,f'barium, film badge, collar, dye {r}')
    J("()=>{__room.my.current_vitality=90;__room.enter3('desk');const[x,y]=__room.THINGS.vein_v5_0.go;__room.me.x=x;__room.me.y=y;__room.to('vein_v5_0')}"); g.wait(300); g.tap('.over.talk .row button'); g.g.wait_for_selector('.over.wire'); L=J("[__wire.b.look,__room.my.dye]"); ok(L==[6.5,0],f'the dye keeps the first blockage lit {L}'); g.tap('.wire .quit'); g.wait(300)
    J("()=>{const m=__room.my;m.items.plugs=1;__room.B.use(m,'plugs',__room.C);__room.enter3('scrub')}"); h=J("__room.my.hush"); g.g.keyboard.down('ArrowDown'); g.wait(500); g.g.keyboard.up('ArrowDown'); h2=J("__room.my.hush"); ok(h==40 and 0<h2<40,f'the ear plugs run while you walk ({h}, then {h2:.1f})')
    # in the chart
    J("q=>{const m=__room.my;for(const k of q)m.items[k]=1;m.current_vitality=10;m.current_focus=1;m.spent=0xffff}",NEW); g.tap('#op .open-chart'); names=J("__room.C.items"); B=lambda t:g.g.locator('.chart .page button',has_text=t); bag=lambda:g.g.locator('.chart nav button',has_text='Belongings').click(); H="()=>{const c=document.querySelector('.chart canvas.inspected');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=97)h=(h*31+d[i])|0;return h}"; bad=[]
    def back():
        while not g.g.locator('.chart nav').is_visible(): B('Back').click(); g.wait(60)
    for k in NEW:
        back(); bag(); B(names[k]['name']).click(); B('Inspect').click(); g.g.wait_for_function("k=>window.Inspecting?.now===k&&Inspecting.ready",arg=k); g.wait(1200); a=J(H); g.wait(220); a==J(H) and bad.append(k+' is still'); t=g.g.locator('.chart .page').inner_text(); all(q in t for q in J("k=>__room.C.lore[k]",k)) or bad.append(k+' lore')
        g.g.wait_for_function("()=>Inspecting.e>.45",timeout=15000,polling=30); g.g.locator('.chart canvas.inspected').screenshot(path=f'.work/shots/look_{k}.png'); s=J('Inspecting.slow'); s>14 and bad.append(f'{k} slow {s:.0f}')
        if k!='collar': back(); bag(); B(names[k]['name']).click(); B('Use').click(); g.wait(1000); g.g.locator('.using').screenshot(path=f'.work/shots/use_{k}.png'); g.wait(2100)
    back(); ok(not bad,f'the nine new ones can be inspected and used {bad}'); g.g.locator('.chart nav button',has_text='Return').click(); g.wait(500)
    J("()=>{__room.my.items.ring=2;__room.my.status.push('metal')}"); f=J("Files.unpack(__room.written())"); ok(len(f['found'])==len(F) and f['items'].get('ring')==2 and 'metal' in f['status'] and f['items'].get('spent')==0xffff,'the code holds them')
    g.errors=[e for e in g.errors if 'willReadFrequently' not in e]; ok(not g.errors,f'no errors {g.errors}'); g.close(); print('ALL GOOD' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
