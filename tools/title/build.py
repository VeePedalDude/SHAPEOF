#!/usr/bin/env python3
"""Pack the title screen. usage: build.py TEXTURE_DIR OUT_DIR"""
import base64, hashlib, json, sys
from pathlib import Path
t, o = map(Path, sys.argv[1:])
b = lambda p: f"data:image/{ {'.png': 'png', '.webp': 'webp'}.get(p.suffix, 'jpeg')};base64," + base64.b64encode(p.read_bytes()).decode()
stamp = hashlib.sha256(b''.join(p.read_bytes() for p in [*sorted(q for q in (o / 'opening').rglob('*') if q.is_file()), o / 'title.mp3'])).hexdigest()[:10]   # new name for every build, so phones never mix old and new files
art = {p.stem: b(p) for p in sorted(t.iterdir())}
(o / "index.html").write_text((Path(__file__).parent / "template.html").read_text().replace("/*ART*/", json.dumps(art)).replace("/*STAMP*/", stamp))
