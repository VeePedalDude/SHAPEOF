"""Every item, the pill cup and the elevator key can be inspected, and Back goes where it should. python3 tools/tests/inspect_items.py [who]"""
import sys; from playwright.sync_api import sync_playwright; from game import Game
fails=[]
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0,384,686,True); g.js("()=>{const r=__room,m=r.my;r.dev.items();m.pills=1;m.lift=3}"); g.tap('#op .open-chart'); names=g.js("(()=>{const C=__room.C;return[...Object.keys(C.items).map(k=>[k,C.items[k].name]),['pill','Unlabeled Pill Cup'],['lift','Elevator key']]})()"); B=lambda t:g.g.locator('.chart .page button',has_text=t)
    for k,n in names:
        g.g.locator('.chart nav button',has_text='Belongings').click(); B(n).first.click(); B('Inspect').click(); t=g.g.locator('.chart .page').inner_text(); lore=g.js("k=>__room.C.lore[k]",k); im=g.js("()=>{const i=document.querySelector('.chart .inspected');return i?i.decode().then(()=>i.naturalWidth):-1}")
        if not all(q in t for q in lore) or im==0: fails.append(k)
        if k in('ampoule','clip','slipper'): g.shot('inspect_'+k)
        B('Back').click(); fails+=[k+' nav gone'] if not g.g.locator('.chart nav').is_visible() else []
        if not B('Inspect').count(): fails.append(k+' back')
    print(len(names),'things;',g.js("Object.keys(__room.C.lore).length-1"),'pieces of lore; errors',g.errors,'fails',fails); g.close(); sys.exit(bool(fails or g.errors))
