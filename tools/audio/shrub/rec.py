import subprocess,os,numpy as np
def rec(keys,ms,out,panel=None,flash=None):
    open(out+'.txt','w').write(','.join(keys)); e=dict(os.environ,FM1_BENCH_KEYS='@'+out+'.txt',FM1_BENCH_WAV=out)
    if panel: e['FM1_BENCH_PANEL']=panel
    a=['/home/claude/fm1/fm1-emu/target/release/fm1-live','--fwsc','/home/claude/fm1/SHRUB.fwsc','--bench',str(ms)]+(['--flash',flash] if flash else [])
    r=subprocess.run(a,env=e,capture_output=True,text=True,cwd='/home/claude/fm1/fm1-emu'); x=np.fromfile(out,'<i2').reshape(-1,2).astype(float); return x,r.stdout+r.stderr
