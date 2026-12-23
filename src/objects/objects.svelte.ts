import { tick } from "svelte";
import { errorText, FromMap, type Kind, type ObjectView, part } from "../bridge/index.ts";
import type { Place, Shell } from "../controls/index.ts";
import { inMode } from "../fields/index.ts";
import type { ObjectLists } from "../lists/index.ts";

const messages = part("objects");

/** What the object page shows: a kind's tree, and the object picked in it. */
export class ObjectEditor {
  readonly kind: Kind = "unit";
  filter = $state("");
  /** True while each field shows its id. */
  showIds = $state(false);
  /** What the fields scroll in, while an object shows. */
  scroller = $state.raw<HTMLElement | undefined>();

  readonly lists: ObjectLists;
  readonly #shell: Shell;
  readonly #views: FromMap<{ kind: Kind; id: string }, ObjectView>;
  // The object picked, and the path of the map it was picked in: another map starts with none.
  #picked = $state.raw<{ map: string; id: string } | null>(null);
  #last: ObjectView | null = null;

  /** The id of the object picked; null for none. */
  readonly id = $derived.by(() => {
    const map = this.#shell.map?.info.path;
    return this.#picked && this.#picked.map === map ? this.#picked.id : null;
  });

  /** Why the object picked cannot be shown; "" when it can. */
  readonly problem = $derived.by(() =>
    this.id === null ? "" : this.#views.problem({ kind: this.kind, id: this.id }),
  );

  /** The object picked; until it is there the one shown before, so the page does not blink. Null for none. */
  readonly shown = $derived.by(() => {
    if (this.id === null) {
      this.#last = null;
      return null;
    }
    const view = this.#views.get({ kind: this.kind, id: this.id });
    if (view) this.#last = { ...view, fields: view.fields.map(inMode) };
    return this.#last;
  });

  constructor(shell: Shell, lists: ObjectLists) {
    this.#shell = shell;
    this.lists = lists;
    this.#views = new FromMap(shell, ["objects"], messages.object);
  }

  pick = (id: string): void => {
    this.#shell.visit(this.#placeOf(id));
    this.#show(id);
  };

  #show(id: string): void {
    const map = this.#shell.map;
    if (map) this.#picked = { map: map.info.path, id };
  }

  /** An object as a place to go back to, where its fields are scrolled as they were. */
  #placeOf(id: string): Place {
    const { kind } = this;
    let scrolled = 0;
    return {
      key: `${kind}:${id}`,
      name: () => this.lists.of(kind)?.find((entry) => entry.id === id)?.name ?? id,
      note: id,
      leave: () => {
        scrolled = this.scroller?.scrollTop ?? scrolled;
      },
      show: async () => {
        this.#show(id);
        await this.#views.caughtUp({ kind, id });
        await tick();
        // The user may have gone on already.
        if (this.id === id && this.scroller) this.scroller.scrollTop = scrolled;
      },
    };
  }

  /** Sets a field of an object. Gives why the core refused, or null once the page has the new value. */
  set = async (
    object: ObjectView,
    field: string,
    level: number,
    value: string,
  ): Promise<string | null> => {
    const { kind, id } = object;
    try {
      await messages.set({ kind, id, values: [{ field, level, value }] });
      await this.#views.caughtUp({ kind, id });
      return null;
    } catch (error) {
      return errorText(error);
    }
  };
}
