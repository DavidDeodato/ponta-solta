# Mãos do Téo: malha, esqueleto e pegada

Este módulo substitui a luva de esferas (`cafe-memoria/luva-xr.js`) por uma mão anatômica de verdade. A mão tem um esqueleto no padrão do WebXR, e a pegada encaixa a mão no objeto e fecha os dedos até eles encostarem.

Para ver e testar, sirva a pasta `ponta-solta/` (por exemplo, `python -m http.server 8766`) e abra `http://127.0.0.1:8766/prototipos/maos/`.

## Arquivos

| arquivo | o que é |
|---|---|
| `mao-direita.json` | Malha da mão (cerca de 2.600 triângulos, estilo facetado do jogo), com cores por vértice (dorso, palma mais clara, unhas), pesos de pele e os 25 ossos. A mão esquerda é espelhada em tempo de execução. |
| `mao-xr.js` | `criarMao(lado)`. Monta o `SkinnedMesh` e a manga da jaqueta. Também traz as poses (`POSES`), o hand-tracking (`seguirXR`) e as posições das juntas. |
| `pegada.js` | `criarPegador(mao)` e `fecharAteTocar(...)`. Encaixa a mão no objeto e fecha cada dedo até encostar nas formas do objeto. |
| `maos-jogo.js` | Adaptador para o jogo, que troca a luva antiga sem reescrever a lógica de pinça e toque (veja abaixo). |
| `objetos.js` | Objetos de exemplo (celular, copo, maçaneta, caneta) com `userData.formas` e `userData.pegadas`. |
| `editor.js` | Edição direta no viewport do lab (arrastar mão e dedos, encostar, raio-x, desfazer). |
| `index.html` + `lab.js` | Laboratório: ver poses, montar a pegada de cada objeto e copiar o JSON. |
| `ferramentas/gerar_mao.py` | Gera `mao-direita.json`: SDF, marching cubes, decimação no Blender sem interface, pesos e cores. Rode de novo se mudar proporções ou espessuras. |

## Esqueleto

- Os ossos têm **os mesmos nomes das juntas do WebXR Hand**: `wrist`, `thumb-metacarpal`, …, `index-finger-phalanx-proximal`, …, `pinky-finger-tip`.
- Cada osso segue a convenção do WebXR: **−Z ao longo do osso** (em direção à ponta) e **+Y para o dorso**.
- Por isso o hand-tracking entra direto: a rotação de cada junta vira a rotação do osso (`mao.seguirXR(frame, source.hand, refSpace)`).
- Testei com juntas sintéticas no formato do WebXR. O erro foi de 0 mm na posição e menos de 0,02° na rotação, nas duas mãos.
- **Não testei em headset.**

### Pose

Uma pose é um objeto com um item por dedo:

```js
{ "index-finger": { f: [flexão MCP, PIP, DIP], a: abertura, g: 0 }, thumb: { f:[CMC, MCP, IP], a, g: giro }, ... }
```

- Os ângulos estão em radianos, e um valor positivo fecha o dedo em direção à palma.
- `a` afasta o dedo do médio.
- `g` gira o polegar.
- As poses prontas são `repouso`, `aberta`, `punho`, `pinca`, `apontar`, e também `cilindro` e `chapa`, que são pontos de partida para a pegada.
- Para trocar de pose: `mao.pose(POSES.pinca)` faz a transição suave (chame `mao.atualizar(dt)` a cada quadro), e `mao.poseImediata(...)` troca na hora.

## Pegada (o que cada objeto declara)

```js
objeto.userData.formas = [            // contato dos dedos, no espaço LOCAL do objeto (metros)
  { tipo: "caixa", centro: [0,0,0], meio: [.036,.004,.075], arredondado: .003 },
  { tipo: "cilindro", centro: [0,.05,0], raio: .0365, meiaAltura: .05, eixo: "y" },
  { tipo: "esfera", centro: [0,0,0], raio: .02 },
];
objeto.userData.pegadas = {
  lendo: { pos: [...], rot: [...], base: "chapa", fechar: "punho" },   // pulso da mão DIREITA no objeto
};
```

- **Os dedos se ajustam sozinhos.** A partir da pose `base`, cada dedo fecha em direção a `fechar` até encostar nas `formas` e depois enrola as pontas. Não é preciso desenhar a pose à mão para cada objeto.
- **Pose fixa.** Para algo específico (segurar um cartão entre dois dedos, por exemplo), marque no lab "ajustar cada dedo à mão". A pegada passa a ter uma `pose` fixa.
- **Mão esquerda.** Sem `esquerda`, ela usa a pegada da direita espelhada no eixo X do objeto. No lab, cada mão é editada separadamente: ao escolher a esquerda pela primeira vez, ela parte do espelho e ganha `esquerda: { pos, rot, pose? }` próprio. Depois disso, mexer numa mão não move a outra.
- **Calcular pos/rot sem quaternion.** `pegadaPor(palmaOlhaPara, dedosApontamPara, pontoDaPalma)` (em `objetos.js`) devolve `pos` e `rot` a partir de três direções.

### Editor direto (lab)

O lab é um editor visual em `editor.js`. Ele não tem atalhos: tudo é feito por modos e botões na barra de cima da cena.

- **✋ Dedos:** cada junta aparece como uma bolinha colorida, uma cor por dedo. Clique numa e arraste: a ponta do dedo segue o mouse e só aquela junta gira. A junta da base também abre para o lado. O painel "Junta selecionada" tem os controles dobrar, abrir e girar, mais "dobrar tudo" e os botões Encostar, Abrir e Fechar.
- **✥ Mover mão / ⟳ Girar mão:** arraste a mão.
- **🎥 Câmera:** qualquer arrasto mexe a câmera. Em qualquer modo, arrastar fora da mão também gira a câmera.
- **Botões:** Desfazer, Refazer, "Encostar todos os dedos" e "Abrir a mão". As opções "raio-x" e "dedo para ao encostar" ficam ligadas ou desligadas ali.
- **Limites:** as juntas têm limites anatômicos, então o dedo não dobra ao contrário.
- **Atravessar:** pontos vermelhos mostram onde algum dedo atravessa o objeto.

Cada edição salva sozinha no navegador (localStorage, por objeto). "Copiar TODAS as pegadas" gera o JSON de todos os objetos para colar em `objetos.js` ou no jogo.
### Como montar a pegada de um objeto novo

1. Adicione o objeto em `objetos.js` com as formas aproximadas e uma pegada inicial feita com `pegadaPor`.
2. No lab, escolha o objeto e ajuste o pulso (x, y, z e giros), a pose inicial, a pose limite e a folga.
3. Clique em "Copiar JSON" e cole em `userData.pegadas` do objeto no jogo.

## Ligando no hospital (sugestão; não mexi em `hospital/`)

Hoje `hospital.js` usa `createGlove` e desenha a luva com `glove.draw(points)`. A troca mínima é esta:

```js
import { criarMaosDoJogador } from "../maos/maos-jogo.js";
const maos = await criarMaosDoJogador(rig);          // depois de criar o rig

// no laço XR, para cada lado (no lugar de glove.fromController / glove.draw):
const m = maos[side];
if (!m.atualizar(frame, source, space, dt)) { perder(); continue; }
points.forEach((p, i) => p.copy(m.points[i]));       // mantém o código de pinça/toque que já existe
hand.pos.copy(m.pulso.position); hand.rot.copy(m.pulso.quaternion);
const pressionado = m.apertando;
```

Para pegar um objeto com a mão encaixando nele:

```js
celular.userData.formas = [...]; celular.userData.pegadas = { lendo: {...} };   // vindos do lab
m.segurar(celular, "lendo");   // ao pegar
m.soltar();                    // ao soltar
```

- **Enquanto segura,** `m.atualizar` coloca **o objeto** na posição da mão real, e a mão visual fica na pose da pegada.
- **Com hand-tracking,** os dedos reais deixam de mexer a malha enquanto ela segura algo. Isso evita que os dedos atravessem o objeto.
- **Integração com `pega-xr.js`:** o `seguir()` dele move o objeto por conta própria. Ao usar `m.segurar`, pule o `seguir()` daquele objeto, ou passe `m.pulso` para ele e deixe só a mão visual vir do pegador.

## Limites conhecidos

- No punho muito fechado aparecem pequenas dobras no dorso, perto dos nós. É uma limitação da deformação simples da pele. Melhora se você reduzir a flexão da pose ou aumentar a resolução no gerador.
- A pegada para pinçar objetos finos e planos (cartão, papel) precisa de uma `pose` feita à mão no lab.
- A luz do jogo precisa de `shadow.normalBias ≈ .0025`. Sem isso, a ponta do dedo faz sombra nela mesma e aparece uma mancha escura.
