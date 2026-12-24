"""Level 2's ordinary enemies in the real game: each one's trick, that walking finds them, and where they never come. python3 tools/tests/lab_foes.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0; fails=[]          # add 'rust' for the seven from Ward Encounters II
def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m); c or fails.append(m)
WANT={'revision':'without your progress','appointment':'winding the clock','balance':'it keeps','consent':'signed for it','fasting':'onto a tray','reassurance':'the other one','return':'back around'}
OWN={'suit':'gets out','tank':'glass takes','scope':'into focus','glovebox':'holding your hands','slides':'one slide','three':'marked it wrong','fridge':'eyes are open'}; NAMES={}
if 'rust' not in sys.argv: WANT=OWN
with sync_playwright() as p:
    g=Game(p,who,384,686,True); g.js("async()=>{await __room.dev.place2('south')}"); g.wait(400); g.js("()=>{window.said=[];new MutationObserver(()=>{const t=document.querySelector('.over.battle .ask')?.innerText;if(t&&t!==said.at(-1))said.push(t)}).observe(document.body,{subtree:true,childList:true,characterData:true});__room.C.tuning.status_chance=.5}")
    for k,line in WANT.items():
        g.js("k=>{said.length=0;const m=__room.my;m.money=50;m.status.splice(0);m.current_vitality=m.maximum_vitality;m.current_focus=m.maximum_focus;m.burden=k==='slides'?40:5;window.fog=0;__room.dev.fight(k)}",k); g.g.wait_for_selector('.over.battle',timeout=30000); g.wait(1200)
        for _ in range(900):                                                    # guard until the trick has been seen, except where it takes a win; then win
            if not g.g.locator('.over.battle').count(): break
            g.js("""k=>{const m=__room.my;m.current_vitality=m.maximum_vitality-20;const o=document.querySelector('.over.battle');if(!o)return;const seen=said.some(t=>t.includes(k));if(o.querySelector('.fogged'))window.fog=1;const foe=__fight.foe;if(seen&&foe.hp>3&&!foe.t){foe.hp=3;foe.t=1}
              const v=[...o.querySelectorAll('.answers button:not(:disabled)')];if(v.length){v.find(b=>(b.dataset.i===o.dataset.right)!==(!seen&&(__fight.name==='The Peer Review'||__room.who===1&&__fight.name==='The Revision'))).click()          /* Daniel only has something to lose after a wrong answer */;return}const t=o.querySelector('.tiers button:not(:disabled)');if(t){t.click();return}const a=[...o.querySelectorAll('.acts button:not(:disabled)')];a[0]?.click()}""",line); g.wait(120)
            if g.js("([l,k])=>k!=='return'&&__fight.foe.hp<25&&!said.some(t=>t.includes(l))&&(__fight.foe.hp=50,true)",[line,k]): pass
        said=g.js("said"); ok(any(line in t for t in said),f'{k}: {[t for t in said if line in t][:1]}'); k=='suit' and ok(g.js('fog')==1,'its fog covers the answers'); g.wait(300)
    # walking finds them, from the right pool, and never where it should be quiet
    r=g.js("""async()=>{const R=__room,T=R.C.tuning,seen={};T.walk_chance=1;const wait=ms=>new Promise(r=>setTimeout(r,ms));R.dev.quiet=false;R.my.maximum_vitality=R.my.current_vitality=500;const keys=k=>['ArrowRight','ArrowDown'].forEach(a=>document.querySelector('#op .room canvas').dispatchEvent(new KeyboardEvent(k,{key:a,bubbles:true})));
      for(let n=0;n<9;n++){T.walk_before=60;T.walk_step=20;R.enter(-6,34.5);await wait(300);keys('keydown');for(let i=0;i<120&&!document.querySelector('.over.battle');i++)await wait(100);keys('keyup');await wait(900);const f=window.__fight?.name;if(document.querySelector('.over.battle')){seen[f]=(seen[f]||0)+1;__fight.end();await wait(500)}}
      R.enter(6,5);await wait(200);const L=R.lab;R.enter(8,15.2);keys('keydown');await wait(5000);keys('keyup');return{seen,quiet:!document.querySelector('.over.battle')}}""")
    new=sum(v for k,v in r['seen'].items() if k in('One Size','The Specimen','The Close Study','Both Hands','The Cross Section','The Peer Review','Best Before','The Revision','The Appointment','The Balance','The Consent','The Fasting','The Reassurance','The Return')); ok(sum(r['seen'].values())>=7 and new>=4,f"walking the halls finds them {r['seen']}"); ok(r['quiet'],'nobody comes at Reception')
    print('errors',g.errors); ok(not g.errors,'no errors'); g.close(); print('ALL GOOD' if not fails else fails); sys.exit(bool(fails))
