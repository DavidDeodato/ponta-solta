# Ponta Solta

Você está numa entrevista de emprego por vídeo quando um portal abre atrás de você. A Lia pergunta se aquela parede sempre deu para outro lugar. O que você responder pode voltar mais tarde, quando ela tiver como conferir sua história.

Ponta Solta é um jogo desenvolvido para o módulo de Experiências Imersivas do Inteli. A webcam coloca o jogador dentro da cena. O objetivo é conseguir a vaga sustentando as próprias explicações ao longo da chamada.

A [apresentação do projeto](documentacao/apresentacao.pdf) reúne a proposta, as regras da entrevista e os dois protótipos.

## Como rodar

Com Python 3 instalado, execute na raiz do repositório:

```sh
python -m http.server 8734 --bind 127.0.0.1
```

1. Abra [a demo](http://127.0.0.1:8734/demo/) no Chrome ou no Edge com WebGL.
2. Clique em **Entrar na entrevista** e permita o uso da webcam.
3. Observe o portal, a caneca e as criaturas se alternarem a cada cinco segundos. **Próxima** avança a cena e **Pausar troca** dá tempo para observar o efeito.
4. Clique em **Testar eco**, acene e abaixe a mão. Uma cópia da imagem repete o gesto gravado.
5. Use **Salvar foto** para baixar um PNG da cena ou **Sair** para encerrar a chamada e desligar a câmera.

O [modo portal](http://127.0.0.1:8734/demo/?cena=portal) começa com a troca automática pausada. Clique no seu quadro para reposicionar o portal ou colocar a caneca sobre a mesa.

## O que dá para testar

- **Cena com webcam.** Portal, caneca e três criaturas em Three.js. O recorte da pessoa permite que o portal fique atrás do jogador. O eco e as falas da Lia são roteirizados. A câmera é processada no navegador.
- **Checagem de uma explicação.** No [teste do eco](http://127.0.0.1:8734/demo/eco.html), escolha o que dizer à Lia e depois o que aparece na imagem. A resposta muda conforme o resultado da checagem. Esse teste usa opções prontas e abre sem webcam.
- **Antes da chamada.** No [protótipo do quarto](http://127.0.0.1:8734/prototipos/quarto/), ande até o computador e aperte **E** para abrir a entrevista. O botão **Voltar ao quarto** encerra a chamada. Os detalhes da versão para PC estão no [guia do quarto](prototipos/quarto/README.md).

O [design da partida](documentacao/jogo.md) detalha a progressão, a suspeita e como os protótipos se encaixam. Conversa por voz e entrevista completa seguem em desenvolvimento.
