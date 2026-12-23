import { describe, expect, it } from "vitest";
import { showsIn, withEffects } from "./effects.ts";
import type { ParsedModel } from "./mdx.ts";

const model = (...effects: { Path?: string; AnimVisibilityGuide?: string }[]): ParsedModel => ({
  Sequences: [],
  Textures: [{ Image: "Textures\\Own.blp" }],
  Materials: [],
  Geosets: [],
  GeosetAnims: [],
  Nodes: [],
  ParticleEmitters2: [{ ObjectId: 9 }],
  ParticleEmitterPopcorns: effects.map((effect, index) => ({
    ObjectId: index,
    PivotPoint: [1, 2, 60],
    ...effect,
  })),
});

const brazier = "SharedFX/Fire_Brazier/Fire_Brazier.pkfx";

describe("showsIn", () => {
  it("follows what an effect says of Always, and of the sequence by its name", () => {
    expect(showsIn("Always=on, Death=off", "Stand 1")).toBe(true);
    expect(showsIn("Always=on, Death=off", "Death")).toBe(false);
    expect(showsIn("Always=Off,Stand=On", "Stand 1")).toBe(true);
    expect(showsIn("Always=off", "Stand")).toBe(false);
  });

  it("minds only names whose words all are the sequence's, and of those the one with most", () => {
    expect(showsIn("Always=Off,Stand Work=On", "Stand 1")).toBe(false);
    expect(showsIn("Always=Off,Stand Work=On", "Stand Work")).toBe(true);
    expect(showsIn("Stand=on, Stand 2=off, Always=off", "Stand - 2")).toBe(false);
    expect(showsIn("Stand=on, Stand 2=off, Always=off", "Stand - 1")).toBe(true);
  });

  it("has an effect show that says nothing of it", () => {
    expect(showsIn(undefined, "Stand")).toBe(true);
    expect(showsIn("Death=off", "Stand")).toBe(true);
  });
});

describe("withEffects", () => {
  it("puts a known effect's particles where the effect is, by whatever folder its file is in", () => {
    const {
      ParticleEmitters2 = [],
      ParticleEmitterPopcorns,
      Textures,
    } = withEffects(model({ Path: "Some\\Folder\\FIRE_BRAZIER.pkfx" }), "Stand");
    const [own, first] = ParticleEmitters2;
    expect(own?.ObjectId).toBe(9);
    expect(ParticleEmitters2.length).toBeGreaterThan(2);
    expect(first?.ObjectId).toBe(0);
    expect(Array.from(first?.PivotPoint ?? []).slice(0, 2)).toEqual([1, 2]);
    expect(first?.PivotPoint?.[2]).toBeGreaterThanOrEqual(60);
    // Its textures come after the model's own, each once.
    expect(Textures[0]?.Image).toBe("Textures\\Own.blp");
    expect(Textures[first?.TextureID ?? 0]?.Image).toMatch(/^Textures\/FX\//);
    expect(new Set(Textures.map(({ Image }) => Image)).size).toBe(Textures.length);
    expect(ParticleEmitterPopcorns).toEqual([]);
  });

  it("lets smoke cover what is behind it, and has light round a thing shine from behind the thing", () => {
    const emittersOf = (path: string) =>
      withEffects(model({ Path: path }), "Stand").ParticleEmitters2?.slice(1) ?? [];
    expect(emittersOf("SharedFX/Building_Smoke_Small.pkfx").map((each) => each.FilterMode)).toEqual(
      [0],
    );
    const light = emittersOf("SharedFX/ItemGold.pkfx");
    expect(light[0]?.FilterMode).toBe(1);
    expect(light[0]?.effect?.beneath).toBe(true);
  });

  it("leaves out what does not show in the sequence, and keeps what is not known", () => {
    const lamp = { Path: "SharedFX/Lamp.pkfx" };
    const { ParticleEmitters2, ParticleEmitterPopcorns } = withEffects(
      model(
        { Path: brazier, AnimVisibilityGuide: "Always=on, Death=off" },
        { ...lamp, AnimVisibilityGuide: "Death=off" },
        { ...lamp, AnimVisibilityGuide: "Always=on" },
      ),
      "Death",
    );
    expect(ParticleEmitters2).toHaveLength(1);
    expect(ParticleEmitterPopcorns).toHaveLength(1);
  });

  it("gives a model without effects back as it is", () => {
    const { ParticleEmitterPopcorns: _, ...plain } = model();
    expect(withEffects(plain, "Stand")).toEqual(plain);
  });
});
