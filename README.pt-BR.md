# Catolho.py

[English](README.md)

Mascote 2D de um gato laranja com uma cobra no lugar do rabo, feito como Web Component em JavaScript puro. Sem dependências: um arquivo só (`cat-snake.js`) com o desenho em SVG e a animação. Ele aparece no meu [portfólio técnico](https://felipebsa.com.br/tecnico/).

Veja no ar: [felipebsa.github.io/cat-snake](https://felipebsa.github.io/cat-snake/).

![Mascote deitado, com a cobra levantada](design/master.png)

## Rodar a bancada de testes

A página `index.html` mostra o mascote no centro de um fundo branco e deixa trocar de pose, espelhar, mudar o tamanho e o tema.

Abra por um servidor local (o `cat-snake.js` é módulo e não carrega abrindo o arquivo direto):

```bash
python -m http.server
```

Depois acesse `http://localhost:8000`. No VS Code também dá pra usar a extensão Live Server.

## Usar em outro site

```html
<script type="module" src="./cat-snake.js"></script>
<cat-snake pose="lie" style="width: 320px"></cat-snake>
```

## Poses

| Pose | Como fica |
|---|---|
| `lie` | Deitado, com a cobra pendurada |
| `lie-top` | Deitado sem passar da borda, bom pra ficar em cima de texto ou card |
| `sit-front` | Sentado de frente |
| `sit-back-down` | Sentado de costas, cobra no chão |
| `sit-back-up` | Sentado de costas, cobra subindo |
| `peek` | Espiando por cima da borda de uma caixa |

## Atributos

- `pose`: uma das poses acima.
- `facing="left"`: espelha o corpo e a cobra.
- `theme="dark"`: cores da cobra e contorno pensados pra fundo escuro.
- `size="small"` ou `"normal"`: nível de detalhe. O padrão é `auto`.
- `static`: desliga a animação.
- `flat`: cores chapadas, sem degradê.
- `decorativo`: ignora o mouse e o clique, e fica escondido pra leitores de tela.
- `snake="idle follow explore click"`: comportamentos da cobra (parada ondulando, cabeça seguindo o mouse, corpo mudando de forma, reação ao clique).

## JavaScript

```js
const gato = document.querySelector("cat-snake");

gato.setPose("sit-front");
gato.lookAt(event.clientX, event.clientY);
gato.startle(); // susto

document.addEventListener("catsnake:click", (e) => {
  console.log(e.detail.part); // "cat" ou "snake"
});
```

## Onde mexer no código

No `cat-snake.js`, os blocos são: `STYLE` (cores), `PARTS` (cabeças), `POSES` (cada pose), `SnakeRig` (a cobra), `CatRig` (o gato) e `CatSnake` (o elemento). Pra mudar só o visual, comece por `PARTS` e `POSES`. As regras do desenho ficam no `CLAUDE.md`.

## Status

Em desenvolvimento. Falta:

- [ ] terminar as poses `sit-front`, `sit-back-down` e `sit-back-up`
- [ ] transição suave na troca de pose (hoje ela é instantânea)
- [ ] pose em pé parada
