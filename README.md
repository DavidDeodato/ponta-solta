# Ponta Solta

[**Jogar no navegador**](https://pontasolta.vercel.app/) · [Guia e dicas](documentacao/guia-de-jogo.md) · [Testes em WebXR](documentacao/validacao-webxr.md) · [Roteiro com spoilers](documentacao/roteiro-narrativo.md)

[![Menu de Ponta Solta com a fachada do café, o reflexo de Téo e a opção Iniciar jogo](documentacao/imagens/campanha/menu.jpg)](https://pontasolta.vercel.app/)

Téo acorda no hospital depois de uma agressão. Ao lado do leito, a irmã deixou o celular dela. Na última mensagem que enviou antes de desaparecer, Téo diz que um rapaz o seguiu na saída do café. O que aconteceu entre o recado e a chegada ao hospital?

A Central usa fragmentos de memória para reconstruir aquele dia. Quando falta informação, ela preenche as lacunas e pode errar. Cabe ao jogador comparar a cena com os registros preservados e descobrir o que de fato aconteceu.

[Treinar na bancada](https://pontasolta.vercel.app/prototipos/hospital/index.html?slice=treino&maos=lab) · Encaixe o cartucho cinza para experimentar a fita, a lupa e o caderno antes da investigação.

## Começar uma partida

Abra [Ponta Solta](https://pontasolta.vercel.app/) e selecione **Iniciar jogo**. Escolha um perfil para retomar a campanha no mesmo navegador ou selecione **Jogar sem salvar**. No hospital, ouça o recado no telefone e acompanhe a médica até a sala de reconstrução.

| Controle | PC | Meta Quest |
| --- | --- | --- |
| Começar | Abrir os olhos | Entrar em VR |
| Andar e olhar | WASD e arraste do mouse | Analógico esquerdo para andar e direito para virar |
| Pegar e examinar | Clique no objeto | Aproxime a mão e segure o botão lateral |
| Acionar um botão | Clique | Toque com a ponta do indicador |
| Pular a abertura | Esc | Botão A do controle direito |

## Quatro memórias para investigar

Cada imagem abre a respectiva cena. Para explorar os trechos separadamente, escolha **Vertical slice** no menu.

Use a **fita** para rever um instante, a **lupa** para examinar um detalhe e o **caderno** para comparar pistas. Ao concluir uma memória, as anotações ficam disponíveis nas seguintes. Com um perfil local, essas páginas também podem ser consultadas ao retomar a campanha no mesmo navegador.

| 01 · Café da Estação | 02 · Galeria da Estação |
| --- | --- |
| [![A lupa sobre a mesa 4 e a fita do tempo](documentacao/imagens/campanha/cafe.jpg)](https://pontasolta.vercel.app/prototipos/cafe-memoria/vr.html) | [![Prensa, gravador de duas pistas e guarda-volumes](documentacao/imagens/campanha/galeria.jpg)](https://pontasolta.vercel.app/prototipos/galeria/index.html?fase=galeria) |
| **Quem levou a maleta?** Volte a fita e examine a alça com a lupa. O caderno reúne dez pistas e três falhas da reconstrução. | **Quem falou primeiro?** Alinhe as batidas da prensa em duas gravações para reconstituir a ordem das falas. |

| 03 · Corredor de serviço | 04 · Escada de serviço |
| --- | --- |
| [![Posto de serviço e vidro embaçado ao lado da porta](documentacao/imagens/campanha/corredor.jpg)](https://pontasolta.vercel.app/prototipos/galeria/index.html?fase=corredor) | [![Duas teclas de luz permitem rever o patamar da escada](documentacao/imagens/campanha/escada.jpg)](https://pontasolta.vercel.app/prototipos/galeria/index.html?fase=escada) |
| **Quem entrou no corredor?** Limpe o vidro e observe o reflexo ao trocar o canal do rádio. | **Quem estava ali quando a luz voltou?** Compare os dois instantes no patamar e localize o documento. |

Cada memória tem oito minutos. No café, a contagem começa ao aceitar a investigação. Na Galeria, no Corredor e na Escada, o relógio começa depois da abertura de cada cena. Se o tempo acabar, restaure a cena e continue com as pistas que já reuniu. Para ver o efeito em 45 segundos, escolha [**Café sob pressão**](https://pontasolta.vercel.app/prototipos/cafe-memoria/vr.html?tensao=45). Também dá para [explorar sem relógio](https://pontasolta.vercel.app/prototipos/cafe-memoria/vr.html?tensao=0).

O [guia de jogo](documentacao/guia-de-jogo.md#dicas-sem-revelar-as-respostas) mostra em movimento como restaurar o café e comparar as fitas da Galeria. As soluções ficam recolhidas no fim da página.

## A rua da estação

[![Faixa de pedestres e fachada iluminada do Café da Estação vistas da calçada oposta](documentacao/imagens/campanha/rua.jpg)](https://pontasolta.vercel.app/prototipos/cafe-memoria/vr.html)

Procure a porta de vidro com a placa **Saída**. Clique no puxador ou encoste a mão nele no Quest. A faixa leva à calçada oposta. Os fragmentos coloridos marcam até onde a lembrança de Téo alcança. Para voltar, atravesse a rua e use a mesma porta.

## Executar localmente

Na raiz do repositório, com Python 3 instalado, execute o comando abaixo.

```sh
python -m http.server 8734 --bind 127.0.0.1
```

Abra [o menu local](http://127.0.0.1:8734/) no PC. No Quest, use o [endereço HTTPS do jogo](https://pontasolta.vercel.app/) no navegador do headset.

## Desenvolvimento e testes

Ponta Solta foi desenvolvido para o módulo de Experiências Imersivas do Inteli. A campanha usa Three.js e WebXR. O [relato dos testes em WebXR](documentacao/validacao-webxr.md) descreve a passagem entre o hospital e o café, a recuperação das pistas e a correção do relógio em sessão imersiva. Os resultados de emulação ainda precisam de confirmação no headset físico.

- [Sprint 03 · Modelagem e som do café](documentacao/sprint-03/README.md) · [Apresentação](documentacao/sprint-03/apresentacao/index.html) · [Mapa de sons](prototipos/cafe-memoria/audio/mapa.md)
- [Sprint 02 · Protótipo com webcam](documentacao/sprint-02/README.md) · [Investigação do casaco](prototipos/cafe-memoria/mecanica-sprint.md)
- [Proposta inicial de entrevista](documentacao/apresentacao.pdf) · [Protótipo do quarto](prototipos/quarto/README.md)
