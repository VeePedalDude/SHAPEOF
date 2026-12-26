"""Level 3's blockages, played the way a thumb plays them: tapping the branch you can see on the picture. Every tier many times, every blocked vessel from both ends, wrong turns, leaving and coming back, running out of Vitality. python3 tools/tests/wire.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
who=int(sys.argv[1]) if len(sys.argv)>1 else 0
TAP="""k=>{const b=__wire.b,q=b.at.kids[k],a=b.at,c=document.querySelector('.over.wire canvas'),r=c.getBoundingClientRect(),z=Math.min(r.width/360,r.height/440),x0=r.left+(r.width-360*z)/2,y0=r.top+(r.height-440*z)/2;return[x0+(a.px+(q.px-a.px)*.7)*z,y0+(a.py+(q.py-a.py)*.7)*z]}"""
with sync_playwright() as p:
    g=Game(p,who,384,686,True); fails=[]
    def ok(c,m): print(('ok    ' if c else 'FAIL  ')+m); c or fails.append(m)
    idle=lambda:g.g.wait_for_function("!document.querySelector('.over.wire')||!__wire.busy",timeout=15000)
    def solve(tag,buttons=False):                       # True, or what went wrong
        g.tap('.wire .dye'); idle()
        for n in range(14):
            if not g.js("!!document.querySelector('.over.wire')"): return True
            k=g.js("__wire.b.at===__wire.b.clot?-1:__wire.b.at.kids.findIndex(q=>q.true)")
            if k<0: break
            was=g.js("__room.my.current_vitality"); at=g.js("Math.round(__wire.b.at.px)")
            if buttons: g.tap(f'.wire .turns button:nth-child({3 if k else 1})')
            else: g.g.mouse.click(*g.js(TAP,k))
            g.wait(60); g.g.wait_for_function("!document.querySelector('.over.wire')||!__wire.busy||__wire.b.at===__wire.b.clot",timeout=15000)
            if g.js("__room.my.current_vitality")<was: return f'{tag}: tapped the right branch ({"right" if k else "left"}, at {at}) and it went the other way'
        try: g.g.wait_for_selector('.over.wire',state='detached',timeout=9000); return True
        except Exception: return f'{tag}: stuck open'
    heal=lambda:g.js("()=>{__room.my.current_vitality=__room.my.maximum_vitality}"); bad=[]
    for t in range(6):
        for n in range(4): 
            heal(); g.js("t=>{__room.dev.wire(t)}",t); g.g.wait_for_selector('.over.wire'); g.wait(80); r=solve(f'tier {t+1}'); 
            if r is not True: bad.append(r); g.g.wait_for_function("!document.querySelector('.over.wire')||!__wire.busy"); g.js("()=>document.querySelector('.over.wire .quit')?.click()"); g.wait(200)
    for b in bad[:6]: print('   ',b)
    ok(not bad,f'tapping the branch you see goes that way ({24-len(bad)} of 24)'); bad=[]
    g.js("__room.dev.place3('shield')"); g.wait(500)
    for v,i in g.js("__room.isles.vessels.filter(v=>v.hard!==undefined).flatMap(v=>[[v.id,0],[v.id,1]])"):
        heal(); g.js("__room.dev.vessels(false)"); name=f'vein_{v}_{i}'; isle=g.js("([v,i])=>__room.isles.vessels.find(q=>q.id===v).ends[i].isle",[v,i]); g.js("q=>__room.enter3(q)",isle); g.wait(150)
        g.js("n=>{const[x,y]=__room.THINGS[n].go;__room.me.x=x;__room.me.y=y;__room.to(n)}",name); g.wait(200)
        try:
            g.tap('.over.talk .row button'); g.g.wait_for_selector('.over.wire',timeout=5000); g.wait(80); r=solve(f'{name} on {isle}',True)
            if r is not True: bad.append(r); break
            g.g.wait_for_function("!__room.busy",timeout=9000); g.js("n=>__room.to(n)",name); g.wait(300); 
            if g.js("!!document.querySelector('.over.talk')"): g.talk()
            g.g.wait_for_function("!__room.busy",timeout=9000); there=g.js("([v,i])=>__room.isles.vessels.find(q=>q.id===v).ends[1-i].isle",[v,i]); here=g.js("__room.isles.on(__room.me.x,__room.me.y)"); here==there or bad.append(f'{name}: ended on {here}, not {there}')
        except Exception as e: bad.append(f'{name} on {isle}: {str(e)[:160]}'); g.shot('wire_stuck'); break
    for b in bad: print('   ',b)
    ok(not bad,'every blockage clears and carries you, from both ends')
    if not bad:
        g.js("__room.dev.vessels(false)"); g.js("__room.enter3('shield')"); heal(); n='vein_v14_0'; openit=lambda:(g.js("n=>{const[x,y]=__room.THINGS[n].go;__room.me.x=x;__room.me.y=y;__room.to(n)}",n),g.wait(200),g.tap('.over.talk .row button'),g.g.wait_for_selector('.over.wire'),g.wait(100))
        openit(); g.tap('.wire .dye'); idle(); k=g.js("__wire.b.at.kids.findIndex(q=>q.true)"); g.tap(f'.wire .turns button:nth-child({3 if k else 1})'); g.wait(60); idle(); y=g.js("__wire.b.at.y"); g.tap('.wire .quit'); g.g.wait_for_function("!__room.busy"); openit(); ok(g.js("__wire.b.at.y")==y,'leaving halfway and coming back keeps the wire where it was')
        k=g.js("__wire.b.at.kids.findIndex(q=>!q.true)"); g.tap(f'.wire .turns button:nth-child({3 if k else 1})'); g.wait(60); idle(); ok(g.js("__wire.b.at.y")==y,'a wrong turn brings the wire back to the same fork')
        g.js("__room.my.current_vitality=5"); g.tap(f'.wire .turns button:nth-child({3 if k else 1})'); g.wait(2500); t=g.talk() if g.js("!!document.querySelector('.over.talk')") else []; g.g.wait_for_function("!__room.busy",timeout=9000); ok(g.js("__room.where()")=='Procedure Room 1' and g.js("__room.my.current_vitality>1"),'running out on a wrong turn wakes you on the table')
    ok(not g.errors,f'no errors {g.errors}'); g.close(); print('ALL GOOD' if not fails else f'{len(fails)} FAILED'); sys.exit(bool(fails))
