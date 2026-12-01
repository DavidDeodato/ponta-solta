"""Ensaio local com o serviço da Central em execução. Comando e transcrição usam a API."""
import io
import json
import time
import wave
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:8771"
ORIGEM = "http://127.0.0.1:8734"
ALVOS = ["arrasto", "faixa", "levantar"]


def chamar(rota, dados=None, mime="application/json"):
    if isinstance(dados, dict):
        dados = json.dumps(dados, ensure_ascii=False).encode()
    pedido = Request(BASE + rota, data=dados, headers={"Origin": ORIGEM, "Content-Type": mime})
    inicio = time.perf_counter()
    with urlopen(pedido, timeout=24) as resposta:
        corpo = resposta.read()
        assert resposta.headers["Access-Control-Allow-Origin"] == ORIGEM
        if resposta.headers.get_content_type() != "audio/wav":
            corpo = json.loads(corpo)
    return corpo, round((time.perf_counter() - inicio) * 1000)


def comando(texto, alvos, acao, alvo):
    resposta, ms = chamar("/api/comando", {"texto": texto, "contexto": {"desbloqueados": alvos}})
    print(json.dumps({"frase": texto, "resultado": resposta, "http_ms": ms}, ensure_ascii=True), flush=True)
    assert (resposta["acao"], resposta["alvo"], resposta["origem"]) == (acao, alvo, "modelo")


def main():
    status, _ = chamar("/api/status")
    assert status["voz"] and status["ok"]
    print(status, flush=True)
    try:
        urlopen(Request(BASE + "/api/status", headers={"Origin": "http://origem.invalid"}), timeout=5)
        raise AssertionError("Origem externa aceita")
    except HTTPError as exc:
        assert exc.code == 403
    comando("Rebobina até o momento em que a cadeira fez barulho.", ALVOS, "voltar", "arrasto")
    comando("De onde você tirou essa faixa amarela?", ALVOS, "origem", "faixa")
    comando("Volta até o copo quebrar no balcão.", ALVOS, "inconclusivo", "nenhum")
    comando("Mostra a origem da faixa amarela.", ["arrasto"], "inconclusivo", "nenhum")
    audio, tts_ms = chamar("/api/falar", {"texto": "Repete quando ele levanta."})
    with wave.open(io.BytesIO(audio)) as arquivo:
        duracao = round(arquivo.getnframes() / arquivo.getframerate(), 2)
    transcricao, asr_ms = chamar("/api/transcrever", audio, "audio/wav")
    print(json.dumps({"tts_ms": tts_ms, "audio_s": duracao, "asr_ms": asr_ms, **transcricao}), flush=True)
    comando(transcricao["texto"], ALVOS, "reproduzir", "levantar")


if __name__ == "__main__":
    main()
