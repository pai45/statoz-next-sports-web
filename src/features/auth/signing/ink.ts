/** The player card as it is drawn. Every other size is this one, scaled. */
export const card = { width: 244, height: 336 };

/** What the pen shows a guest: a signature, and where the line for it starts. */
export const example = "M58 232C44 214 62 158 84 160C106 162 88 196 66 196C96 190 112 206 98 226C90 238 74 236 72 226M104 222C110 206 120 202 122 210C124 218 114 226 112 220C112 212 126 204 130 208C126 220 130 226 138 214C144 204 150 184 152 172C146 196 142 222 148 224C156 224 160 204 166 206C170 210 164 222 172 220C182 216 188 200 206 198M62 246C98 232 150 232 202 240";
export const line = { x: 46, y: 238 };

/** One touch of the pen, in the card's own measure: a dot [x, y, radius], or a bow [from x, y, over x, y, to x, y, width]. */
export type Mark = readonly number[];
export type Point = { x: number; y: number; t: number };

/** Less than this is a slip of the finger, and under the second it is not a signature yet. */
export const slip = 12, enough = 90;

const gold: readonly (readonly [number, string])[] = [[0, "#ffe78a"], [0.18, "#fffbe2"], [0.32, "#ffd23c"], [0.5, "#fff6c4"], [0.66, "#ffc61a"], [0.82, "#fffdf0"], [1, "#ffd85a"]];

/** A pen that turns a hand's movements into marks: thin where it is fast. */
export function createPen() {
  let last: Point = { x: 0, y: 0, t: 0 }, middle = last, width = 3.4;
  return {
    down(at: Point): Mark {
      last = middle = at;
      width = 3.4;
      return [at.x, at.y, width / 2];
    },
    /** Nothing when it has hardly moved. */
    move(at: Point): { mark: Mark; length: number } | null {
      const length = Math.hypot(at.x - last.x, at.y - last.y);
      if (length < 1.2) return null;
      const speed = length / Math.max(1, at.t - last.t);
      width += (Math.max(1.9, Math.min(4.6, 4.9 - speed * 1.9)) - width) * 0.35;
      const next = { x: (last.x + at.x) / 2, y: (last.y + at.y) / 2, t: at.t };
      const mark = [middle.x, middle.y, last.x, last.y, next.x, next.y, width];
      middle = next;
      last = at;
      return { mark, length };
    },
  };
}

/** A canvas ready for gold ink, sharp up to three pixels to one. Null where there is no canvas to be had. */
export function inkOn(canvas: HTMLCanvasElement) {
  const sharp = 3, context = canvas.getContext("2d");
  if (!context) return null;
  canvas.width = card.width * sharp;
  canvas.height = card.height * sharp;
  context.scale(sharp, sharp);
  const shine = context.createLinearGradient(0, 90, card.width, 300);
  for (const [at, colour] of gold) shine.addColorStop(at, colour);
  context.strokeStyle = context.fillStyle = shine;
  context.lineCap = context.lineJoin = "round";
  return {
    draw(marks: readonly Mark[]) {
      for (const mark of marks) {
        context.beginPath();
        if (mark.length === 3) {
          context.arc(mark[0], mark[1], mark[2], 0, Math.PI * 2);
          context.fill();
        } else {
          context.lineWidth = mark[6];
          context.moveTo(mark[0], mark[1]);
          context.quadraticCurveTo(mark[2], mark[3], mark[4], mark[5]);
          context.stroke();
        }
      }
    },
    wipe: () => context.clearRect(0, 0, card.width, card.height),
  };
}
