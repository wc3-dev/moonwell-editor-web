import { mount } from "svelte";
import { type Connection, connect } from "./bridge/index.ts";
import { ObjectLists } from "./lists/index.ts";
import { objects } from "./objects/index.ts";
import { EditorShell, Window } from "./shell/index.ts";

/**
 * Puts the editor in an element of the page, over the connection it is handed. This is the one place that lists the
 * subjects.
 */
export function startEditor(connection: Connection, target: HTMLElement): Record<string, unknown> {
  connect(connection);
  const shell = new EditorShell((shell) => {
    const lists = new ObjectLists(shell);
    return [objects(shell, lists)];
  });
  void shell.start();
  return mount(Window, { target, props: { shell } });
}
