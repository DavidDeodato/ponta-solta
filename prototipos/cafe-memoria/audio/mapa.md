# Mapa de sons do Café da Estação

O arrasto da cadeira indica **quando voltar na memória**. A faixa amarela no encosto mostra **onde o casaco ficou**. O jogador precisa ouvir a pista e conferir a imagem para concluir o que aconteceu.

No café, os 11 clipes são **WAV mono, PCM de 16 bits**. O navegador distribui as fontes da cena entre os canais esquerdo e direito e ajusta o volume conforme a câmera se aproxima ou se afasta. Os sinais da interface ficam ao centro. A saída usa as caixas do computador ou fones estéreo. Os fones facilitam perceber a direção das fontes.

## Ambiente do café

**Tabela 1 — Sons do espaço.** A rua, as mesas e o balcão podem ser localizados pelo volume e pela direção. A aproximação muda o volume. Máquina e louça entram em intervalos próprios.

| Asset | Camada | Regime | Gatilho | Formato e dispositivo | Justificativa |
| --- | --- | --- | --- | --- | --- |
| [Conversas nas mesas](clipes/salao.wav) | Ambiente | Diegético | Em loop após a primeira interação no café. Fonte nas mesas laterais. | WAV · caixas ou fones | Dá presença aos clientes com vozes indistintas. |
| [Rua](clipes/rua.wav) | Ambiente | Diegético | Em loop após a primeira interação. Fonte do lado de fora da vidraça. | WAV · caixas ou fones | Separa a rua do salão. O trânsito ganha presença perto do vidro. |
| [Máquina de café](clipes/maquina.wav) | Efeito | Diegético | Ciclos temporizados de bomba e vapor no balcão. | WAV · caixas ou fones | Ajuda a localizar o balcão pelo som do preparo. |
| [Louça](clipes/louca.wav) | Efeito | Diegético | Batidas espaçadas no balcão, em temporizador próprio. | WAV · caixas ou fones | Marca o serviço em meio ao fundo contínuo. |

## Pista e ações na lembrança

**Tabela 2 — Sons ligados ao progresso.** Para destacar a pista, durante o arrasto o ambiente cai a 26% do ganho normal. Ao rever a cena, o retorno começa em 1,12 s e o atrito entra a 1,20 s.

| Asset | Camada | Regime | Gatilho | Formato e dispositivo | Justificativa |
| --- | --- | --- | --- | --- | --- |
| [Arrasto da cadeira](clipes/arrasto.wav) | Pista | Diegético | Quando a reprodução cruza 1,20 s e o rapaz começa a levantar. Fonte no pé da cadeira. | WAV · caixas ou fones | Dá ao jogador um momento exato para rever e comparar o encosto. |
| [Passos do rapaz](clipes/passos.wav) | Efeito | Diegético | Clipe de duas pisadas começa aos 2,00 s, à esquerda da mesa. | WAV · caixas ou fones | Marca a saída do rapaz enquanto o jogador observa a faixa. |
| [Tecido do casaco](clipes/tecido.wav) | Efeito | Diegético | Ao examinar o bolso depois de corrigir a posição do casaco. | WAV · caixas ou fones | Dá retorno imediato ao toque no bolso. |
| [Papel do recibo](clipes/papel.wav) | Efeito | Diegético | 360 ms depois do tecido, no mesmo ponto da cadeira. | WAV · caixas ou fones | Destaca o momento em que o comprovante aparece. |

## Retorno ao jogador

**Tabela 3 — Interface e falas.** Os sinais curtos confirmam ações. O recado e a Central fazem parte da história.

| Asset | Camada | Regime | Gatilho | Formato e dispositivo | Justificativa |
| --- | --- | --- | --- | --- | --- |
| [Janela fixada](clipes/janela.wav) | Interface | Não diegético | Ao fixar uma área com a palma ou o mouse. | WAV · caixas ou fones | Confirma que a área foi fixada e que a mão pode ser solta. |
| [Retorno da memória](clipes/retorno.wav) | Interface | Não diegético | Ao aceitar um pedido de retorno ou repetir o trecho após hipótese incorreta. | WAV · caixas ou fones | Confirma o retorno antes que o som da cadeira entre. |
| [Correção](clipes/correcao.wav) | Interface | Não diegético | Ao confirmar que o casaco ficou no encosto. | WAV · caixas ou fones | Indica que o bolso já pode ser examinado no 3D. |
| [Recado para a irmã](../../abertura-memoria/audio/recado.mp3) | Voz | Diegético | Toca na abertura do hospital e pode ser reouvido. | MP3 · caixas ou fones | A suspeita de estar sendo seguido aponta para o café. |
| Voz da Central | Voz | Diegético | Ao responder a um pedido, com a voz habilitada. A resposta também aparece em texto. | Áudio em tempo de execução · caixas ou fones | Confirma o momento pedido ou orienta a próxima comparação. |

Os gatilhos e as posições podem ser conferidos no [código da investigação](../main.js), na [abertura](../../abertura-memoria/abertura.js) e na [mixagem do café](mixer.js).

## Escuta e fontes

1. Ative o áudio no jogo e caminhe das mesas ao vidro e ao balcão. Confira como os sons mudam de intensidade ao longo do caminho.
2. Na reconstrução, peça para voltar à cadeira. Ouça o arrasto e compare a posição da faixa enquanto o rapaz se afasta.
3. Fixe uma janela, confirme a hipótese de que o casaco ficou no encosto e examine o bolso. A sequência de sons passa da interface para o tecido e o papel.

O [catálogo de escuta](index.html) reúne as amostras e uma mixagem de referência. Os dois [ambientes gravados](revisao-salao/fontes.md) foram usados no comparativo da apresentação. A versão jogável usa [o loop de conversas do café](clipes/salao.wav).

Os dois passos de tênis na cerâmica vêm de uma [gravação de sturmankin no Freesound](https://freesound.org/people/sturmankin/sounds/272157/), sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). O recorte de 1,53 a 3,13 s preserva o intervalo entre as duas pisadas.
