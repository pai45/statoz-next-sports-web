import { board, type Glow, type Piece, type View } from "./coin-motion";
import { coinFragment, coinVertex, lightFragment, lightVertex, screenFragment, screenVertex } from "./coin-shaders";

/*
 * Draws a show of gold: real 3D coins on a see-through canvas, in plain WebGL.
 * The StatOz mark is pressed into every coin. There is nothing to download.
 * What happens in it is the show's own: the first coins (coin-show.ts), or a
 * purchase in the Shop (features/shop/lib/buy-motion.ts).
 */

/** `face`: 1 has the mark and a milled edge, like a coin; 2 has the mark alone. */
export type Shape = { vertices: number[]; index: number[]; face?: 1 | 2 };
export type Point = readonly [number, number];
/** Where everything is at any second. The same t is always the same picture. */
export type GoldShow = {
  pieces: (t: number, view: View, gone: number) => Piece[];
  lights: (t: number) => Glow[];
  shake: (t: number) => readonly [number, number];
  /** How bright the room is on the gold: from the front, and from above. */
  shine: (t: number) => readonly [number, number];
  /** When the gold moves too fast for one picture a frame. */
  fast: (t: number) => boolean;
  /** The moment with the most to draw. */
  fullest: number;
};
type Mesh = { array: WebGLVertexArrayObject; count: number };
type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number };

/** A coin turned on a lathe: each step of its profile, from the field over the rim to the edge. */
function lathe(around: number): Shape {
  const h = 0.115, vertices: number[] = [], index: number[] = [];
  const profile = [[0, h - 0.04, 0, 1, 0.765, h - 0.04, 0, 1], [0.765, h - 0.04, -0.8, 0.6, 0.8, h, -0.8, 0.6], [0.8, h, 0, 1, 0.915, h, 0, 1], [0.915, h, 0.1, 1, 0.965, h - 0.018, 0.55, 0.85], [0.965, h - 0.018, 0.55, 0.85, 0.992, h - 0.05, 0.93, 0.36], [0.992, h - 0.05, 0.93, 0.36, 1, h - 0.085, 1, 0], [1, h - 0.085, 1, 0, 1, 0, 1, 0]];
  for (const side of [1, -1]) for (const [r0, z0, a0, b0, r1, z1, a1, b1] of profile) {
    const start = vertices.length / 6;
    for (let i = 0; i <= around; i++) {
      const c = Math.cos((i / around) * Math.PI * 2), s = Math.sin((i / around) * Math.PI * 2), k = start + i * 2;
      vertices.push(r0 * c, r0 * s, z0 * side, a0 * c, a0 * s, b0 * side, r1 * c, r1 * s, z1 * side, a1 * c, a1 * s, b1 * side);
      if (i < around) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  return { vertices, index, face: 1 };
}

/** A flat shape cut from the same gold, its edges bevelled. */
export function cut(points: readonly Point[], triangles: readonly number[], h = 0.2, bevel = 0.075): Shape {
  const n = points.length, vertices: number[] = [], index: number[] = [];
  const normals = points.map((p, i): Point => {
    const q = points[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
  });
  const inner = points.map((p, i): Point => {
    const a = normals[(i + n - 1) % n], c = normals[i], k = bevel / (1 + a[0] * c[0] + a[1] * c[1]);
    return [p[0] - (a[0] + c[0]) * k, p[1] - (a[1] + c[1]) * k];
  });
  const quad = (corners: readonly (readonly number[])[], normal: readonly number[]) => {
    const start = vertices.length / 6;
    for (const corner of corners) vertices.push(...corner, ...normal);
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  for (const side of [1, -1]) {
    const start = vertices.length / 6;
    for (const p of inner) vertices.push(p[0], p[1], h * side, 0, 0, side);
    index.push(...triangles.map((i) => start + i));
    points.forEach((p, i) => {
      const j = (i + 1) % n;
      quad([[...p, (h - bevel) * side], [...points[j], (h - bevel) * side], [...inner[j], h * side], [...inner[i], h * side]], [normals[i][0] * 0.7, normals[i][1] * 0.7, 0.7 * side]);
    });
  }
  points.forEach((p, i) => {
    const q = points[(i + 1) % n];
    quad([[...p, h - bevel], [...q, h - bevel], [...q, bevel - h], [...p, bevel - h]], [...normals[i], 0]);
  });
  return { vertices, index };
}
const one = () => cut([[-0.02, -1], [0.56, -1], [0.56, 1], [0.1, 1], [-0.56, 0.46], [-0.56, -0.02], [-0.02, 0.36]], [0, 1, 2, 0, 2, 6, 6, 2, 3, 3, 4, 5, 3, 5, 6]);
const comma = () => cut([[-0.2, -1.42], [0.06, -1.42], [0.24, -1], [0.24, -0.56], [-0.2, -0.56], [-0.2, -1]], [0, 1, 2, 0, 2, 5, 5, 2, 3, 5, 3, 4]);

const markSize = 512;
/** The StatOz mark: the dark inlay in red, its soft edge, which catches the light, in green. */
function drawMark(): Uint8Array {
  const draw = (blur: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = markSize;
    const g = canvas.getContext("2d")!;
    const scale = ((markSize / 2) * 0.765) / 0.8 / 10.3;
    g.fillStyle = "#000";
    g.fillRect(0, 0, markSize, markSize);
    g.translate(markSize / 2, markSize / 2);
    if (blur) g.filter = "blur(3px)";
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 10.3 * scale, 0, 7);
    g.clip();
    g.scale(scale, scale);
    g.fillRect(-4.68, -4.65, 9.27, 7.8);
    g.fillRect(-12, 3.01, 24, 1.62);
    g.fillStyle = "#000";
    g.beginPath();
    for (const [x, y] of [[3.2, -1.07], [1.07, -3.2], [-1.07, -3.2], [-3.2, -1.07], [-3.2, 1.07], [-1.07, 3.2], [1.07, 3.2], [3.2, 1.07]]) g.lineTo(x * 0.86, y * 0.86);
    g.fill();
    return g.getImageData(0, 0, markSize, markSize).data;
  };
  const sharp = draw(false), soft = draw(true), pixels = new Uint8Array(markSize * markSize * 4);
  for (let y = 0; y < markSize; y++) for (let x = 0; x < markSize; x++) {
    const to = (y * markSize + x) * 4, from = ((markSize - 1 - y) * markSize + x) * 4;
    pixels[to] = sharp[from];
    pixels[to + 1] = soft[from];
    pixels[to + 3] = 255;
  }
  return pixels;
}

export type CoinToss = {
  /** `sharpness` is pixels to a CSS pixel. */
  size: (width: number, height: number, sharpness: number, view: View) => void;
  /** Another show on the same canvas. */
  play: (show: GoldShow) => void;
  /** `t` since the start, `gone` since it all left for the wallet. */
  draw: (t: number, gone?: number) => void;
  /** How many ms the fullest moment takes to draw here. */
  cost: () => number;
  free: () => void;
};

/** Null where there is no WebGL: the still pictures take its place. `more` are shapes of the show's own, from number 4 on. */
export function createCoinToss(canvas: HTMLCanvasElement, first: GoldShow, more: readonly Shape[] = []): CoinToss | null {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const deep = Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
  const format = deep ? gl.RGBA16F : gl.RGBA8, kind = deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  const program = <Name extends string>(vertex: string, fragment: string, names: readonly Name[]) => {
    const made = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    return { made, at: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(made, name)])) as Record<Name, WebGLUniformLocation | null> };
  };
  const coins = program(coinVertex, coinFragment, ["V", "T", "L"]);
  const glows = program(lightVertex, lightFragment, ["V"]);
  const screen = program(screenVertex, screenFragment, ["A", "B", "h", "m"]);
  if (![coins, glows, screen].every(({ made }) => gl.getProgramParameter(made, gl.LINK_STATUS))) return null;

  const instances = gl.createBuffer();
  const mesh = ({ vertices, index }: Shape, flat = false): Mesh => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, flat ? 2 : 3, gl.FLOAT, false, flat ? 8 : 24, 0);
    if (!flat) {
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(2 + i);
      gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(2 + i, 1);
    }
    return { array, count: index.length };
  };
  // In the order of Piece["shape"]: the big coin, the 1, the comma, and a small coin with fewer sides.
  const shapes = [lathe(112), one(), comma(), lathe(36), ...more], meshes = shapes.map((shape) => mesh(shape));
  const card = mesh({ vertices: [-1, -1, 1, -1, 1, 1, -1, 1], index: [0, 1, 2, 0, 2, 3] }, true);
  const nothing = gl.createVertexArray();

  const mark = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, mark);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, markSize, markSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, drawMark());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const slanted = gl.getExtension("EXT_texture_filter_anisotropic");
  if (slanted) gl.texParameteri(gl.TEXTURE_2D, slanted.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  let view: View = { ...board, wallet: { x: 24, y: 28 } };
  let sharp = { frame: null as WebGLFramebuffer | null, parts: [] as WebGLRenderbuffer[] };
  let show = first;
  let scene: Target | null = null;
  let blurs: Target[] = [];

  const target = (width: number, height: number): Target => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, width, height, 0, gl.RGBA, kind, null);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame, width, height };
  };

  function size(width: number, height: number, sharpness: number, next: View) {
    view = next;
    const w = Math.max(1, Math.round(width * sharpness)), h = Math.max(1, Math.round(height * sharpness));
    if (scene && canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    for (const old of scene ? [scene, ...blurs] : []) { gl.deleteTexture(old.texture); gl.deleteFramebuffer(old.frame); }
    for (const part of sharp.parts) gl.deleteRenderbuffer(part);
    gl.deleteFramebuffer(sharp.frame);
    gl.activeTexture(gl.TEXTURE0);
    scene = target(w, h);
    blurs = [2, 4, 8, 16, 32].map((k) => target(Math.ceil(w / k), Math.ceil(h / k)));
    sharp = { frame: gl.createFramebuffer(), parts: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp.frame);
    for (const [at, type] of [[gl.COLOR_ATTACHMENT0, format], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) {
      const part = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, part);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number), type, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, part);
      sharp.parts.push(part);
    }
  }

  const fill = (data: Float32Array) => { gl.bindBuffer(gl.ARRAY_BUFFER, instances); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); };
  function put(list: readonly Piece[], weight: number, [dx, dy]: readonly [number, number]) {
    meshes.forEach(({ array, count }, shape) => {
      const some = list.filter((piece) => piece.shape === shape);
      if (!some.length) return;
      const data = new Float32Array(some.length * 12);
      some.forEach((p, i) => data.set([p.x + dx, p.y - dy, p.z, p.r, ...p.q, weight, 1, p.glow, shapes[shape].face ?? 0], i * 12));
      gl.bindVertexArray(array);
      fill(data);
      gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, some.length);
    });
  }
  function pass(from: Target, to: Target | null, mode: number, hx: number, hy: number, over?: Target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
    gl.viewport(0, 0, to ? to.width : canvas.width, to ? to.height : canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, over ? over.texture : null);
    gl.uniform2f(screen.at.h, hx, hy);
    gl.uniform1i(screen.at.m, mode);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function draw(t: number, gone = 0) {
    if (!scene || gl.isContextLost()) return;
    const shake = show.shake(t), eye = [view.width / 2, view.height / 2, 1500], { width: w, height: h } = canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp.frame);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);

    const lights = show.lights(t), data = new Float32Array(lights.length * 12), dim = Math.max(0, 1 - gone / 0.3);
    lights.forEach((light, i) => data.set([light[0] + shake[0], light[1] - shake[1], ...light.slice(2, 11), light[11] * dim], i * 12));
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(glows.made);
    gl.uniform3fv(glows.at.V, eye);
    gl.bindVertexArray(card.array);
    fill(data);
    gl.drawElementsInstanced(gl.TRIANGLES, card.count, gl.UNSIGNED_SHORT, 0, lights.length);

    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(coins.made);
    gl.uniform3fv(coins.at.V, eye);
    gl.uniform1i(coins.at.T, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mark);
    gl.uniform2f(coins.at.L, ...show.shine(t));
    if (show.fast(t)) {
      // Seven moments of the same frame, laid over each other.
      const moments = 7;
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = 0; i < moments; i++) {
        if (i) gl.clear(gl.DEPTH_BUFFER_BIT);
        put(show.pieces(t - (i / moments) * 0.0115, view, gone), 1 / moments, shake);
      }
    } else {
      gl.disable(gl.BLEND);
      put(show.pieces(t, view, gone), 1, shake);
    }

    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sharp.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.frame);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.useProgram(screen.made);
    gl.bindVertexArray(nothing);
    gl.uniform1i(screen.at.A, 0);
    gl.uniform1i(screen.at.B, 1);
    pass(scene, blurs[0], 0, 1 / w, 1 / h);
    for (let i = 1; i < blurs.length; i++) pass(blurs[i - 1], blurs[i], 1, 1 / blurs[i - 1].width, 1 / blurs[i - 1].height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = blurs.length - 1; i > 0; i--) pass(blurs[i], blurs[i - 1], 2, 0.5 / blurs[i].width, 0.5 / blurs[i].height);
    gl.disable(gl.BLEND);
    pass(scene, null, 3, 0, 0, blurs[0]);
  }

  function cost() {
    const pixel = new Uint8Array(4);
    // Reading a pixel back waits until the picture is there. The first ones make the shaders, so the quickest one counts.
    return Math.min(...[1, 2, 3].map(() => {
      const from = performance.now();
      draw(show.fullest);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return performance.now() - from;
    }));
  }

  return { size, play: (next) => { show = next; }, draw, cost, free: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}
