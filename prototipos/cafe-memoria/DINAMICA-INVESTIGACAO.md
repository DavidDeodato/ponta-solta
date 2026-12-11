# Dinâmica de investigação em VR · a fórmula das memórias

**PERGUNTA → PISTAS EM CORRENTE → 3 FALHAS DA MONTAGEM (lupa + fita) → CONCLUSÃO → GANCHO**

A Central reconstrói cada memória e preenche as lacunas com o que o Téo *sentia* (medo, pressa). Por isso a reconstrução tem erros. O jogador investiga a cena, prova os erros comparando com o fragmento original e entende o que aconteceu. A conclusão libera um objeto que aponta para a próxima memória.

## Regras de design

1. **Perguntas, não ordens.** O caderno mostra perguntas com lacunas (`Nome: ____`), nunca "faça X". A Central sempre explica o *porquê* de olhar algo.
2. **Pistas em corrente.** Cada pista é incompleta e serve de chave para outra (mesa 4 → comanda da mesa 4 → nome). Nenhuma é inútil e nenhuma resolve sozinha.
3. **Três falhas por memória**, de cinco tipos:
   - lugar errado;
   - pessoa inventada;
   - detalhe trocado;
   - ordem errada;
   - som errado.

   A lupa examina: se o detalhe está certo, mostra **✓ confere**; se é uma falha, a cena dá um glitch, o original aparece em ciano e a falha vai para o caderno.
4. **A fita e a lupa têm motivo para existir.** Elas servem para checar uma suspeita concreta, por exemplo quando a barista diz algo que contradiz a montagem.
5. **Errar não pune.** Uma conclusão errada é contestada com um argumento ("um assaltante não larga a própria maleta").
6. **Gancho.** A conclusão abre um objeto com lugar, hora e uma pergunta nova.

## Affordance em camadas (clara sem ser óbvia)

| Camada | Sinal | Quando |
|---|---|---|
| Tudo é pegável | Contorno dourado fraco e um "tic" na vibração | Só com a mão a menos de 40 cm |
| Tem informação | **Poeira de memória**: partículas finas subindo | Visível a 2–3 m. Some quando o jogador já examinou o objeto. |
| Pessoa que sabe algo | Ela **vira a cabeça e olha** para você e fala num balão | Quando você chega perto |
| Falha da Central | **Costura lilás**: pisca por meio segundo | A cada 6–9 s, sutil |
| Ferramentas | Dourado forte (Fita) e ciano (lupa) | Sempre |

As cores são fixas: **dourado** = agir, **ciano** = verdade/original, **lilás** = Central/montagem.

## Feedback

| Evento | Resposta |
|---|---|
| Pegar | Vibração e som |
| Examinar uma pista (segurar 0,5 s) | Etiqueta "+ Comanda da mesa 4" que **voa até o caderno**, sino e vibração |
| Caderno com novidade | A capa brilha e a mão esquerda vibra |
| Lupa mirando | Anel de progresso; depois "✓ confere" ou "FALHA!" |
| Pergunta resolvida | ✓ verde, lacunas preenchidas à mão (azul) |

**Dicas em níveis**, sem nunca travar:
1. aos 40 s, a Central sugere um *porquê*;
2. aos 80 s, a poeira do objeto certo fica forte;
3. aos 120 s, aparece uma trilha dourada no chão.

## Caderno do Téo (no pulso esquerdo)

Fechado, é um caderninho de couro no pulso. Ao levar a mão esquerda para perto dos olhos, **ele abre** em duas páginas.

- **Esquerda:** a última nota da Central e as perguntas com lacunas.
- **Direita:** a contagem `Falhas da Central x/3`, as pistas anotadas e os botões de resposta, que você **toca com o dedo** da mão direita.

## Café da Estação

**Pergunta:** *"acho que o cara do café veio atrás de mim"*: por que ele te seguiria?

| Pista | Onde | Serve para |
|---|---|---|
| Xícara "Téo" | Mesa 7 | Saber qual era a sua mesa; é o tutorial de pegar e ler |
| Plaquinha "4" | Mesa do rapaz | Chave para achar a comanda |
| Comanda "Mesa 4 · Rafael · 15:38" | Trilho de comandas no balcão | Nome (com a plaquinha 4) e o horário |
| Crachá "Manutenção · Estação" | Chão, embaixo da cadeira dele | Trabalho |
| Barista: *"o nome tá na comanda"* / *"largou tudo na mesa"* | Atrás do balcão; olha para você | Leva à comanda e **contradiz a Central** |
| Original: quem pega a maleta é **você** | Lupa na mesa 4, fita depois de 4,6 s | Quem levou a maleta |

**Falhas:**
- a maleta: na montagem ele leva; no original fica na mesa;
- o homem na janela: no original não há ninguém (era o medo);
- o relógio: marca 17h, mas eram 15h40.

**Conclusão (no caderno):** "Queria a maleta de volta". As outras opções são contestadas.

**Revelação:** abrir os fechos e levantar a tampa mostra as ordens de serviço do portão de carga e um recibo.

**Gancho:** o verso do recibo diz **Galeria da Estação · armário 12 · 17h**.

## Próximas memórias (mesma fórmula)

| Memória | Pergunta | Variação da ferramenta | Falhas | Gancho |
|---|---|---|---|---|
| Galeria | Rafael te ameaçou? | **Ouvir**: a prensa de chaves serve de relógio | Chamado antes do áudio · fala trocada · armário 21 em vez de 12 | Envelope no armário 12 |
| Corredor | Quem te seguiu? | **Reflexo**: lupa no vidro | Rafael no lugar do Mauro · porta fechada · rádio tocando música | Escada de serviço |
| Escada | Quem empurrou, quem salvou? | **Separar dois instantes** na fita | Uma figura no lugar de duas · celular no chão · luz acesa | Placa solta e volta ao hospital |

## Arquivos

| Arquivo | O que faz |
|---|---|
| `investigacao.js` | Fórmula, caderno, lupa, fita, dicas e falhas |
| `cena-cafe.js` | Pistas da cena, relógio, vulto, barista |
| `testemunha.js` | Rafael, a maleta e o fantasma do Téo |
| `fisica.js` | Pegar, jogar e quebrar |
| `sons-memoria.js` | Sons |

## Testar no PC

Abra `vr.html` e clique para começar.
- Clique num objeto para segurar; clique de novo para jogá-lo.
- Arraste a bola da fita.
- Clique na lupa para segurá-la (mira no centro da tela); clique no vazio para soltar.
- O caderno fica no canto da tela; clique numa resposta.
- Clique na maleta para abrir os fechos, levantar a tampa e pegar o recibo; clique no recibo para virar.
