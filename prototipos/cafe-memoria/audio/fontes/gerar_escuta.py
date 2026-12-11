"""Monta uma sequência de escuta estéreo a partir dos onze WAV do café."""
import math
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly


PASTA = Path(__file__).resolve().parents[1]
TAXA = 32000
DURACAO = 9.0


def ler(caminho):
    taxa, pcm = wavfile.read(caminho)
    sinal = pcm.astype(float) / 32768.0
    divisor = math.gcd(taxa, TAXA)
    return resample_poly(sinal, TAXA // divisor, taxa // divisor)


def gerar(salao=None, destino=None):
    mix = np.zeros((round(DURACAO * TAXA), 2))
    tempo = np.arange(len(mix)) / TAXA
    # Mesma intenção do mixer do jogo: o ruído da cadeira abre espaço no salão.
    peso = 1 - .68 * np.clip((tempo - 1.12) / .08, 0, 1) * np.clip((2.52 - tempo) / .25, 0, 1)
    def por(nome, inicio, ganho, panorama=0, ambiente=False):
        pos = round(inicio * TAXA)
        arquivo = salao if nome == "salao" and salao else PASTA / "clipes" / (nome + ".wav")
        onda = ler(arquivo)[:len(mix) - pos] * ganho
        if ambiente:
            curva = peso[pos:pos + len(onda)]
            onda *= curva if onda.ndim == 1 else curva[:, None]
        angulo = (panorama + 1) * math.pi / 4
        canais = onda[:, None] if onda.ndim == 1 else onda
        mix[pos:pos + len(onda)] += canais * np.array([math.cos(angulo), math.sin(angulo)])
    por("salao", 0, .58, -.37, True)
    por("rua", 0, .35, -.60, True)
    por("maquina", 0, .34, .58, True)
    por("arrasto", 1.20, .88, .04)
    por("passos", 2.00, .47, -.28)
    por("louca", 3.68, .34, .54, True)
    por("janela", 4.42, .28)
    por("retorno", 5.04, .24)
    por("correcao", 6.11, .31)
    por("tecido", 6.95, .57, .04)
    por("papel", 7.60, .69, .04)
    fade = np.clip(tempo / .11, 0, 1) * np.clip((DURACAO - tempo) / .52, 0, 1)
    mix *= fade[:, None]
    mix *= min(1.25, .83 / max(np.abs(mix).max(), .01))
    wavfile.write(destino or PASTA / "escuta-cafe.wav", TAXA, np.round(mix * 32767).astype(np.int16))


if __name__ == "__main__":
    gerar()
