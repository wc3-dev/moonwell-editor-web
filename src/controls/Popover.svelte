<script lang="ts">
/**
 * A small panel under the element that opened it, on Bits UI's popover (mdlsvensson, 2026-10-28). It is placed on the page
 * and not in what scrolls there, so nothing cuts it off. It goes above the element where there is no room below, follows it as
 * the page under it scrolls, and hides while the element is out of view. A click outside it or Esc closes it. The element
 * closes it itself.
 */
import { Popover } from "bits-ui";
import type { Snippet } from "svelte";

type Props = {
  /** Its name for screen readers. */
  label: string;
  /** The element that opened it. */
  anchor: HTMLElement;
  onclose: () => void;
  children: Snippet;
  /** As big as what is in it, up to the window: a picker of icons or models. */
  large?: boolean;
  /** The list of a `.dropdown` button, as one shape with it (`.dropdown-list` in base.css). */
  dropdown?: boolean;
};

let { label, anchor, onclose, children, large = false, dropdown = false }: Props = $props();
</script>

<Popover.Root open onOpenChange={(open) => !open && onclose()}>
  <Popover.Portal>
    <Popover.Content
      role="dialog"
      aria-label={label}
      customAnchor={anchor}
      side="bottom"
      align="start"
      sideOffset={dropdown ? 0 : 4}
      collisionPadding={8}
      hideWhenDetached
      trapFocus={false}
      onOpenAutoFocus={(event) => event.preventDefault()}
      onCloseAutoFocus={(event) => event.preventDefault()}
      onEscapeKeydown={() => anchor.focus()}
      onInteractOutside={(event) => {
        if (event.target instanceof Node && anchor.contains(event.target)) event.preventDefault();
      }}
      data-popup
      class="z-40 w-max overflow-auto rounded-ui border border-line bg-panel p-0.5 text-soft outline-none {dropdown
        ? 'dropdown-list'
        : 'min-w-[200px]'} {large
        ? 'max-h-[calc(100vh-16px)] max-w-[calc(100vw-16px)]'
        : 'max-h-[320px] max-w-[360px]'}"
    >
      {@render children()}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
