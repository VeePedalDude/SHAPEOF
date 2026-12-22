// Desktop wrapper: Python hands over a sound and a list of notes, and gets audio back. Runs at twice the rate inside, then filters down.
#include "synth.hpp"
#include <vector>
using namespace shape;
struct Event { float time; int32_t note; float vel; };       // vel 0 = let go
static Tables T; static bool ready = false;
extern "C" {
int param_count() { return PARAMS; }
const char* param_name(int i) { return PARAM_NAMES[i]; }
float param_default(int i) { Sound s; return ((float*)&s)[i]; }
void render(const float* p, const Event* e, int n, float* out, int frames, float sr) {
  static float h[63]; if (!ready) { T.init(); float sum = 0; for (int i = 0; i < 63; i++) { const float x = i-31, w = .42f+.5f*cosf(TAU*x/64)+.08f*cosf(2*TAU*x/64); h[i] = w*(x == 0 ? 1 : sinf(3.14159265f*.46f*2*x*.5f)/(3.14159265f*.46f*x)); sum += h[i]; } for (auto& q : h) q /= sum; ready = true; }
  static thread_local Synth s; s.init(sr*2, &T); memcpy((void*)&s.s, p, sizeof(Sound)); std::vector<float> b((frames*2+64)*2); int k = 0;
  for (int i = 0; i < frames*2+64; i++) { while (k < n && e[k].time*sr*2 <= i) { if (e[k].vel > 0) s.noteOn(e[k].note, e[k].vel); else s.noteOff(e[k].note); k++; } s.next(b[i*2], b[i*2+1]); }
  for (int i = 0; i < frames; i++) for (int c = 0; c < 2; c++) { float y = 0; for (int j = 0; j < 63; j++) y += h[j]*b[(i*2+j)*2+c]; out[i*2+c] = y; }
}
}
