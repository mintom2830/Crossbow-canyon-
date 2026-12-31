#!/usr/bin/env python3
"""Cuts the game's recorded sounds out of FSD50K clips (all public domain, CC0) and packs them as MP3 in one JSON.
  python3 tools/pack_sounds.py <folder with <clip id>.wav> assets/
Each entry lists its layers: (clip, start, length, gain, speed). Speed also shifts pitch."""
import sys, json, base64, subprocess, numpy as np
SRC, OUT = sys.argv[1:3]; SR = 44100; cache = {}
def clip(k):
    if k not in cache: cache[k] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{k}.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    return cache[k]
def filt(a, lo=None, hi=None):
    F = np.fft.rfft(a, len(a) * 2); f = np.fft.rfftfreq(len(a) * 2, 1 / SR)
    if hi: F *= 1 / (1 + (f / hi) ** 4)
    if lo: F *= (f / lo) ** 4 / (1 + (f / lo) ** 4)
    return np.fft.irfft(F)[:len(a)]
def cut(k, t, d, g=1, sp=1, lo=None, hi=None, snap=True):
    a = clip(k); i = int(t * SR); w = a[i:i + int((d * sp + .06) * SR)].astype(np.float64)
    if snap: e = np.convolve(abs(w), np.ones(32) / 32, 'same'); i = max(0, int((e > e.max() * .12).argmax()) - 60); w = w[i:]
    if sp != 1: w = np.interp(np.arange(0, len(w) - 1, sp), np.arange(len(w)), w)
    if lo or hi: w = filt(w, lo, hi)
    w = w[:int(d * SR)]; w = w / max(1e-6, abs(w).max()) * g; n = min(len(w) // 3, int(.35 * d * SR)); w[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; w[:40] *= np.linspace(0, 1, min(40, len(w))); return w
def mix(layers, peak=.9, drive=0):
    P = [cut(*l[0], **l[1]) if isinstance(l[0], tuple) else cut(*l) for l in layers]; o = np.zeros(max(map(len, P)))
    for p in P: o[:len(p)] += p
    if drive: o = np.tanh(o * drive)
    return o / abs(o).max() * peak
def loop(k, t, d, x=1.5, lo=None, hi=None, peak=.8):
    a = clip(k)[int(t * SR):int((t + d + x) * SR)].astype(np.float64); a = filt(a, lo, hi) if lo or hi else a; n = int(x * SR); f = np.linspace(0, np.pi / 2, n); a[:n] = a[:n] * np.sin(f) + a[-n:] * np.cos(f); a = a[:-n]; return a / abs(a).max() * peak
S = {}
# our gun: the crack of a 9 mm, the body of a carbine, no two shots alike
for i, (a, b) in enumerate([(1, .92), (.96, .97), (1.04, .89), (.99, 1.0)]): S[f'fire{i}'] = mix([((427592, .1, .34, .75, a), dict(lo=90)), ((427598, .0, .30, .8, b), dict(hi=5200)), ((201667, .28, .16, .30, a), dict(lo=1200))], .95, 1.5)
for i, (t, sp) in enumerate([(0, 1.0), (0, .93), (0, 1.06)]): S[f'smg{i}'] = mix([((432366, .04, .5, .8, sp), dict(hi=7000)), ((427592, .1, .3, .4, sp), {})], .95, 1.3)
S['tail'] = mix([((431825, .5, .95, .8, 1), dict(hi=3800)), ((431822, .28, 1.5, .5, .95), dict(hi=2600))], .8)
S['far'] = mix([((431828, 1.42, 1.9, 1, 1), dict(hi=2600))], .85)
S['shotgun'] = mix([((164667, .05, .8, .9, .94), {}), ((266105, .5, .6, .6, .8), dict(hi=1800))], .95, 1.3)
S['launch'] = mix([((344149, .06, .5, 1, .9), {}), ((427592, .1, .22, .30, .55), dict(hi=1500)), ((94122, .1, .12, .2, .7), {})])
S['magout'] = mix([(149177, .80, .22, 1, 1), (94122, .1, .1, .4, .8)]); S['magin'] = mix([(149177, 1.03, .28, 1, .95), ((344152, .04, .2, .5, 1.4), {})]); S['bolt'] = mix([(149177, 1.33, .16, 1, 1), (94122, .1, .14, .7, 1.1)])
for i, t in enumerate([1.36, 3.23, 5.14, .17]): S[f'brass{i}'] = mix([((337233, t, .32, 1, 1), dict(lo=900))], .7)
for i, (k, t) in enumerate([(422756, .03), (422756, .50), (422762, .03), (422762, .36), (431902, 1.70), (431902, 2.77)]): S[f'step{i}'] = mix([((k, t, .16, 1, 1), dict(lo=60)), ((166509, .02, .12, .35, 1.1), dict(hi=400))], .8)
S['cloth'] = mix([((389170, .12, .4, 1, 1), dict(lo=150))], .6)
for i, (k, t) in enumerate([(346692, .47), (346695, .60), (346693, .78)]): S[f'body{i}'] = mix([(k, t, .42, 1, 1), ((389170, .12, .3, .25, .9), dict(lo=200))])
S['boom0'] = mix([(211436, .0, 4.2, 1, 1), ((337298, .0, 1.0, .5, .8), dict(hi=900))], .95, 1.4); S['boom1'] = mix([(265303, .0, 3.8, 1, .95), ((371123, .0, 1.2, .35, .9), {})], .95, 1.4)
S['collapse'] = mix([(366086, 1.15, 6.5, 1, .95), ((211436, .0, 4., .45, .7), dict(hi=700))], .95, 1.3)
for i, t in enumerate([.46, 4.57, 7.03, 9.51]): S[f'stone{i}'] = mix([(369981, t, .5, 1, 1)], .9)
for i, (k, t, d) in enumerate([(368621, 1.12, .55), (316602, 2.88, .5), (164472, .14, .35), (104003, .23, .7)]): S[f'wood{i}'] = mix([(k, t, d, 1, 1)], .85)
for i, (k, t, d) in enumerate([(189575, 0, .9), (209996, .03, 1.0), (155620, 1.0, 1.4)]): S[f'glass{i}'] = mix([(k, t, d, 1, 1)], .75)
S['hook'] = mix([((344149, .06, .3, .8, 1.5), {}), ((386205, .1, .55, .6, 1.5), dict(lo=300))]); S['hookhit'] = mix([(94122, .1, .16, .6, .6), (104003, .23, .8, .9, 1.25)])
S['splash0'] = mix([(195955, .1, .5, 1, .85)], .8); S['splash1'] = mix([(272392, .46, .7, 1, .9)], .8)
S['bell'] = mix([((57070, 1.05, 6.0, 1, .84), {})], .85); S['swift0'] = mix([((395629, 3.0, 1.9, 1, 1), dict(lo=1500, snap=False))], .6); S['swift1'] = mix([((395629, 12.0, 1.9, 1, 1), dict(lo=1500, snap=False))], .6)
S['amb'] = loop(424791, .2, 24, 3, lo=120); S['wind'] = loop(344887, 1, 14, 3, lo=60)
J = {}; tot = 0
for k, a in S.items():
    rate = '64k' if k in ('amb', 'wind') else '96k'; p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-f', 'mp3', '-'], input=np.concatenate([a, np.zeros(400)]).astype('<f4').tobytes(), capture_output=True, check=True).stdout; J[k] = [round(len(a) / SR, 3), base64.b64encode(p).decode()]; tot += len(p); print(f'{k:9}{len(a)/SR:6.2f}s rms {np.sqrt((a*a).mean()):.3f} {len(p)//1024} KB')
json.dump(J, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(J), 'sounds', tot // 1024, 'KB; clips:', *sorted(cache))
