"""Recebe gravações da página local e grava na pasta de evidências."""
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from secrets import token_hex

PORT = 8739
ORIGINS = {"http://127.0.0.1:8734", f"http://127.0.0.1:{PORT}"}
OUTPUT = Path(__file__).resolve().parent / "evidencias"
ROOT = Path(__file__).resolve().parents[2]


class Recorder(SimpleHTTPRequestHandler):
    def headers(self, code, content_type="text/plain; charset=utf-8"):
        self.send_response(code)
        origin = self.headers.get("Origin")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Content-Type", content_type)
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        origin = self.headers.get("Origin")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "POST")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path != "/gravacao" or self.headers.get("Origin") not in ORIGINS:
            self.headers(403)
            return
        size = self.headers.get("Content-Length", "")
        if not size.isdecimal() or not 1024 <= int(size) <= 35_000_000:
            self.headers(413)
            return
        self.connection.settimeout(20)
        clip = self.rfile.read(int(size))
        if len(clip) != int(size) or not clip.startswith(b"GIF89a") or clip[-1:] != b";":
            self.headers(415)
            return
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        name = f"webcam-gestos-{stamp}-{token_hex(2)}.gif"
        OUTPUT.mkdir(parents=True, exist_ok=True)
        target = OUTPUT / name
        temporary = target.with_suffix(".part")
        temporary.write_bytes(clip)
        temporary.replace(target)
        self.headers(201)
        self.wfile.write(name.encode())


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), partial(Recorder, directory=ROOT)).serve_forever()
