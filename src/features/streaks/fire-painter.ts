import { air, type Blaze } from "./fire";

/**
 * Colours the fire: every heat has its flat colour, with a clean edge between
 * them, so a real fire still belongs with the coins and boards around it.
 */

const flameVertex = `#version 300 es
in vec2 corner;
out vec2 place;
void main() { place = corner * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`;

const flameFragment = `#version 300 es
precision highp float;
uniform sampler2D heat;
uniform vec2 air;
uniform float rise;
uniform float smoke;
in vec2 place;
out vec4 ink;

float dice(ivec3 p) {
  uint n = uint(p.x) * 1597334677u ^ uint(p.y) * 3812015801u ^ uint(p.z) * 2798796415u;
  n = (n ^ (n >> 15)) * 2246822519u;
  return float((n ^ (n >> 13)) & 65535u) / 65535.;
}
float noise(vec3 p) {
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 low = vec4(dice(i), dice(i + ivec3(1, 0, 0)), dice(i + ivec3(0, 1, 0)), dice(i + ivec3(1, 1, 0)));
  i.z += 1;
  vec4 high = vec4(dice(i), dice(i + ivec3(1, 0, 0)), dice(i + ivec3(0, 1, 0)), dice(i + ivec3(1, 1, 0)));
  vec4 a = mix(low, high, f.z);
  vec2 b = mix(a.xz, a.yw, f.x);
  return mix(b.x, b.y, f.y) - .5;
}
/** The grid is coarse, so it is read through a smooth curve instead of straight lines. */
float hot(vec2 cell) {
  vec2 at = cell + .5;
  vec2 i = floor(at);
  vec2 f = at - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6.;
  vec2 w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w3 = f3 / 6.;
  vec2 g1 = w3 + 1. - w0 - w1 - w3;
  vec2 g0 = 1. - g1;
  vec2 h0 = i - 1. + w1 / g0;
  vec2 h1 = i + 1. + w3 / g1;
  vec2 size = air + 2.;
  return g0.y * (g0.x * texture(heat, h0 / size).r + g1.x * texture(heat, vec2(h1.x, h0.y) / size).r)
       + g1.y * (g0.x * texture(heat, vec2(h0.x, h1.y) / size).r + g1.x * texture(heat, h1 / size).r);
}
void main() {
  vec2 cell = place * air + 1.;
  float up = clamp(cell.y / 44., 0., 1.);
  /* Finer than the grid: threads that bend the edge, and gaps that part the top into tongues. They climb with the gas. */
  vec2 thread = vec2(cell.x * .17, cell.y * .08 - rise * .11);
  float bend = noise(vec3(thread, rise * .012)) * 6. + noise(vec3(thread * 2.4 + 9., rise * .02)) * 2.4;
  float h = hot(cell + vec2(bend * (.2 + up), 0.)) * 1.5;
  float part = noise(vec3(cell.x * .26, cell.y * .055 - rise * .075, rise * .01)) + .5 * noise(vec3(cell.x * .55, cell.y * .1 - rise * .14, rise * .02));
  h += part * smoothstep(.04, .3, h) * (.16 + .62 * up);
  float soft = max(fwidth(h) * .75, .004);

  vec3 color = vec3(.80, .13, .09);
  color = mix(color, vec3(.95, .25, .10), smoothstep(.17 - soft, .17 + soft, h));
  color = mix(color, vec3(1., .42, .09), smoothstep(.29 - soft, .29 + soft, h));
  color = mix(color, vec3(1., .60, .10), smoothstep(.43 - soft, .43 + soft, h));
  color = mix(color, vec3(1., .77, .22), smoothstep(.58 - soft, .58 + soft, h));
  color = mix(color, vec3(1., .89, .50), smoothstep(.75 - soft, .75 + soft, h));
  color = mix(color, vec3(1., .98, .88), smoothstep(.95 - soft, .95 + soft, h));
  float cover = smoothstep(.09 - soft, .09 + soft, h);
  float top = 1. - smoothstep(.86, 1., place.y);
  vec4 flame = vec4(color, 1.) * cover * top;
  float haze = smoothstep(.02, .5, h) * .34 * top;
  ink = mix(flame, vec4(.62, .70, .84, 1.) * haze, smoke);
}`;

const sparkVertex = `#version 300 es
in vec2 spot;
in vec3 look;
out vec3 glow;
void main() { glow = look; gl_Position = vec4(spot * 2. - 1., 0., 1.); }`;

const sparkFragment = `#version 300 es
precision mediump float;
in vec3 glow;
out vec4 ink;
void main() {
  float left = glow.z;
  float edge = 1. - smoothstep(.72, 1., abs(glow.x) + abs(glow.y));
  vec3 color = left > .72 ? vec3(1., .96, .78) : left > .42 ? vec3(1., .77, .22) : left > .18 ? vec3(1., .45, .1) : vec3(.75, .18, .08);
  ink = vec4(color, 1.) * edge * smoothstep(0., .12, left);
}`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const built = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(built, shader);
  }
  gl.linkProgram(built);
  return gl.getProgramParameter(built, gl.LINK_STATUS) ? built : null;
}

const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const;

/** Returns null where the browser cannot draw it; the caller then shows its still flame. */
export function firePainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return null;
  const flame = program(gl, flameVertex, flameFragment);
  const sparks = program(gl, sparkVertex, sparkFragment);
  if (!flame || !sparks) return null;

  const field = [air.width + 2, air.height + 2] as const;
  const bytes = new Uint8Array(field[0] * field[1]);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ...field, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);

  const sheet = gl.createVertexArray();
  gl.bindVertexArray(sheet);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(flame, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const swarm = gl.createVertexArray();
  const swarmBuffer = gl.createBuffer();
  gl.bindVertexArray(swarm);
  gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuffer);
  for (const [name, size, offset] of [["spot", 2, 0], ["look", 3, 8]] as const) {
    const slot = gl.getAttribLocation(sparks, name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 20, offset);
  }
  const uniform = (name: string) => gl.getUniformLocation(flame, name);
  const [airSlot, riseSlot, smokeSlot] = [uniform("air"), uniform("rise"), uniform("smoke")];
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    /** `rise` is how far the gas has climbed, in cells; `smoke` turns the fire into its smoke. */
    paint(fire: Blaze, rise: number, smoke: number) {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const wide = Math.round(canvas.clientWidth * scale);
      const tall = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== wide || canvas.height !== tall) [canvas.width, canvas.height] = [wide, tall];
      gl.viewport(0, 0, wide, tall);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const heat = fire.heat;
      for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.min(255, heat[index] * 170);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ...field, gl.RED, gl.UNSIGNED_BYTE, bytes);
      /* Sparks first, so that those still in the fire are hidden by it. */
      const points: number[] = [];
      for (const spark of fire.sparks) {
        const left = 1 - spark.age / spark.life;
        const speed = Math.hypot(spark.u, spark.v) + 0.001;
        const [alongX, alongY] = [spark.u / speed, spark.v / speed];
        const thin = spark.size * (0.45 + 0.55 * left);
        const long = thin * (1 + Math.min(2.2, speed / 34));
        for (const [a, b] of corners) {
          points.push((spark.x - 0.5 + alongX * a * long - alongY * b * thin) / air.width, (spark.y - 0.5 + alongY * a * long + alongX * b * thin) / air.height, a, b, left);
        }
      }
      gl.useProgram(sparks);
      gl.bindVertexArray(swarm);
      gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, points.length / 5);

      gl.useProgram(flame);
      gl.uniform2f(airSlot, air.width, air.height);
      gl.uniform1f(riseSlot, rise);
      gl.uniform1f(smokeSlot, smoke);
      gl.bindVertexArray(sheet);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    lost: () => gl.isContextLost(),
    /** Frees the graphics card at once instead of when the page is cleaned up. */
    close: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
