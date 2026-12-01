# Ponta Solta

Ponta Solta é um jogo de investigação desenvolvido para o módulo de Experiências Imersivas do Inteli. Após acordar no hospital com lacunas na memória, o protagonista refaz o caminho que percorreu naquele dia. No Café da Estação, a Central monta uma versão do que aconteceu. Ao comparar essa montagem com trechos preservados da lembrança, o jogador pode corrigir a cena e recuperar uma pista.

**Entrega atual:** [Sprint 02 — abertura e Café da Estação](documentacao/sprint-02/README.md). A documentação reúne o protótipo, as referências, as capturas e os resultados dos testes.

[![Tela inicial de Ponta Solta com a cidade e a opção Iniciar jogo](documentacao/sprint-02/evidencias/menu.jpg)](documentacao/sprint-02/README.md)

## Como jogar

Na raiz do repositório, inicie um servidor local com Python 3.

```sh
python -m http.server 8734 --bind 127.0.0.1
```

1. Abra [o menu do jogo](http://127.0.0.1:8734/) no Chrome ou Edge com WebGL e selecione **Iniciar jogo**. A abertura leva ao café. Também é possível [abrir o café diretamente](http://127.0.0.1:8734/prototipos/cafe-memoria/).
2. Explore com **WASD** ou as setas. Arraste a cena para olhar ao redor. Selecione **Abrir reconstrução** para investigar a lembrança.
3. Marque o encosto com um clique ou ative a webcam e sustente a palma sobre o ponto. Use a linha do tempo para rever o trecho. Com a câmera, uma pinça arrasta o tempo e duas ajustam o zoom. Solte as duas antes de voltar ao controle do tempo.
4. Compare a faixa amarela na montagem e no fragmento original. Registre a hipótese, volte ao 3D e examine o bolso do casaco.

A câmera é opcional. A reconstrução tem controles de reprodução e zoom na interface. O [guia da sprint](documentacao/sprint-02/README.md#reproduzir-os-testes) descreve o modo de apresentação e os ensaios com a Central.

## Histórico

A [proposta de entrevista por vídeo](documentacao/apresentacao.pdf) e o [protótipo do quarto](prototipos/quarto/README.md) registram a primeira etapa do projeto.
