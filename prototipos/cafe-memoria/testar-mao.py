"""Roda o MediaPipe Hands sobre uma imagem de referência via câmera virtual do Chrome."""
import json
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright


HERE = Path(__file__).resolve().parent
SOURCE = HERE.parents[1] / "identidade-visual" / "revisao-apresentacao" / "aceno.png"
URL = "http://127.0.0.1:8734/prototipos/cafe-memoria/"


def create_input(output):
    # Alterna uma mão visível com uma cena vazia. O Chrome repete o vídeo.
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-loop", "1", "-framerate", "7", "-i", str(SOURCE),
        "-f", "lavfi", "-i", "color=c=gray:s=640x360:r=7",
        "-filter_complex",
        "[0:v]crop=1056:594:580:100,scale=640:360,setsar=1,format=yuv420p,"
        "trim=duration=7,setpts=PTS-STARTPTS[a];"
        "[1:v]trim=duration=5,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0",
        "-pix_fmt", "yuv420p", "-f", "yuv4mpegpipe", str(output)
    ], check=True)


with tempfile.TemporaryDirectory() as workspace, sync_playwright() as playwright:
    fixture = Path(workspace) / "aceno.y4m"
    create_input(fixture)
    browser = playwright.chromium.launch(channel="chrome", args=[
        "--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + str(fixture),
    ])
    page = browser.new_page(viewport={"width": 1366, "height": 768}, permissions=["camera"])
    exceptions = []
    page.on("pageerror", lambda error: exceptions.append(str(error)))
    page.goto(URL)
    page.click("#open")
    page.click("#camera")
    # Nenhum clique no cenário. Só os pontos reconhecidos pela rede podem fixar a janela.
    page.wait_for_function(
        "document.querySelector('#lens').getBoundingClientRect().width > 0 && "
        "Number(document.querySelector('#person').dataset.frames || 0) > 1",
        timeout=90000)
    position = page.locator("#lens").bounding_box()
    page.wait_for_function("document.querySelector('#hand').getBoundingClientRect().width === 0", timeout=55000)
    retained = page.locator("#lens").bounding_box()
    assert retained and all(abs(retained[key] - position[key]) < 2 for key in ("x", "y")), (position, retained)
    page.click("#camera")
    page.wait_for_function("!document.querySelector('#selfie').srcObject")
    assert not exceptions, exceptions
    print(json.dumps({"entrada": "aceno.png e intervalo vazio via câmera virtual", "x": round(position["x"]),
                      "y": round(position["y"]), "janela_fixa_apos_retirar_mao": True,
                      "camera_desligada": True, "excecoes_browser": exceptions}, ensure_ascii=False))
    browser.close()
