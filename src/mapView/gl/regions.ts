/**
 * The regions as they lie on the ground: each fills its cells see-through in its colour, a border a cell wide along its edges,
 * where the user takes hold of it, and a stronger cell at each corner. The surfaces' shaders paint them by where each pixel is
 * (overlay.ts), so they follow the ground, the cliffs and the water with nothing to build.
 */
import { pathingRules, type RegionMark, toolRules } from "../../bridge/index.ts";
import { edgesOf, type Terrain } from "../terrain.ts";
import { type Rgb, rgb } from "./color.ts";
import { byteTexture } from "./program.ts";

/** How strong each part of a region is; those chosen are stronger, with white corners. */
const strengths = {
  others: { inside: 0.2, border: 0.45, corner: 0.85 },
  chosen: { inside: 0.3, border: 0.7, corner: 1 },
};

/** What paints the map's cells: red, green, blue and how strong, a byte each, row by row from the bottom left. */
export type Paint = { columns: number; rows: number; cells: Uint8Array };

type Edges = Pick<RegionMark, "left" | "bottom" | "right" | "top">;

/** The cells a region covers, the first and the last each way. */
function cellsOf({ left, bottom, right, top }: Edges, from: { left: number; bottom: number }) {
  const cell = (value: number, start: number) => Math.round((value - start) / toolRules.regionGrid);
  const [west, south] = [cell(left, from.left), cell(bottom, from.bottom)];
  return {
    west,
    south,
    east: Math.max(cell(right, from.left) - 1, west),
    north: Math.max(cell(top, from.bottom) - 1, south),
  };
}

/** Lays a colour over what a cell has by now. */
function lay(cells: Uint8Array, at: number, color: Rgb, strength: number): void {
  const before = ((cells[at + 3] ?? 0) / 255) * (1 - strength);
  const all = strength + before;
  color.forEach((part, index) => {
    cells[at + index] = Math.round(
      (part * 255 * strength + (cells[at + index] ?? 0) * before) / all,
    );
  });
  cells[at + 3] = Math.round(all * 255);
}

/**
 * The paint of a map's regions, a smaller one over a larger one, as the mouse finds them, and those chosen over all.
 * @param chosen The numbers of the regions that are chosen.
 */
export function paintOf(
  regions: readonly RegionMark[],
  chosen: ReadonlySet<number>,
  terrain: Terrain,
): Paint | null {
  const { left, bottom, right, top } = edgesOf(terrain);
  const [columns, rows] = [right - left, top - bottom].map((size) => size / pathingRules.cellSize);
  if (regions.length === 0 || !columns || !rows) return null;
  const cells = new Uint8Array(columns * rows * 4);
  const size = (each: Edges) => (each.right - each.left) * (each.top - each.bottom);
  const isChosen = ({ number }: RegionMark) => chosen.has(number);
  const order = regions.toSorted(
    (a, b) => Number(isChosen(a)) - Number(isChosen(b)) || size(b) - size(a),
  );
  for (const region of order) {
    const { west, south, east, north } = cellsOf(region, { left, bottom });
    const own = rgb(region.color);
    const strong = isChosen(region) ? strengths.chosen : strengths.others;
    const corner: Rgb = isChosen(region) ? [1, 1, 1] : own;
    for (let row = Math.max(south, 0); row <= Math.min(north, rows - 1); row++) {
      const along = row === south || row === north;
      for (let column = Math.max(west, 0); column <= Math.min(east, columns - 1); column++) {
        const across = column === west || column === east;
        const at = (row * columns + column) * 4;
        if (along && across) lay(cells, at, corner, strong.corner);
        else lay(cells, at, own, along || across ? strong.border : strong.inside);
      }
    }
  }
  return { columns, rows, cells };
}

/** The paint on the card; a single empty cell while there is none. */
export class RegionTexture {
  texture: WebGLTexture;
  /** Whether there is anything to paint. */
  painted = false;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.texture = byteTexture(gl, 1, 1, 4, new Uint8Array(4));
  }

  set(paint: Paint | null): void {
    const { gl } = this;
    if (!paint && !this.painted) return;
    gl.deleteTexture(this.texture);
    this.texture = paint
      ? byteTexture(gl, paint.columns, paint.rows, 4, paint.cells)
      : byteTexture(gl, 1, 1, 4, new Uint8Array(4));
    this.painted = paint !== null;
  }

  dispose(): void {
    this.gl.deleteTexture(this.texture);
  }
}
