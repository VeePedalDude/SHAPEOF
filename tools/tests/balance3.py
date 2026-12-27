"""Level 3's two bosses on paper, beside the Lab Director: how often each patient wins. The rules are a copy of battle.js. python3 tools/tests/balance3.py"""
import random; from balance import C,T,R,me
E=C['enemies']; rnd=random.randint
def run(who,lv,k,right=.8,smart=True):
    s=me(who,lv); e=E[k]; v=s['m']; f=s['f']; hp=e['hp']; streak=carry=turns=0; hid=False; part=None; second=False; table=0; numb=1; soft=max(.4,1-s['containment']*T['containment_soften'])
    while turns<200:
        turns+=1; weak=False; brace=smart and (hid or part or (second and table==1 and False)); guard=False
        if brace: guard=True; f=min(s['maximum_focus'],f+T['guard_focus'])
        else:
            t=2 if f>=13 and R()<.35 else 1 if f>=6 and R()<.7 else 0; q=T['tiers'][t]; f-=q['focus']; ok=R()<right-.06*t; p=q['power']*(1+s['burden']*T['burden_power']); d=0
            if ok:
                p*=numb; numb=1
                if who==1: d=p+carry; carry=0
                elif who==0:
                    d=p; streak+=1
                    if streak>=T['mara_streak']: d+=T['mara_bonus']+s['burden']; streak=0
                else: d=p; weak=True
                if second: table=min(4,table+(2 if t==2 else 1))
            elif who==1: carry=min(T['daniel_carry_most'],carry+T['daniel_carry']+t*3)
            elif who==0: streak=0; v-=T['mara_pressure']+t
            hp-=d*(e.get('behind',1) if hid else 1)
        if hp<=0:
            if 'second' in e and not second: second=True; hp=e['second']['hp']; table=3; part=None; continue
            return True,v/s['m'],turns
        hit=lambda m,d=e['damage']: rnd(*d)*m*soft*(.5 if guard else 1)*(T['morgan_weaken'] if weak else 1)
        if k=='technician':
            v-=hit(e['press'] if hid else e['look']); hid=not hid
        elif k=='radiologist' and not second:
            if part: v-=hit(part['power']); f=max(0,f-part.get('focus',0)); numb=1 if guard else part.get('hand',1); part=None
            else: v-=hit(e['read']); part=random.choice(e['parts'])
        elif second:
            Q=e['second']; table-=1
            if table<=0: v-=hit(Q['bite'],Q['damage']); table=3
            else: v-=hit(Q['power'],Q['damage'])
        else: v-=hit(.85)
        if v<=0: return False,0,turns
    return False,0,turns
for k,lvs in(('assistant',(5,6)),('director',(6,7)),('technician',(7,8)),('radiologist',(8,9))):
    for lv in lvs:
        for sm in(True,False): print(f'{k:12} level {lv}','bracing    ' if sm else 'not bracing',' | '.join(f"{n} {sum(r[0] for r in q)/3000:4.0%} in {sum(r[2] for r in q)/3000:4.1f}" for n,q in((n,[run(w,lv,k,smart=sm) for _ in range(3000)]) for w,n in enumerate(('Mara','Daniel','Morgan')))))
