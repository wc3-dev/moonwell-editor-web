import type { CameraWays } from "../mapView/index.ts";
import { remember, remembered } from "../settings/index.ts";

/** How the user looks at the map, whatever map is open: how the camera may move, and what lies over the view and beside it. */
export class Sight {
  /** How the camera may move. */
  ways = $state.raw<CameraWays>({ limited: true, locked: false });
  /** Whether the bars of the game's cinematics lie over the view. */
  letterbox = $state(false);
  /** Whether the panel with the tools shows beside the map. */
  panel = $state(true);
  #gizmo = $state(remembered("showsGizmo") === true);

  /**
   * Whether the gizmo is on what is chosen. Off until the user shows it, and remembered (mdlsvensson, 2026-12-25). The game's
   * selection circles are there either way, faint under the gizmo.
   */
  get gizmo(): boolean {
    return this.#gizmo;
  }

  set gizmo(on: boolean) {
    this.#gizmo = on;
    remember("showsGizmo", on);
  }

  readonly switchLimit = (): void => {
    this.ways = { ...this.ways, limited: !this.ways.limited };
  };

  readonly switchLock = (): void => {
    this.ways = { ...this.ways, locked: !this.ways.locked };
  };
}
