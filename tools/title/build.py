#!/usr/bin/env python3
"""Pack the title screen. usage: build.py TEXTURE_DIR OUT_DIR"""
import base64, json, sys
from pathlib import Path
t, o = map(Path, sys.argv[1:])
b = lambda p: f"data:image/{ {'.png': 'png', '.webp': 'webp'}.get(p.suffix, 'jpeg')};base64," + base64.b64encode(p.read_bytes()).decode()
art = {p.stem: b(p) for p in sorted(t.iterdir())}
(o / "index.html").write_text((Path(__file__).parent / "template.html").read_text().replace("/*ART*/", json.dumps(art)))
