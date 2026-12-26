import { describe, expect, it } from "vitest";
import { readTerrain } from "../terrain.ts";
import { regionMark, terrainBytes } from "../testing.ts";
import { paintOf } from "./regions.ts";

/** Two by two tiles, eight by eight cells, from -128, -128. */
const terrain = readTerrain(
  terrainBytes(3, 3, () => 0),
  -128,
  -128,
);

/** How strong each cell is, from the top row to the bottom. */
function strengths(regions: Parameters<typeof paintOf>[0], chosen: number[] = []): number[][] {
  const paint = paintOf(regions, new Set(chosen), terrain);
  if (!paint) return [];
  const { columns, rows, cells } = paint;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      Number(((cells[((rows - 1 - row) * columns + column) * 4 + 3] ?? 0) / 255).toFixed(2)),
    ),
  );
}

describe("the paint of the regions", () => {
  const region = regionMark({ left: -96, bottom: -128, right: 32, top: 0, color: 0xff8000 });

  it("fills one see-through, with a border a cell wide and a mark at each corner", () => {
    const [c, b, i] = [0.85, 0.45, 0.2];
    const empty = [0, 0, 0, 0, 0, 0, 0, 0];
    expect(strengths([region])).toEqual([
      empty,
      empty,
      empty,
      empty,
      [0, c, b, b, c, 0, 0, 0],
      [0, b, i, i, b, 0, 0, 0],
      [0, b, i, i, b, 0, 0, 0],
      [0, c, b, b, c, 0, 0, 0],
    ]);
    const cells = paintOf([region], new Set(), terrain)?.cells;
    expect([...(cells?.subarray(4, 7) ?? [])]).toEqual([255, 128, 0]);
  });

  it("has one that is chosen stronger, with white corners, over the others", () => {
    const small = regionMark({ number: 2, left: -64, bottom: -96, right: 0, top: -32 });
    const [, , , , , row] = strengths([region, small], [1]);
    expect(row?.[1]).toBe(0.7);
    const cells = paintOf([small, region], new Set([1]), terrain)?.cells;
    expect([...(cells?.subarray(4, 8) ?? [])]).toEqual([255, 255, 255, 255]);
  });

  it("keeps to the map, and is none without regions", () => {
    const wide = regionMark({ left: -512, bottom: -512, right: 512, top: 512 });
    expect(strengths([wide]).flat()).toEqual(Array(64).fill(0.2));
    expect(paintOf([], new Set(), terrain)).toBeNull();
  });
});
