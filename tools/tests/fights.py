#!/usr/bin/env python3
"""Every enemy and every patient's moves on one sheet: .work/shots/fights.png. Add 'lab' for the laboratory's own, 'rust' for level 2's others. Rows: enemies. Columns: waiting, waiting later, attack, special, you hit it, it falls apart. python3 tools/tests/fights.py [names]"""
import io, sys; from PIL import Image; from game import *
ALL=['remainder','kin','piece','absolution','suitable','unanimous','discharged','examiner','boss']; LAB=['revision','appointment','balance','consent','fasting','reassurance','return']; OWN=['suit','tank','scope','glovebox','slides','three','fridge']; pick=LAB if sys.argv[1:]==['rust'] else OWN if sys.argv[1:]==['lab'] else sys.argv[1:] or ALL
with sync_playwright() as p:
    g=Game(p,0,390,390); J=g.js; g.g.set_default_timeout(20000); rows=[]
    J("()=>{const d=document.createElement('div');d.id='ring';d.style.cssText='position:fixed;inset:0;z-index:99;background:#000';document.body.append(d);window.fight=(who,id,fit)=>{window.S?.stop();const R=__room;window.S=Stage({art:R.art,calm:{matches:false},el:R.el,beat:()=>null})({who,id,boss:id==='boss',room:window.labfight?'lab':'',foe:{hp:60},full:60,my:{...R.my,fit:fit||0,current_vitality:80,maximum_vitality:100}});S.canvas.style.cssText='width:100%;height:100%;display:block';d.replaceChildren(S.canvas)}}")
    if set(pick)&set(LAB+OWN): J('async()=>{await __room.lab.load();window.labfight=true}')
    snap=lambda:Image.open(io.BytesIO(g.g.screenshot())).convert('RGB').resize((300,300))
    for i,n in enumerate(pick):
        who=['Mara','Daniel','Morgan'][i%3]; J("([w,n])=>fight(w,n,30)",[who,n]); g.wait(1500); r=[snap()]; g.wait(700); r.append(snap()); J("S.look?.(1);S.foeAct('hit')"); g.wait(690); r.append(snap()); g.wait(900); J("S.foeAct('special')"); g.wait(760); r.append(snap()); g.wait(900); J("S.mine(1,true)"); g.wait(420); r.append(snap()); J("S.foeHit(20)"); g.wait(90); r.append(snap()); g.wait(700); J("S.die()"); g.wait(620); r.append(snap()); rows.append(r)
    o=Image.new('RGB',(300*7,300*len(rows))); [o.paste(c,(300*x,300*y)) for y,r in enumerate(rows) for x,c in enumerate(r)]; o.save(SHOTS/'fights.png')
    J("fight('Mara','unanimous')"); g.wait(1000); print('frames a second',J("new Promise(k=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>2500?k(Math.round(n/2.5)):requestAnimationFrame(f)};f()})"),'errors',g.errors); g.close(); sys.exit(bool(g.errors))
