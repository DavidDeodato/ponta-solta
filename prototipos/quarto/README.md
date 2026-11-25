# Antes da chamada

O jogador começa num quarto em 3D. Use **WASD** ou as **setas** para andar. Chegue perto do computador e aperte **E** para abrir a entrevista. Depois da chamada, volte ao quarto.

## Prévia no navegador

Na raiz do repositório, rode `python -m http.server 8734 --bind 127.0.0.1` e abra [o quarto](http://127.0.0.1:8734/prototipos/quarto/). Na sala de entrevista, clique em **Entrar na entrevista** e permita o uso da webcam. **Voltar ao quarto** encerra a chamada. O percurso do quarto à chamada e o retorno foram conferidos no Chrome com uma webcam simulada.

## Versão para PC

Abra esta pasta como projeto no Unity 6.6. No modo **Play**, o quarto é montado a partir de [Room.json](Assets/Resources/Room.json). A chamada nativa mostra a Lia e tenta abrir a webcam. **Esc** fecha a chamada. A importação e a compilação foram conferidas no Unity 6000.6.10f1. O teste em Play com webcam continua pendente.

O menu **GameObject → Ponta Solta → Abajur articulado** insere um abajur na cena. O Inspector tem controles para inclinar a haste e a cúpula e desligar a luz.
