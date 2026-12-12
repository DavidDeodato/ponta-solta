# Gravações do salão

| Opção | Gravação e licença | Trecho da prévia de alta qualidade |
| --- | --- | --- |
| Mesas do centro | [Snack Bar Ambience in São Paulo, Brazil, de missionariojose](https://freesound.org/people/missionariojose/sounds/268635/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1:08,0 a 1:27,2. [Prévia oficial MP3](https://cdn.freesound.org/previews/268/268635_191172-hq.mp3). |
| Padaria Bella Paulista | [Restaurant Atmosphere (crowded), de Félix Blume](https://freesound.org/people/felix.blume/sounds/422097/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 0:04,0 a 0:23,2. [Prévia oficial MP3](https://cdn.freesound.org/previews/422/422097_1661766-hq.mp3). |

Os dois trechos preservam a velocidade e o estéreo da captação. A emenda de 1,2 segundo fecha cada loop de 18 segundos. A filtragem reduz extremos abaixo de 100 Hz e acima de 5,6 kHz. Os dois ambientes têm o mesmo nível RMS de −27 dBFS, para a escolha refletir a textura das vozes.

Nas comparações, a mesma cadeira entra aos 1,20 s e o ambiente abaixa durante o atrito. A diferença RMS entre pista e fundo no trecho do arrasto ficou em 9,1 dB na opção A e 8,5 dB na B. Os picos dos dois testes ficaram abaixo de −8 dBFS. Os cinco players foram reproduzidos no Chrome com a rede desligada.

Para refazer os WAVs, salve as duas prévias como `fonte-lanchonete-sp.mp3` e `fonte-bella-paulista.mp3` nesta pasta e execute [preparar.py](preparar.py) com NumPy, SciPy e FFmpeg. O [comparativo](index.html) usa o mesmo arquivo de arrasto distribuído com o jogo.

## Ambiente da prévia VR

O salão usa o trecho de 1:00 a 1:48 da gravação de missionariojose, indicada acima. O arquivo `salao-distante.ogg` contém apenas o ambiente gravado. O preparo reduz graves abaixo de 110 Hz, suaviza agudos acima de 3,1 kHz e limita a dinâmica das vozes próximas. A pista `clipes/arrasto.wav` toca uma vez quando a cadeira começa a se mover no replay solicitado. O arquivo `escuta-cafe.wav` permanece no catálogo como demonstração dos efeitos.
