"""Confere os arquivos, o mapa de escuta e o mixer em Chrome, usando HTTP local."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys
import wave
import tempfile

import numpy as np
from playwright.sync_api import sync_playwright


BASE = Path(__file__).resolve().parents[1]


class QuietHTTP(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def conferir_partida(browser, url, files):
    duracoes = {}
    for file in files:
        with wave.open(str(file)) as clip:
            duracoes[file.stem] = round(clip.getnframes() / clip.getframerate(), 2)
    page = browser.new_page(viewport={"width":1100,"height":720})
    page.set_default_timeout(14000)
    page.add_init_script("""window.audioIniciado = [];
        const iniciar = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
          const result = iniciar.apply(this,args);
          if(this.buffer) window.audioIniciado.push(Number(this.buffer.duration.toFixed(2)));
          return result;
        };""")
    try:
        page.goto(url + "../?reconstrucao=1&apresentar=1")
        page.wait_for_function("document.querySelector('#world').dataset.focusX")
        page.click("#markChair")
        page.locator("#scrub").fill("0")
        page.wait_for_function("document.body.dataset.seen === 'true' || document.body.dataset.observations === '1'")
        page.click("#rewind")
        page.wait_for_function("d => window.audioIniciado.includes(d)", arg=duracoes["arrasto"])
        page.wait_for_function("d => window.audioIniciado.includes(d)", arg=duracoes["passos"])
        page.locator("#chair").wait_for(state="visible")
        page.click("#chair"); page.click("#return"); page.click("#pocket")
        page.wait_for_function("values => values.every(d => window.audioIniciado.includes(d))",
                               arg=list(duracoes.values()))
        samples = page.evaluate("window.audioIniciado")
        observed = [name for name, duration in duracoes.items() if duration in samples]
        required = {file.stem for file in files}
        assert required.issubset(observed), (required.difference(observed), observed)
        print("Sons disparados pela investigação na interface real:", ", ".join(observed))
    finally:
        page.close()


def main():
    files = sorted((BASE / "clipes").glob("*.wav"))
    assert len(files) == 11
    for clip in [*files, BASE / "revisao-salao" / "cafe-completo.wav"]:
        with wave.open(str(clip)) as wav:
            assert wav.getsampwidth() == 2
            pcm = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2").astype(float) / 32768
            assert .001 < np.sqrt(np.mean(pcm ** 2)) < .5
            assert np.max(abs(pcm)) < .99
            print(f"{clip.name:19s} {wav.getnframes()/wav.getframerate():5.2f} s · pico {20*np.log10(np.max(abs(pcm))):5.1f} dBFS")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHTTP, directory=str(BASE.parents[2])))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/prototipos/cafe-memoria/audio/"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome", timeout=18000, args=["--enable-unsafe-swiftshader"])
            page = browser.new_page(viewport={"width": 1366, "height": 820})
            page.set_default_timeout(7000)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("response", lambda res: errors.append(f"{res.status} {res.url}") if res.status >= 400 else None)
            page.goto(url)
            controles = page.locator("[data-id],[data-src]").all()
            for button in controles:
                button.click()
                page.wait_for_function("Number.isFinite(document.querySelector('audio').duration) && document.querySelector('audio').currentTime > 0",timeout=4000)
            page.locator("audio").evaluate("(a)=>a.pause()")
            evidence = Path(tempfile.gettempdir()) / "ponta-solta-mapa-sonoro.png"
            page.screenshot(path=str(evidence), full_page=True)
            print("Mapa visual:", evidence)
            checks = page.evaluate("""async () => {
              const { createCafeMixer, sonsDoCafe } = await import('./mixer.js');
              const mixer = createCafeMixer();
              if (!await mixer.start()) throw Error('Mixer indisponível');
              const ok = await Promise.all(sonsDoCafe.map(id => mixer.play(id)));
              mixer.setListener(2.3, -3.2, Math.PI / 2);
              mixer.setVoiceActive(true); mixer.setVoiceActive(false);
              mixer.stop();
              if (await mixer.play('papel')) throw Error('Som iniciado após stop');
              if (!await mixer.start()) throw Error('Mixer não retomou');
              mixer.stop();
              return ok;
            }""")
            assert all(checks) and len(checks) == 11
            assert not errors, errors
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if "--jogo" in sys.argv:
                conferir_partida(browser,url,files)
            browser.close()
            print(f"{len(controles)} controles de áudio reproduzidos, 11 canais do mixer ativos, reinício e largura móvel OK.")
    finally:
        server.shutdown(); server.server_close()


if __name__ == "__main__":
    main()
