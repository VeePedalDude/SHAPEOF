#!/usr/bin/env python3
"""Make the intro loop with no gap. The piece is 144s (192 heartbeats) plus a ringing tail:
the tail is laid over the start, and a second of overlap is kept at both ends so the
player can jump inside identical sound. usage: loop_audio.py IN.wav OUT.mp3"""
import subprocess, sys, wave
import numpy as np
LOOP, PAD = 144.0, 1.0
w = wave.open(sys.argv[1]); r, c = w.getframerate(), w.getnchannels()
a = np.frombuffer(w.readframes(-1), np.int16).reshape(-1, c).astype(np.float64)
n, p = int(LOOP*r), int(PAD*r)
x = a[:n].copy(); tail = a[n:]; x[:len(tail)] += tail
peak = np.abs(x).max(); x *= min(1, 32000/peak)
y = np.vstack([x[-p:], x, x[:p]]).astype(np.int16)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(r), "-ac", str(c), "-i", "-", "-b:a", "96k", sys.argv[2]], input=y.tobytes(), check=True)
print("rate", r, "channels", c, "peak before trim", round(peak))
