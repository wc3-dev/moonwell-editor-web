// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SharedProperties, ThingProperties } from "../../bridge/index.ts";
import { answered } from "../../bridge/testing.ts";
import { entryOf } from "../../lists/testing.ts";
import { footman, regionMark } from "../../mapView/testing.ts";
import { areas, type Desk, type Given, openTerrain, showAreas } from "../desk.svelte.testing.ts";
import { sharedOf } from "./testing.ts";

let desk: Desk;
afterEach(() => {
  cleanup();
  desk.stop();
  vi.unstubAllGlobals();
});

const inspector = () => areas.inspector();
const box = (name: string) => inspector().getByRole<HTMLInputElement>("textbox", { name });
const press = (name: string) => fireEvent.click(inspector().getByRole("button", { name }));

/** Shows the page with some things chosen, of which the core says these values. */
async function show(
  given: Partial<ThingProperties>,
  chosen = [1],
  more: Given & { shared?: Partial<SharedProperties> } = {},
) {
  const { shared, ...others } = more;
  desk = await openTerrain({
    things: [footman(), footman({ number: 2 })],
    ...others,
    answers: {
      "terrain.properties": () => answered(sharedOf(given, shared)),
      "terrain.tables": () => answered({ items: [], groups: [] }),
      ...others.answers,
    },
  });
  showAreas(desk);
  desk.editor.chosen.choose(chosen);
  flushSync();
  await waitFor(() =>
    expect(desk.editor.offers.properties.now({ numbers: chosen })).not.toBeNull(),
  );
  flushSync();
}

describe("the values of the things chosen", () => {
  it("go to all of them, but not where they stand", async () => {
    await show({ health: 50 }, [1, 2], { shared: { differ: ["facing"] } });
    inspector().getByText("2 things chosen");
    expect(inspector().queryByRole("textbox", { name: "X" })).toBeNull();
    expect(box("Life %").value).toBe("50");
    // An empty box is for what the type has, or where they differ.
    expect([box("Mana").value, box("Mana").placeholder]).toEqual(["", "its type's"]);
    expect([box("Facing").value, box("Facing").placeholder]).toEqual(["", "several"]);
    box("Life %").focus();
    await fireEvent.input(box("Life %"), { target: { value: "" } });
    await fireEvent.blur(box("Life %"));
    await waitFor(() => expect(desk.sent).toHaveLength(1));
    expect(desk.sent).toEqual([["setProperties", { numbers: [1, 2], values: { health: -1 } }]]);
  });

  it("offer the classes a placed random item can have, and name the one it has", async () => {
    const random = { from: "any", level: 3, class: 7, group: 0, position: 0 } as const;
    await show({ kind: "item", typeId: "iDNR", random: { ...random, list: [] } });
    const picked = inspector().getByRole("combobox", { name: "Class" });
    expect(picked.textContent).toContain("Equipment");
    await fireEvent.click(picked);
    const names = (await screen.findAllByRole("option")).map((each) => each.textContent?.trim());
    expect(names).toEqual([
      "Permanent",
      "Charged",
      "Power up",
      "Artifact",
      "Purchasable",
      "Campaign",
      "Miscellaneous",
      "Any class",
    ]);
  });

  it("ask for the type of what is added at once, and send it when it is picked", async () => {
    const objects = {
      unit: [entryOf("nmrk", "Goblin Merchant")],
      ability: [entryOf("Adef", "Defend")],
    };
    const random = { from: "list", level: -1, class: 8, group: 0, position: 0 } as const;
    await show({ typeId: "bDNR", random: { ...random, list: [] } }, [1], {
      objects,
      shared: { has: ["drops", "random"] },
    });
    await press("Add a type");
    const search = await screen.findByPlaceholderText(/^Search units/);
    await waitFor(() => expect(document.activeElement).toBe(search));
    await fireEvent.input(search, { target: { value: "merchant" } });
    await waitFor(() => {
      const row = document.querySelector("[role=option]");
      expect(row?.getAttribute("aria-selected")).toBe("true");
    });
    expect(desk.sent).toEqual([]);
    await fireEvent.keyDown(search, { key: "Enter" });
    const list = [{ id: "nmrk", percent: 100 }];
    const sent = { numbers: [1], values: { random: { ...random, list } } };
    await waitFor(() => expect(desk.sent).toEqual([["setProperties", sent]]));
  });

  it("have a hero's level and attributes", async () => {
    const has = ["level", "strength", "agility", "intelligence", "health"] as const;
    await show({ typeId: "Hpal", level: 3 }, [1], { shared: { has: [...has] } });
    expect([box("Level").value, box("Strength").value]).toEqual(["3", ""]);
    expect(inspector().queryByRole("textbox", { name: "Gold" })).toBeNull();
  });

  it("have a mine's gold, also that of a type made from it", async () => {
    const objects = { unit: [entryOf("n000", "Rich Mine", { baseId: "ngol" })] };
    const things = [footman({ typeId: "n000" })];
    await show({ typeId: "n000", gold: 9000 }, [1], { objects, things });
    await waitFor(() => expect(box("Gold").value).toBe("9000"));
  });

  it("give a start location only to a player who has none", async () => {
    const players = [
      { number: 0, name: "Red" },
      { number: 1, name: "Blue" },
      { number: 2, name: "Teal" },
      { number: 24, name: "Neutral Hostile" },
    ];
    const start = { kind: "startLocation", typeId: "sloc" } as const;
    await show(start, [1], {
      things: [footman(start), footman({ ...start, number: 2, owner: 1 })],
      answers: { "terrain.players": () => answered(players) },
      shared: { has: ["x", "y", "owner"] },
    });
    const owner = inspector().getByRole("combobox", { name: "Player" });
    await waitFor(() => expect(owner.textContent).toContain("Red"));
    await fireEvent.click(owner);
    const names = (await screen.findAllByRole("option")).map((each) => each.textContent?.trim());
    expect(names).toEqual(["Red", "Teal"]);
  });
});

describe("asking for the values", () => {
  it("puts the cursor in the first of them, once they are there", async () => {
    await show({}, [1], { shared: { has: ["x", "y", "facing"] } });
    desk.editor.chosen.choose([2]);
    desk.editor.editValues();
    flushSync();
    await waitFor(() => expect(document.activeElement).toBe(box("Facing")));
    expect(desk.editor.asksValues).toBe(false);
  });

  it("does so for a region too", async () => {
    await show({}, [], { regions: [regionMark()] });
    desk.editor.pickMark({ kind: "region", number: 1 });
    desk.editor.editValues();
    flushSync();
    expect(document.activeElement).toBe(box("Name"));
  });
});

it("goes to the type in the Object Editor", async () => {
  await show({}, [1], { objects: { unit: [entryOf("hfoo", "Footman")] } });
  await press("Show in the Object Editor");
  expect(desk.shown).toEqual([["unit", "hfoo"]]);
});
