<script lang="ts">
/** The shelf of the Select tools: whether they choose things or a piece of the ground, and what a paste puts down. */
import ClipboardPaste from "@lucide/svelte/icons/clipboard-paste";
import MousePointer2 from "@lucide/svelte/icons/mouse-pointer-2";
import Scan from "@lucide/svelte/icons/scan";
import { t } from "../../controls/index.ts";
import { choicesOf } from "../looks.ts";
import IconChoice from "../parts/IconChoice.svelte";
import Section from "../parts/Section.svelte";
import TextButton from "../parts/TextButton.svelte";
import type { TerrainEditor } from "../terrain.svelte.ts";
import PasteOptions from "./PasteOptions.svelte";
import ShelfParts from "./ShelfParts.svelte";

let { editor }: { editor: TerrainEditor } = $props();

const { tools, things } = $derived(editor);

const looks = {
  things: { name: t("terrain.selects.things"), icon: MousePointer2 },
  ground: { name: t("terrain.selects.ground"), icon: Scan },
};
</script>

<ShelfParts>
  {#snippet settings()}
    <Section title={t("terrain.selects")} note={looks[tools.selects].name}>
      <IconChoice
        label={t("terrain.selects")}
        options={choicesOf(looks)}
        value={tools.selects}
        onpick={(selects) => editor.choose(selects)}
      />
    </Section>
  {/snippet}
  {#snippet picks()}
    <div>
      <TextButton onclick={things.paste}><ClipboardPaste size={13} />{t("menu.paste")}</TextButton>
    </div>
    {#if editor.clip.pasting || tools.selects === "ground"}
      <PasteOptions {editor} />
    {/if}
  {/snippet}
</ShelfParts>
