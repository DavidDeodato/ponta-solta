"""Sons originais do Café da Estação. Execute com NumPy e SciPy instalados."""

from pathlib import Path
import wave

import numpy as np
from scipy import signal


RATE = 32000
RNG = np.random.default_rng(10402)
OUT = Path(__file__).resolve().parents[1] / 'clipes'


def time(length):
    return np.arange(round(RATE * length)) / RATE


def noise(t, lower, upper):
    sos = signal.butter(3, [lower, upper], btype='bandpass', fs=RATE, output='sos')
    n = signal.sosfilt(sos, RNG.normal(size=len(t)))
    return n / (np.std(n) + 1e-8)


def patch(t, start, end, attack, release):
    a = np.clip((t-start) / attack, 0, 1)
    b = np.clip((end-t) / release, 0, 1)
    return np.sin(a*np.pi/2)**2 * np.sin(b*np.pi/2)**2


def insert(dest, offset, sound):
    p = round(offset * RATE)
    count = min(len(sound), len(dest) - p)
    if count > 0:
        dest[p:p+count] += sound[:count]


def room(y, size=1.0):
    out = y.copy()
    for delay, gain in [(0.014, 0.12), (0.025, 0.075), (0.039, -0.055), (0.057, 0.03)]:
        insert(out, delay*size, gain*y)
    return out


def ring(t, modes):
    return sum(g*np.sin(2*np.pi*f*t)*np.exp(-t/d) for f,d,g in modes)


def bump(level=1.0, tune=1.0):
    t = time(.19)
    return level * (1-np.exp(-t/.001)) * (
        ring(t, [(f*tune,d,g) for f,d,g in [(107,.027,.65),(246,.044,.37),(487,.029,.22),(812,.014,.09)]])
        + .24*noise(t,140,2400)*np.exp(-t/.014))


def scrape():
    t = time(1.07)
    force = (.47*patch(t,.058,.263,.031,.059) + patch(t,.251,.735,.066,.09)
             + .51*patch(t,.68,.866,.036,.06))
    irregularity = np.interp(t, np.arange(45)*.026, RNG.uniform(.55,1.09,45))
    excitation = np.zeros_like(t)
    pos = .056
    while pos < .88:
        n = round(pos*RATE)
        speed = .24 + .76*np.sin(np.pi * (pos-.05)/.84)**.7
        excitation[n] = RNG.uniform(.3,1.1)*speed
        pos += RNG.uniform(.0024,.010)/speed
    vibrations = np.zeros_like(t)
    for freq, q, weight in [(168,4,.7),(382,9,.72),(735,10,.42),(1240,7,.23),(2650,5,.1)]:
        b,a = signal.iirpeak(freq,q,fs=RATE)
        vibrations += weight*signal.lfilter(b,a,excitation)*16
    ratchet = .64 + .36*np.sin(2*np.pi*np.cumsum(43 + 18*np.sin(2*np.pi*2.4*t)) / RATE)
    y = force*irregularity*(vibrations + .20*noise(t,260,1750)*ratchet + .055*noise(t,1450,4300))
    insert(y,.025,bump(.43,.95))
    insert(y,.866,bump(.83,1.04))
    insert(y,.901,bump(.24,1.42))
    return room(y)


def cloth():
    t = time(.87)
    env = .58*patch(t,.035,.294,.100,.090) + patch(t,.277,.645,.086,.14) + .33*patch(t,.63,.79,.033,.079)
    grains = np.interp(t,np.arange(130)*.007,RNG.uniform(.45,1,130))
    weave = .67 + .33*np.sin(2*np.pi*(47*t+11*t*t))**2
    y = env*grains*weave*(noise(t,260,1450)*.62 + noise(t,1200,3800)*.17 + noise(t,95,290)*.13)
    return room(y,.72)


def paper():
    t = time(.94)
    env = .42*patch(t,.03,.281,.061,.061) + patch(t,.31,.64,.042,.087) + .46*patch(t,.68,.85,.042,.08)
    y = env*(.145*noise(t,830,4400)+.065*noise(t,3400,8700))
    for n in range(61):
        p = RNG.uniform(.04,.85)
        weight = env[round(p*RATE)] * RNG.uniform(.11,.70)
        v = time(.038)
        duration = RNG.uniform(.0014,.006)
        crack = (1-np.exp(-v/.00033))*np.exp(-v/duration)
        shift = RNG.uniform(.75,1.35)
        crack *= .6*np.sin(2*np.pi*1500*shift*v)+.3*np.sin(2*np.pi*2460*shift*v)+.42*noise(v,1500,6900)
        insert(y,p,weight*crack)
    return room(y,.64)


def note(t, f, decay, attack=.011):
    return (1-np.exp(-t/attack))*np.exp(-t/decay) * (
        np.sin(2*np.pi*f*t)+.16*np.sin(2*np.pi*f*2*t)*np.exp(-t/.042)
        +.07*np.sin(2*np.pi*f*3*t)*np.exp(-t/.016))


def lock():
    t = time(.24)
    y = .69*note(t,523.25,.043,.004)
    insert(y,.041,.53*note(t,783.99,.042,.004))
    return y


def rewind():
    t = time(.43)
    down = np.sin(2*np.pi*(245*t+15.8*(1-np.exp(-t/.071))))
    y = patch(t,.008,.22,.045,.091)*(.5*down+.10*noise(t,700,2800))
    insert(y,.217,.72*note(t,329.63,.051,.004))
    return y


def confirm():
    t = time(.65)
    y = .50*note(t,392,.104,.008)
    insert(y,.072,.58*note(t,493.88,.106,.008))
    insert(y,.158,.82*note(t,587.33,.112,.008))
    return y


def write(name, sound, peak):
    sound = signal.sosfilt(signal.butter(2,34,btype='highpass',fs=RATE,output='sos'), sound)
    sound *= patch(np.arange(len(sound))/RATE,0,(len(sound)-1)/RATE,.001,.019)
    sound *= peak / max(abs(sound))
    samples = np.rint(sound*32767).astype('<i2')
    with wave.open(str(OUT/(name+'.wav')), 'wb') as wav:
        wav.setparams((1,2,RATE,0,'NONE','not compressed'))
        wav.writeframes(samples.tobytes())


if __name__ == '__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for name, generator, peak in [('arrasto',scrape,.77),('tecido',cloth,.48),
        ('papel',paper,.56),('janela',lock,.46),('retorno',rewind,.47),('correcao',confirm,.51)]:
        write(name,generator(),peak)
