#!/usr/bin/env python3
"""KC's sounds in the game: they load, each one plays where it should, loops have no seam, and what comes out of the speakers is neither silent nor clipped (records the real output to .work/shots/level3_sounds.wav). python3 tools/tests/sounds.py"""
import sys, base64, numpy as np; from scipy.io import wavfile; from game import *
bad=[]
def check(what,ok,got=''): print('  ','ok  ' if ok else 'FAIL',what,got); ok or bad.append(what)
TAP="""(()=>{const o=AudioNode.prototype.connect;window.__rec=[];AudioNode.prototype.connect=function(to,...a){if(to instanceof AudioDestinationNode&&!this.__tap){const c=this.context;if(!c.__sp){c.__sp=c.createScriptProcessor(4096,1,1);c.__sp.onaudioprocess=e=>{if(window.__on)__rec.push(new Float32Array(e.inputBuffer.getChannelData(0)))};window.__sr=c.sampleRate;c.__sp.__tap=true;o.call(c.__sp,c.destination)}o.call(this,c.__sp)}return o.call(this,to,...a)}})()"""
with sync_playwright() as p:
    import game,inspect; src=inspect.getsource(Game).replace("g.goto(","g.add_init_script(TAP); g.goto(",1); ns={**vars(game),'TAP':TAP}; exec(src,ns); g=ns['Game'](p,0,384,686,True); J=g.js; q=g.g
    q.get_by_text('Sound off').first.click(); g.wait(500); J("()=>{__room.dev.quiet=true;__room.my.maximum_vitality=__room.my.current_vitality=500;const o=__room.own.play;window.__p=[];__room.own.play=(k,...a)=>{const r=o(k,...a);__p.push([k,r]);return r}}")
    def rec(ms): J("()=>{__rec.length=0;__on=true}"); g.wait(ms); return np.array(J("()=>{__on=false;const n=__rec.reduce((a,b)=>a+b.length,0),o=[];for(const b of __rec)for(let i=0;i<b.length;i+=2)o.push(+b[i].toFixed(5));return o}"),np.float32)
    db=lambda a:round(float(20*np.log10(np.sqrt((a**2).mean())+1e-9)),1); took=[]
    J("()=>{__room.dev.place('h5')}"); g.wait(5000); took.append(('level 1 hall',rec(4000)))
    J("()=>{__room.dev.place3('proc')}"); q.wait_for_function('__room.floor===3',timeout=60000); q.wait_for_function('__room.own.ready',timeout=30000); g.wait(2500); check('the set loads on level 3',True); a=rec(5000); took.append(('level 3, standing',a))
    go=J('__room.own.going'); check('the void plays, and the vessel near you',go.get('RADIOLOGY_VOID_LOOP',0)>.4 and go.get('RADIOLOGY_VESSEL_FLOW_LOOP',0)>.02,go)
    seams=J("""()=>Object.fromEntries(Object.entries(__room.own.sets.level3.loops).map(([k,q])=>{const d=q.bits.getChannelData(0),r=q.bits.sampleRate,i=Math.round(q.a*r),j=Math.round((q.a+q.len)*r);let e=0,n=0;for(let t=-2000;t<2000;t++){e+=(d[i+t]-d[j+t])**2;n+=d[i+t]**2}return [k,Math.sqrt(e/n)]}))"""); check('loops meet themselves (difference at the join, 0 = the same)',all(v<.35 for v in seams.values()),{k:round(v,3) for k,v in seams.items()})
    J("()=>{const r=__room,p=r.isles.isles.find(q=>q.id==='mri').props[0];r.dev.place3('mri')}"); g.wait(2500); go=J('__room.own.going'); check('the MRI is heard in its room',go.get('RADIOLOGY_MRI_IDLE_LOOP',0)>.1,go); took.append(('level 3, MRI room',rec(4000)))
    J("()=>{__room.dev.place3('proc')}"); g.wait(1500); J("__p.length=0"); e=J("()=>{const r=__room,v=r.isles.vessels.find(v=>v.open&&v.ends.some(e=>e.isle==='proc')),e=v.ends.find(e=>e.isle==='proc');r.me.x=e.go[0];r.me.y=e.go[1];return e.go}"); g.wait(500); J("()=>{__on=true;__rec.length=0;document.querySelector('#op .act').click()}")
    for _ in range(14):
        g.wait(500)
        if q.locator('.over.talk>button').count(): q.locator('.over.talk>button').first.click()
        if J("__p.some(k=>k[0]==='RADIOLOGY_VESSEL_EXIT')"): break
    g.wait(900); took.append(('a ride',np.array(J("()=>{__on=false;const o=[];for(const b of __rec)for(let i=0;i<b.length;i+=2)o.push(+b[i].toFixed(5));return o}"),np.float32))); ran=[k for k,r in J('__p') if r]; check('in, along and out','RADIOLOGY_VESSEL_ENTER' in ran and 'RADIOLOGY_VESSEL_EXIT' in ran,ran)
    J("__p.length=0"); q.keyboard.down('ArrowUp'); g.wait(2500); q.keyboard.up('ArrowUp'); n=J("__p.filter(k=>k[0]==='RADIOLOGY_STONETILE_STEP').length"); check('steps on broken tile',n>=2,n)
    J("()=>{__p.length=0;__room.dev.wire(0)}"); q.wait_for_selector('.over.wire'); g.wait(400); J("()=>{__on=true;__rec.length=0;__wire.inject()}"); q.wait_for_function('!__wire.busy',timeout=20000); right=J("()=>__wire.b.at.kids.findIndex(k=>k.true)"); J("i=>{__wire.steer(i)}",1-right); g.wait(300); q.wait_for_function('!__wire.busy',timeout=20000); J("i=>{__wire.steer(i)}",right); g.wait(1200)
    took.append(('the wire',np.array(J("()=>{__on=false;const o=[];for(const b of __rec)for(let i=0;i<b.length;i+=2)o.push(+b[i].toFixed(5));return o}"),np.float32))); ran=[k for k,r in J('__p') if r]; check('dye, wire, wrong turn',{'RADIOLOGY_CONTRAST_INJECT','RADIOLOGY_GUIDEWIRE_ADVANCE','RADIOLOGY_GUIDEWIRE_WRONGTURN'}<=set(ran),ran); J("()=>{[...document.querySelectorAll('.over.wire button')].at(-1).click()}"); g.wait(600)
    rate=int(J('__sr')/2)
    for n,a in took: print('    ',n,'loudness',db(a),'peak',round(float(np.abs(a).max()),2)); check(n+': heard, not clipped',db(a)>-60 and np.abs(a).max()<1)
    wavfile.write(str(ROOT/'.work/shots/level3_sounds.wav'),rate,(np.clip(np.concatenate([a for _,a in took]),-1,1)*32767).astype(np.int16))
    q.get_by_text('Sound on').first.click(); g.wait(700); check('sound off: silent',J('Object.keys(__room.own.going).length')==0); check('no errors',not [e for e in g.errors if 'ScriptProcessor' not in e],g.errors); g.close()
print('FAILED: '+', '.join(bad) if bad else 'all good'); sys.exit(bool(bad))
