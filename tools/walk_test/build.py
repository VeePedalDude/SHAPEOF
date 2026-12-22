#!/usr/bin/env python3
"""PLACEHOLDER walk test: packs the room and sprites into one HTML page.
usage: build.py ROOM.png CHARACTER_DIR OUT.html"""
import base64, io, json, sys
from pathlib import Path
from PIL import Image
room, chars, out = map(Path, sys.argv[1:])
b64 = lambda b: "data:image/png;base64," + base64.b64encode(b).decode()
im = Image.open(room).convert("RGB").resize((512, 453), Image.BOX).quantize(96, dither=0)
f = io.BytesIO(); im.save(f, "PNG")
art = {"room": b64(f.getvalue())}
for n in ("mara", "daniel", "morgan"):
    art[n] = b64((chars / n / f"{n}_sheet.png").read_bytes())
out.write_text((Path(__file__).parent / "template.html").read_text().replace("/*ART*/", json.dumps(art)))
