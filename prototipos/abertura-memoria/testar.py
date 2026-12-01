"""Confere os dois modos da abertura no Chrome. Inicie o servidor do jogo antes."""

from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright


def validar(browser, url, movel):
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
    page.get_by_role("button", name="Avançar").click()
    page.wait_for_function("!document.querySelector('audio').paused && document.querySelector('audio').currentTime > 0.15")
    assert page.locator("#speaker").text_content() == "Seu último áudio"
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
    page.get_by_role("button", name="Reiniciar").click()
    assert page.locator("#place").text_content() == "Hospital"
    assert not erros, erros
    print(f"OK {url} — imagens, som, legenda, controles, destino e reinício.", flush=True)
    page.close()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8734/prototipos/abertura-memoria/")
    args = parser.parse_args()
    with sync_playwright() as pw:
        with pw.chromium.launch(channel="chrome", timeout=15000) as chrome:
            validar(chrome, Path(__file__).with_name("index.html").resolve().as_uri(), True)
            validar(chrome, args.url, False)
