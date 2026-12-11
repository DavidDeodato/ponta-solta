"""Desenho procedural de quatro sons do Café da Estação (PCM, 24 kHz, mono)."""

from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write


SR = 24000
OUT = Path(__file__).resolve().parents[1] / 'clipes'
RNG = np.random.default_rng(3084)


def clock(seconds):
    return np.arange(round(seconds * SR)) / SR


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(3, (lo, hi), btype='bandpass', fs=SR, output='sos'), x)


def low(x, hz):
    return signal.sosfilt(signal.butter(3, hz, fs=SR, output='sos'), x)


def level(x):
    return x / max(1e-6, np.sqrt(np.mean(x*x)))


def noise(n, lo, hi):
    return level(band(RNG.normal(size=n), lo, hi))


def mix(a, clip, where, gain=1.):
    offset = round(where * SR)
    i, j = max(0, offset), min(len(a), offset + len(clip))
    if j > i:
        a[i:j] += gain * clip[i-offset:j-offset]


def edge(t, attack, release):
    return np.minimum(t / attack, 1).clip(0, 1) * np.minimum((t[-1]-t) / release, 1).clip(0, 1)


def room(x, wet):
    result = x.copy()
    for delay, amplitude in ((.012, .22), (.029, .18), (.044, .12), (.068, .15), (.093, .09), (.147, .035)):
        mix(result, low(x, 2500), delay, wet * amplitude)
    return result


def make_loop(x, overlap=.8):
    n = round(SR * overlap)
    a = np.linspace(0, np.pi/2, n)
    x[-n:] = x[-n:] * np.cos(a) + x[:n] * np.sin(a)
    return x[n:]


def saucer(size=1.):
    t = clock(.65)
    y = np.zeros_like(t)
    for freq, amp, decay in ((1090,.52,.11),(1827,.34,.13),(2890,.65,.19),(4532,.30,.084),(6750,.12,.045)):
        y += amp * np.sin(2*np.pi*freq*size*t) * np.exp(-t/decay)
    y += .38 * noise(len(t), 900, 7800) * np.exp(-t/.003)
    return y * np.minimum(t / .0008, 1)


def syllable(duration, pitch, color, turbulence, falling):
    vowels = ((640,1200,2530),(380,1550,2450),(420,960,2350),(295,1820,2490),(565,1410,2430),(330,840,2060))
    t = clock(duration)
    u = t / duration
    contour = 1 + .045*np.sin(np.pi*u) + (.055-.11*falling)*u
    pitch_curve = pitch * contour * (1 + .006*np.sin(2*np.pi*8*t))
    phase = np.cumsum(pitch_curve) / SR
    # A narrow smooth glottal pulse preserves the nasal and rounded formants at low volume.
    pulse = np.exp(-((phase % 1 - .24)/.093)**2)
    pulse -= pulse.mean()
    vocal = np.zeros_like(t)
    for freq, bandwidth, gain in zip(vowels[RNG.integers(len(vowels))], (105,165,225), (1., .67, .28)):
        f = freq * color * RNG.uniform(.96,1.04)
        b, a = signal.iirpeak(f, f/bandwidth, fs=SR)
        vocal += gain * signal.lfilter(b, a, pulse)
    vocal = level(vocal) * np.maximum(0,np.sin(np.pi*u))**.6
    if turbulence:
        vocal += noise(len(t), 1150, 4150) * .18 * np.exp(-((u-.12)/.13)**2)
    return vocal * edge(t,.014,.028)


def salao():
    t = clock(11.8)
    crowd = .038*noise(len(t), 75, 680)
    for voice in range(9):
        pitch = (105,139,175,124,201,163,122,190,151)[voice] * RNG.uniform(.96,1.04)
        color = .90 + (pitch-95)/430
        strength = RNG.uniform(.42,.88)
        row = np.zeros_like(t)
        start = RNG.uniform(-1.4,.6)
        while start < t[-1]:
            count = RNG.integers(3,9)
            for k in range(count):
                dur = RNG.uniform(.097,.22) * (1.28 if k == count-1 else 1.)
                clip = syllable(dur, pitch*RNG.uniform(.91,1.10), color, RNG.random()<.42, k==count-1)
                mix(row, clip, start, strength * RNG.uniform(.45,1.))
                start += dur + RNG.uniform(-.006,.038)
            start += RNG.uniform(.28,1.35)
        crowd += band(room(row, .9), 150, RNG.uniform(1000,2150))
    for when,s,g in ((2.94,1.09,.11),(5.73,.91,.14),(8.41,1.18,.07)):
        mix(crowd, saucer(s), when, g)
    return make_loop(room(crowd, .45))


def rua():
    t = clock(12.8)
    bed = .13 * noise(len(t), 54, 750) + .035 * noise(len(t), 280, 1550)
    for center, width, base, amp in ((1.28,3.35,44,.53),(4.92,1.75,76,.3),(8.30,2.27,61,.47),(11.91,1.6,84,.24)):
        offset = t - center
        dist = 1 / (1+(offset/width)**2*3.6)
        freq = base*(1-.115*np.tanh(offset/width))*(1+.009*np.sin(2*np.pi*.63*t))
        ph = 2*np.pi*np.cumsum(freq)/SR
        motor = .23*np.sin(ph) + .18*np.sin(2*ph) + .08*np.sin(3*ph) + .024*np.sin(6*ph)
        road = .62*noise(len(t),100,640) + .18*noise(len(t),500,1620)
        bed += amp*dist*(motor+road)
    return make_loop(low(bed,1700))


def maquina():
    t = clock(3.80)
    y = np.zeros_like(t)
    p = clock(2.22)
    f = 59.3 + .6*np.sin(2*np.pi*2*p) - 4*np.exp(-p/.21)
    ph = 2*np.pi*np.cumsum(f)/SR
    motor = .34*np.sin(ph) + .34*np.sin(2*ph+.28) + .21*np.sin(4*ph+.17) + .08*np.sin(7*ph)
    motor += .17*noise(len(p),150,1500) * (.52+.48*np.cos(ph))
    mix(y, motor * edge(p,.078,.16), .12)
    flow = clock(1.81)
    stream = noise(len(flow),500,3100)*(.29+.16*np.sin(flow*13)**2)
    mix(y, stream*edge(flow,.46,.25),.51,.78)
    steam = clock(1.20)
    jet = .50*noise(len(steam),1100,6300) + .25*noise(len(steam),470,2000)
    trem = (1+.07*np.sin(2*np.pi*17*steam))
    mix(y, jet * edge(steam,.046,.21) * trem,2.32)
    for when in (.09, 2.32, 3.54):
        c = clock(.04)
        mix(y, (.48*noise(len(c),700,4000)+np.sin(2*np.pi*390*c)) * np.exp(-c/.0045)*edge(c,.001,.004), when,.40)
    return room(y,.51)


def louca():
    t = clock(1.78)
    y = np.zeros_like(t)
    mix(y,saucer(.95),.13,.80)
    mix(y,saucer(1.09),.199,.23)
    scr = clock(.32)
    mix(y, noise(len(scr),450,2450)*edge(scr,.03,.10),.50,.058)
    mix(y,saucer(1.17),.81,.55)
    mix(y,saucer(.95),1.04,.18)
    return room(y,.70)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, render, rms, peak in (('salao',salao,-27,-12),('rua',rua,-32,-17),('maquina',maquina,-22,-5),('louca',louca,-25,-6)):
        x = render()
        x -= x.mean()
        x *= min(10**(rms/20)/np.sqrt(np.mean(x*x)), 10**(peak/20)/np.max(np.abs(x)))
        write(OUT / (name+'.wav'), SR, np.rint(x*32767).astype(np.int16))
        print(f'{name}: {len(x)/SR:.2f}s; RMS {20*np.log10(np.sqrt(np.mean(x*x))):.1f} dBFS; pico {20*np.log10(np.max(np.abs(x))):.1f} dBFS')
