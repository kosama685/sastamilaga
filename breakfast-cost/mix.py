"""Score, foley and mix for "The Real Cost of a Free Breakfast" → out/mix.wav (48 kHz stereo).
Music: vibraphone (one note per landing / light), glockenspiel on coins, cello pizzicato when people walk,
a sustained low cello root, D Hijaz in the worry, D major in the fix, a plucked nylon-string 'oud' tag at the end."""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add, limit, compress, noise, lp, bp, hp, t_, env_exp, step, thump, whoosh, click

HERE = os.path.dirname(os.path.abspath(__file__))
EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; EVS = EV['ev']
N = int((DUR + .5) * SR)
B = .6   # beat at 100 bpm

# ---------------- music ----------------
mus = []
def n(t, inst, p, d, v, pan=0.0): mus.append((t, inst, p, d, v, pan))
# sustained root under everything except the silence
n(0.0, 'cellos', 'D2', 6.5, .42, -.1)
n(0.0, 'cellos', 'A2', 6.5, .3, .1)
# plenty: a vibraphone note per guest reaching the buffet
for t, p in zip([.6, 1.2, 1.8, 2.4], ['D5', 'A4', 'F#5', 'A5']): n(t, 'vibraphone', p, 1.4, .62, .25)
n(.25, 'vibraphone', 'D4', 2.5, .5, -.2); n(.25, 'vibraphone', 'F#4', 2.5, .45, -.2)
# the walk to the bin: pizzicato in D Hijaz
for i, p in enumerate(['D3', 'F#3', 'A3', 'G3', 'F#3', 'Eb3', 'D3', 'Eb3', 'F#3']): n(3.0 + i * B / 2 * 1.0, 'cellos_pizz', p, .5, .62 if i % 2 == 0 else .48, -.15)
# coins: a glockenspiel tick per coin, Hijaz pitches
HJ = ['D6', 'Eb6', 'F#6', 'G6', 'A6', 'Bb6', 'C7']
for e in EVS:
    if e['type'] == 'coin': n(e['t'], 'glockenspiel', HJ[(e['i'] * 3) % len(HJ)], .5, .26, .35)
# tension into the overflow
n(5.4, 'cellos', 'Eb3', 1.2, .42, .2); n(6.0, 'cellos', 'Eb2', .62, .5, 0)
n(6.0, 'vibraphone_hard', 'Eb5', .6, .5, .3); n(6.0, 'vibraphone_hard', 'A4', .6, .45, -.3)
# after the silence: the first sound is one low note as the outline closes
n(7.2, 'cellos', 'D2', 5.6, .5, 0); n(7.2, 'vibraphone', 'D4', 2.4, .75, 0); n(7.2, 'marimba', 'D3', 1.5, .6, 0)
# the bar grows: rising arpeggio
for i, p in enumerate(['A4', 'D5', 'E5', 'F#5', 'A5', 'B5']): n(7.8 + i * .3, 'vibraphone', p, 1.0, .45 + i * .04, -.3 + i * .12)
# order lighting: one bright note per tray, pizz walk returns in D major
for i, (e, p) in enumerate(zip([x for x in EVS if x['type'] == 'light'], ['D5', 'E5', 'F#5', 'G5', 'A5', 'B5'])):
    n(e['t'], 'vibraphone', p, .9, .66, -.4 + i * .16); n(e['t'], 'glockenspiel', p.replace('5', '6'), .5, .22, .2)
for i, p in enumerate(['D3', 'A3', 'F#3', 'A3', 'G3', 'A3', 'B3', 'C#4', 'D4']): n(9.6 + i * .3, 'cellos_pizz', p, .5, .58, -.1)
# coins return to the bin: a falling glock run
for i, p in enumerate(['A6', 'F#6', 'E6', 'D6', 'A5', 'F#5']): n(11.4 + i * .1, 'glockenspiel', p, .6, .24, .3)
# resolution: warm D major, then the plucked tag
n(12.6, 'cellos', 'D3', 2.6, .45, -.1); n(12.6, 'cellos', 'A3', 2.6, .35, .1)
for p, v in [('D4', .6), ('F#4', .55), ('A4', .55), ('D5', .5)]: n(12.6, 'vibraphone', p, 2.5, v, 0)
n(12.6, 'marimba', 'D2', 2.0, .55, 0)
music = S.render(mus, dur=N / SR)

# oud-like tag (physically modelled nylon string with a slide into the tonic)
tag = np.zeros((N, 2), np.float32)
add(tag, PL.pluck('nylon_guitar', 'A3', 1.2, .75), 13.5, .8, .15)
add(tag, PL.pluck('nylon_guitar', 'C#4', 1.0, .7, bend=[(0, 0), (.08, 0), (.2, 1)]), 13.8, .8, .15)
add(tag, PL.pluck('nylon_guitar', 'D3', 1.6, .7), 14.1, .7, -.1)
add(tag, PL.pluck('nylon_guitar', 'A3', 1.4, .55), 14.1, .5, .2)
music = music + tag
music = S.room(music, size=.42, mix=.2)

# ---------------- foley ----------------
fx = np.zeros((N, 2), np.float32)
_r = np.random.default_rng(11)
def coin(v=1.0, f0=None):
    f0 = f0 or _r.uniform(2600, 3600); d = .45; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f0 * m * tt + _r.uniform(0, 6)) * np.exp(-tt / (k)) for a, m, k in [(1, 1, .09), (.6, 1.47, .06), (.4, 2.09, .05), (.3, 2.76, .035)])
    x[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR))
    return (x * .35 * v).astype(np.float32)
def scrape(d=.3, v=1.0):
    x = bp(noise(d), 900, 4500) * np.sin(np.linspace(0, np.pi, int(round(d * SR)))) ** .6
    x *= 1 + .5 * np.sin(2 * np.pi * 34 * t_(d)); return (x * .18 * v).astype(np.float32)
def clink(v=1.0):
    f0 = _r.uniform(1800, 2400); tt = t_(.5)
    return (sum(a * np.sin(2 * np.pi * f0 * m * tt) * np.exp(-tt / k) for a, m, k in [(1, 1, .12), (.5, 2.4, .07), (.3, 3.9, .05)]) * .22 * v).astype(np.float32)
def spin(d=.6):
    tt = t_(d); f = np.cumsum(np.interp(tt, [0, d], [9, 38])) / SR
    pulses = (np.sin(2 * np.pi * f) > .6).astype(float)
    x = hp(noise(d), 2500) * pulses * .25 + np.sin(2 * np.pi * 3200 * tt) * .05 * pulses
    return (x * np.linspace(.6, 1, len(tt))).astype(np.float32)
def chime(v=1.0):
    tt = t_(1.4); return (sum(a * np.sin(2 * np.pi * 1174.7 * m * tt) * np.exp(-tt / k) for a, m, k in [(1, 1, .5), (.35, 2.0, .3), (.15, 3.0, .2)]) * .2 * v).astype(np.float32)
def tick(v=1.0): return (bp(noise(.03), 2500, 6000) * np.exp(-t_(.03) / .006) * .4 * v).astype(np.float32)

for e in EVS:
    t, ty = e['t'], e['type']
    if ty == 'lid': add(fx, whoosh(.9, .5), t, .5, -.2); add(fx, thump(.4, 55), t + .05, .5)
    elif ty == 'whoosh': add(fx, whoosh(.7, .6), t, .45, .3)
    elif ty == 'clink': add(fx, clink(), t + .03, .7, _r.uniform(-.5, .5))
    elif ty == 'scrape': add(fx, scrape(.32), t, 1.0, -.15)
    elif ty == 'coin': add(fx, coin(.7), t, 1.0, _r.uniform(-.25, .25))
    elif ty == 'overflow': add(fx, thump(.7, 75), t, .7); [add(fx, coin(.5), t + i * .018, 1, _r.uniform(-.5, .5)) for i in range(10)]
    elif ty == 'coinfloor': add(fx, coin(.55), t, 1, _r.uniform(-.6, .6))
    elif ty == 'spin': add(fx, spin(.55), t - .02, .8, .1)
    elif ty == 'coinflat': add(fx, coin(.8, 3000), t, 1, .1)
    elif ty == 'outline': add(fx, chime(), t, .7, 0)
    elif ty == 'step': add(fx, step(.5), t, .35, -.2 if e['who'] == 'porter' else .25)
    elif ty == 'point': add(fx, whoosh(.25, .3), t, .3, .3)
    elif ty == 'light': add(fx, tick(), t, .5, -.3 + e['i'] * .12)
    elif ty == 'coinsback': [add(fx, coin(.4), t + .08 * i, 1, _r.uniform(-.4, .4)) for i in range(8)]
    elif ty == 'binlid': add(fx, thump(.5, 110), t + .3, .55); add(fx, click(.8), t + .3, .3)
    elif ty == 'bracket': add(fx, tick(.6), t, .4)

# ---------------- ambience: morning hall air; near silence 6.6–7.2 ----------------
amb = lp(noise(N / SR), 700) * .02 + bp(noise(N / SR), 200, 1600) * .006
gain = np.ones(N); tt = np.arange(N) / SR
gain *= np.interp(tt, [0, .3, 6.5, 6.62, 7.15, 7.25, DUR - .6, DUR + .5], [0, 1, 1, .45, .45, 1, 1, 0])
amb = np.stack([amb * gain, np.roll(amb, 977) * gain], 1).astype(np.float32)

# music duck for the silence: cut everything 6.6–7.2 except the room tone and the coin
mg = np.interp(tt, [0, 6.55, 6.62, 7.18, 7.2, DUR, DUR + .5], [1, 1, 0, 0, 1, 1, 0])[:, None]
fxg = np.interp(tt, [0, 6.58, 6.62, DUR + .5], [1, 1, 1, 1])[:, None]
mix = music[:N] * .9 * mg + fx * fxg + amb
mix = np.stack([limit(mix[:, 0], .9), limit(mix[:, 1], .9)], 1).astype(np.float32)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR)
print('mix.wav', mix.shape[0] / SR, 's peak', float(np.abs(mix).max()))
print('\n'.join(S.credits(sorted({m[1] for m in mus}))))
