<script lang="ts">
/** The toolbar of the trigger editor: what makes a new item of the map's, and a new function of the trigger selected. */
import CirclePlay from "@lucide/svelte/icons/circle-play";
import CircleQuestionMark from "@lucide/svelte/icons/circle-question-mark";
import Flag from "@lucide/svelte/icons/flag";
import type { FunctionKind } from "../bridge/index.ts";
import { type Icon, IconButton, nameWithKey, t } from "../controls/index.ts";
import type { TriggerEditor } from "./editor.svelte.ts";
import { addCommands, addsName, newItems } from "./menus.ts";

let { editor }: { editor: TriggerEditor } = $props();

const { functions, readOnly, trigger } = $derived(editor);

/** World Editor has a flag, a question mark and an arrow for them too. */
const functionIcons: [kind: "event" | "condition" | "action", icon: Icon][] = [
  ["event", Flag],
  ["condition", CircleQuestionMark],
  ["action", CirclePlay],
];
const look = { size: 16, class: "rounded-ui p-1" };

function add(kind: FunctionKind): void {
  if (trigger) functions.askNew(trigger.id, kind);
}
</script>

<div class="flex shrink-0 gap-0.5" role="group" aria-label={t("triggers.newItems")}>
  {#each newItems as { kind, name, icon, command } (kind)}
    <IconButton
      {...look}
      {name}
      title={nameWithKey(editor, name, command)}
      {icon}
      disabled={readOnly}
      onclick={() => void editor.add(kind)}
    />
  {/each}
</div>
<span class="mx-1 h-4 w-px shrink-0 bg-line" aria-hidden="true"></span>
<div class="flex shrink-0 gap-0.5" role="group" aria-label={t("triggers.newFunctions")}>
  {#each functionIcons as [kind, icon] (kind)}
    <IconButton
      {...look}
      name={t("triggers.toSelected", { adds: addsName(kind) })}
      title={nameWithKey(editor, t("triggers.toSelected", { adds: addsName(kind) }), addCommands[kind])}
      {icon}
      disabled={readOnly || trigger === null}
      onclick={() => add(kind)}
    />
  {/each}
</div>
