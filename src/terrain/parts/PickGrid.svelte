<script lang="ts">
/**
 * Many things to pick one of, side by side: a grid of their icons, or of their names in columns for those that have none.
 * Only the rows in view are drawn. The arrow keys pick the one beside once the grid has the focus.
 */
import Dices from "@lucide/svelte/icons/dices";
import { LongList } from "../../controls/index.ts";
import { Picture } from "../../lists/index.ts";
import type { Listing } from "./PickList.svelte";

type Props = {
  label: string;
  items: readonly Listing[];
  /** The key of the one picked; "" for none. */
  picked: string;
  onpick: (key: string) => void;
  /** Whether they show as their icons. */
  icons: boolean;
  /** The class of the names' colour. */
  color?: string;
};

let { label, items, picked, onpick, icons, color = "" }: Props = $props();

const cell = $derived(icons ? { width: 42, height: 42 } : { width: 190, height: 22 });
let width = $state(0);
// The scroll bar takes some of it.
const columns = $derived(Math.max(1, Math.floor((width - 8) / cell.width)));
const rows = $derived(
  Array.from({ length: Math.ceil(items.length / columns) }, (_, row) =>
    items.slice(row * columns, (row + 1) * columns),
  ),
);
const at = $derived(items.findIndex(({ key }) => key === picked));

let list: LongList<Listing[]> | undefined = $state();

// One that was picked elsewhere, such as for more of what is on the map, comes into view.
$effect(() => {
  if (at >= 0) list?.show(Math.floor(at / columns));
});

function onkeydown(event: KeyboardEvent): void {
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -columns,
    ArrowDown: columns,
  };
  const by = steps[event.key];
  const next = by && items[at < 0 ? 0 : Math.min(Math.max(at + by, 0), items.length - 1)];
  if (!next) return;
  event.preventDefault();
  onpick(next.key);
}
</script>

<div class="flex min-h-[44px] flex-1 flex-col" bind:clientWidth={width}>
  <LongList
    {label}
    role="listbox"
    items={rows}
    keyOf={(row) => row[0]?.key ?? ""}
    rowHeight={cell.height}
    bind:this={list}
    {onkeydown}
  >
    {#snippet row(cells)}
      <div class="flex" style:height="{cell.height}px" role="presentation">
        {#each cells as { key, name, note, icon } (key)}
          {@const on = key === picked}
          <button
            type="button"
            role="option"
            tabindex="-1"
            aria-selected={on}
            aria-label={name}
            class="shrink-0 rounded-ui border {icons
              ? 'grid place-items-center'
              : 'truncate px-1.5 text-left'} {on
              ? 'border-accent bg-accent-background text-accent-text'
              : `border-transparent hover:bg-hover ${color}`}"
            style:width="{cell.width}px"
            title={note ? `${name} (${note})` : name}
            onclick={() => {
              list?.focus();
              onpick(key);
            }}
          >
            {#if !icons}{name}{:else if icon}<Picture path={icon} class="size-9" />{:else}<Dices size={22} />{/if}
          </button>
        {/each}
      </div>
    {/snippet}
  </LongList>
</div>
