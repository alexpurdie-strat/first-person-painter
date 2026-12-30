# Cuts the town's sounds out of real recordings (all CC0, listed in public/sounds/SOURCES.txt) and packs them small.
#   uv run --no-project --with numpy python tools/cut-sounds.py <folder of 44.1 kHz stereo wavs named by freesound id>
# Writes public/sounds/*.mp3 and src/town/takes.json (where each piece starts, how long it is).
import sys, os, json, wave, subprocess, numpy as np
SRC, OUT, RATE = sys.argv[1], 'public/sounds', 44100; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(4)
def load(i):
    w = wave.open(f'{SRC}/{i}.wav'); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).mean(1) / 32768
def band(d, lo=0, hi=0, k=2): # soft-edged, no ringing, no shift in time
    n = len(d) + RATE; F = np.fft.rfft(d, n); f = np.fft.rfftfreq(n, 1 / RATE) + 1e-6
    if lo: F *= 1 / np.sqrt(1 + (lo / f) ** (4 * k))
    if hi: F *= 1 / np.sqrt(1 + (f / hi) ** (4 * k))
    return np.fft.irfft(F, n)[:len(d)]
def tilt(d, over, by): n = len(d) + RATE; f = np.fft.rfftfreq(n, 1 / RATE); return np.fft.irfft(np.fft.rfft(d, n) * (1 + (by - 1) * f ** 2 / (f ** 2 + over ** 2)), n)[:len(d)]
def env(d, ms=5): n = int(RATE * ms / 1000); return np.sqrt((d[:len(d) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14), n
def ear(d): # as the ear weighs it (the usual A curve): deep thumps count for little
    n = len(d) + 4410; F = np.fft.rfft(d, n); f = np.fft.rfftfreq(n, 1 / RATE) ** 2 + 1e-9; return np.fft.irfft(F * 1.2589 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2)), n)[:len(d)]
def loud(d, ms=60): e, _ = env(ear(d)); k = max(1, ms // 5); return np.sqrt(np.convolve(e ** 2, np.ones(k) / k, 'same').max()) # its loudest moment
def fade(d, a=.004, b=.07): d = d.copy(); A, B = min(int(a * RATE), len(d) // 3), min(int(b * RATE), len(d) // 2); d[:A] *= np.linspace(0, 1, A); d[-B:] *= np.cos(np.linspace(0, np.pi / 2, B)) ** 2; return d
def middle(d): S = np.abs(np.fft.rfft(d)) ** 2; f = np.fft.rfftfreq(len(d), 1 / RATE); return np.exp((np.log(f[1:]) * S[1:]).sum() / S[1:].sum())
def hits(d, gap=.3, longest=.42, drop=16, lead=.008, rel=30): # where something is struck, and how long it goes on
    e, n = env(d); db = 20 * np.log10(e); top = np.percentile(db, 98); at, g = [], int(gap * RATE / n)
    for i in range(2, len(db) - 2):
        if db[i] > top - drop and db[i] - db[max(0, i - 4):i].min() > 7 and (not at or i - at[-1] >= g): at.append(i)
    out = []
    for a, i in enumerate(at):
        stop = min(at[a + 1] - 8 if a + 1 < len(at) else len(db), i + int(longest * RATE / n)); pk = db[i:min(i + 30, stop)].max() if stop > i else -99; j = i + 6
        while j < stop and db[j:j + 6].max() > pk - rel: j += 1
        s = max(0, i * n - int(lead * RATE)); c = d[s:j * n]
        if len(c) > .06 * RATE: out.append(c)
    return out
def typical(l, n): # the ones most like the rest: no stumbles, no knocks from something else
    if len(l) < 4: return l
    m = np.array([[np.log2(middle(c)), np.log2(len(c)), np.log2(loud(c))] for c in l]); d = (np.abs(m - np.median(m, 0)) / (np.median(np.abs(m - np.median(m, 0)), 0) + .05)).max(1); return [l[i] for i in sorted(np.argsort(d)[:n])]
def even(l, to=.06, by=60): return [fade(c * to / loud(c, by)) for c in l]
def parts(d, quiet=26, rest=.12, least=.15, most=3): # phrases with silence between them
    e, n = env(d); db = 20 * np.log10(e); on = db > np.percentile(db, 99.5) - quiet; r = int(rest * RATE / n); out, s, last = [], None, 0
    for i, v in enumerate(np.append(on, np.zeros(r + 1, bool))):
        if v: s = i if s is None else s; last = i
        elif s is not None and i - last >= r:
            if least < (last - s) * n / RATE < most: out.append(d[max(0, s * n - 400):(last + 6) * n])
            s = None
    return out
def swells(d, n, length): # the fullest moments, well apart
    e, h = env(d, 50); w = int(length * RATE / h); q = np.convolve(e ** 2, np.hanning(w), 'valid'); out = []
    for _ in range(n): i = int(q.argmax()); out.append(d[i * h:(i + w) * h]); q[max(0, i - w):i + w] = 0
    return out
def loop(d, length, wrap=.4): # its end runs into its beginning; a little of each is kept outside so the seam never shows
    L, W = int(length * RATE), int(wrap * RATE); x = d[:L + W].copy(); t = np.linspace(0, 1, W); x[:W] = x[:W] * np.sqrt(t) + x[L:L + W] * np.sqrt(1 - t); x = x[:L]; return np.concatenate([x[-W // 2:], x, x[:W // 2]])
def calm(d, length, step=.5): # the stretch with the fewest surprises in it
    e, n = env(d, 50); w = int(length * RATE / n); db = 20 * np.log10(e); best = min(range(0, max(1, len(db) - w), int(step * RATE / n)), key=lambda i: np.percentile(db[i:i + w], 99) - np.percentile(db[i:i + w], 20)); return d[best * n:]

S = {}
S['stone'] = even(typical(hits(band(load(792077), 70, 9000)), 10)); S['wood'] = even(typical(hits(tilt(band(load(565716), 95, 9000), 420, 2.2), rel=36), 10)) # its boards are deep; a little more of their knock, for small speakers
S['sand'] = even(typical(hits(band(load(543714), 160, 7000), .5, .5, 20), 8))
S['grass'] = even(typical(hits(band(load(461512), 120, 8000), .3, .42, 14), 6) + [band(load(i), 120, 8500) for i in (487858, 487859, 488074)])
S['puddle'] = even(typical(hits(band(load(531566), 180, 9000), .35, .5, 15), 4) + typical(hits(band(load(861369), 180, 9000), .3, .45, 15), 4))
# a brush drawn over canvas and paper, one stroke at a time; and the same strokes woven into one that never ends
st = [c for i, q, a in ((409608, 20, 0), (753286, 22, 6.2), (843711, 12, 0)) for c in parts(band(load(i), 250, 9000)[int(a * RATE):], q, .05, .14, 1.4)]; S['stroke'] = [fade(c * .1 / loud(c, 120), .02, .09) for c in typical(st, 10)]
def weave(cs, length): # overlapping grains from the steady middles
    L = int((length + 1) * RATE); o = np.zeros(L + RATE); mids = [c[int(.05 * RATE):-int(.07 * RATE)] for c in cs if len(c) > .32 * RATE]; at = 0
    while at < L: g = int(rng.uniform(.13, .19) * RATE); c = mids[rng.integers(len(mids))]; g = min(g, len(c)); s = rng.integers(0, len(c) - g + 1); q = c[s:s + g]; o[at:at + g] += q / (np.sqrt((q ** 2).mean()) + 1e-9) * np.hanning(g) * rng.uniform(.75, 1); at += int(g * .36)
    return o[int(.4 * RATE):L]
S['paper'] = [fade(c * .13 / loud(c)) for c in (band(load(431871), 150, 9000), band(load(699337), 150, 9000))] + [fade(c * .13 / loud(c)) for c in sorted(parts(band(load(511402), 150, 9000), 24, .1, .25, 1.6), key=len)[-1:]]
S['cloth'] = [fade(c * .1 / loud(c), .02, .1) for c in swells(band(load(850705), 150, 8000), 3, .75) + [band(load(494797), 120, 8000)]]
S['dip'] = [fade(c * .08 / loud(c), .004, .2) for c in hits(band(load(650298), 300, 12000), .35, .7, 18, rel=36)[:3]]
S['robin'] = [fade(c * .1 / loud(c, 200), .02, .1) for c in typical(parts(band(load(784986), 1500, 11000), 30, .25, .7, 3.2), 6)]
S['blackbird'] = [fade(c * .1 / loud(c, 200), .05, .15) for c in typical(parts(band(load(578852), 1300, 9000), 17, .35, .9, 3.4), 6)]
S['dove'] = [fade(band(load(607224), 250, 1500) * .1 / loud(band(load(607224), 250, 1500), 200), .02, .2)]
S['gull'] = [fade(c * .1 / loud(c, 200), .01, .1) for c in (band(load(263786), 500, 9000), band(load(861350), 900, 9000))]
S['sparrow'] = [fade(c * .1 / loud(c, 100), .01, .05) for c in typical(parts(band(load(404663), 2000, 11000), 20, .06, .05, .5), 8)]
B = { 'brush': loop(weave(st, 7), 7), 'brook': loop(band(load(770482), 180, 12000), 14), 'fountain': loop(band(load(676173), 200, 12000), 9), 'sea': loop(calm(band(load(727834), 90, 9000), 32), 30), 'rain': loop(calm(band(load(715698), 220, 12000), 14), 13), 'trees': loop(calm(band(load(706661), 200, 9000), 13), 12), 'crickets': loop(calm(band(load(167304), 1200, 12000), 10), 9) }
def save(name, d, rate):
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', rate, f'{OUT}/{name}.mp3'], input=(np.clip(d, -1, 1) * 32767).astype('<i2').tobytes()); assert p.returncode == 0
peak, clips, BIRDS = {}, {}, ('robin', 'blackbird', 'dove', 'gull', 'sparrow')
for name, own in (('small', [k for k in S if k not in BIRDS]), ('birds', BIRDS)):
  x, at = [], 0.
  for k in own:
    clips[k] = []
    for c in S[k]: clips[k].append([round(at + .12, 4), round(len(c) / RATE, 4)]); peak[k] = max(peak.get(k, 0), abs(c).max()); x += [np.zeros(int(.12 * RATE)), c, np.zeros(int(.12 * RATE))]; at += (len(c) + 2 * int(.12 * RATE)) / RATE
  save(name, np.concatenate(x), '80k' if name == 'small' else '56k')
for k, d in B.items(): save(k, d * .1 / np.sqrt((ear(d) ** 2).mean()), '80k')
json.dump({ 'clips': clips, 'beds': { k: round((len(d) - int(.4 * RATE) // 2 * 2) / RATE, 5) for k, d in B.items() } }, open('src/town/takes.json', 'w'), separators=(',', ':'))
for k, l in S.items(): print(f'{k:10} {len(l):2d}  ' + ' '.join(f'{len(c) / RATE:.2f}s/{middle(c):.0f}Hz' for c in l))
print('highest peaks', {k: round(float(v), 2) for k, v in peak.items()})
