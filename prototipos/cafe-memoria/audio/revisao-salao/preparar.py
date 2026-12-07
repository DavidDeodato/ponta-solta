"""Prepara os loops de escuta e compara o equilíbrio com o mesmo arrasto."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal
from scipy.io import wavfile

PASTA = Path(__file__).resolve().parent
TAXA = 24000


def ler(arquivo, inicio, duracao):
    args = ["ffmpeg", "-v", "error", "-ss", str(inicio), "-i", str(arquivo),
            "-t", str(duracao), "-ac", "2", "-ar", str(TAXA), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.check_output(args), np.float32).reshape((-1, 2)).astype(float)


def rms(x):
    return np.sqrt(np.mean(x ** 2))


def gravar(nome, x):
    assert np.max(abs(x)) < .98
    wavfile.write(PASTA / nome, TAXA, (x * 32767).round().astype(np.int16))


def preparar(origem, nome, inicio, duracao=18):
    sobreposicao = int(TAXA * 1.2)
    raw = ler(PASTA / origem, inicio, duracao + 1.2)
    # Preserva a prosódia e a reverberação gravadas. Atenua apenas graves e chiados distantes.
    sos = signal.butter(2, [100, 5600], btype="bandpass", fs=TAXA, output="sos")
    raw = signal.sosfiltfilt(sos, raw, axis=0)
    s = np.linspace(0, np.pi/2, sobreposicao, endpoint=False)[:,None]
    emenda = raw[-sobreposicao:] * np.cos(s) + raw[:sobreposicao] * np.sin(s)
    x = np.concatenate([raw[sobreposicao:-sobreposicao], emenda])
    x *= 10**(-27/20) / rms(x)
    gravar(nome + ".wav", x)
    return x


def com_cadeira(nome, x):
    x = x[:int(7.5 * TAXA)].copy()
    tempo = np.arange(len(x)) / TAXA
    pista = ler(PASTA.parent / "clipes/arrasto.wav", 0, 1.2) * .70
    onde = round(1.20 * TAXA)
    quieto = np.clip((tempo - 1.11) / .09, 0, 1) * np.clip((2.58 - tempo) / .28, 0, 1)
    x *= (.7 * (1 - .55 * quieto))[:, None]
    fundo = x[onde:onde + len(pista)].copy()
    x[onde:onde + len(pista)] += pista
    x *= (np.clip(tempo / .15,0,1) * np.clip((7.5-tempo)/.35,0,1))[:, None]
    gravar(nome + "-com-cadeira.wav", x)
    print(nome, "pista/fundo dB",round(20*np.log10(rms(pista)/rms(fundo)),1),"pico dBFS",round(20*np.log10(np.max(np.abs(x))),1))


if __name__ == "__main__":
    for arquivo, nome, inicio in [
        ("fonte-lanchonete-sp.mp3", "mesas-do-centro", 68),
        ("fonte-bella-paulista.mp3", "padaria-paulista", 4),
    ]:
        com_cadeira(nome, preparar(arquivo, nome, inicio))
