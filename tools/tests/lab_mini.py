"""Level 2's mini boss in Quarantine, the Director's assistant: her title, her fight, falling asleep, and that a code remembers it. python3 tools/tests/lab_mini.py [who]. Pictures: .work/shots/mini_*.png"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; fails=[]
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m); c or fails.append(m)
GO="()=>{const t=__room.THINGS.assistant,[a,b]=__room.lab.tile(...t.go);__room.enter(a,b)}"
with sync_playwright() as p:
    g=Game(p,who,384,686,True); g.g.set_default_timeout(90000); g.js("async()=>{await __room.dev.place2('quar')}"); g.js(GO); g.wait(900); g.shot('mini_room')
    ok(g.js("()=>{const l=__room.lab,[x,y]=l.at(...l.L.assistant);return !l.free(x,y)}"),'you can\'t walk through her')
    # her pictures, on their own
    g.js("""()=>{const d=document.createElement('div');d.id='ring';d.style.cssText='position:fixed;left:0;top:0;width:384px;height:400px;z-index:99;background:#000';document.body.append(d);const R=__room;window.foe={hp:150,held:false};window.S=Stage({art:R.art,calm:{matches:false},el:R.el,beat:()=>null})({who:['Mara','Daniel','Morgan'][R.who],id:'assistant',boss:false,foe,full:150,room:'lab',my:{...R.my,fit:30,current_vitality:80,maximum_vitality:100}});S.canvas.style.cssText='width:100%;height:100%;display:block';d.append(S.canvas)}""")
    g.wait(1600); g.shot('mini_full'); g.js("S.foeAct('hit')"); g.wait(1000); g.shot('mini_hit'); g.wait(1200); g.js("S.foeAct('special')"); g.wait(950); g.shot('mini_special'); g.wait(1600); g.js("S.die()"); g.wait(600); g.shot('mini_die'); g.wait(1500); g.shot('mini_asleep'); g.js("()=>{S.stop();document.getElementById('ring').remove()}")
    # the real thing: guard until her title is full, then win
    g.tap('#op .act'); g.wait(400); g.shot('mini_ask'); g.tap('.over.care .row button'); g.g.wait_for_selector('.over.battle'); g.js("window.titles=[]"); hurt=0
    for _ in range(700):
        t=g.js("()=>{const m=__room.my;m.current_vitality=m.maximum_vitality;m.status.length=0;const t=document.querySelector('.plaque span').textContent;if(titles.at(-1)!==t)titles.push(t);const b=document.querySelectorAll('.acts button');if(b[1]&&!b[1].disabled)b[1].click();return titles}"); g.wait(120)
        if len(t)==10: break
    g.wait(500); g.shot('mini_title'); ok(len(t)==10 and t[-1].endswith('Parking)'),f'her title grows every turn ({len(t)} of them)'); r=g.js("()=>{const a=document.querySelector('.plaque').getBoundingClientRect();return[a.right,a.bottom,document.querySelector('.scene2').getBoundingClientRect().height]}"); ok(r[0]<=384,f'and still fits across the screen {r}')
    n=g.js("__room.my.items.ampoule||0"); g.js("__fight.foe.hp=8"); g.win(); t=g.talk(); ok('badge' in t[0],f'she falls asleep ({t})'); ok(g.js("__room.my.items.ampoule")==n+1,'she leaves a stimulant'); g.wait(600); g.shot('mini_nap'); g.js(GO); g.wait(400); g.tap('#op .act'); t=g.talk(); ok('asleep' in t[0],f'she can only be fought once ({t})')
    c=g.js("__room.written()"); ok('asleep' in g.js("c=>Files.unpack(c).flags",c),f'the code remembers it ({len(c)} characters)')
    ok(g.js("()=>{const l=__room.lab,G=.25,s=l.L.assistant.map((v,i)=>Math.round((v+(i?1.6:0))/G)),seen=new Set([s+'']),q=[s];while(q.length&&seen.size<9000){const[a,b]=q.pop();for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=[a+i,b+j];if(!seen.has(k+'')&&l.free(...l.at(k[0]*G,k[1]*G))){seen.add(k+'');q.push(k)}}}return[...seen].some(k=>+k.split(',')[1]*G>-15)}"),'you can get back out past her')
    print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); print('ALL GOOD' if not fails else fails); sys.exit(bool(fails))
