"""Plays every ordinary fight thousands of times on paper, to compare the levels. Uses battle/combat.json and text.json; the rules are a copy of battle.js, so change both. python3 tools/tests/balance.py"""
import json, random
C=json.load(open('game/title/opening/battle/combat.json')); S=json.load(open('game/title/opening/text.json'))['stats']; T=C['tuning']; R=random.random
def me(who,lv):
    s=dict(S[who]); up=lv-1; s['v']=s['m']=s['maximum_vitality']+up*T['level_vitality']; s['f']=s['maximum_focus']+up*T['level_focus']
    for k in('containment','burden','doubt'): s[k]=s[k]+up*(2 if k==['containment','burden','doubt'][who] else 1)
    return s
def fight(who,lv,E,right,start=.7):
    s=me(who,lv); v=s['m']*start; f=s['f']; hp=E['hp']; streak=carry=turns=0; again=False; weak=False; tr=E.get('trait')
    glass=0
    while True:
        t=2 if f>=13 and R()<.35 else 1 if f>=6 and R()<.7 else 0; q=T['tiers'][t]; f-=q['focus']; ok=R()<right-(.05*min(turns,5)*(tr=='clock'))-.04*(tr=='fog')-.06*t; p=q['power']*(1+s['burden']*T['burden_power']); turns+=1
        was=hp
        if ok:
            if who==1: hp-=p+carry; carry=0
            elif who==0:
                hp-=p; streak+=1
                if streak>=T['mara_streak']: hp-=T['mara_bonus']+s['burden']; streak=0
            else: hp-=p; weak=True
        elif who==1: carry=min(T['daniel_carry_most'],carry+T['daniel_carry']+t*3)
        elif who==0: streak=0; v-=T['mara_pressure']+t
        if tr=='glass' and hp<was and glass<3: glass+=1; hp=was-max(3,(was-hp)*.5)
        if tr=='slices': hp=max(hp,was-T['slice']*(2 if who==0 and streak==0 and ok else 1))
        if tr=='marks' and not ok: v-=7
        if hp<=0:
            if tr=='again' and not again: again=True; hp=E['hp']*.4
            else: return True,(s['m']*start-v)/s['m'],turns
        if v<=0: return False,start,turns
        for _ in range(2 if tr=='twice' else 1):
            sp=R()<T['status_chance']; n=random.randint(*E['damage'])*(.55 if sp else 1)*max(.4,1-s['containment']*T['containment_soften'])*(T['morgan_weaken'] if weak else 1)*(1+.14*(turns-1) if tr=='study' else 1+.05*(turns-1) if tr=='duties' else 1)*(2.1*(.5 if R()<.6 else 1) if tr=='eyes' and turns%3==0 else 1); weak=False; v-=max(1,round(n))
            if tr=='even': hp=min(E['hp'],hp+round(n/2))
            if tr=='hollow': f=max(0,f-5)
            if tr=='revise' and sp: streak=carry=0
        if v<=0: return False,start,turns
if __name__=='__main__':
    N=4000
    for name,lv,pick in(('level 1, patient level 2',2,lambda e:e.get('weight') and not e.get('floor')),('level 2, patient level 5',5,lambda e:e.get('floor')==2),('level 2, patient level 6',6,lambda e:e.get('floor')==2),('the Charge Nurse, level 4',4,lambda e:e['name']=='The Charge Nurse'),("the Director's assistant, level 6",6,lambda e:e['name']=="The Director's Assistant"),('the Lab Director, level 7',7,lambda e:e['name']=='The Lab Director')):
        print(name); boss='The ' in name or 'the ' in name
        for k,e in C['enemies'].items():
            if not isinstance(e,dict) or not pick(e): continue
            row=[]
            for who in range(3): q=[fight(who,lv,e,.8,1. if boss else .7) for _ in range(N)]; row.append(f"{['Mara','Daniel','Morgan'][who]} wins {sum(a for a,_,_ in q)/N:4.0%} costs {sum(b for _,b,_ in q)/N:4.0%} in {sum(c for _,_,c in q)/N:4.1f}")
            print(f"  {e['name']:18}",' | '.join(row))
