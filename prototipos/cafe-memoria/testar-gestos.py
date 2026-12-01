"""Teste dos comandos com sequências controladas de pontos da mão."""
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


URL = "http://127.0.0.1:8734/prototipos/cafe-memoria/"
EVIDENCIAS = Path(__file__).resolve().parent / "evidencias"
# O vídeo usa câmera virtual. Este teste injeta pontos na saída do rastreador
# para repetir com precisão o movimento, a abertura da pinça e a perda da mão.
RASTREADOR = """
function sampleToHand([x,y,closed]) {
    const point = (dx,dy,z=0) => ({x:1-x+dx, y:y+dy, z});
    const hand = Array.from({length:21},() => point(0,0));
    hand[0] = point(0,.15);
    for (const tip of [8,12,16,20]) {
      const dx = (tip-14)*.013;
      hand[tip-3] = point(dx,.04);
      hand[tip-2] = point(dx,0);
      hand[tip-1] = point(dx,-.037);
      hand[tip] = point(dx,-.075);
    }
    hand[1] = point(-.052,.106);
    hand[2] = point(-.095,.09);
    hand[3] = point(-.122,.039);
    hand[4] = point(closed ? -.007 : -.15, closed ? 0 : -.025);
    if (closed) hand[8] = point(.007,0,-.03);
    return hand;
}
window.Hands = class {
  setOptions() {}
  onResults(callback) { this.callback = callback; }
  async send() {
    const samples = window.sampleHands ?? [];
    this.callback({multiHandLandmarks: samples.map(sampleToHand)});
  }
};
"""


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=[
        "--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
    ])
    page = browser.new_page(viewport={"width": 1366, "height": 768}, permissions=["camera"])
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/hands/hands.js", lambda route: route.fulfill(
        content_type="application/javascript", body=RASTREADOR
    ))
    page.goto(URL)
    page.locator("#open").click()
    box = page.locator("#stage").bounding_box()
    focus = page.locator("#world").evaluate("e => [Number(e.dataset.focusX), Number(e.dataset.focusY)]")
    page.mouse.click(box["width"] * focus[0], box["height"] * focus[1])
    expect(page.locator("#lens")).to_be_visible()
    lens_box = page.locator("#lens").bounding_box()
    page.locator("#camera").click()
    page.wait_for_function("Number(document.querySelector('#person').dataset.frames) >= 2")

    def hands(*values):
        frames = int(page.locator("#person").get_attribute("data-frames"))
        page.evaluate("values => { window.sampleHands = values; }", values)
        page.wait_for_function("frames => +document.querySelector('#person').dataset.frames >= frames + 2", arg=frames)

    stage = page.locator("#stage")
    time_control = page.locator("#scrub")
    zoom = page.locator("#zoomReset")
    glove_canvas = page.locator("#sceneGloves")
    hands([.36, .56, True])
    expect(glove_canvas).to_have_attribute("data-hands","1")
    expect(stage).to_have_attribute("data-gesture", "held")
    hands([.68, .56, True])
    expect(stage).to_have_attribute("data-gesture", "time")
    assert 2.9 < float(time_control.input_value()) < 3.2
    expect(page.locator("#choice")).to_be_visible()
    # A vertical movement of a single pinched hand does not switch to zoom.
    hands([.57, .30, True])
    assert 1.9 < float(time_control.input_value()) < 2.1
    expect(zoom).to_have_text("100%")
    hands([.57, .30, False])
    frozen = time_control.input_value()
    expect(stage).to_have_attribute("data-gesture", "")

    hands([.41, .52, True], [.62, .54, True])
    expect(glove_canvas).to_have_attribute("data-hands","2")
    expect(page.locator("#zoomGuide")).to_be_visible()
    # Detection order can flip. The separation still controls zoom.
    hands([.68, .54, True], [.365, .52, True])
    expect(stage).to_have_attribute("data-gesture", "zoom")
    assert 165 < int(zoom.inner_text().rstrip("%")) < 180
    assert time_control.input_value() == frozen
    magnified_focus = page.locator("#world").evaluate("e => [Number(e.dataset.focusX), Number(e.dataset.focusY)]")
    assert all(abs(before-after) < .003 for before,after in zip(focus,magnified_focus)), (focus,magnified_focus)
    page.screenshot(path=EVIDENCIAS / "luvas-na-cena-zoom-teste.png")
    hands([.61,.54,True])
    expect(page.locator("#zoomGuide")).to_be_hidden()
    hands([.80,.54,True])
    assert time_control.input_value() == frozen
    hands()
    expect(glove_canvas).to_have_attribute("data-hands","0")
    expect(stage).to_have_attribute("data-gesture", "")
    assert int(zoom.inner_text().rstrip("%")) > 165
    assert page.locator("#lens").bounding_box() == lens_box
    hands([.35,.52,True],[.68,.54,True])
    hands([.46,.52,True],[.575,.54,True])
    expect(zoom).to_have_text("100%")
    hands([.52,.60,False])
    page.locator("#zoomIn").click()
    expect(zoom).to_have_text("120%")
    zoom.click()
    expect(zoom).to_have_text("100%")
    page.locator("#return").click()
    expect(page.locator("#device")).to_have_text("Câmera desligada")

    page.set_viewport_size({"width":390,"height":844})
    page.reload()
    page.locator("#open").click()
    expect(zoom).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=EVIDENCIAS / "gestos-cafe-mobile.png", full_page=True)
    page.goto(URL+"?reconstrucao=1")
    expect(page.locator("body")).to_have_attribute("data-mode","reconstruir")
    expect(page.locator("#camera")).to_be_visible()
    assert not errors, errors
    print("Luvas na cena, tempo com uma mão, zoom com duas, soltura parcial, janela, controles e mobile: OK.")
    browser.close()
