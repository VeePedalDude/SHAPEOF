#!/usr/bin/env python3
"""Packs this folder, KC's pedals and the runner into one file that needs no downloads.   pack.py OUTPUT.skill"""
import json, shutil, sys, tempfile, zipfile; from pathlib import Path; import music
H=Path(__file__).resolve().parent; out=Path(sys.argv[1]).resolve(); T=Path(tempfile.mkdtemp())/'music-rig'; no=shutil.ignore_patterns('.git','.github','build','__pycache__','docs','terrarium','examples','resources','effects','VeesCreations','tests','skills','bundled')
shutil.copytree(H,T,ignore=no); fx,rig=music.fetch('completedfx'),music.fetch('rig'); music.daisyrig('setup')
for p in fx.rglob('*.ino'): d=T/'bundled/completedfx'/p.parent.relative_to(fx); d.mkdir(parents=True); [shutil.copy(q,d) for q in (p,p.parent/'README.md') if q.exists()]
shutil.copy(fx/'LICENSE',T/'bundled/completedfx'); shutil.copytree(rig,T/'bundled/rig',ignore=no)
lib=T/'bundled/rig/third_party/DaisyDuino'; (T/'bundled/rig/DaisyDuino.json').write_text(json.dumps({str(p.relative_to(lib)):p.read_text() for p in sorted(lib.rglob('*')) if p.is_file()},indent=0)); shutil.rmtree(T/'bundled/rig/third_party')
(T/'bundled/VERSIONS.txt').write_text(''.join(f'{n}: {u} at {v}\n' for n,(u,v) in music.REPOS.items())+'DaisyDuino: https://github.com/electro-smith/DaisyDuino at the version named in rig/rig/build.py (MIT)\n')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z: [z.write(f,f.relative_to(T.parent)) for f in sorted(T.rglob('*')) if f.is_file()]
print(out,f'{out.stat().st_size/1e6:.1f} MB')
