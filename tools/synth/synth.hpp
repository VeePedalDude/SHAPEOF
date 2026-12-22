// The game's own synth. Every wave is worked out from a formula: no samples, no firmware, nothing borrowed.
// Plain C++ with no libraries and no memory allocation while playing, so the same file can run on a PC, in a browser or on a Daisy Seed.
#pragma once
#include <math.h>
#include <stdint.h>
#include <string.h>

namespace shape {
constexpr int VOICES = 16, UNISON = 4, SIZE = 1024, MIPS = 9;
constexpr float TAU = 6.28318530718f;

// ---- one sound. Names match the lines in sounds/*.txt ----
#define SHAPE_PARAMS(X) \
  X(wave_a,1)      /* 0 sine, 1 saw, 2 square, 3 triangle, 4 hollow, 5 vowel */ \
  X(wave_b,1)      /* blended in by morph */ \
  X(morph,0)       /* 0 = all wave_a, 1 = all wave_b */ \
  X(morph_lfo,0)   /* how far the slow LFO moves morph */ \
  X(sub,0)         /* sine one octave down */ \
  X(fm,0)          /* bend from a second sine: 0 none, 1 bell, 4 clang */ \
  X(fm_ratio,4)    /* that sine's pitch, times the note */ \
  X(fm_decay,0)    /* seconds for the bend to fade; 0 = never */ \
  X(noise,0)       /* breath */ \
  X(noise_decay,0) /* seconds; 0 = never */ \
  X(unison,1)      /* 1 to 4 copies */ \
  X(detune,8)      /* cents between the outer copies */ \
  X(spread,0)      /* stereo width of the copies, 0 to 1 */ \
  X(cutoff,8000)   /* low-pass filter, Hz at middle C */ \
  X(track,0.5)     /* how much the filter follows the note */ \
  X(res,0.1)       /* 0 to 1 */ \
  X(slope,1)       /* 1 gentle, 2 steep */ \
  X(sweep,0)       /* octaves the filter opens on each note */ \
  X(sweep_attack,0.01) X(sweep_decay,0.5) \
  X(attack,0.01) X(decay,0.5) X(sustain,1) X(release,0.3) \
  X(lfo,0.2)       /* slow LFO, Hz */ \
  X(vibrato,0)     /* cents */ \
  X(drift,2)       /* cents each copy wanders */ \
  X(velocity,0.6)  /* how much playing harder matters */ \
  X(volume,0.3)
struct Sound {
#define X(n, d) float n = d;
  SHAPE_PARAMS(X)
#undef X
};
#define X(n, d) #n,
static const char* const PARAM_NAMES[] = {SHAPE_PARAMS(X)};
#undef X
constexpr int PARAMS = sizeof(Sound)/sizeof(float);

// ---- waves: built from harmonics, one table per octave so nothing aliases ----
struct Tables {
  float t[6][MIPS][SIZE+1];
  static float harmonic(int w, int k) {
    const bool odd = k & 1;
    switch (w) {
      case 0: return k == 1;
      case 1: return 1.f/k;
      case 2: return odd ? 1.f/k : 0;
      case 3: return odd ? ((k/2) & 1 ? -1.f : 1.f)/(k*k) : 0;
      case 4: return odd ? 1.f/powf(k, .55f)*expf(-k*.09f) : .012f/k;                                       // blown pipe
      default: { auto hump = [&](float at, float wide) { const float d = (k-at)/wide; return expf(-d*d); };        // open throat
                 return (.10f + 1.f*hump(1.f, 1.2f) + .75f*hump(3.6f, 1.3f) + .5f*hump(9.f, 2.4f))/powf(k, .55f); }
    }
  }
  void init() {
    for (int w = 0; w < 6; w++) for (int m = 0; m < MIPS; m++) {
      float* p = t[w][m]; const int top = (SIZE/2) >> (m+1); memset(p, 0, sizeof(float)*(SIZE+1)); float sq = 0;
      for (int k = 1; k <= top; k++) { const float a = harmonic(w, k); if (a == 0) continue; sq += a*a*.5f; for (int i = 0; i < SIZE; i++) p[i] += a*sinf(TAU*((k*i) & (SIZE-1))/SIZE); }
      const float g = sq > 0 ? .5f/sqrtf(sq) : 0; for (int i = 0; i < SIZE; i++) p[i] *= g; p[SIZE] = p[0];
    }
  }
  float read(int w, int m, float ph) const { const float x = ph*SIZE; const int i = (int)x; const float* p = t[w][m]; return p[i]+(p[i+1]-p[i])*(x-i); }
};

struct Envelope {                       // curved attack-decay-sustain-release
  float v = 0; int s = 0;
  void on() { s = 1; } void off() { if (s) s = 3; }
  float next(float a, float d, float sus, float r) {
    if (s == 1) { v += (1.25f-v)*a; if (v >= 1) { v = 1; s = 2; } } else if (s == 2) v += (sus-v)*d; else if (s == 3) { v -= v*r; if (v < 1e-5f) { v = 0; s = 0; } }
    return v;
  }
};
struct Filter { float a = 0, b = 0; float low(float x, float g, float k) { const float h = 1/(1+g*(g+k)), v1 = h*(a+g*(x-b)), v2 = b+g*v1; a = 2*v1-a; b = 2*v2-b; return v2; } };

class Synth {
 public:
  Sound s;
  void init(float rate, const Tables* t) { sr = rate; tab = t; memset((void*)v, 0, sizeof v); clock = 0; rng = 22222; lfo = 0; for (auto& x : v) { x.amp = Envelope(); x.swp = Envelope(); } }
  void noteOn(int note, float vel) {
    int b = 0; float best = 1e9f;
    for (int i = 0; i < VOICES; i++) { const float q = !v[i].amp.s ? -1 : v[i].amp.v+(v[i].amp.s == 3 ? 0 : 2)-(clock-v[i].born)*1e-8f; if (q < best) { best = q; b = i; } }
    Voice& x = v[b]; const bool fresh = !x.amp.s; x.note = note; x.vel = 1-s.velocity+s.velocity*vel; x.born = clock; x.age = 0; x.amp.on(); x.swp.v = 0; x.swp.on(); x.nz = 1; x.bend = 1;
    if (fresh) { for (int u = 0; u < UNISON; u++) { x.ph[u] = s.unison > 1.5f ? rand01() : 0; x.w[u] = 0; } x.mod = x.subp = 0; for (auto& f : x.f) f = Filter(); }
  }
  void noteOff(int note) { for (auto& x : v) if (x.note == note && (x.amp.s == 1 || x.amp.s == 2)) { x.amp.off(); x.swp.off(); } }
  void next(float& L, float& R) {
    L = R = 0; const auto rate = [&](float t) { return 1-expf(-1/(sr*(t < .0005f ? .0005f : t))); };
    if (!(clock & 63)) { ra = rate(s.attack*.62f); rd = rate(s.decay); rr = rate(s.release); wa = rate(s.sweep_attack*.62f); wd = rate(s.sweep_decay); rn = s.noise_decay > 0 ? rate(s.noise_decay) : 0; rb = s.fm_decay > 0 ? rate(s.fm_decay) : 0; }
    lfo += s.lfo/sr; if (lfo >= 1) lfo -= 1; const float wob = sinf(TAU*lfo); const int n = s.unison < 1 ? 1 : s.unison > UNISON ? UNISON : (int)(s.unison+.5f), wa_ = (int)s.wave_a, wb_ = (int)s.wave_b;
    for (auto& x : v) if (x.amp.s) {
      const float a = x.amp.next(ra, rd, s.sustain, rr), e = x.swp.next(wa, wd, 0, rr); x.nz -= x.nz*rn; x.bend -= x.bend*rb;
      if (!(x.age++ & 15)) {                                                                                 // slow things, every 16 samples
        for (int u = 0; u < n; u++) {
          x.w[u] += (rand01()-.5f)*.02f-x.w[u]*.0004f; const float c = (n > 1 ? s.detune*((float)u/(n-1)-.5f) : 0)+s.drift*x.w[u]+s.vibrato*wob;
          x.inc[u] = 440*powf(2, (x.note-69+c*.01f)/12)/sr;
          const float p = n > 1 ? s.spread*((u & 1 ? 1 : -1)*(u < 2 ? 1.f : .85f)) : 0; x.l[u] = sqrtf(.5f*(1-p)); x.r[u] = sqrtf(.5f*(1+p));
        }
        x.mip = 0; while (x.mip < MIPS-1 && x.inc[0]*((SIZE/2) >> (x.mip+1)) > .48f) x.mip++;
        float hz = s.cutoff*powf(2, (x.note-60)/12.f*s.track+s.sweep*e); if (hz > sr*.42f) hz = sr*.42f; x.g = tanf(3.14159265f*hz/sr); x.k = 2-1.92f*s.res;
        x.mo = s.morph+s.morph_lfo*sinf(TAU*(lfo+x.note*.137f)); x.mo = x.mo < 0 ? 0 : x.mo > 1 ? 1 : x.mo;
      }
      x.mod += x.inc[0]*s.fm_ratio; x.mod -= (int)x.mod; const float bend = s.fm*x.bend*sinf(TAU*x.mod)/TAU; float l = 0, r = 0;
      for (int u = 0; u < n; u++) { x.ph[u] += x.inc[u]; if (x.ph[u] >= 1) x.ph[u] -= 1; float p = x.ph[u]+bend; p -= floorf(p); if (p >= 1) p = 0;
        const float o = tab->read(wa_, x.mip, p)*(1-x.mo)+tab->read(wb_, x.mip, p)*x.mo; l += o*x.l[u]; r += o*x.r[u]; }
      const float q = 1/sqrtf((float)n); l *= q; r *= q; x.subp += x.inc[0]*.5f; if (x.subp >= 1) x.subp -= 1;
      const float add = s.sub*.5f*sinf(TAU*x.subp)+s.noise*x.nz*(rand01()-.5f)*1.2f; l += add*.7071f; r += add*.7071f;
      l = x.f[0].low(l, x.g, x.k); r = x.f[1].low(r, x.g, x.k); if (s.slope > 1.5f) { l = x.f[2].low(l, x.g, 1.4f); r = x.f[3].low(r, x.g, 1.4f); }
      const float y = a*a*x.vel*s.volume; L += l*y; R += r*y;
    }
    clock++;
  }
 private:
  struct Voice { int note, mip; uint32_t born, age; float vel, ph[UNISON], inc[UNISON], l[UNISON], r[UNISON], w[UNISON], mod, subp, g, k, mo, nz, bend; Envelope amp, swp; Filter f[4]; };
  Voice v[VOICES]; const Tables* tab = nullptr; float sr = 48000, lfo = 0, ra = 0, rd = 0, rr = 0, wa = 0, wd = 0, rn = 0, rb = 0; uint32_t clock = 0, rng = 1;
  float rand01() { rng = rng*1664525u+1013904223u; return (rng >> 8)*(1.f/16777216.f); }
};
}
