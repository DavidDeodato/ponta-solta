"""Exporta o catálogo para um único HTML com os players e a mixagem final."""
import base64
from html import escape
from pathlib import Path
import subprocess
import wave

from bs4 import BeautifulSoup
from gerar_escuta import gerar

PASTA = Path(__file__).resolve().parents[1]


def player(arquivo, nome, legenda):
    if arquivo.suffix == ".wav":
        with wave.open(str(arquivo)) as audio:
            segundos = audio.getnframes() / audio.getframerate()
        dados = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(arquivo),
                                         "-b:a", "128k", "-f", "mp3", "-"])
    else:
        dados = arquivo.read_bytes()
        segundos = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
            "format=duration", "-of", "csv=p=0", str(arquivo)]))
    duracao = f"{segundos:.2f}".rstrip("0").rstrip(".").replace(".", ",")
    src = "data:audio/mpeg;base64," + base64.b64encode(dados).decode()
    return f'<article><div class="titulo"><h3>{escape(nome)}</h3><small>{duracao} s</small></div><p>{escape(legenda)}</p><audio controls preload="none" aria-label="{escape(nome)}" src="{src}"></audio></article>'


def montar():
    revisao = PASTA / "revisao-salao"
    mix = revisao / "cafe-completo.wav"
    gerar(revisao / "mesas-do-centro.wav", mix)
    mapa = BeautifulSoup((PASTA / "index.html").read_text(encoding="utf8"), "html.parser")
    def card(botao):
        arquivo = botao.get("data-src") or "clipes/" + botao["data-id"] + ".wav"
        return player(PASTA / arquivo, str(botao.span.contents[0]), botao.small.get_text(strip=True))
    blocos = []
    for grupo in mapa.select(".grupos section"):
        blocos.append('<section><b>' + escape(grupo.select_one(".rotulo").get_text()) +
                      '</b><h2>' + escape(grupo.h2.get_text()) + '</h2><div class="grade">' +
                      ''.join(card(item) for item in grupo.select(".faixa")) + '</div></section>')
    abertura = card(mapa.select_one("main > button.faixa"))
    mixcard = player(mix, "Ouvir a cena completa",
                     "As conversas vêm da lanchonete do centro. A cadeira raspa em 1,20 s. Depois vêm os passos, a correção e o papel saindo do bolso.")
    css = """
    :root{color-scheme:dark;font-family:Bahnschrift,Arial,sans-serif;color:#fff1d2;background:#18131f}
    *{box-sizing:border-box}body{margin:0}main{max-width:1160px;margin:auto;padding:22px clamp(16px,4vw,52px) 48px}
    header{font:italic 20px Impact,sans-serif;color:#ffd18b;border-bottom:1px solid #56425f;padding-bottom:12px}
    h1,h2{font-family:Impact,"Arial Narrow",sans-serif;font-weight:400;margin:4px 0 10px}h1{font-size:clamp(38px,5.5vw,66px);text-transform:uppercase;margin-top:22px}
    h2{font-size:31px}h3{font-size:17px;margin:0}p{color:#e0cfdf;line-height:1.4;margin:6px 0 12px}
    .grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    article{background:#302537;padding:13px 14px;border:1px solid #57445e;display:flex;flex-direction:column}
    .titulo{display:flex;justify-content:space-between;gap:10px}small{color:#ddc3ff;white-space:nowrap;font-size:13px}
    article p{font-size:14px;flex:1}article.ativo{outline:2px solid #ffc97a}
    audio{width:100%;height:35px}section{margin:23px 0}section b{color:#ffbe8a;font:700 11px Consolas,monospace;letter-spacing:.1em}
    .mix{border-left:4px solid #ffcb7c}.mix article{background:#392a3e}
    footer{border-top:1px solid #57445e;margin-top:20px;padding-top:12px;font-size:13px}a{color:#ffce84}
    @media(max-width:820px){.grade{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:540px){.grade{grid-template-columns:1fr}}
    """
    js = """const audios=[...document.querySelectorAll('audio')];for(const a of audios){a.onplay=()=>{for(const b of audios){if(a!==b)b.pause()}a.closest('article').classList.add('ativo')};a.onpause=a.onended=()=>a.closest('article').classList.remove('ativo')}"""
    fontes = mapa.select_one("main > p.resumo")
    html = f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sons finais · Café da Estação</title><style>{css}</style></head>
    <body><main><header>PONTA SOLTA</header><h1>Sons do Café da Estação</h1><p>Ouça a sequência de nove segundos ou escolha uma faixa para lembrar de onde ela vem e o que acontece na cena.</p>
    <div class="mix">{mixcard}</div>{''.join(blocos)}<section><b>ANTES DO CAFÉ</b><h2>O recado do hospital</h2>{abertura}</section>
    <footer><p><strong>Voz da Central.</strong> O equipamento responde ao que o jogador pergunta. A fala é gerada durante a interação.</p>{fontes}</footer></main><script>{js}</script></body></html>"""
    (PASTA / "Ponta-Solta-Sons-do-Cafe.html").write_text(html,encoding="utf8")


if __name__ == "__main__":
    montar()
