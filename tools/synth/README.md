# The game's synth

Ours from the ground up: every wave is worked out from a formula. No samples, no firmware, nothing to license.

- `synth.hpp`: the synth. 16 notes at once. Plain C++, no libraries, no memory allocation while playing. The settings and what they do are listed at the top.
- `sounds/*.txt`: one file per sound, one setting per line. Change a number, make the song again.
- `host.cpp`, `shape.py`: let Python play it on a computer. It compiles itself the first time.

The seven sounds were tuned by measurement toward the SHRUB sounds KC approved on 2026-12-22 (loudness over time and tone), using our own waves.
Meant to be able to run on a Daisy Seed or in the browser later. Neither has been tried.
