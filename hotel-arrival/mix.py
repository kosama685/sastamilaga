"""Score, foley and mix for "Fifty at Once" → out/mix.wav (48 kHz stereo).
Arrival in G Hijaz (marimba pulse, frame drum, shaker, crowd murmur) → hush → the lanes light (vibraphone) →
G major pizzicato walk as the lines form and flow → a plucked nylon-string 'oud' tag and the lift doors closing."""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add, limit, noise, lp, bp, hp, t_, step, thump, whoosh, click

HERE = os.path.dirname(os.path.abspath(__file__))
EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; EVS = EV['ev']; N = int((DUR + .5) * SR); B = .6
of = lambda ty: [e for e in EVS if e['type'] == ty]
first = lambda ty: of(ty)[0]['t']

mus = []
def n(t, inst, p, d, v, pan=0.0): mus.append((t, inst, p, d, v, pan))
# arrival: airy root, a marimba pulse in G Hijaz that thickens as more guests pour in
n(0.0, 'cellos', 'G2', 4.9, .38, -.1); n(0.0, 'vibraphone_bowed', 'D5', 4.8, .3, .2)
HJ = ['G4', 'Ab4', 'B4', 'C5', 'D5', 'Eb5', 'D5', 'B4']
for k in range(14):
    t = .6 + k * .3
    if t >= 4.8: break
    n(t, 'marimba', HJ[k % 8], .4, .45 + .02 * k, .3 if k % 2 else -.3)
    if k % 2 == 0: n(t, 'frame_drum', 'large', None, .35 + .02 * k, 0)
    n(t + .15, 'shaker', 'down', None, .18, .4)
# tension before the hush
n(4.0, 'cellos', 'Ab2', .85, .45, .1); n(4.2, 'marimba', 'Ab4', .3, .55, .2); n(4.5, 'marimba', 'G4', .3, .55, -.2)
# after the hush: the tap, then a note per lane lighting
n(K_tap := first('tap'), 'vibraphone', 'G5', 1.6, .7, 0)
for e, p in zip(of('light'), ['B4', 'D5', 'G5']): n(e['t'], 'vibraphone', p, 1.4, .6, -.4 + e['i'] * .4); n(e['t'], 'glockenspiel', p.replace('4', '6').replace('5', '6'), .5, .2, .2)
# the lines form: G major pizzicato walk and vibraphone chords on the bar
for i, p in enumerate(['G2', 'B2', 'D3', 'G3', 'E3', 'G3', 'B3', 'E3', 'C3', 'E3', 'G3', 'C4', 'D3', 'F#3', 'A3', 'D4']): n(5.4 + i * .3, 'cellos_pizz', p, .5, .6 if i % 2 == 0 else .48, -.1)
for t, ch in [(5.4, ['G4', 'B4', 'D5']), (6.6, ['E4', 'G4', 'B4']), (7.8, ['C4', 'E4', 'G4'])]:
    for p in ch: n(t, 'vibraphone', p, 1.2, .38, .1)
n(5.4, 'cellos', 'G2', 2.8, .4, 0)
# close-up: scan, sign, key
n(first('scan'), 'glockenspiel', 'D7', .4, .3, .2)
for i, p in enumerate(['G4', 'B4', 'D5', 'G5', 'B5']): n(first('sign') + i * .15, 'vibraphone', p, .7, .4 + i * .05, -.2 + i * .1)
n(first('card'), 'marimba', 'G5', .5, .55, .3); n(first('card'), 'vibraphone', 'D5', 1.0, .45, 0)
# the flow: one note per guest served, the walk continues
SERVE = ['G4', 'A4', 'B4', 'D5', 'E5', 'D5', 'B4', 'G5']
for e in of('serve'): n(e['t'], 'vibraphone', SERVE[e['r'] % 8], .9, .5, -.3 + (e['r'] % 3) * .3)
for i, p in enumerate(['G2', 'D3', 'B2', 'D3', 'C3', 'G3', 'E3', 'G3', 'D3', 'A3', 'F#3', 'A3']): n(10.4 + i * .3, 'cellos_pizz', p, .5, .52, -.1)
# resolution
n(12.6, 'cellos', 'G2', 2.8, .45, -.1); n(12.6, 'cellos', 'D3', 2.8, .35, .1)
for p, v in [('G4', .55), ('B4', .5), ('D5', .5), ('G5', .42)]: n(12.6, 'vibraphone', p, 2.4, v, 0)
n(12.6, 'marimba', 'G2', 1.8, .5, 0)
music = S.render(mus, dur=N / SR)
tag = np.zeros((N, 2), np.float32)
add(tag, PL.pluck('nylon_guitar', 'D4', 1.0, .72), 13.4, .8, .15)
add(tag, PL.pluck('nylon_guitar', 'A3', 1.0, .7, bend=[(0, 0), (.08, 0), (.2, 2)]), 13.7, .8, .15)
add(tag, PL.pluck('nylon_guitar', 'G3', 1.6, .72), 14.0, .75, -.1)
add(tag, PL.pluck('nylon_guitar', 'D3', 1.4, .5), 14.0, .5, .2)
music = S.room(music + tag, size=.45, mix=.22)

# ---------------- foley ----------------
fx = np.zeros((N, 2), np.float32); _r = np.random.default_rng(5)
def beep(f=1320, d=.12): tt = t_(d); return (np.sin(2 * np.pi * f * tt) * np.minimum(1, (d - tt) / .02) * np.minimum(1, tt / .005) * .18).astype(np.float32)
def hum(d=.45): tt = t_(d); return ((np.sin(2 * np.pi * 220 * tt) * .5 + hp(noise(d), 3000) * .2) * np.sin(np.pi * tt / d) * .12).astype(np.float32)
def scratch(d=.75):
    x = bp(noise(d), 3000, 7000) * (np.abs(np.sin(2 * np.pi * 9 * t_(d))) ** 2) * np.sin(np.pi * t_(d) / d) ** .5; return (x * .12).astype(np.float32)
def ding():
    out = np.zeros(int(1.6 * SR), np.float32)
    for f, at in [(987.8, 0), (784.0, .22)]:
        tt = t_(1.3); x = sum(a * np.sin(2 * np.pi * f * m * tt) * np.exp(-tt / k) for a, m, k in [(1, 1, .6), (.3, 2, .35), (.12, 3.01, .2)]) * .2
        s = int(at * SR); out[s:s + len(x)] += x[:len(out) - s]
    return out
def wheels(d):
    tt = t_(d); x = lp(noise(d), 380) * (1 + .4 * np.sin(2 * np.pi * 7 * tt)) + bp(noise(d), 1800, 3200) * .08 * (np.sin(2 * np.pi * 3.3 * tt) > .9)
    return (x * np.minimum(1, tt / .3) * np.minimum(1, (d - tt) / .5) * .35).astype(np.float32)
steps = of('step')
for j, e in enumerate(steps):
    if j % 3: continue
    add(fx, step(.5), e['t'], .18, _r.uniform(-.7, .7))
for e in EVS:
    t, ty = e['t'], e['type']
    if ty == 'tap': add(fx, click(1.4), t, .45, 0)
    elif ty == 'light': add(fx, (bp(noise(.04), 2500, 6000) * np.exp(-t_(.04) / .008) * .4).astype(np.float32), t, .5, -.4 + e['i'] * .4)
    elif ty == 'passport': add(fx, whoosh(.3, .4), t, .25, .2)
    elif ty == 'scan': add(fx, hum(.45), t, .8, .2); add(fx, beep(1320), t + .45, .9, .2)
    elif ty == 'sign': add(fx, scratch(.75), t, .9, -.1)
    elif ty == 'card': add(fx, click(.9), t + .4, .4, .3); add(fx, whoosh(.3, .3), t, .2, .3)
    elif ty == 'serve': add(fx, beep(1568, .06), t - .05, .35, -.3 + (e['r'] % 3) * .3)
    elif ty == 'ding': add(fx, ding(), t, .7, -.2); add(fx, whoosh(.6, .35), t + .1, .25, -.2)
    elif ty == 'close': add(fx, whoosh(.5, .35), t, .3, -.2); add(fx, thump(.5, 90), t + .45, .5, -.2)
    elif ty == 'cart': add(fx, wheels(4.2), t, .7, .4)

# crowd murmur: rises with the arrival, hushes, then a calm low bed
tt = np.arange(N) / SR
mur = bp(noise(N / SR), 250, 1300) * (1 + .5 * np.sin(2 * np.pi * 3.1 * tt) * np.sin(2 * np.pi * .7 * tt))
menv = np.interp(tt, [0, .5, 3.8, 4.75, 4.85, 5.3, 8, DUR, DUR + .5], [0, .3, 1, 1, .05, .15, .25, .2, 0])
amb = lp(noise(N / SR), 600) * .015
bed = (mur * .028 * menv + amb)
bed = np.stack([bed, np.roll(bed, 1171)], 1).astype(np.float32)
mg = np.interp(tt, [0, 4.75, 4.82, 4.98, 5.0, DUR, DUR + .5], [1, 1, 0, 0, 1, 1, 0])[:, None]
mix = music[:N] * .9 * mg + fx + bed
mix = np.stack([limit(mix[:, 0], .9), limit(mix[:, 1], .9)], 1).astype(np.float32)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR)
print('mix.wav', mix.shape[0] / SR, 's peak', float(np.abs(mix).max()))
print('\n'.join(S.credits(sorted({m[1] for m in mus}))))
