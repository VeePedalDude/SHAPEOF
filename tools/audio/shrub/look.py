import sys; from rec import rec; from PIL import Image; from concurrent.futures import ThreadPoolExecutor as T
def shot(seqs,cols=4,out='/tmp/v/panel.png',base=5200,step=130):
    def one(a):
        i,s=a; k=[]; t=base
        for c in s.split():
            if c[0]=='e': k.append(f'{t}:{c}')
            elif c[0]=='m': k.append(f'{t}:{c}')
            else: k+= [f'{t}:{c}',f'{t+50}:{c}^']
            t+=step
        rec(k,t+250,f'/tmp/l{i}.raw',f'/tmp/v/l{i}.ppm'); return Image.open(f'/tmp/v/l{i}.ppm').crop((370,40,850,520)).resize((360,360))
    with T(2) as p: P=list(p.map(one,enumerate(seqs)))
    r=-(-len(P)//cols); o=Image.new('RGB',(364*cols,364*r)); [o.paste(q,(i%cols*364,i//cols*364)) for i,q in enumerate(P)]; o.save(out)
