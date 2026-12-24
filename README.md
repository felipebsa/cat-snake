# Catolho.py

[Português](README.pt-BR.md)

2D mascot of an orange cat with a snake for a tail, built as a Web Component in plain JavaScript. No dependencies: a single file (`cat-snake.js`) with the SVG drawing and the animation. It appears on my [technical portfolio](https://felipebsa.com.br/tecnico/).

See it live: [felipebsa.github.io/cat-snake](https://felipebsa.github.io/cat-snake/).

![Mascot lying down, with the snake raised](design/master.png)

## Run the test bench

The `index.html` page shows the mascot in the middle of a white background and lets you change the pose, mirror it, and change the size and theme.

Open it through a local server (`cat-snake.js` is a module and doesn't load if you open the file directly):

```bash
python -m http.server
```

Then go to `http://localhost:8000`. In VS Code you can also use the Live Server extension.

## Use it on another site

```html
<script type="module" src="./cat-snake.js"></script>
<cat-snake pose="lie" style="width: 320px"></cat-snake>
```

## Poses

| Pose | How it looks |
|---|---|
| `lie` | Lying down, with the snake hanging |
| `lie-top` | Lying down without going past the edge, good for sitting on top of text or a card |
| `sit-front` | Sitting, facing forward |
| `sit-back-down` | Sitting, seen from behind, snake on the floor |
| `sit-back-up` | Sitting, seen from behind, snake going up |
| `peek` | Peeking over the edge of a box |

## Attributes

- `pose`: one of the poses above.
- `facing="left"`: mirrors the body and the snake.
- `theme="dark"`: snake colors and outline made for dark backgrounds.
- `size="small"` or `"normal"`: level of detail. The default is `auto`.
- `static`: turns the animation off.
- `flat`: flat colors, no gradient.
- `decorativo`: ignores the mouse and clicks, and is hidden from screen readers.
- `snake="idle follow explore click"`: snake behaviors (swaying in place, head following the mouse, body changing shape, reacting to a click).

## JavaScript

```js
const cat = document.querySelector("cat-snake");

cat.setPose("sit-front");
cat.lookAt(event.clientX, event.clientY);
cat.startle();

document.addEventListener("catsnake:click", (e) => {
  console.log(e.detail.part); // "cat" or "snake"
});
```

## Where to change the code

In `cat-snake.js`, the blocks are: `STYLE` (colors), `PARTS` (heads), `POSES` (each pose), `SnakeRig` (the snake), `CatRig` (the cat) and `CatSnake` (the element). To change only the look, start with `PARTS` and `POSES`. The drawing rules are in `CLAUDE.md` (in Portuguese).

## Status

In development. Still to do:

- [ ] finish the `sit-front`, `sit-back-down` and `sit-back-up` poses
- [ ] smooth transition when changing poses (today it is instant)
- [ ] standing still pose
