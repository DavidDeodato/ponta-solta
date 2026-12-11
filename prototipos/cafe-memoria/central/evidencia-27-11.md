# Comandos e voz da Central do café

Em 27 de novembro, o teste enviou texto e áudio à API local em `127.0.0.1:8771`. O interpretador usou o GPT-6 Luna com o catálogo de fragmentos disponíveis em cada pedido. Quatro pedidos por texto verificaram as seguintes respostas e durações do envio até a resposta HTTP completa.

| Pedido | Resultado | Duração |
| --- | --- | ---: |
| “Rebobina até o momento em que a cadeira fez barulho.” | Voltar ao arrasto da cadeira | 2.853 ms |
| “De onde você tirou essa faixa amarela?” | Mostrar a origem da faixa | 1.220 ms |
| “Volta até o copo quebrar no balcão.” | Inconclusivo, evento ausente | 937 ms |
| “Mostra a origem da faixa amarela.” em uma sessão com somente o arrasto disponível | Inconclusivo, pista ainda bloqueada | 1.181 ms |

O Cadu gerou no notebook um WAV de 1,89 segundo em 231 ms. O serviço de transcrição levou 1.549 ms e devolveu “Repete quando ele levanta.”. A interpretação desse texto levou outros 1.425 ms e retornou `reproduzir/levantar`. Nesse ensaio a entrada foi uma gravação sintética. As medições terminam na resposta HTTP e a latência até a mudança na tela ainda exige medição com o jogo aberto.

A origem local da página recebeu o cabeçalho CORS esperado. Uma origem externa recebeu HTTP 403. O verificador terminou com código 0. Após reiniciar o processo para deixá-lo independente da conversa, uma nova consulta a `GET /api/status` retornou `ok: true`, `modelo: gpt-6-luna`, `transcritor: gpt-4o-mini-transcribe` e `voz: true`.

[Servidor e limites da API](server.py) · [Verificador reproduzível](verificar.py)
