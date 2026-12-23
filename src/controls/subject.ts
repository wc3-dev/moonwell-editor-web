import type { Component } from "svelte";
import type { MapInfo, MapState } from "../bridge/index.ts";

/** An icon of the page (Lucide's). */
export type Icon = Component<{ size?: number }>;

/**
 * What a subject of the editor, such as the objects, hands the shell. The shell knows nothing else of it, and a subject
 * knows the shell only as `Shell`.
 */
export type Subject = {
  page: Page;
  commands: Command[];
};

/** A subject's page, which shows in the window while its button in the header is on. */
export type Page = {
  /** The id of the command that shows it, such as `showTerrain`. */
  id: string;
  name: string;
  icon: Icon;
  // biome-ignore lint/suspicious/noExplicitAny: `page` checks that the props are the component's own.
  view: Component<any>;
  props: Record<string, unknown>;
};

/** A page of a component with its props. */
export function page<Props extends Record<string, unknown>>(
  id: string,
  name: string,
  icon: Icon,
  view: Component<Props>,
  props: Props,
): Page {
  return { id, name, icon, view, props };
}

/** Something the user can ask for. */
export type Command = {
  /**
   * Its name in `hotkeys.json`, which is public: it stays the same from version to version. Subjects may share one, such as
   * `copy`: the one whose page shows runs.
   */
  id: string;
  /** Its name to show. */
  name: string;
  /** Its keys out of the box, such as `Ctrl+Shift+Z`. The user can give it others. */
  keys: string[];
  /** Whether there is something for it to do now; always, without this. */
  ready?: () => boolean;
  /** True for what a text box does by itself, such as undo: while the user types in one, its keys are the box's. */
  boxHasIt?: boolean;
  run: () => unknown;
};

/** What the shell gives every subject. */
export type Shell = {
  /** The open map; null with none. */
  readonly map: OpenMap | null;
  /** Shows a short message in the status bar for a while. */
  say(text: string, options?: Notice): void;
  /** The user is at another place now. Back and forward go to it, on the page that shows now. */
  visit(place: Place): void;
};

/** Something the user has looked at, such as an object, for back and forward. */
export type Place = {
  /** The same for the same place, and for no other. */
  key: string;
  /** What to call it now. */
  name: () => string;
  /** What stands small beside its name, such as its id. */
  note: string;
  /** Goes there again. */
  show: () => unknown;
  /** The user leaves it: what is to be as it was when they come back, such as how far it was scrolled, is kept here. */
  leave?: () => void;
};

export type Notice = {
  /** True for something that went wrong. */
  warn?: boolean;
  /** What its tooltip says after the message. */
  more?: string;
};

/** The open map and where it stands. */
export type OpenMap = {
  /** What it is: another object once another map is open, or this one was read again. */
  readonly info: MapInfo;
  readonly state: MapState;
};
