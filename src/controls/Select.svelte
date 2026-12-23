<script lang="ts">
/**
 * A dropdown in the page's colours (mdlsvensson, 2026-10-27), on Bits UI's select (mdlsvensson, 2026-10-28): a button that
 * opens the list on it, or above it when there is no room below, as one shape (`.dropdown` in base.css). The list takes the
 * arrows, Home, End, Enter, Esc and typed letters.
 */
import ChevronDown from "@lucide/svelte/icons/chevron-down";
import { Select } from "bits-ui";
import type { Snippet } from "svelte";

type Props = {
  /** Its name for screen readers. */
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onpick: (value: string) => void;
  /** What stands before a choice's name, by its value. */
  leading?: Snippet<[string]>;
};

let { label, options, value, onpick, leading }: Props = $props();

const name = $derived(options.find((option) => option.value === value)?.label ?? value);
</script>

<Select.Root
  type="single"
  {value}
  items={options}
  onValueChange={(picked) => picked !== value && onpick(picked)}
>
  <Select.Trigger
    class="dropdown flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-ui border border-transparent bg-field py-px pr-1 pl-1.5 text-left text-normal hover:border-muted focus:border-accent focus:outline-none"
    aria-label={label}
  >
    {@render leading?.(value)}
    <span class="min-w-0 flex-1 truncate">{name}</span>
    <ChevronDown size={12} class="shrink-0 text-faint" />
  </Select.Trigger>
  <Select.Portal>
    <Select.Content
      side="bottom"
      align="start"
      collisionPadding={8}
      data-popup
      class="dropdown-list z-40 w-max max-w-[360px] rounded-ui border border-line bg-panel p-0.5 text-soft outline-none"
    >
      <Select.Viewport class="max-h-[306px]">
        {#each options as option (option.value)}
          <Select.Item
            value={option.value}
            label={option.label}
            class="flex cursor-pointer items-center gap-1 py-0.5 pr-2 pl-1 outline-none data-highlighted:bg-selection data-highlighted:text-normal data-selected:text-accent-text"
          >
            {@render leading?.(option.value)}
            <span class="truncate">{option.label}</span>
          </Select.Item>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>
