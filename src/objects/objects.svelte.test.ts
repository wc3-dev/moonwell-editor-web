// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { connect, type NewValue } from "../bridge/index.ts";
import { answered, FakeCore, mapAt, refused } from "../bridge/testing.ts";
import type { OpenMap, Place } from "../controls/index.ts";
import { fieldOf } from "../fields/testing.ts";
import { ObjectLists } from "../lists/index.ts";
import { ObjectEditor } from "./objects.svelte.ts";

const open = (path: string, version = 1): OpenMap => ({
  info: mapAt(path),
  state: {
    dirty: false,
    canUndo: false,
    canRedo: false,
    parts: { objects: { version, changes: 0 } },
  },
});

let core: FakeCore;
let life: string;
let map = $state.raw<OpenMap>(open("A"));
let editor: ObjectEditor;
let visited: Place[];

/** The object that shows. */
function shown(): string | undefined {
  const view = editor.shown;
  return view ? `${view.id} ${view.fields[0]?.value}` : undefined;
}
const shows = (text: string) => vi.waitFor(() => expect(shown()).toBe(text));

beforeEach(() => {
  life = "420";
  core = new FakeCore(({ command, args }) => {
    const { id, values } = args as { id: string; values?: NewValue[] };
    const value = values?.[0]?.value;
    if (command === "objects.set" && value && value !== "lots") {
      life = value;
      map = { info: map.info, state: open("", 2).state };
      return answered();
    }
    if (command === "objects.tree") return answered([{ id: "hfoo", name: "Footman" }]);
    if (command === "objects.object" && id !== "gone") {
      const fields = [fieldOf({ id: "uhpm", value: life })];
      return answered({ kind: "unit", id, fields });
    }
    return refused("noObject", `No ${id}.`);
  });
  connect(core);
  map = open("A");
  const shell = {
    get map() {
      return map;
    },
    say: () => {},
    visit: (place: Place) => visited.push(place),
  };
  visited = [];
  editor = new ObjectEditor(shell, new ObjectLists(shell));
});

describe("the object page", () => {
  it("shows the object picked", async () => {
    expect(shown()).toBeUndefined();
    editor.pick("hfoo");
    await shows("hfoo 420");
  });

  it("shows the one before until the next is there", async () => {
    editor.pick("hfoo");
    await shows("hfoo 420");
    editor.pick("hkni");
    expect(shown()).toBe("hfoo 420");
    await shows("hkni 420");
  });

  it("says why an object cannot be shown", async () => {
    editor.pick("gone");
    await vi.waitFor(() => expect(editor.problem).toBe("No gone."));
  });

  it("starts with none in another map, and keeps its object when the map is read again", async () => {
    editor.pick("hfoo");
    await shows("hfoo 420");
    map = open("A", 9);
    expect(editor.id).toBe("hfoo");
    map = open("B");
    expect([editor.id, editor.shown]).toEqual([null, null]);
    editor.pick("hkni");
    expect(editor.shown).toBeNull();
  });

  it("has the new value once an edit is said to be done, or says why it was refused", async () => {
    editor.pick("hfoo");
    await shows("hfoo 420");
    const view = editor.shown;
    if (!view) throw new Error("Nothing shows.");

    expect(await editor.set(view, "uhpm", 0, "500")).toBeNull();
    expect(shown()).toBe("hfoo 500");
    expect(await editor.set(view, "uhpm", 0, "lots")).toBe("No hfoo.");
  });
});

describe("an object as a place to go back to", () => {
  const scroller = document.createElement("div");

  it("is called what the tree calls it, and by its id until that is there", async () => {
    editor.pick("hfoo");
    const [place] = visited;
    expect([place?.key, place?.name(), place?.note]).toEqual(["unit:hfoo", "hfoo", "hfoo"]);
    await vi.waitFor(() => expect(place?.name()).toBe("Footman"));
  });

  it("shows again scrolled as it was left, without being visited anew", async () => {
    editor.scroller = scroller;
    editor.pick("hfoo");
    await shows("hfoo 420");
    const [place] = visited;
    scroller.scrollTop = 120;
    place?.leave?.();
    editor.pick("hkni");
    await shows("hkni 420");
    scroller.scrollTop = 0;

    await place?.show();

    expect([editor.id, scroller.scrollTop, visited.length]).toEqual(["hfoo", 120, 2]);
  });

  it("leaves the scroll alone when the user has gone on already", async () => {
    editor.scroller = scroller;
    editor.pick("hfoo");
    scroller.scrollTop = 120;
    visited[0]?.leave?.();
    editor.pick("hkni");
    scroller.scrollTop = 40;
    const back = visited[0]?.show();
    editor.pick("hkni");
    await back;
    expect(scroller.scrollTop).toBe(40);
  });
});
