# Mascote gato-serpente (cat-snake)

Web Component sem dependências: `cat-snake.js`. A bancada para testar é `index.html` (abrir por servidor local, ex. Live Server).
Referência visual: `design/master.png`. O desenho do gato não muda sem o Felipe pedir.

## Como trabalhar aqui (poupar tokens)
- NÃO ler o `cat-snake.js` inteiro (~50 KB). Abrir só o bloco do problema: `STYLE`, `PARTS`, `POSES`, `SnakeRig`, `CatRig`, `CatSnake`.
- Mudança só visual: começar em `PARTS`/`POSES`. Evitar mexer em `SnakeRig`/`CatRig`.
- Depois de cada mudança: abrir `index.html` em navegador headless, screenshot da pose afetada, mostrar antes e depois.
- Um problema por vez, um commit por problema.

## Identidade (não mudar sem motivo)
- Pelo `#D45520` (degradê leve `#E0662C` → `#C94B1B`), creme `#FDEFD6`, contorno `#36140A`, cicatriz rosa `#EF8499`, cobra `#534E1E`, listras `#94883D`.
- Rosto: olho esquerdo = anel creme; olho direito FECHADO (linha creme) com cicatriz rosa diagonal; nariz = triângulo creme de ponta pra baixo com duas perninhas saindo (forma cheia, não um "x"); orelha com triângulo escuro dentro. O gato NÃO tem boca.
- Sem manchas de sombra; só degradê leve de cima pra baixo; contorno marrom em tudo.

## Princípios de movimento (não quebrar)
- Molas (`Spring`), nunca lerp/duração fixa nem salto. A mola guarda velocidade, então mudar o alvo no meio continua liso.
- Nada surge do nada (a língua desliza de dentro da boca).
- Susto: reage rápido, recupera devagar.
- `prefers-reduced-motion`: menos movimento, não zero. Pausa fora da tela e sem "pulo" ao voltar de outra aba.

## Poses
`lie`, `lie-top`, `sit-front`, `sit-back-down`, `sit-back-up`, `peek` (a pose `walk` foi removida de propósito).

## Pendências conhecidas
- [ ] Boca da cobra (`ln-thin` em `PARTS.snakeHead`) está longa demais; na master é uma curva curta perto do focinho.
- [ ] Troca de pose é instantânea (teleporta); falta transição suave.
- [ ] Possíveis saltos da cobra em `sit-back-up` (medidor da bancada marca acima de 25 px/quadro).
