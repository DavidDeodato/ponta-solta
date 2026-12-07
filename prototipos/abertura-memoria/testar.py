"""Confere a abertura por arquivo e por HTTP no Chrome."""

from argparse import ArgumentParser
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


@contextmanager
def servidor_do_jogo(endereco):
    if endereco:
        yield endereco
        return
    raiz = Path(__file__).resolve().parents[2]
    handler = partial(SimpleHTTPRequestHandler, directory=str(raiz))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as servidor:
        tarefa = Thread(target=servidor.serve_forever, daemon=True)
        tarefa.start()
        try:
            yield f"http://127.0.0.1:{servidor.server_port}/prototipos/abertura-memoria/"
        finally:
            servidor.shutdown()
            tarefa.join()


def validar(browser, url, movel, capturas=None):
    page = browser.new_page(
        viewport={"width": 392 if movel else 1440, "height": 844 if movel else 900},
        reduced_motion="reduce" if movel else "no-preference",
    )
    page.set_default_timeout(5000)
    erros = []
    page.on("pageerror", lambda error: erros.append(str(error)))
    page.on("requestfailed", lambda request: erros.append(f"{request.url}: {request.failure}"))
    page.goto(url, wait_until="load", timeout=10000)
    assert page.evaluate("[...document.images].every(i => i.complete && i.naturalWidth > 400)")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.locator("main").get_attribute("data-state") == "ready"
    page.get_by_role("button", name="Iniciar abertura").click()
    page.get_by_role("button", name="Pausar", exact=True).click()
    assert page.locator("main").get_attribute("data-state") == "paused"
    page.get_by_role("button", name="Continuar", exact=True).click()
    if movel:
        page.get_by_role("button", name="Avançar").click()
    else:
        page.get_by_role("button", name="Ouvir o áudio que mandei").click()
    page.wait_for_function("!document.querySelector('audio').paused && document.querySelector('audio').currentTime > 0.15")
    assert page.locator("#speaker").text_content() == "Seu último áudio"
    if capturas:
        capturas.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=capturas / "hospital-recado.jpg", type="jpeg", quality=86)
    page.get_by_role("button", name="Som ligado").click()
    assert page.locator("audio").evaluate("a => a.muted")
    page.get_by_role("button", name="Som desligado").click()
    page.get_by_role("button", name="Avançar").click()
    assert page.locator("#place").text_content() == "O café"
    if movel:
        assert page.locator(".current img").evaluate("e => getComputedStyle(e).transform") == "none"
        page.get_by_role("button", name="Avançar").click()
    else:
        page.wait_for_function("document.querySelector('main').dataset.state === 'ended'", timeout=9000)
    link = page.get_by_role("link", name="Entrar na lembrança")
    assert link.is_visible()
    esperado = "../cafe-memoria/index.html" if url.startswith("file:") else "../cafe-memoria/"
    assert link.get_attribute("href") == esperado
    assert "mesa do rapaz" in page.locator(".case-question").inner_text()
    if capturas:
        page.screenshot(path=capturas / "hospital-objetivo.jpg", type="jpeg", quality=86)
    page.get_by_role("button", name="Reouvir meu recado").click()
    page.wait_for_function("!document.querySelector('audio').paused && document.querySelector('audio').currentTime > .1")
    page.get_by_role("button", name="Pausar recado").click()
    assert page.locator("audio").evaluate("a => a.paused")
    assert page.locator("#review-caption").is_visible()
    page.get_by_role("button", name="Continuar recado").click()
    page.get_by_role("button", name="Reouvir meu recado").wait_for(timeout=8500)
    page.get_by_role("button", name="Reiniciar").click()
    assert page.locator("#place").text_content() == "Hospital"
    assert not erros, erros
    if not movel:
        for _ in range(3):
            page.get_by_role("button", name="Avançar").click()
        link.click()
        page.wait_for_url("**/cafe-memoria/", wait_until="commit", timeout=15000)
        page.wait_for_function("document.querySelector('#world')?.dataset.focusX", timeout=25000)
    print(f"OK {url} — recado, replay, legenda, objetivo, destino e reinício.", flush=True)
    page.close()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--url", help="Endereço de um servidor já disponível")
    parser.add_argument("--capturas", type=Path, help="Pasta para os quadros do áudio e da investigação")
    args = parser.parse_args()
    with servidor_do_jogo(args.url) as destino, sync_playwright() as pw:
        with pw.chromium.launch(channel="chrome", timeout=15000, args=["--enable-unsafe-swiftshader"]) as chrome:
            validar(chrome, Path(__file__).with_name("index.html").resolve().as_uri(), True)
            validar(chrome, destino, False, args.capturas)
