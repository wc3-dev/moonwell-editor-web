<script lang="ts">
/**
 * Beside an object's fields (mdlsvensson, 2026-10-27): its model turning, its tooltip as the game shows it, the objects its
 * fields name, and those whose fields name it.
 */
import type { ObjectView } from "../bridge/index.ts";
import { t } from "../controls/index.ts";
import { ModelPreview } from "../modelPreview/index.ts";
import type { ObjectEditor } from "./editor.svelte.ts";
import { modelOf } from "./model.ts";
import Section from "./Section.svelte";
import Users from "./Users.svelte";
import { usesOf } from "./uses.ts";

let { editor, object }: { editor: ObjectEditor; object: ObjectView } = $props();

const model = $derived(modelOf(object));
const uses = $derived(usesOf(object, editor.lists));
const users = $derived(editor.usersOf(object));

let width = $state(0);
// The last two start closed (mdlsvensson, 2026-10-29).
const open = $state({ model: true, tooltip: true, uses: false, users: false });
</script>

<div bind:clientWidth={width}>
  <Section title={t("side.model")} bind:open={open.model}>
    {#if !model}
      <p class="m-0 text-faint">{t("side.noModel")}</p>
    {:else if width > 0}
      <ModelPreview {...model} size={Math.max(160, width)} choices />
    {/if}
  </Section>
  <Section title={t("side.uses")} count={uses.length} bind:open={open.uses}>
    <Users {editor} objects={uses} none={t("side.usesNone")} />
  </Section>
  <Section title={t("side.usedBy")} count={users.found?.length ?? null} bind:open={open.users}>
    {#if users.problem}
      <p class="m-0 text-warning">{users.problem}</p>
    {:else if users.found}
      <Users {editor} objects={users.found} none={t("side.usedByNone")} />
    {:else}
      <p class="m-0 text-faint">{t("side.looking")}</p>
    {/if}
  </Section>
</div>
