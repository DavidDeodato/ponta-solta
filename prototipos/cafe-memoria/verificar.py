"""Percorre o café, abre a webcam sintética e verifica a correção no café 3D."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = "http://127.0.0.1:8734/prototipos/cafe-memoria/"
OUT = Path(__file__).resolve().parent / "evidencias"
OUT.mkdir(exist_ok=True)

with sync_playwright() as pw:
    args = ["--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"]
    browser = pw.chromium.launch(channel="chrome", args=args)
    page = browser.new_page(viewport={"width": 1365, "height": 795}, permissions=["camera"])
    errors, bad = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda resp: bad.append(f"{resp.status} {resp.url}") if resp.status >= 400 else None)
    page.goto(ROOT)
    page.wait_for_function("document.querySelector('#world').dataset.z")
    page.screenshot(path=OUT / "cafe-3d.png")
    z0 = page.locator("#world").get_attribute("data-z")
    page.keyboard.down("w")
    page.wait_for_function("start => +document.querySelector('#world').dataset.z < start - .07", arg=float(z0))
    page.keyboard.up("w")
    page.click("#open")
    expect(page.locator("body")).to_have_attribute("data-mode", "reconstruir")
    page.click("#camera")
    page.wait_for_function("Number(document.querySelector('#person').dataset.frames || 0) >= 2", timeout=90000)
    stream_state = page.locator("#selfie").evaluate("""video => ({
      active:video.srcObject?.active, ready:video.readyState, width:video.videoWidth,
      tracks:video.srcObject?.getTracks().map(track=>track.readyState),
      status:document.getElementById("device").textContent
    })""")
    assert stream_state["active"] and stream_state["width"] > 0, stream_state
    scene = page.locator("#stage").bounding_box()
    camera = page.locator("#cameraFeed").bounding_box()
    assert camera["x"] >= scene["x"] + scene["width"], (camera,scene)
    print("Webcam sintética no painel lateral e MediaPipe Hands em execução.", flush=True)
    page.click("#camera")
    expect(page.locator("#device")).to_have_text("Câmera desligada")
    box = page.locator("#stage").bounding_box()
    point = page.locator("#world").evaluate("el => [Number(el.dataset.focusX),Number(el.dataset.focusY)]")
    page.mouse.click(box["x"] + box["width"] * point[0], box["y"] + box["height"] * point[1])
    expect(page.locator("#lens")).to_be_visible()
    page.click("#play")
    expect(page.locator("#choice")).to_be_visible(timeout=25000)
    page.locator("#scrub").evaluate("(e)=>{e.value=3.75;e.dispatchEvent(new Event('input'))}")
    page.screenshot(path=OUT / "cafe-comparacao.png")
    page.click("#worn")
    expect(page.locator("body")).to_have_attribute("data-corrected", "false")
    page.click("#chair")
    page.click("#return")
    expect(page.locator("body")).to_have_attribute("data-corrected", "true")
    page.click("#pocket")
    expect(page.locator("body")).to_have_attribute("data-result", "bolso")
    print("Exploração, janela por mouse, pista, palpite incompatível, correção e bolso aprovados.", flush=True)
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    page.click("#open")
    expect(page.locator("#play")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    scene = page.locator("#stage").bounding_box()
    camera = page.locator("#cameraFeed").bounding_box()
    assert camera["y"] >= scene["y"] + scene["height"], (camera,scene)
    page.screenshot(path=OUT / "cafe-mobile.png", full_page=True)
    assert not errors, errors
    assert not bad, bad
    print("Desktop/mobile sem exceção JavaScript nem recursos HTTP com erro.", flush=True)
    browser.close()
