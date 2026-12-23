<script lang="ts">
/** Asks for the id of a new object, with the next free one filled in. */
import { Dialog, DialogButton, t } from "../controls/index.ts";
import type { Making, ObjectActions } from "./actions.svelte.ts";

type Props = { actions: ObjectActions; making: Making };

let { actions, making }: Props = $props();

let typed = $derived(making.id);
let refused = $derived(making.problem);
let busy = $state(false);

const problem = $derived(refused || actions.idProblem(making.from.kind, typed));
const close = () => {
  actions.making = null;
};

async function make(): Promise<void> {
  if (busy || actions.idProblem(making.from.kind, typed)) return;
  busy = true;
  refused = (await actions.make(making, typed)) ?? "";
  busy = false;
}
</script>

<Dialog
  title={making.copies
    ? t("newObject.paste", { name: making.from.name })
    : t("newObject.new", { name: making.from.name })}
  note={making.from.id}
  oncancel={close}
>
  <label class="flex items-center gap-2">
    {t("newObject.id")}
    <input
      class="w-28 rounded-ui border bg-field px-2 py-1 font-mono text-mono text-normal outline-none focus:border-accent {problem
        ? 'border-warning'
        : 'border-transparent'}"
      maxlength="4"
      spellcheck="false"
      autocomplete="off"
      aria-invalid={problem !== ""}
      bind:value={typed}
      oninput={() => (refused = "")}
      onkeydown={(event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        void make();
      }}
    />
  </label>
  {#if problem}
    <p class="mt-2 mb-0 text-warning" role="alert">{problem}</p>
  {/if}
  {#snippet actions()}
    <DialogButton onclick={close}>{t("dialog.cancel")}</DialogButton>
    <DialogButton look="primary" onclick={make}>
      {making.copies ? t("newObject.pasteIt") : t("newObject.make")}
    </DialogButton>
  {/snippet}
</Dialog>
