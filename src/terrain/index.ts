import MountainSnow from "@lucide/svelte/icons/mountain-snow";
import { type Shell, type Subject, t, view } from "../controls/index.ts";
import { nextGrid, nextPathing } from "./layers.ts";
import TerrainPage from "./TerrainPage.svelte";
import { TerrainEditor } from "./terrain.svelte.ts";

/** The map's terrain as a subject: the map drawn, with what stands on it. */
export function terrain(shell: Shell): Subject {
  const editor = new TerrainEditor(shell);
  return {
    page: {
      id: "showTerrain",
      name: t("terrain.page"),
      icon: MountainSnow,
      view: view(TerrainPage, { editor }),
    },
    changed: ({ parts }) => (parts.terrain?.changes ? t("terrain.changed") : ""),
    commands: [
      // World Editor's keys.
      {
        id: "nextGrid",
        name: t("command.nextGrid"),
        keys: ["G"],
        boxHasIt: true,
        run: () => {
          editor.layers = nextGrid(editor.layers);
        },
      },
      {
        id: "nextPathing",
        name: t("command.nextPathing"),
        keys: ["P"],
        boxHasIt: true,
        run: () => {
          editor.layers = nextPathing(editor.layers);
        },
      },
    ],
  };
}
