<script module lang="ts">
/** An entry of a menu, or a line between two. */
export type MenuItem =
  | {
      name: string;
      /** What stands small at its right, such as its key. */
      note?: string;
      /** Whether it cannot be picked now. */
      off?: boolean;
      run: () => unknown;
    }
  | "line";
</script>

<script lang="ts">
/**
 * The menu of a button, on Bits UI's dropdown menu (mdlsvensson, 2026-10-28). The arrow keys and typed letters move between
 * its entries, and Enter runs one. A click outside it or Esc closes it. The button closes it itself.
 */
import { DropdownMenu } from "bits-ui";

type Props = {
  /** The menu's name for screen readers. */
  label: string;
  items: MenuItem[];
  /** The button. */
  anchor: HTMLElement;
  /** Whether it hangs from the right end of the button, as one shape with it (`.menu-list` in base.css). */
  joined?: boolean;
  onclose: () => void;
};

let { label, items, anchor, joined = false, onclose }: Props = $props();
</script>

<DropdownMenu.Root open onOpenChange={(open) => !open && onclose()}>
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      customAnchor={anchor}
      side="bottom"
      align={joined ? "end" : "start"}
      collisionPadding={4}
      onCloseAutoFocus={(event) => event.preventDefault()}
      onInteractOutside={(event) => {
        if (event.target instanceof Node && anchor.contains(event.target)) event.preventDefault();
      }}
      aria-label={label}
      data-popup
      class="z-50 max-h-[320px] min-w-[210px] max-w-[360px] overflow-auto rounded-ui border border-line bg-panel p-0.5 text-soft outline-none {joined
        ? 'menu-list'
        : ''}"
    >
      {#each items as item, index (index)}
        {#if item === "line"}
          <DropdownMenu.Separator class="mx-px my-0.5 h-px bg-line" />
        {:else}
          <DropdownMenu.Item
            disabled={item.off}
            textValue={item.name}
            onSelect={() => void item.run()}
            class="flex w-full cursor-default items-center gap-6 px-4 py-0.5 text-left outline-none data-disabled:opacity-40 data-highlighted:bg-selection data-highlighted:text-normal"
          >
            <span class="min-w-0 truncate">{item.name}</span>
            {#if item.note}
              <span class="ml-auto shrink-0 font-mono text-mono text-faint">{item.note}</span>
            {/if}
          </DropdownMenu.Item>
        {/if}
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
