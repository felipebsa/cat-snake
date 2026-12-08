/**
 * <cat-snake> — Mascote Gato-Serpente 2D
 * ------------------------------------------------------------
 * Web Component sem dependências. Funciona em HTML puro e em React.
 *
 *   <script type="module" src="cat-snake.js"></script>
 *   <cat-snake pose="lie"></cat-snake>
 *
 * Atributos:
 *   pose     "lie" (deitado, o desenho original) | "lie-top" (deitado sem passar da borda)
 *            | "sit-front" (sentado) | "sit-back-down" / "sit-back-up" (de costas, cobra no chão / subindo)
 *            | "peek" (espiando de dentro de uma caixa: só cabeça + patas na borda)
 *   facing   "right" (padrão) | "left"  → espelha o corpo, o rosto continua igual
 *   size     "auto" (padrão: vira small abaixo de 150px) | "small" | "normal"
 *   snake    comportamentos da cobra, separados por espaço:
 *            "idle follow explore click"  (padrão: todos)
 *              idle    → ondula/respira parada
 *              follow  → a CABEÇA vira um pouco pro mouse
 *              explore → o CORPO inteiro muda de posição sozinho
 *              click   → susto ao clicar
 *   static   se presente, não anima
 *   flat     se presente, tira os degradês (cores 100% chapadas)
 *   decorativo  se presente: ignora mouse/toque (pointer-events: none), sem cursor
 *            pointer, sem reação de clique e com aria-hidden="true". Pode ficar
 *            colado em botões/links sem atrapalhar. A cobra ainda segue o mouse.
 *   theme    "dark" → cobra/listras mais claras + contorno externo fino e claro
 *            (pra fundos verde-escuros). Sem o atributo = tema claro (padrão).
 *
 * API JS:  el.setPose(nome) · el.lookAt(clientX, clientY) · el.startle()
 * Evento:  'catsnake:click'  { detail: { part: 'cat' | 'snake' } }
 * Cores:   cat-snake { --cs-fur: #D45520; }  (ver STYLE)
 *
 * Seções do arquivo (pra editar com IA, mexa só na seção certa):
 *   1. STYLE     paleta e classes
 *   2. PARTS     arte reutilizável (cabeça do gato, cabeça da cobra)
 *   3. POSES     corpo de cada pose + config da cobra
 *   4. SnakeRig  cobra: esqueleto + "modos" de forma + desenho afinado
 *   5. CatRig    gato: respiração, cabeça, piscada, orelhas
 *   6. CatSnake  o Web Component
 */

/* ============================================================
 * 1. STYLE — paleta tirada do desenho original
 * ============================================================ */
const STYLE = `
:host {
  display: inline-block;
  width: 320px;
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
  --cs-fur:       #EC5D22;  /* laranja do gato                 */
  --cs-fur-top:   #F06427;  /* degradê do pelo (em cima)       */
  --cs-fur-bottom:#E5561D;  /* degradê do pelo (embaixo)       */
  --cs-cream:     #FCF3E6;  /* marcas, patas, olho             */
  --cs-line:      #210503;  /* contorno                        */
  --cs-pink:      #FCABBA;  /* cicatriz                        */
  --cs-snake:     #6A622A;  /* cobra                           */
  --cs-stripe:    #ACA354;  /* listras da cobra                */
  --cs-snake-top: #6F682E;  /* degradê da cobra                */
  --cs-tongue:    #C9485C;  /* língua                          */
  --cs-ear:       #7C260F;  /* triângulo dentro da orelha      */
  --cs-rim:       #F2EEE3;  /* contorno externo (só theme=dark) */
  --cs-rim-opacity: 0.35;
}
/* ---- tema escuro: cobra mais clara + contorno externo fino e claro ---- */
:host([theme="dark"]) {
  --cs-snake:     #807838;
  --cs-snake-top: #878040;
  --cs-stripe:    #C2BA6A;
}
:host([theme="dark"]) [data-part="root"] { filter: url(#__ID__-rim); }
svg { width: 100%; height: auto; display: block; overflow: visible; }
[data-hit] { cursor: pointer; }
:host([decorativo]) { pointer-events: none; }
:host([decorativo]) [data-hit] { cursor: inherit; }
.fur   { fill: url(#__ID__-fur); }
.furu  { fill: url(#__ID__-furu); }   /* corpo/patas: degradê contínuo da pose */
:host([flat]) .fur, :host([flat]) .furu { fill: var(--cs-fur); }
.cream { fill: var(--cs-cream); }
.pink  { fill: var(--cs-pink); }
.dark  { fill: var(--cs-line); }
.dark-ear { fill: var(--cs-ear); }
.ln    { stroke: var(--cs-line); stroke-width: 4.4; stroke-linejoin: round; stroke-linecap: round; }
.ln-o  { fill: none; stroke: var(--cs-line); stroke-width: 4.4; stroke-linejoin: round; stroke-linecap: round; }
.ln-thin { fill: none; stroke: var(--cs-line); stroke-width: 2.6; stroke-linecap: round; }
.face  { fill: none; stroke: var(--cs-cream); stroke-linecap: round; stroke-linejoin: round; }
.snk   { fill: url(#__ID__-snk); }
:host([flat]) .snk { fill: var(--cs-snake); }
.snk-stripe { fill: var(--cs-stripe); }
.leg   { fill: none; stroke: url(#__ID__-furu); stroke-linecap: round; stroke-linejoin: round; }
:host([flat]) .leg { stroke: var(--cs-fur); }
.leg-o { fill: none; stroke: var(--cs-line); stroke-linecap: round; stroke-linejoin: round; }
/* ---- modo pequeno (automático abaixo de ~150px, ou size="small") ---- */
svg[data-small] .ln, svg[data-small] .ln-o { stroke-width: 8; }
svg[data-small] .ln-thin, svg[data-small] .detail { display: none; }
svg[data-small] .face { stroke-width: 8; }
svg[data-small] .nose { stroke: var(--cs-cream); stroke-width: 4; stroke-linejoin: round; }
svg[data-small] .tongue { stroke-width: 5; }
.tongue { fill: none; stroke: var(--cs-tongue); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
`;

/* ============================================================
 * 2. PARTS
 * ============================================================ */
const PARTS = {
  /** Cabeça de frente (traçada da master). Pivô do pescoço em (236, 200). */
  headFront: {
    pivot: [236, 200],
    earLeftPivot: [199, 126.1],
    earRightPivot: [275.4, 126.1],
    blinkY: 165.1,
    svg: `
      <g data-part="ear-left">
        <path class="fur ln" d="M 181.1 145.2 C 176.9 127.3 175.8 102.3 179.7 88.2 Q 181.1 85.3 184.7 86.3 C 199 92.1 214.5 106.4 224.7 117.8 L 200.2 138 Z"/>
        <path class="dark-ear" d="M 190.9 101.7 C 197.2 106.1 205 114.8 210.4 121.1 L 198.4 119.6 L 198.4 128.5 L 190.1 135.9 C 188.3 123.7 188.9 110.6 190.9 101.7 Z"/>
      </g>
      <g data-part="ear-right">
        <path class="fur ln" d="M 293 145.8 C 297.4 128.5 296.8 101.1 293.9 88.7 Q 292.7 85.8 289.4 86.5 C 276 92.1 263.4 104.6 249.7 118 L 274.2 138 Z"/>
        <path class="dark-ear" d="M 283.7 101.7 C 277.2 106.1 270 114.8 265.2 121.9 L 276 120.1 L 275.4 129.5 L 283.7 136.9 C 285.2 123.7 285.2 110.6 283.7 101.7 Z"/>
      </g>
      <path class="fur ln" data-part="skull" d="M 180.5 144.6 C 185.9 138 191.9 132.1 199 128.5 L 198.5 121.1 L 207.6 124 C 212.7 121.3 218.1 119.6 224.3 118.2 L 233.4 108.5 L 236 118 L 248.4 108.5 L 248.9 118.5 C 255.1 119.6 261.1 121.3 265.8 124 L 275.8 121.9 L 275.4 129.5 C 281.9 133.9 287.9 139.8 292.7 146.4 L 301 149.4 L 296.2 156.2 L 305.8 165.7 L 296.2 172 L 301.6 177.2 L 295.6 179.8 L 288.5 183.4 C 276.6 195.3 256.3 208.2 229.4 208.2 C 210.4 208.2 195.4 201.9 184.7 194.7 L 176.3 183.6 L 179 179.8 L 170.4 176.2 L 176.6 170.3 L 167.4 164.9 L 176.9 156.5 L 172.2 150.2 Z"/>
      <g data-part="face">
        <g data-part="eye-left">
          <circle class="face" cx="209.5" cy="165.1" r="12" stroke-width="5"/>
        </g>
        <path class="cream nose" data-part="nose" d="M 233.9 176.2 L 246.5 176.2 Q 248.9 176.5 247.6 178.1 L 244.1 181.6 L 248.2 185.3 Q 249.4 187.8 247 187.9 L 240.1 184.8 L 233.4 187.9 Q 231 187.8 231.9 185.5 L 236.1 181.6 L 232.7 178.1 Q 231.5 176.5 233.9 176.2 Z"/>
        <g data-part="eye-right">
          <path class="face" stroke-width="4" d="M 254.5 165.5 Q 270 163.8 285.9 163.3"/>
          <path class="pink" data-part="scar" d="M 265.2 139.5 C 270 144 276 171.4 276.1 187 C 273.6 186.4 266.4 157.1 265 141 Q 264.6 139.2 265.2 139.5 Z"/>
        </g>
      </g>`,
  },

  /** Cabeça de costas (sem rosto). Mesmo pivô/orelhas da headFront. */
  headBack: {
    svg: `
      <g data-part="ear-left">
        <path class="fur ln" d="M 181.1 145.2 C 176.9 127.3 175.8 102.3 179.7 88.2 Q 181.1 85.3 184.7 86.3 C 199 92.1 214.5 106.4 224.7 117.8 L 200.2 138 Z"/>
      </g>
      <g data-part="ear-right">
        <path class="fur ln" d="M 293 145.8 C 297.4 128.5 296.8 101.1 293.9 88.7 Q 292.7 85.8 289.4 86.5 C 276 92.1 263.4 104.6 249.7 118 L 274.2 138 Z"/>
      </g>
      <path class="fur ln" data-part="skull" d="M 180.5 144.6 C 185.9 138 191.9 132.1 199 128.5 L 198.5 121.1 L 207.6 124 C 212.7 121.3 218.1 119.6 224.3 118.2 L 233.4 108.5 L 236 118 L 248.4 108.5 L 248.9 118.5 C 255.1 119.6 261.1 121.3 265.8 124 L 275.8 121.9 L 275.4 129.5 C 281.9 133.9 287.9 139.8 292.7 146.4 L 301 149.4 L 296.2 156.2 L 305.8 165.7 L 296.2 172 L 301.6 177.2 L 295.6 179.8 L 288.5 183.4 C 276.6 195.3 256.3 208.2 229.4 208.2 C 210.4 208.2 195.4 201.9 184.7 194.7 L 176.3 183.6 L 179 179.8 L 170.4 176.2 L 176.6 170.3 L 167.4 164.9 L 176.9 156.5 L 172.2 150.2 Z"/>
      <g data-part="face"></g>`,
  },

  /** Cabeça da cobra apontando pra +x, nuca em (0,0). */
  snakeHead: `
    <g data-part="tongue" transform="translate(-24 0)">
      <path class="tongue" d="M44 9 L58 9 L65 4 M58 9 L65 14"/>
    </g>
    <path class="snk" d="M -9 -13.5 Q -2.4 -13.8 2.7 -15.6 C 8.6 -16.6 14.6 -16 23.9 -14.3 C 37.8 -11.7 50.6 -1.6 50.6 7.3 C 50.6 16.2 38.4 21.5 26.5 21.5 C 16.6 21.5 11.3 16.7 1.3 15.4 Q -3.7 13.5 -9 13.7 Z"/>
    <path class="ln-o" d="M -9 -13.5 Q -2.4 -13.8 2.7 -15.6 C 8.6 -16.6 14.6 -16 23.9 -14.3 C 37.8 -11.7 50.6 -1.6 50.6 7.3 C 50.6 16.2 38.4 21.5 26.5 21.5 C 16.6 21.5 11.3 16.7 1.3 15.4 Q -3.7 13.5 -9 13.7"/>
    <path class="ln-thin" d="M 16.2 11.7 C 22.3 15.6 31.8 19.4 39.5 17.4"/>
    <circle class="dark detail" cx="43.3" cy="7.6" r="1.7"/>
    <g data-part="snake-eye">
      <ellipse class="cream" cx="23.5" cy="-1.6" rx="7" ry="6.3" stroke="var(--cs-line)" stroke-width="2.2"/>
      <path class="dark" d="M23.5 -6.4 q2.6 4.8 0 9.6 q-2.6 -4.8 0 -9.6 Z"/>
    </g>`,
};

/* ============================================================
 * 3. POSES
 *   viewBox     área visível
 *   ground      y do chão (base da respiração)
 *   head        { x, y, scale, rot } onde fica o pescoço
 *   body        SVG atrás da cabeça
 *   front       SVG na frente da cabeça (opcional, ex: pata pendurada)
 *   under       SVG atrás do corpo (opcional)
 *   clipBelow   true = esconde tudo que passar abaixo de y = ground (usado no "peek")
 *   snake       base, ângulo, segmentos, larguras, curvatura de repouso,
 *               limites (bounds) e zonas proibidas (avoid) pra não encostar no gato
 * ============================================================ */
const POSES = {
  /* ---------- DEITADO (desenho original) ----------
   * O gato fica deitado numa "borda" em y = ground. Em um site, alinhe essa
   * linha com o topo de um card/div pra parecer que ele está deitado em cima. */
  lie: {
    viewBox: '0 20 404 320',
    ground: 152,
    ledge: 152,
    furSpan: [72, 236],   // faixa vertical do degradê do corpo
    head: { x: 318, y: 154, scale: 0.92, rot: -4 },
    under: `
      <path class="furu ln" data-part="paw-forward" d="M290 152 L292 134 C320 131 356 131 377 133 C393 135 398 147 391 152 Z"/>
      <path class="cream" d="M366 133 L370 140 L364 143 L372 147 L367 152 L391 152 C398 147 393 135 377 133 Z"/>
      <path class="ln-o" d="M292 134 C320 131 356 131 377 133 C393 135 398 147 391 152"/>
      <path class="ln-thin" d="M382 152 L383 145 M388 151 L389 146"/>`,
    body: `
      <path class="furu ln" data-part="torso" d="M290 152 L92 152 C66 152 58 128 66 110 C80 84 128 72 182 74 C228 76 258 92 280 108 L300 126 Z"/>
      <path class="ln-o" data-part="thigh" d="M76 149 C72 120 92 100 120 100 C148 100 164 120 160 149"/>
      <path class="cream" data-part="chest" d="M256 104 L244 114 L252 118 L238 126 L249 130 L236 139 L248 142 L240 152 L290 152 L290 106 Z"/>
      <g data-part="paw-back">
        <path class="cream" d="M136 152 C135 139 146 131 160 131 C175 131 183 141 181 152 Z"/>
        <path class="ln-o" d="M136 152 C135 139 146 131 160 131 C175 131 183 141 181 152"/>
        <path class="ln-thin" d="M164 152 L165 145 M172 152 L173 146"/>
      </g>
      <path class="furu" d="M62 112 L50 118 L62 124 L48 132 L64 136 L56 146 L72 146 L76 120 Z"/>
      <path class="ln-o" d="M66 110 L50 118 L62 124 L48 132 L64 136 L56 146 L70 147"/>`,
    front: `
      <g data-part="leg-hang" transform="translate(-16 0)">
        <path class="furu" d="M216 112 C208 132 212 168 222 196 C226 208 229 214 232 216 C238 228 254 230 260 219 C264 209 255 190 250 170 C245 150 248 128 246 110 Z"/>
        <path class="cream" d="M228 207 L234 213 L238 204 L243 212 L248 203 L253 211 L258 207 C263 211 262 223 254 228 C244 232 234 226 228 207 Z"/>
        <path class="ln-o" d="M214 124 C210 142 213 170 222 196 C226 208 229 214 232 216 C238 228 254 230 260 219 C264 209 255 190 250 170 C247 160 246 154 246 150"/>
        <path class="ln-thin" d="M241 228 L243 221 M249 228 L250 221"/>
      </g>`,
    snakeLayer: 'back',
    snake: {
      base: [82, 140],
      baseAngle: 2.45,
      segments: 18,
      segLen: 13,
      widthBase: 40,
      widthNeck: 26,
      rest: [0.05, 0, -0.05, -0.12, -0.18, -0.22, -0.24, -0.24, -0.22, -0.2, -0.17, -0.14, -0.1, -0.06, -0.02, 0.04, 0.08, 0.05],
      checkFrom: 4,
      bounds: [4, 60, 396, 340],
      // corpo não sobe na borda; a CABEÇA (últimos segmentos) fica sempre bem abaixo dela
      avoid: [{ rect: [56, 60, 400, 148] }, { rect: [192, 140, 252, 236] }, { rect: [0, 40, 404, 184], from: 13 }],
      ranges: { lean: [-0.5, 0.7], curl: [-1.5, 1.3], s: [-1, 1], neck: [-0.9, 0.9] },
    },
  },

  /* ---------- SENTADO DE FRENTE ---------- */
  'sit-front': {
    viewBox: '6 30 330 382',
    ground: 402,
    furSpan: [190, 402],
    head: { x: 236, y: 214, scale: 1, rot: 0 },
    body: `
      <path class="furu ln" data-part="haunch-right" d="M250 402 C246 362 264 334 289 336 C312 338 319 378 309 402 Z"/>
      <path class="furu ln" data-part="torso" d="M200 196 C194 244 186 292 184 334 C182 372 191 402 205 402 L277 402 C291 402 299 368 295 332 C291 290 282 244 274 196 Z"/>
      <path class="cream" data-part="chest" d="M206 200 L214 214 L207 219 L218 229 L210 234 L222 245 L216 251 L230 262 L236 276 L242 262 L256 251 L250 245 L262 234 L254 229 L265 219 L258 214 L268 200 Z"/>
      <path class="furu ln" data-part="haunch-left" d="M146 402 C133 352 156 299 203 299 C240 299 254 346 247 402 Z"/>
      <path class="furu" d="M150 366 L134 372 L148 378 L132 386 L148 390 L138 400 L156 400 L160 368 Z"/>
      <path class="ln-o" d="M145 365 L134 372 L148 378 L132 386 L148 390 L138 400 L150 401"/>
      <path class="ln-o" data-part="thigh" d="M164 400 C158 368 172 346 198 344"/>
      <g data-part="paw-back-left">
        <path class="cream" d="M166 402 C164 391 172 385 184 385 C196 385 203 392 201 402 Z"/>
        <path class="ln-o" d="M166 402 C164 391 172 385 184 385 C196 385 203 392 201 402"/>
        <path class="ln-thin" d="M181 402 L181 396 M190 402 L190 396"/>
      </g>
      <g data-part="paw-back-right">
        <path class="cream" d="M280 402 C278 391 286 385 297 385 C309 385 315 392 313 402 Z"/>
        <path class="ln-o" d="M280 402 C278 391 286 385 297 385 C309 385 315 392 313 402"/>
        <path class="ln-thin" d="M296 402 L296 396 M305 402 L305 396"/>
      </g>`,
    front: `
      <path class="furu" d="M211 270 C209 318 207 360 205 392 C203 400 206 402 212 402 L230 402 C238 402 238 398 235 392 C233 360 233 318 235 270 Z"/>
      <path class="cream" d="M205 380 L211 386 L215 377 L220 385 L225 376 L230 384 L234 378 L236 394 C238 400 236 402 230 402 L212 402 C205 402 203 398 205 380 Z"/>
      <path class="ln-o" d="M211 270 C209 318 207 360 205 392 C203 400 206 402 212 402 L230 402 C238 402 238 398 235 392 C233 360 233 318 235 270"/>
      <path class="ln-thin" d="M215 402 L215 395 M226 402 L226 395"/>
      <path class="furu" d="M247 270 C247 318 245 360 243 392 C241 400 244 402 250 402 L268 402 C276 402 276 398 273 392 C271 360 271 318 269 270 Z"/>
      <path class="cream" d="M243 380 L249 386 L253 377 L258 385 L263 376 L268 384 L272 378 L274 394 C276 400 274 402 268 402 L250 402 C243 402 241 398 243 380 Z"/>
      <path class="ln-o" d="M247 270 C247 318 245 360 243 392 C241 400 244 402 250 402 L268 402 C276 402 276 398 273 392 C271 360 271 318 269 270"/>
      <path class="ln-thin" d="M253 402 L253 395 M264 402 L264 395"/>`,
    snakeLayer: 'back',
    snake: {
      base: [172, 388],
      baseAngle: Math.PI,
      segments: 22,
      segLen: 12.5,
      widthBase: 38,
      widthNeck: 26,
      rest: [0, 0, 0, 0.12, 0.3, 0.42, 0.42, 0.3, 0.1, 0, 0, 0, 0, 0, 0, 0.3, 0.45, 0.45, 0.3, -0.05, -0.2, -0.15],
      checkFrom: 4,
      avoidFrom: 4,
      bounds: [8, 34, 334, 404],
      avoid: [{ circle: [236, 150, 84] }, { rect: [180, 190, 322, 402] }],
      ranges: { lean: [-0.45, 0.8], curl: [-1.9, 1.6], s: [-1.4, 1.4], neck: [-1.1, 1] },
    },
  },

};

/* ---------- SENTADO DE COSTAS ----------
 * Cabeça de costas (sem rosto). A cobra sai de baixo, no meio, e fica NA FRENTE do gato.
 *   sit-back-down: cobra deitada no chão, enrolando pro lado, cabeça levantada
 *   sit-back-up:   cobra subindo pelas costas do gato */
const SIT_BACK_BODY = `
  <path class="furu ln" data-part="torso" d="M202 196 C188 236 162 276 154 320 C146 362 150 396 170 402 L302 402 C322 396 326 362 318 320 C310 276 284 236 270 196 Z"/>
  <path class="ln-o" d="M172 398 C160 368 166 336 188 318"/>
  <path class="ln-o" d="M300 398 C312 368 306 336 284 318"/>
  <g data-part="paws-back">
    <path class="cream" d="M150 402 C148 392 156 386 167 386 C178 386 184 393 182 402 Z"/>
    <path class="ln-o" d="M150 402 C148 392 156 386 167 386 C178 386 184 393 182 402"/>
    <path class="cream" d="M290 402 C288 393 294 386 305 386 C316 386 324 392 322 402 Z"/>
    <path class="ln-o" d="M290 402 C288 393 294 386 305 386 C316 386 324 392 322 402"/>
  </g>`;
const SIT_BACK_TUFT = `
  <path class="furu" d="M218 400 L214 386 L224 390 L228 378 L236 388 L244 378 L248 390 L258 386 L254 400 Z"/>
  <path class="ln-o" d="M218 400 L214 386 L224 390 L228 378 L236 388 L244 378 L248 390 L258 386 L254 400"/>`;

POSES['sit-back-down'] = {
  viewBox: '6 30 440 382',
  ground: 402,
  furSpan: [190, 402],
  head: { x: 236, y: 214, scale: 1, rot: 0 },
  headPart: 'headBack',
  body: SIT_BACK_BODY,
  overSnake: SIT_BACK_TUFT,
  snakeLayer: 'front',
  snake: {
    base: [236, 386],
    baseAngle: 0,
    segments: 17,
    segLen: 12,
    widthBase: 30,
    widthNeck: 26,
    // curva em S rente ao chão (sobe, desce, sobe) e a cabeça levanta no final
    rest: [0, -0.1, -0.16, -0.1, 0.14, 0.28, 0.3, 0.12, -0.16, -0.3, -0.3, -0.12, -0.35, -0.6, -0.4, 0.55, 0.35],
    checkFrom: 3,
    bounds: [8, 296, 446, 410],
    avoid: [],
    ranges: { lean: [-0.06, 0.04], curl: [-0.3, 0.2], s: [-0.3, 0.3], neck: [-0.45, 0.5] },
  },
};

POSES['sit-back-up'] = {
  ...POSES['sit-back-down'],
  viewBox: '6 30 410 382',
  snake: {
    base: [236, 388],
    baseAngle: -Math.PI / 2,
    segments: 18,
    segLen: 12,
    widthBase: 30,
    widthNeck: 26,
    rest: [0, 0, 0.04, 0.06, 0.04, 0, -0.06, -0.1, -0.08, -0.02, 0.06, 0.14, 0.2, 0.2, 0.12, 0.02, -0.08, -0.1],
    checkFrom: 3,
    avoidFrom: 13,
    bounds: [8, 32, 414, 404],
    avoid: [{ circle: [236, 150, 84] }],
    ranges: { lean: [-0.7, 0.7], curl: [-1.3, 1.3], s: [-1.1, 1.1], neck: [-1, 1] },
  },
};

/* ---------- DEITADO SEM PASSAR DA BORDA ----------
 * Igual ao "lie", mas nada desce abaixo da borda: sem pata pendurada e a cobra fica
 * enrolada em cima/atrás do gato. Use em cima de texto/letras. */
POSES['lie-top'] = {
  ...POSES.lie,
  viewBox: '-4 -30 416 198',
  head: { x: 331.6, y: 152.6, scale: 1, rot: 0 },
  under: `
      <g data-part="paw-forward">
        <path class="cream ln" d="M 362.6 156.3 C 373.3 152.7 379.3 137.5 390.3 137.5 C 399.8 138.2 405.8 146.2 404.8 152.1 Q 403.8 157 397.2 157.3 L 369.8 157.5 Z"/>
        <path class="ln-thin" d="M 384.1 146.5 Q 386.5 149.7 385.5 156.3 M 393.9 146 Q 397 149.4 396.2 155.8"/>
      </g>`,
  body: `
      <path class="furu ln" data-part="torso" d="M 88.1 101.3 C 112.7 85.6 145.5 76.4 181.3 76.4 C 217.1 76.4 243.9 84.1 264.8 94.9 Q 269.2 96.4 273.7 94.9 L 276.7 152 L 199.2 153 L 94.8 153.6 L 68.7 149.4 L 72.4 143.8 L 59.7 143 L 66.4 131.8 L 56 125.6 L 70.2 118.4 L 64.2 113.9 L 76.9 109.8 L 71.8 99 Q 78.4 104.3 88.1 101.3 Z"/>
      <path class="cream" data-part="chest" d="M 258.1 96.1 L 262.5 102.3 L 251.4 114.7 L 257.3 118.4 L 249.1 127.4 L 267 133.3 L 278.2 136.3 L 275.2 95.5 Z"/>
      <path class="ln-o" data-part="thigh" d="M 82.1 150.9 C 77.6 123.6 103.7 99.3 132.1 99.3 C 156.7 99.3 172.6 115.4 172.6 131.5"/>
      <path class="ln-o" d="M 206.9 149.7 C 201.8 137.1 208.9 121.1 230.2 113.8"/>
      <g data-part="paw-back">
        <path class="cream ln" d="M 139.5 152.7 C 138 141.5 149.9 130.7 164.1 130.7 C 178.6 130.7 189 142.3 188 152.1 Q 187.2 155 184 155 L 143.2 155 Q 140 155 139.5 152.7 Z"/>
        <path class="ln-thin" d="M 165.8 142 Q 169 146 167.5 153.6 M 177.2 141.7 Q 181 146 179.5 153.6"/>
      </g>
      <g data-part="paw-front-rest">
        <path class="cream ln" d="M 228.7 152.7 C 227.5 141.5 239.1 131.8 252.1 131.8 C 265.5 131.8 276 141.5 275.7 152 Q 275.2 155.4 271.9 155.4 L 232.3 155.4 Q 229 155.1 228.7 152.7 Z"/>
        <path class="ln-thin" d="M 254.3 142.6 Q 258.2 146.8 256.7 154.2 M 265.5 142.6 Q 269.2 146.8 268.1 154.2"/>
      </g>`,
  front: '',
  snake: {
    base: [67.8, 122.1],
    baseAngle: 3.040,
    segments: 18,
    segLen: 10.37,
    widthBase: 28,
    widthNeck: 27,
    // repouso = o "C" da master
    rest: [0.000, 0.190, 0.255, 0.397, 0.191, 0.199, 0.232, 0.255, 0.169, 0.144, 0.163, 0.137, 0.147, 0.209, 0.186, 0.090, 0.100, 0.205],
    checkFrom: 3,
    avoidFrom: 12,   // o corpo pode passar atrás do gato; só a cabeça precisa ficar livre
    bounds: [-4, -32, 412, 152],
    avoid: [{ rect: [58, 76, 300, 160] }, { circle: [332, 108, 74] }],
    ranges: { lean: [-0.6, 0.7], curl: [-1.5, 1.2], s: [-1, 1], neck: [-0.9, 0.9] },
  },
};

/* ---------- ESPIANDO DE DENTRO DE UMA CAIXA ----------
 * Só a cabeça (de frente) e as duas patas da frente apoiadas na borda.
 * A BORDA é a linha y = ground = 250, que é exatamente a BASE do viewBox
 * ('150 60 330 190' → vai de y=60 até y=250). Tudo abaixo dela é cortado
 * (clipBelow), então a "caixa" é o próprio elemento do site: encoste a base do
 * <cat-snake> no topo de um card/div (bottom:100%) e ele parece sair de dentro.
 * A cobra nasce abaixo da borda, ao lado direito do gato, e fica olhando pra fora.
 * facing="left" põe a cobra do lado esquerdo. */
POSES.peek = {
  viewBox: '150 60 330 190',
  ground: 250,
  furSpan: [100, 250],
  clipBelow: true,
  noBreath: false,
  head: { x: 236, y: 238, scale: 1, rot: 0 },
  body: '',
  front: `
    <g data-part="paw-left">
      <path class="furu" d="M180 250 C178 241 182 234 190 232 L206 232 C214 234 218 241 216 250 Z"/>
      <path class="cream" d="M178 250 C176 238 185 229 198 229 C211 229 219 238 217 250 Z"/>
      <path class="ln-o" d="M178 250 C176 238 185 229 198 229 C211 229 219 238 217 250"/>
      <path class="ln-thin" d="M191 250 L191 242 M204 250 L204 242"/>
    </g>
    <g data-part="paw-right">
      <path class="cream" d="M255 250 C253 238 261 229 274 229 C287 229 296 238 294 250 Z"/>
      <path class="ln-o" d="M255 250 C253 238 261 229 274 229 C287 229 296 238 294 250"/>
      <path class="ln-thin" d="M268 250 L268 242 M281 250 L281 242"/>
    </g>`,
  snakeLayer: 'back',
  snake: {
    base: [338, 266],          // nasce escondida, abaixo da borda
    baseAngle: -Math.PI / 2,   // sobe
    segments: 14,
    segLen: 12,
    widthBase: 30,
    widthNeck: 26,
    rest: [0, 0.04, 0.08, 0.1, 0.08, 0.04, 0, -0.04, -0.06, -0.04, 0.06, 0.16, 0.22, 0.16],
    checkFrom: 4,              // os 4 primeiros segmentos ficam na "boca" da caixa
    avoidFrom: 2,
    bounds: [150, 62, 478, 252],
    avoid: [{ circle: [236, 190, 78] }, { rect: [170, 222, 302, 260] }],
    ranges: { lean: [-0.5, 0.75], curl: [-1.2, 1.2], s: [-1, 1], neck: [-1, 1] },
  },
};

/* ============================================================
 * 4. SnakeRig
 *   Esqueleto = corrente de segmentos a partir da base (cauda do gato).
 *   Forma = curvatura de repouso + 4 "modos" que mudam devagar sozinhos:
 *     lean (gira o corpo todo), curl (enrola), s (forma de S), neck (pescoço)
 *   + uma onda que viaja pelo corpo (ondulação de cobra).
 *   Cada forma nova é testada antes: se encostar no gato ou sair da área, é descartada.
 *   O mouse só gira a cabeça um pouco.
 * ============================================================ */
const TAU = Math.PI * 2;
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const MODES = ['lean', 'curl', 's', 'neck', 'side'];

/** Mola física (mantém velocidade quando o alvo muda no meio = movimento interrompível e vivo). */
class Spring {
  constructor(v = 0, k = 170, d = 26) { this.v = v; this.vel = 0; this.k = k; this.d = d; this.target = v; }
  step(dt) {
    if (!dt) { this.v = this.target; this.vel = 0; return this.v; }
    this.vel += (this.k * (this.target - this.v) - this.d * this.vel) * dt;
    this.v += this.vel * dt;
    return this.v;
  }
}
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

class SnakeRig {
  constructor(bodyLayer, headLayer, cfg) {
    this.cfg = cfg;
    const n = cfg.segments;
    this.n = n;
    // funções de forma de cada modo (quanto cada segmento dobra)
    const f = { lean: [], curl: [], s: [], neck: [], side: [] };
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      f.lean.push(i < 3 ? 1 / 3 : 0);
      f.curl.push(Math.sin(Math.PI * s));
      f.s.push(Math.sin(TAU * s) * (s > 0.15 ? 1 : 0));
      f.neck.push(s > 0.72 ? 1 : 0);
      // side: troca a forma de repouso pela forma "do outro lado" (cfg.alt), se existir
      f.side.push(cfg.alt ? (cfg.alt[i] ?? 0) - (cfg.rest[i] ?? 0) : 0);
    }
    for (const k of ['curl', 's', 'neck']) {
      const sum = f[k].reduce((a, b) => a + Math.abs(b), 0);
      f[k] = f[k].map((v) => v / sum);
    }
    this.f = f;
    this.amp = { lean: 0, curl: 0, s: 0, neck: 0, side: 0 };
    this.vel = { lean: 0, curl: 0, s: 0, neck: 0, side: 0 };
    this.goal = { lean: 0, curl: 0, s: 0, neck: 0, side: 0 };
    this.look = 0;        // giro da cabeça pro mouse (rad)
    // deriva: cada modo oscila devagar com 2 senos de fase aleatória (movimento orgânico contínuo)
    this.drift = MODES.filter((m) => m !== 'side').map((m) => ({ m, p1: rand(0, TAU), p2: rand(0, TAU), f1: rand(0.18, 0.32), f2: rand(0.07, 0.13) }));
    this.driftAmp = { lean: 0.07, curl: 0.22, s: 0.2, neck: 0.18 };
    this.home = { lean: 0, curl: 0, s: 0, neck: 0, side: 0 };
    this.mouse = null;    // [x,y] SVG
    this.shake = 0;
    this.flip = 1;        // 1 / -1 suavizado (cabeça virando de lado)
    this.lookS = new Spring(0, 26, 8.5);   // pescoço segue o mouse com leve inércia
    this.flipS = new Spring(1, 150, 22);
    this.pressS = new Spring(0, 600, 38);  // apertar a cobra: cabeça encolhe
    this.idleS = new Spring(1, 8, 5.7);    // deriva entra/sai em ~1 s quando fica parada/se mexe
    this.safeS = new Spring(1, 90, 19);    // quanto de deriva e onda cabe sem encostar (rápido, sem tranco)
    this.pressed = false;
    this.tongueT = -1;
    this.angles = new Float32Array(n);
    this.pts = Array.from({ length: n + 1 }, () => [0, 0]);

    bodyLayer.innerHTML = `
      <path class="snk" data-hit="snake"/>
      <path class="snk-stripe"/>
      <path class="ln-o"/>`;
    [this.pFill, this.pStripes, this.pLine] = bodyLayer.querySelectorAll('path');
    headLayer.innerHTML = `<g data-part="snake-head" data-hit="snake">${PARTS.snakeHead}</g>`;
    this.head = headLayer.querySelector('[data-part="snake-head"]');
    this.tongue = headLayer.querySelector('[data-part="tongue"]');

    // "casa": a forma válida mais parecida com o repouso (ponto de partida e de descanso)
    if (!this.valid(this.home)) {
      // sorteio com semente fixa: a casa sai sempre igual, toda vez que a página carrega
      const R = cfg.ranges; let best = null, bestN = Infinity, seed = 7;
      const sorteia = (a, b) => a + ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * (b - a);
      for (let i = 0; i < 600; i++) {
        const g = { side: 0 };
        for (const m of MODES) if (m !== 'side') g[m] = sorteia(R[m][0], R[m][1]) * (0.2 + 0.8 * i / 600);
        const norm = MODES.reduce((a, m) => a + (g[m] || 0) ** 2, 0);
        if (norm < bestN && this.valid(g)) { best = g; bestN = norm; }
      }
      if (best) this.home = best;
    }
    this.amp = { ...this.home };
    this.goal = { ...this.home };
  }

  /* forma → ângulos → pontos */
  solve(amp, t = 0, wave = 0, out = this.pts, angles = this.angles, look = 0) {
    const { rest, baseAngle, segLen } = this.cfg;
    const n = this.n;
    let a = baseAngle;
    let [x, y] = this.cfg.base;
    y += this.offsetY || 0;
    out[0][0] = x; out[0][1] = y;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      let k = rest[i] ?? 0;
      for (const m of MODES) k += (amp[m] || 0) * this.f[m][i];
      k += wave * Math.sin(t * 2.3 - i * 0.62) * 0.05 * s;
      k += this.shake * Math.sin(t * 40 + i) * 0.04;
      if (look && i >= n - 7) k += look * (i - (n - 8)) / 28; // pescoço vira pro alvo (soma = look)
      a += k;
      angles[i] = a;
      x += Math.cos(a) * segLen; y += Math.sin(a) * segLen;
      out[i + 1][0] = x; out[i + 1][1] = y;
    }
    return out;
  }

  width(s) {
    const { widthBase: wb, widthNeck: wn } = this.cfg;
    return wn + (wb - wn) * Math.pow(1 - s, 1.25);
  }

  /* a cabeça inteira (não só a nuca) fica fora do gato? O desenho vai ~50 à frente da nuca;
     um círculo no meio dele cobre o focinho. */
  headClear(pts, angles) {
    const tip = pts[this.n], a = angles[this.n - 1];
    const x = tip[0] + Math.cos(a) * 22, y = tip[1] + Math.sin(a) * 22, r = 20;
    for (const z of this.cfg.avoid || []) {
      if (z.circle && Math.hypot(x - z.circle[0], y - z.circle[1]) < z.circle[2] + r) return false;
      if (z.rect && x > z.rect[0] - r && x < z.rect[2] + r && y > z.rect[1] - r && y < z.rect[3] + r) return false;
    }
    return true;
  }

  /* a forma não encosta no gato e fica dentro da área? */
  valid(amp, t = 0, wave = 0) {
    const ang = this._tmpAng ??= new Float32Array(this.n);
    const pts = this.solve(amp, t, wave, this._tmpPts ??= this.pts.map((p) => [...p]), ang);
    if (!this.headClear(pts, ang)) return false;
    const { bounds: [x0, y0, x1, y1], avoid = [], checkFrom = 3, avoidFrom = 0 } = this.cfg;
    for (let i = checkFrom; i < pts.length; i++) {
      const [x, y] = pts[i];
      const r = this.width(i / this.n) / 2 + (i === pts.length - 1 ? 16 : 3);
      if (x < x0 + r || x > x1 - r || y < y0 + r || y > y1 - r) return false;
      for (const z of avoid) {
        if (i < (z.from ?? avoidFrom)) continue;
        if (z.circle) {
          const [cx, cy, cr] = z.circle;
          if (Math.hypot(x - cx, y - cy) < cr + r) return false;
        } else if (z.rect) {
          const [rx0, ry0, rx1, ry1] = z.rect;
          if (x > rx0 - r && x < rx1 + r && y > ry0 - r && y < ry1 + r) return false;
        }
      }
    }
    return true;
  }

  /* a ponta (cabeça) está livre? */
  tipOk(pts = this.pts) {
    const [x, y] = pts[this.n];
    const { bounds: [x0, y0, x1, y1], avoid = [] } = this.cfg;
    const r = 22;
    if (x < x0 + r || x > x1 - r || y < y0 + r || y > y1 - r) return false;
    for (const z of avoid) {
      if (z.circle && Math.hypot(x - z.circle[0], y - z.circle[1]) < z.circle[2] + r) return false;
      if (z.rect && x > z.rect[0] - r && x < z.rect[2] + r && y > z.rect[1] - r && y < z.rect[3] + r) return false;
    }
    return true;
  }

  /* quanto o pescoço pode virar na direção pedida sem a cabeça sair da área ou encostar no gato.
     O limite é calculado antes de mexer: a cabeça encosta nele e fica parada, sem bater e voltar. */
  lookLimit(live, t, wave, want) {
    const pts = this._tmpPts ??= this.pts.map((p) => [...p]);
    const ang = this._tmpAng ??= new Float32Array(this.n);
    const ok = (l) => { this.solve(live, t, wave, pts, ang, l); return this.tipOk(pts) && this.headClear(pts, ang); };
    if (!want || ok(want)) return want;
    if (!ok(0)) return 0;
    let lo = 0, hi = 1;
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (ok(want * m)) lo = m; else hi = m; }
    return want * lo;
  }

  /* escolhe uma pose nova aleatória e válida pro corpo */
  pickGoal() {
    if (Math.random() < 0.2) { this.goal = { ...this.home }; return; }
    // se a pose tem forma "do outro lado" (alt), às vezes troca de lado (passando por trás do gato)
    const other = this.cfg.alt && Math.random() < (this.goal.side > 0.5 ? 0.6 : 0.35);
    const side = other ? (this.goal.side > 0.5 ? 0 : 1) : (this.goal.side > 0.5 ? 1 : 0);
    const R = side ? (this.cfg.altRanges || this.cfg.ranges) : this.cfg.ranges;
    for (let tries = 0; tries < 40; tries++) {
      const g = { side };
      for (const m of MODES) if (m !== 'side') g[m] = rand(R[m][0], R[m][1]);
      if (this.pathOk(this.amp, g)) { this.goal = g; return; }
    }
  }

  /* o caminho da forma atual até a nova também não passa pelo gato? (confere alguns passos no meio) */
  pathOk(from, to, steps = 5) {
    for (let i = 1; i <= steps; i++) {
      const g = {};
      for (const m of MODES) g[m] = lerp(from[m] || 0, to[m] || 0, i / steps);
      if (!this.valid(g)) return false;
    }
    return true;
  }

  rear() { // susto: empina, mas só até onde não encosta no gato
    const R = this.cfg.ranges;
    let g = { lean: R.lean[1], curl: R.curl[0] * 0.7, s: 0, neck: R.neck[1] * 0.6, side: this.goal.side > 0.5 ? 1 : 0 };
    if (g.side) g = { lean: 0, curl: 0, s: 0, neck: 0.5, side: 1 };
    // anda da forma atual na direção do susto e para no último ponto livre
    const from = { ...this.amp };
    let best = null;
    for (let i = 1; i <= 10; i++) {
      const p = {};
      for (const m of MODES) p[m] = lerp(from[m] || 0, g[m] || 0, i / 10);
      if (!this.valid(p)) break;
      best = p;
    }
    if (best) this.goal = best;
  }

  update(t, dt, opts) {
    // mola suave em cada modo (movimento orgânico, sem trancos)
    const k = opts.fast ? 40 : 5.5, c = 2 * Math.sqrt(k) * 0.85;
    let speed = 0;
    for (const m of MODES) {
      this.vel[m] += (k * ((this.goal[m] || 0) - (this.amp[m] || 0)) - c * this.vel[m]) * dt;
      this.amp[m] = (this.amp[m] || 0) + this.vel[m] * dt;
      speed += Math.abs(this.vel[m]);
    }
    const n = this.n;

    // forma do frame = alvo com mola + deriva lenta (só parada) + onda.
    // Deriva entra e sai devagar quando a cobra fica parada ou volta a se mexer.
    this.idleS.target = opts.idle ? 1 : 0;
    const idleK = this.idleS.step(dt);
    const forma = (s) => {
      const l = { ...this.amp };
      if (s * idleK) for (const d of this.drift) {
        l[d.m] = (l[d.m] || 0) + s * idleK * this.driftAmp[d.m] * (0.65 * Math.sin(t * d.f1 * TAU + d.p1) + 0.35 * Math.sin(t * d.f2 * TAU + d.p2)) * (this.calm ? 0.5 : 1);
      }
      return l;
    };
    // perto do gato ou da borda, deriva e onda diminuem aos poucos (nunca desligam de uma vez)
    const wave0 = (idleK + Math.min(1.5, speed * 1.2)) * (this.calm ? 0.5 : 1);
    let alvo = 1;
    while (alvo > 0 && !this.valid(forma(alvo), t, wave0 * alvo)) alvo = Math.max(0, alvo - 0.25);
    this.safeS.target = alvo;
    const safe = clamp(this.safeS.step(dt), 0, 1);
    const live = forma(safe), wave = wave0 * safe;

    // pescoço vira pro mouse: mede a direção sem o giro e dobra os últimos segmentos
    this.solve(live, t, wave);
    let want = 0;
    if (this.mouse) {
      const from = this.pts[n - 7], tip0 = this.pts[n];
      const ang = Math.atan2(this.mouse[1] - from[1], this.mouse[0] - from[0]);
      const cur = Math.atan2(tip0[1] - from[1], tip0[0] - from[0]);
      want = clamp(wrap(ang - cur), -0.9, 0.9);
    }
    // olha até onde dá: o alvo da mola já vem limitado, então o pescoço desacelera e para no limite
    this.lookS.target = this.lookLimit(live, t, wave, want);
    this.look = this.lookS.step(dt);
    this.solve(live, t, wave, this.pts, this.angles, this.look);
    const tip = this.pts[n];

    this.draw();

    // cabeça sempre na direção do pescoço (nunca solta)
    const headAng = this.angles[n - 1];
    const deg = headAng * 180 / Math.PI;
    const side = Math.cos(headAng) < -0.15 ? -1 : Math.cos(headAng) > 0.15 ? 1 : this.flip >= 0 ? 1 : -1;
    this.flipS.target = side;
    this.flip = this.flipS.step(dt);
    const fy = Math.sign(this.flip || 1) * clamp(Math.abs(this.flip), 0.35, 1);
    this.pressS.target = this.pressed ? 1 : 0;
    const ps = 1 - this.pressS.step(dt) * 0.08;
    this.head.setAttribute('transform',
      `translate(${tip[0].toFixed(1)} ${tip[1].toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${ps.toFixed(3)} ${(fy * ps).toFixed(3)})`);

    // língua
    // sai rápido (ease-out), treme a ponta, recolhe um pouco mais devagar
    let p = 0, wig = 0;
    if (this.tongueT >= 0) {
      const e = t - this.tongueT;
      if (e > 0.5) this.tongueT = -1;
      else if (e > 0) {
        if (e < 0.11) p = easeOutCubic(e / 0.11);
        else if (e < 0.33) { p = 1; wig = Math.sin((e - 0.11) * 70) * 9; }
        else p = 1 - Math.pow((e - 0.33) / 0.17, 2);
      }
    }
    this.tongue.setAttribute('transform', `translate(${(-24 * (1 - p)).toFixed(1)} 0) rotate(${wig.toFixed(1)} 50 9)`);
  }

  /* corpo afinado: contorno a partir do esqueleto + listras diagonais */
  draw() {
    const P = this.pts, n = this.n, SUB = 4;
    // 1. subdivide com Catmull-Rom pra curva lisa
    const S = [];
    for (let i = 0; i < n; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
      for (let j = 0; j < SUB; j++) {
        const u = j / SUB, u2 = u * u, u3 = u2 * u;
        S.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u +
          (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3)));
      }
    }
    S.push([...P[n]]);
    // 2. lados esquerdo/direito com largura variável
    const L = [], Rr = [], m = S.length;
    for (let i = 0; i < m; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(m - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const w = this.width(i / (m - 1)) / 2;
      L.push([S[i][0] - ty * w, S[i][1] + tx * w]);
      Rr.push([S[i][0] + ty * w, S[i][1] - tx * w]);
    }
    const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const outline = `M${L.map(f).join(' L')} L${Rr.slice().reverse().map(f).join(' L')} Z`;
    this.pFill.setAttribute('d', outline);
    // contorno só nas laterais (a base fica escondida no pelo, a ponta embaixo da cabeça)
    this.pLine.setAttribute('d', `M${L.map(f).join(' L')} M${Rr.map(f).join(' L')}`);
    // 3. listras em meia-lua (a barriga da curva aponta pra cabeça), contadas a partir da cabeça
    let d = '';
    const period = 11, band = 5, bulge = 3;
    const arco = (i, de, ate) => {   // curva de um lado ao outro do corpo no ponto i
      const c = S[Math.min(m - 1, i + bulge)];
      const meio = [2 * c[0] - (de[i][0] + ate[i][0]) / 2, 2 * c[1] - (de[i][1] + ate[i][1]) / 2];
      return `Q${f(meio)} ${f(ate[i])}`;
    };
    for (let a1 = m - 1; a1 - band > 2; a1 -= period) {
      const a0 = a1 - band;
      d += `M${f(L[a0])} ${arco(a0, L, Rr)} L${Rr.slice(a0, a1 + 1).map(f).join(' L')} ${arco(a1, Rr, L)} L${L.slice(a0, a1 + 1).reverse().map(f).join(' L')} Z `;
    }
    this.pStripes.setAttribute('d', d);
  }

  flickTongue(t) { if (this.tongueT < 0) this.tongueT = t; }
}

/* ============================================================
 * 5. CatRig
 * ============================================================ */
class CatRig {
  constructor(root, pose) {
    this.pose = pose;
    this.body = root.querySelector('[data-part="cat-body"]');
    this.head = root.querySelector('[data-part="cat-head"]');
    this.face = root.querySelector('[data-part="face"]');
    this.eyeL = root.querySelector('[data-part="eye-left"]');
    const H = PARTS.headFront;
    this.ears = {
      left:  { el: root.querySelector('[data-part="ear-left"]'),  pivot: H.earLeftPivot,  side: -1, t0: -9, amp: 0 },
      right: { el: root.querySelector('[data-part="ear-right"]'), pivot: H.earRightPivot, side:  1, t0: -9, amp: 0 },
    };
    this.flat = 0; this.flatTarget = 0;
    this.headLook = [0, 0];
    this.blinkT = -9;
    this.headX = new Spring(0, 55, 11);   // um tiquinho de overshoot = parece vivo
    this.headY = new Spring(0, 55, 11);
    this.flatS = new Spring(0);           // orelhas abaixando (susto)
    this.pressS = new Spring(0, 620, 36); // apertar o gato: amassa um pouco
    this.perkS = new Spring(0, 220, 20);  // mouse em cima: orelhas em pé
    this.pressed = false;
    this.hover = false;
    this.bob = 0;
    this.mirror = false;   // facing="left": espelha o corpo, mas mantém a cicatriz no mesmo olho
  }

  twitch(t, which) { const e = this.ears[which]; e.t0 = t; e.amp = 10 + Math.random() * 10; }

  update(t, dt, look, opts) {
    const { pose } = this;
    const breath = opts.idle && !this.pose.noBreath ? Math.sin(t * 1.8) : 0;
    const h = pose.head, gy = pose.ground;
    this.pressS.target = this.pressed ? 1 : 0;
    const press = this.pressS.step(dt);
    const sy = 1 + breath * 0.014 - press * 0.045;
    const sx = 1 + press * 0.025;
    this.body.setAttribute('transform', `translate(${h.x} ${(gy + this.bob).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-h.x} ${-gy})`);

    // susto: abaixa rápido, volta devagar (tempo assimétrico)
    this.flatS.target = this.flatTarget;
    if (this.flatTarget > 0.5) { this.flatS.k = 420; this.flatS.d = 34; } else { this.flatS.k = 45; this.flatS.d = 12; }
    this.flat = this.flatS.step(dt);
    this.perkS.target = this.hover ? 1 : 0;
    const perk = this.perkS.step(dt);
    this.headX.target = look[0]; this.headY.target = look[1];
    this.headLook[0] = this.headX.step(dt);
    this.headLook[1] = this.headY.step(dt);
    const [px, py] = PARTS.headFront.pivot;
    const rot = (h.rot || 0) + this.headLook[0] * 5;
    const bob = breath * 1.4 + this.flat * 5 + press * 4 + this.bob;
    const mx = this.mirror ? -1 : 1;
    this.head.setAttribute('transform',
      `translate(${h.x} ${(h.y + bob).toFixed(2)}) scale(${mx} 1) rotate(${rot.toFixed(2)}) scale(${h.scale}) translate(${-px} ${-py})`);
    if (this.face) this.face.setAttribute('transform',
      `translate(${(this.headLook[0] * 5 * mx).toFixed(2)} ${(this.headLook[1] * 3).toFixed(2)})`);

    const be = t - this.blinkT, by = PARTS.headFront.blinkY;
    // piscada: fecha rápido, abre um pouco mais devagar
    const bs = be < 0 || be > 0.2 ? 1 : be < 0.07 ? 1 - easeOutCubic(be / 0.07) * 0.88 : 0.12 + 0.88 * easeOutCubic((be - 0.07) / 0.13);
    if (this.eyeL) this.eyeL.setAttribute('transform', `translate(0 ${by}) scale(1 ${bs.toFixed(3)}) translate(0 ${-by})`);

    for (const ear of Object.values(this.ears)) {
      const e = t - ear.t0;
      const tw = e >= 0 && e < 0.6 ? ear.amp * Math.sin(e * 32) * Math.exp(-e * 7) : 0;
      const [ex, ey] = ear.pivot;
      ear.el.setAttribute('transform', `rotate(${(ear.side * (tw + this.flat * 38 - perk * 7)).toFixed(2)} ${ex} ${ey})`);
    }
  }
}

/* ============================================================
 * 6. CatSnake — o Web Component
 * ============================================================ */
class CatSnake extends HTMLElement {
  static get observedAttributes() { return ['pose', 'snake', 'static', 'facing', 'size', 'decorativo']; }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._id = 'cs' + Math.random().toString(36).slice(2, 8);
    this._raf = 0;
    this._visible = true;
    this._mouseClient = null;
    this._lastMouseT = -99;
    this._startleT = -99;
    this._timers = { earL: 1.5, earR: 3, blink: 2.5, tongue: 3, shape: 1.2 };
    this._entered = false;
    this._canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? true;
    this._onMove = (e) => { this._mouseClient = [e.clientX, e.clientY]; this._lastMouseT = this._t || 0; };
    const hitOf = (e) => e.composedPath().find((el) => el.dataset && el.dataset.hit)?.dataset.hit;
    this._onDown = (e) => {
      const part = hitOf(e);
      if (part === 'cat' && this.cat) this.cat.pressed = true;
      if (part === 'snake' && this.snake) this.snake.pressed = true;
    };
    this._onUp = () => { if (this.cat) this.cat.pressed = false; if (this.snake) this.snake.pressed = false; };
    this._onOver = (e) => { if (this._canHover && this.cat) this.cat.hover = hitOf(e) === 'cat'; };
    this._onLeave = () => { this._onUp(); if (this.cat) this.cat.hover = false; };
    this._onVis = () => { if (!document.hidden) this._prev = performance.now(); };
    this._onClick = (e) => {
      const hit = e.composedPath().find((el) => el.dataset && el.dataset.hit);
      if (!hit) return;
      if (this._behaviors.has('click') && !this._calm) this.startle();
      this.dispatchEvent(new CustomEvent('catsnake:click', { bubbles: true, composed: true, detail: { part: hit.dataset.hit } }));
    };
  }

  get _behaviors() {
    const v = this.getAttribute('snake');
    const set = new Set((v ?? 'idle follow explore click').split(/\s+/).filter(Boolean));
    if (this.hasAttribute('decorativo')) set.delete('click');
    return set;
  }

  connectedCallback() {
    this._build();
    window.addEventListener('pointermove', this._onMove, { passive: true });
    this.shadowRoot.addEventListener('click', this._onClick);
    this.shadowRoot.addEventListener('pointerdown', this._onDown);
    this.shadowRoot.addEventListener('pointerover', this._onOver);
    window.addEventListener('pointerup', this._onUp);
    this.addEventListener('pointerleave', this._onLeave);
    document.addEventListener('visibilitychange', this._onVis);
    this._reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this._io = new IntersectionObserver(([en]) => {
      this._visible = en.isIntersecting;
      if (this._visible && !this._entered) this._enter();
      if (this._visible) this._loop();
    });
    this._io.observe(this);
    this._ro = new ResizeObserver(() => this._applySize());
    this._ro.observe(this);
    this._loop();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf); this._raf = 0;
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    this.removeEventListener('pointerleave', this._onLeave);
    document.removeEventListener('visibilitychange', this._onVis);
    this._io?.disconnect();
    this._ro?.disconnect();
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this.isConnected || oldV === newV) return;
    if (name === 'pose' || name === 'facing') this._build();
    if (name === 'size') this._applySize();
    if (name === 'decorativo') this._applyDecorative();
    if (name === 'static') this._loop();
  }

  /** decorativo: esconde do leitor de tela (só mexe no aria-hidden que ele mesmo colocou). */
  _applyDecorative() {
    if (this.hasAttribute('decorativo')) {
      this.setAttribute('aria-hidden', 'true');
      this._ariaSet = true;
    } else if (this._ariaSet) {
      this.removeAttribute('aria-hidden');
      this._ariaSet = false;
    }
    const svg = this.shadowRoot.querySelector('svg');
    if (svg) {
      if (this.hasAttribute('decorativo')) { svg.removeAttribute('role'); svg.removeAttribute('aria-label'); }
      else { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Mascote gato-serpente'); }
    }
  }

  setPose(name) { this.setAttribute('pose', name); }
  lookAt(clientX, clientY) { this._mouseClient = [clientX, clientY]; this._lastMouseT = this._t || 0; }
  startle() {
    const t = this._t || 0;
    this._startleT = t;
    this.snake?.rear();
    this.snake?.flickTongue(t);
    this._timers.shape = t + 1.1;
  }

  /** Entrada (só na 1ª vez que aparece na tela): cobra desenrola, orelhas levantam. */
  _enter() {
    this._entered = true;
    if (this._calm || this.hasAttribute('static') || !this.snake) return;
    const s = this.snake, R = s.cfg.ranges, t = this._t || 0;
    // começa encolhida (primeira forma válida da lista) e desenrola até a "casa" com mola
    const H = s.home;
    const starts = [
      { ...H, curl: H.curl + 0.7, neck: R.neck[0] },
      { ...H, curl: H.curl + 0.45 },
      { ...H, neck: R.neck[0] },
      { ...H, curl: H.curl - 0.45 },
    ];
    s.amp = { ...(starts.find((g) => s.valid(g)) || H) };
    s.goal = { ...s.home };
    this.cat.ears.left.t0 = t + 0.18;  this.cat.ears.left.amp = 16;
    this.cat.ears.right.t0 = t + 0.26; this.cat.ears.right.amp = 14;
    s.flickTongue(t + 1.0);
    this._timers.shape = t + 2.6;
  }

  get _calm() { return !!this._reduced?.matches; }

  /** size="auto" (padrão): vira "small" quando o mascote tem menos de 150px de largura */
  _applySize() {
    if (!this.svg) return;
    const mode = this.getAttribute('size') || 'auto';
    const small = mode === 'small' || (mode === 'auto' && this.getBoundingClientRect().width < 150);
    this._small = small;
    if (small) this.svg.dataset.small = ''; else delete this.svg.dataset.small;
  }


  _build() {
    const name = this.getAttribute('pose') || 'lie';
    const pose = POSES[name] || POSES.lie;
    if (!POSES[name]) console.warn(`[cat-snake] pose "${name}" não existe ainda, usando "lie"`);
    this.pose = pose;
    const snakeG = `<g data-part="snake"></g>`;
    const mirror = this.getAttribute('facing') === 'left';
    const [vbx, , vbw] = pose.viewBox.split(/\s+/).map(Number);
    this.shadowRoot.innerHTML = `
      <style>${STYLE.replaceAll('__ID__', this._id)}</style>
      <svg viewBox="${pose.viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mascote gato-serpente">
        <defs>
          <linearGradient id="${this._id}-fur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style="stop-color:var(--cs-fur-top)"/>
            <stop offset="1" style="stop-color:var(--cs-fur-bottom)"/>
          </linearGradient>
          <linearGradient id="${this._id}-furu" gradientUnits="userSpaceOnUse" x1="0" y1="${pose.furSpan[0]}" x2="0" y2="${pose.furSpan[1]}">
            <stop offset="0" style="stop-color:var(--cs-fur-top)"/>
            <stop offset="1" style="stop-color:var(--cs-fur-bottom)"/>
          </linearGradient>
          <filter id="${this._id}-rim" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
            <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="grow"/>
            <feFlood style="flood-color:var(--cs-rim);flood-opacity:var(--cs-rim-opacity)" result="rimc"/>
            <feComposite in="rimc" in2="grow" operator="in" result="rim"/>
            <feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <linearGradient id="${this._id}-snk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style="stop-color:var(--cs-snake-top)"/>
            <stop offset="1" style="stop-color:var(--cs-snake)"/>
          </linearGradient>
        </defs>
        ${pose.clipBelow ? `<clipPath id="${this._id}-clip"><rect x="-2000" y="-2000" width="5000" height="${2000 + pose.ground}"/></clipPath>` : ''}
        <g ${pose.clipBelow ? `clip-path="url(#${this._id}-clip)"` : ''}>
        <g data-part="root" ${mirror ? `transform="translate(${2 * vbx + vbw} 0) scale(-1 1)"` : ''}>
          ${pose.snakeLayer === 'back' ? snakeG : ''}
          <g data-part="cat" data-hit="cat">
            <g data-part="cat-body">${pose.under || ''}${pose.body}</g>
            <g data-part="cat-head">${PARTS[pose.headPart || 'headFront'].svg}</g>
            <g data-part="cat-front">${pose.front || ''}</g>
          </g>
          ${pose.snakeLayer === 'front' ? snakeG : ''}
          <g data-part="over-snake">${pose.overSnake || ''}</g>
          <g data-part="snake-head-layer"></g>
        </g>
        </g>
      </svg>`;
    this.svg = this.shadowRoot.querySelector('svg');
    this._applyDecorative();
    this.snake = new SnakeRig(
      this.shadowRoot.querySelector('[data-part="snake"]'),
      this.shadowRoot.querySelector('[data-part="snake-head-layer"]'),
      pose.snake);
    this.cat = new CatRig(this.shadowRoot, pose);
    this.cat.mirror = mirror;
    this.root = this.shadowRoot.querySelector('[data-part="root"]');
    this._applySize();
    this._t0 = performance.now();
    this._prev = this._t0;
    this._frame(this._t0, true);
  }

  _toSvg(cx, cy) {
    const m = (this.root || this.svg).getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return [p.x, p.y];
  }

  _loop() {
    const animated = !this.hasAttribute('static');
    if (!animated || !this._visible || this._raf) return;
    const tick = (now) => {
      this._raf = 0;
      if (!this.isConnected || !this._visible || this.hasAttribute('static')) return;
      this._frame(now);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _frame(now, still = false) {
    const t = (now - this._t0) / 1000;
    const dt = still ? 0 : Math.min(0.05, (now - this._prev) / 1000);
    this._prev = now; this._t = t;
    // reduced-motion: sem movimento de posição, só a piscada (menos e mais suave, não zero)
    const B = this._calm ? new Set() : this._behaviors;
    const idle = !still && B.has('idle');

    // mouse (só pra cabeça da cobra e do gato)
    const mouseFresh = !still && B.has('follow') && this._mouseClient && t - this._lastMouseT < 3;
    const mouse = mouseFresh ? this._toSvg(...this._mouseClient) : null;
    this.snake.mouse = mouse;

    const T = this._timers;
    if (!still) {
      // corpo da cobra muda de forma sozinho
      if (B.has('explore') && t > T.shape) {
        this.snake.pickGoal();
        T.shape = t + rand(2.2, 5.5) * (this._small ? 1.8 : 1);
        if (Math.random() < 0.45) this.snake.flickTongue(t + rand(0.3, 1));
      }
      if (!this._calm && t > T.earL) { this.cat.twitch(t, 'left');  T.earL = t + rand(2, 7); }
      if (!this._calm && t > T.earR) { this.cat.twitch(t, 'right'); T.earR = t + rand(2, 7); }
      if (t > T.blink) { this.cat.blinkT = t; T.blink = t + rand(2.5, 6.5); }
      if (idle && t > T.tongue) { this.snake.flickTongue(t); T.tongue = t + rand(4, 9); }
    }

    // susto
    const se = t - this._startleT;
    const startled = se >= 0 && se < 0.9;
    this.snake.shake = startled ? Math.max(0, 1 - se / 0.6) : 0;
    this.cat.flatTarget = startled ? 1 : 0;
    if (startled && se < 0.05) { this.cat.twitch(t, 'left'); this.cat.twitch(t, 'right'); }

    let look = [0, 0];
    if (mouse) {
      const h = this.pose.head;
      look = [clamp((mouse[0] - h.x) / 220, -1, 1), clamp((mouse[1] - (h.y - 50)) / 220, -1, 1)];
    }

    if (this.cat.mirror) look[0] = -look[0];
    this.cat.update(t, dt, look, { idle });
    this.snake.offsetY = this.cat.bob;
    this.snake.calm = this._small;
    this.snake.update(t, dt, { idle, fast: startled && se < 0.35 });
  }
}

if (!customElements.get('cat-snake')) customElements.define('cat-snake', CatSnake);

export { CatSnake, POSES, PARTS };
