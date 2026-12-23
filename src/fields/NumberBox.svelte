<script lang="ts">
/**
 * The box of a number: one is typed, or a calculation (mdlsvensson, 2026-10-29), and the arrows beside it and those of the
 * keyboard go one up or down.
 */
import ChevronDown from "@lucide/svelte/icons/chevron-down";
import ChevronUp from "@lucide/svelte/icons/chevron-up";
import { onDestroy } from "svelte";
import type { FieldView } from "../bridge/index.ts";
import { t } from "../controls/index.ts";
import { calculate } from "./arithmetic.ts";
import { Draft } from "./draft.svelte.ts";
import { typeLook } from "./looks.ts";
import { realText } from "./values.ts";

type Props = {
  field: FieldView;
  look: string;
  /** What World Editor shows for a field that holds nothing. */
  empty: string;
  inCell: boolean;
  set: (value: string) => Promise<boolean>;
  dropped: () => void;
  wrong: boolean;
};

let { field, look, empty, inCell, set, dropped, wrong }: Props = $props();

const shown = $derived(field.type === "float" ? realText(field.value) : field.value);
const draft = new Draft({ value: () => shown, send, dropped: () => dropped() });

async function send(typed: string): Promise<boolean> {
  const result = calculate(typed, Number(field.value) || 0);
  const value = result === null ? typed : inType(result);
  // A real number typed as it shows, 0.150, is the one there already.
  const same = field.value !== "" && value.trim() !== "" && Number(value) === Number(field.value);
  if (!same) return set(value);
  dropped();
  return true;
}

/** A number as the field takes it: a whole one, or one without what is beyond a real's precision. */
function inType(number: number): string {
  return String(field.type === "int" ? Math.round(number) : Math.round(number * 1e6) / 1e6);
}

// The arrows send once they stop.
let stopped: ReturnType<typeof setTimeout> | undefined;
onDestroy(() => clearTimeout(stopped));

function step(by: number): void {
  const now = Number(draft.text ?? field.value);
  if (!Number.isFinite(now)) return;
  draft.type(String(Math.round((now + by) * 1e6) / 1e6));
  clearTimeout(stopped);
  stopped = setTimeout(draft.send, 400);
}

function onkeydown(event: KeyboardEvent): void {
  const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
  if (by === undefined) {
    draft.key(event);
    return;
  }
  event.preventDefault();
  step(by);
}

const arrows = [
  { by: 1, icon: ChevronUp, name: t("field.stepUp") },
  { by: -1, icon: ChevronDown, name: t("field.stepDown") },
];
</script>

<span class="group/number relative inline-flex max-w-full align-top {inCell ? 'w-full' : ''}">
  <input
    class="min-w-[calc(3ch+30px)] pr-4 pl-1.5 {inCell ? 'w-full' : 'max-w-full'} field-sizing-content {look} {typeLook}"
    inputmode="decimal"
    spellcheck="false"
    aria-label={field.label}
    aria-invalid={wrong}
    data-field="{field.id}:{field.level}"
    placeholder={empty}
    value={draft.text ?? shown}
    oninput={(event) => draft.type(event.currentTarget.value)}
    {onkeydown}
    onblur={() => {
      clearTimeout(stopped);
      void draft.send();
    }}
  />
  <!-- A click on them leaves the cursor where it is. -->
  <span
    class="absolute inset-y-px right-px flex w-3.5 flex-col opacity-0 group-focus-within/number:opacity-100 group-hover/number:opacity-100"
  >
    {#each arrows as { by, icon: Icon, name } (by)}
      <button
        type="button"
        tabindex="-1"
        class="flex min-h-0 flex-1 items-center justify-center text-faint hover:text-normal"
        aria-label={name}
        onmousedown={(event) => event.preventDefault()}
        onclick={() => step(by)}
      >
        <Icon size={11} strokeWidth={2.5} />
      </button>
    {/each}
  </span>
</span>
