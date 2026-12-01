# Design da partida

Esta página registra a proposta inicial da entrevista. O jogo atual está descrito na [Sprint 02 — A investigação pelas memórias](sprint-02/README.md).

## A entrevista

A última etapa para conseguir a vaga acontece numa videochamada. Lia faz uma pergunta sobre o trabalho. Quando algo estranho aparece na câmera, o jogador precisa decidir o que dizer e se quer demonstrar o que acabou de afirmar.

Se disser que a câmera atrasa dois segundos, por exemplo, a Lia pode pedir um gesto novo. Ver esse mesmo gesto dois segundos depois sustenta a explicação. Ver a gravação de um gesto anterior levanta outra hipótese. Se a câmera cortar no meio, a checagem fica em aberto.

## Incidentes

Cada incidente tem uma condição de entrada, um conjunto de ações possíveis e um resultado que pode ser observado. O que aparece em uma rodada pode depender da dificuldade e do que aconteceu antes.

- **Criaturas.** Fagulha, Íris e Nox aparecem no quadro do candidato. A ideia é dar a cada uma reações próprias, como aproximar-se, esquivar-se ou imitar um gesto.
- **Objetos.** A caneca pode desaparecer e reaparecer. O intervalo entre as duas aparições pode virar uma previsão do jogador.
- **Efeitos na cena.** Um portal pode piscar ou abrir. O eco reproduz um trecho da imagem do candidato.

Na demo, a troca de incidentes acontece em ordem fixa para facilitar a demonstração. O controle de posição por clique ajuda a ajustar a cena ao enquadramento disponível.

## Checagem e suspeita

1. O jogador dá uma explicação ou admite que ainda não sabe o que aconteceu.
2. Lia retoma um detalhe que possa ser testado e propõe uma ação.
3. O jogo guarda a afirmação e o que apareceu na câmera, com o momento de cada evento.
4. Uma observação que sustenta a versão reduz a suspeita. Uma contradição demonstrada aumenta a suspeita. Se faltou imagem ou a observação não resolveu a dúvida, a suspeita fica como estava.

Na partida completa, a Lia pode retomar uma afirmação de outra rodada. A proposta é avaliar se o jogador chega ao fim com pouca suspeita e consegue sustentar uma previsão diante de uma observação nova. Os valores do placar e o limite de vitória ainda precisam de teste com jogadores.

## Implementação

- [Chamada](../demo/index.html) e [controles](../demo/demo.js). A interface exibe a câmera espelhada, as falas de Lia e os controles da demonstração.
- [Criaturas](../demo/creatures.js) e [efeitos da sala](../demo/room-events.js). A cena de Three.js é composta sobre a webcam. A posição do rosto orienta as criaturas. O recorte de pessoas permite que o portal seja ocultado pelo corpo do jogador.
- [Teste de checagem](../demo/eco.html). Duas explicações combinadas com três observações mostram como a mesma evidência pode mudar a próxima pergunta.
- [Antes da chamada](../prototipos/quarto/README.md). O jogador começa no quarto e entra na entrevista pelo computador. A prévia no navegador abre a mesma chamada da demo. A versão para PC está em teste.

Three.js é distribuído sob a licença [MIT](../demo/assets/three-LICENSE.txt). O rastreamento facial usa o classificador [pico](../demo/assets/cascade-LICENSE.txt). O recorte de pessoas usa [MediaPipe Selfie Segmentation](../demo/assets/segmentation/LICENSE.txt).

O próximo passo é ligar a checagem à câmera. O primeiro teste é comparar o horário e o gesto capturados ao vivo com o trecho reproduzido no eco. Isso permite conferir se o jogador entende por que Lia aceitou ou questionou a explicação.
