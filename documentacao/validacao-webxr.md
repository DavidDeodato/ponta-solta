# Do hospital ao café e de volta em WebXR

Em *Ponta Solta*, o jogador encaixa um cartucho no hospital para entrar em uma lembrança. No teste com um Quest 3 emulado, foi possível investigar o Café da Estação, recuperar o progresso após o tempo esgotar e voltar à bancada **na mesma sessão de realidade virtual**.

## Entrada e controles

Em 12 de dezembro de 2026, o mesmo percurso foi executado uma vez em cada versão do jogo no Chrome, com dois controles simulados. O teste acompanhou a sessão, as mãos virtuais e as respostas do jogo em 14 pontos do percurso.

Na bancada, o botão lateral do controle esquerdo segurou o cartucho. Soltar o botão quando os dois sinais verdes apareceram abriu a lembrança. No café, o gatilho direito iniciou a investigação e o analógico esquerdo conduziu o jogador até a mesa.

![Mão esquerda com o cartucho alinhado ao leitor, dois sinais verdes e a instrução para soltar o botão lateral.](imagens/validacao-webxr/encaixe-do-cartucho.jpg)

**Figura 1 — Encaixe do cartucho.** Captura de *Ponta Solta*. O leitor confirma o alinhamento antes de o jogador soltar o objeto.

## Recuperação e retorno à bancada

Para simular uma interrupção perto do fim da investigação, o teste registrou previamente nove pistas e três falhas da lembrança após a entrada no café. Quando o tempo acabou, o indicador virtual direito acionou **Toque para restaurar**. O relógio voltou a 21 segundos e o jogo manteve as mesmas nove pistas e três falhas.

![Aviso de tempo esgotado sobre a mesa do café. O painel informa que nove pistas e três falhas serão mantidas e oferece a restauração.](imagens/validacao-webxr/restaurar-memoria.jpg)

**Figura 2 — Recuperação da lembrança.** Captura de *Ponta Solta*. Antes de confirmar, o jogador pode conferir o que será preservado.

Ao levantar a xícara com o botão lateral direito, o jogador obteve a décima pista. Uma única onda percorreu o salão. Após um giro de 101°, o botão **Voltar à sala** reapareceu no campo de visão dos dois olhos. Um toque levou à bancada, onde a mão esquerda pegou o próximo cartucho. Solto fora do leitor, o cartucho voltou à bandeja.

## Quanto tempo o jogador teve?

O teste configurou um limite curto de 21 segundos. O relógio do navegador mediu o intervalo entre o início da contagem e o aviso de tempo esgotado. Durante a sessão imersiva, o navegador também enviou pedidos de desenho pela janela comum. O teste contou quantos desses pedidos desenharam o café uma segunda vez.

**Tabela 1 — Contagem de 21 segundos no café em realidade virtual**

| Medida | Antes da correção | Após a correção |
| --- | ---: | ---: |
| Tempo até o aviso | 11,851 s | 20,870 s |
| Diferença para o limite | 9,149 s | 0,130 s |
| Pedidos da janela que repetiram o desenho | 487 de 487 | 0 de 881 |

*Fonte: registros do navegador nas duas execuções de Ponta Solta em 12/12/2026.*

**Leitura da Tabela 1.** A versão anterior atualizava a cena pelos dois caminhos e adiantava o relógio. Com a correção, somente os quadros da sessão imersiva avançaram a contagem. O jogador teve cerca de **nove segundos a mais** para investigar.

## Alcance do teste

Na versão corrigida, o jogo registrou as duas mãos virtuais nos 14 pontos verificados. O primeiro quadro do hospital ainda carregava as mãos. Não houve perda de controle na troca de cenas. O teste cobriu a última pista e a recuperação do progresso preparado. A compreensão das instruções, o alcance dos botões e o conforto visual ainda precisam de avaliação com jogadores no Quest físico.
