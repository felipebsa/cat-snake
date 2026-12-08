# Mascote gato-serpente (cat-snake)

Web Component sem dependências: `cat-snake.js`. A bancada para testar é `index.html` (abrir por servidor local, ex. Live Server).
Referência visual: `design/master.png`. O desenho do gato não muda sem o Felipe pedir.

## Como trabalhar aqui (poupar tokens)
- NÃO ler o `cat-snake.js` inteiro (~50 KB). Abrir só o bloco do problema: `STYLE`, `PARTS`, `POSES`, `SnakeRig`, `CatRig`, `CatSnake`.
- Mudança só visual: começar em `PARTS`/`POSES`. Evitar mexer em `SnakeRig`/`CatRig`.
- Depois de cada mudança: abrir `index.html` em navegador headless, screenshot da pose afetada, mostrar antes e depois.
- Um problema por vez, um commit por problema.
- Mexeu no movimento da cobra: rodar `node ferramentas/foto.mjs medir` antes e depois. Esperado: 0 quiques, 0 cabeça no gato, solavancos ~0-1 por pose.
- Defeitos que o Felipe grava (tecla G na bancada) ficam em `gravacoes/` (fora do git); `foto.mjs rever` monta 12 quadros de uma gravação.

## Regras da cobra (já corrigidas, não voltar atrás)
- O pescoço olha pro mouse só até o limite calculado antes (`lookLimit`); nunca "olhar e depois desfazer".
- Toda forma nova (sorteio, susto) e o caminho até ela passam por `valid`, que confere a cabeça inteira (`headClear`), não só a ponta.
- Balanço e onda perto do gato diminuem por mola (`safeS`), nunca desligam de uma vez.
- A forma de descanso ("casa") usa sorteio com semente fixa: sai sempre igual.

## Identidade (não mudar sem motivo)
- Pelo `#EC5D22` (degradê leve `#F06427` → `#E5561D`), creme `#FCF3E6`, contorno `#210503`, cicatriz rosa `#FCABBA`, cobra `#6A622A`, listras `#ACA354`.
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
- [ ] Poses inacabadas, ainda com várias coisas para mexer: `sit-front` (3), `sit-back-down` (4) e `sit-back-up` (5). Não considerar prontas.
- [ ] Troca de pose é instantânea (teleporta); falta transição suave.
