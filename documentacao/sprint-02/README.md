# Sprint 02 — A investigação pelas memórias

[Apresentação da sprint](apresentacao.html). Para projetar os slides com os GIFs, abra [a apresentação no servidor local](http://127.0.0.1:8734/documentacao/sprint-02/apresentacao.html) e selecione **Apresentar**.

## Da entrevista ao Café da Estação

Na primeira versão, o jogador reagia a ocorrências estranhas durante uma entrevista de emprego. O retorno da apresentação apontou dois problemas: a entrevista dava pouco motivo para sustentar a improvisação e a troca de ocorrências mantinha a mesma tarefa a cada rodada. Na versão atual, cada lembrança pode esconder uma relação que o jogador precisa testar. Corrigir essa relação libera uma ação no cenário e muda o que ele consegue investigar em seguida. [Proposta anterior](../apresentacao.pdf)

O protagonista acorda no hospital sem lembrar de parte do dia. Um áudio enviado à irmã indica que ele suspeitava estar sendo seguido. No café, a Central combina fragmentos para reconstruir o episódio. Dentro da janela de comparação, o jogador vê o trecho preservado. Fora dela, vê a versão montada pela Central. O recibo no bolso do casaco encerra o trecho jogável e orienta a próxima investigação.

## O que está jogável

- **Abertura.** Sequência do hospital, do áudio e da chegada ao café.
- **Exploração.** Salão 3D, deslocamento e abertura da reconstrução.
- **Reconstrução.** Janela fixa sobre um detalhe, linha do tempo, zoom, comparação e escolha de hipótese.
- **Consequência.** A correção permanece ao retornar ao salão e libera a inspeção do bolso.

O trecho jogável é o protótipo previsto na unidade 07. A sessão com webcam mostra a interação com hardware solicitada na mesma atividade. [Descrição da atividade no Adalove](https://adalove.inteli.edu.br/academic-life)

![Abertura em quadros mostrando o hospital e o áudio enviado à irmã](evidencias/abertura.gif)

*Figura 1. Abertura da investigação. Captura da sequência jogável.*

![Deslocamento pelo salão 3D rumo à cadeira do café](evidencias/exploracao.gif)

*Figura 2. Exploração do café. Captura do protótipo.*

## Como a comparação funciona

O jogador fixa a janela no encosto. Ao repetir o instante em que a cadeira arrasta e o rapaz se levanta, vê a faixa amarela subir com ele na montagem. Dentro da janela, a faixa permanece no encosto. O arrasto localiza o momento da lembrança. A imagem permite decidir onde ficou o casaco. Ao corrigir a associação e voltar ao salão, o jogador pode examinar o bolso.

![No trecho original a faixa permanece na cadeira enquanto o rapaz se levanta na montagem](evidencias/casaco.gif)

*Figura 3. Comparação no momento em que o rapaz levanta. Captura da reconstrução.*

[Ver a comparação no instante da escolha](evidencias/depois.jpg). Na [sequência até o recibo](evidencias/ate-o-recibo.gif), o comando de demonstração retorna ao arrasto.

## Testes e ajustes

### Webcam e controle da lembrança

Os pontos da mão são calculados no navegador e usados para posicionar as luvas na cena. A palma fixa a janela. Uma pinça deslocada lateralmente muda o instante e duas pinças aproximam ou afastam a imagem.

Em uma sessão com webcam física, o zoom chegou a **220%** enquanto a cena permanecia em **0,5 s**. Em outro trecho da mesma sessão, uma pinça avançou a lembrança de **0,0 s a 1,9 s** com o zoom em **100%**. Os valores foram lidos na interface durante a gravação. Taxa de acerto, perdas de rastreamento e desempenho em outras condições exigem sessões adicionais.

![As duas luvas virtuais afastam-se enquanto a interface marca zoom de 220 por cento](evidencias/zoom.jpg)

*Figura 4. Zoom com webcam física. Captura da sessão de 30/11 com a prévia da câmera ocultada.*

![Luvas na cena durante a troca entre zoom com duas mãos e deslocamento da linha do tempo](evidencias/gestos.gif)

*Figura 5. Gestos durante uma sessão com webcam física. A prévia da câmera foi removida da captura.*

### Separação dos gestos e janela fixa

Na troca do zoom para a linha do tempo, soltar uma pinça podia deixar a outra comandar a cena. A versão atual aguarda a liberação das duas. Um ensaio com pontos de mão controlados verifica essa transição e a perda temporária da mão no quadro. Também foi corrigida a instrução que reaparecia ao clicar fora do recorte com a hipótese já aberta. [Teste automatizado dos gestos](../../prototipos/cafe-memoria/testar-gestos.py)

[Ver a falha de instrução](evidencias/falha-instrucao.gif) · [Ver a instrução corrigida](evidencias/instrucao-corrigida.jpg)

### Busca de um instante pela voz

A Central pode receber um pedido para retornar a um trecho, como o momento em que a cadeira arrasta. O ensaio da interface verificou o salto até **1,1 s** com microfone virtual e respostas de transcrição e interpretação controladas. Em separado, a transcrição e a interpretação foram exercitadas pelo serviço. O tempo entre uma fala espontânea e a mudança na cena ainda precisa ser medido. [Tela do ensaio](evidencias/voz-quadro.jpg) · [Verificador do serviço](../../prototipos/cafe-memoria/central/verificar.py)

### Resultado da escolha

O ensaio automatizado percorre a exploração, abre a reconstrução, fixa a janela com o mouse e testa as duas respostas sobre o casaco. A hipótese incorreta mantém a investigação aberta. A correta permite voltar ao salão e obter o recibo. Os testes de navegador passaram no Chrome em 30/11. [Roteiro do teste](../../prototipos/cafe-memoria/verificar.py)

## Referências e direção visual

- **Her Story.** Buscar trechos de uma conversa inspirou a consulta a instantes pelo que acontece neles. No café, o som da cadeira serve para localizar o trecho em que o rapaz se levanta. [Her Story](https://www.herstorygame.com/about/)
- **IMMORTALITY.** O corte entre trechos a partir de um detalhe visível inspirou a comparação da mesma faixa em duas versões da cena. [Half Mermaid](https://store.steampowered.com/app/1350200/IMMORTALITY/)
- **Before Your Eyes.** A webcam como entrada para percorrer uma história inspirou o uso das mãos para controlar a investigação. [GoodbyeWorld Games](https://store.steampowered.com/app/1082430/Before_Your_Eyes/)

[![Moodboard com silhuetas angulares, cassete e paleta ameixa, violeta, lilás, creme e coral](evidencias/moodboard-jogo.jpg)](evidencias/moodboard-jogo.jpg)

*Figura 6. Direção visual de Ponta Solta. Arte do menu e estudos da marca.*

[![Moodboard com enquadramento, planta do salão e captura do café com a faixa amarela](evidencias/moodboard-cafe.jpg)](evidencias/moodboard-cafe.jpg)

*Figura 7. Estudo do Café da Estação. A cadeira fica entre o jogador e o balcão, e a faixa amarela destaca a pista no cenário.*

## Reproduzir os testes

Use as [instruções da raiz](../../README.md#como-jogar) para rodar o jogo. O [laboratório de rastreamento](http://127.0.0.1:8734/prototipos/cafe-memoria/rastreio.html) mostra os pontos da mão e as luvas. No [modo de apresentação](http://127.0.0.1:8734/prototipos/cafe-memoria/?apresentar=1), o botão **Usar a frase acima** permite repetir a navegação até o arrasto da cadeira. Para reproduzir os ensaios de navegador, use Python com Playwright e Chrome instalado.

```sh
python -m pip install playwright
python prototipos/abertura-memoria/testar.py
python prototipos/cafe-memoria/verificar.py
python prototipos/cafe-memoria/testar-gestos.py
```

O cenário usa [Three.js](../../demo/assets/three-LICENSE.txt). O rastreamento usa [MediaPipe Hands 0.4.1675469240](../../prototipos/cafe-memoria/hands/LICENSE.txt), distribuído com o protótipo.

## Próximos testes

Observar uma pessoa jogar sem indicação do casaco e registrar quando ela nota a inconsistência, que pista usa para justificar a hipótese e se consegue chegar ao recibo. Repetir os gestos com outra iluminação e anotar perdas de mão e trocas de comando involuntárias. No ensaio de voz, medir do fim de um pedido espontâneo até a mudança visível e testar um pedido para um acontecimento ausente.
