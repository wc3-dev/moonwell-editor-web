<script lang="ts">
/** The whole page: the title bar, the header, the page of a subject or the start page, and the status bar. */
import { dialogOpen, sendTyped, t } from "../controls/index.ts";
import { currentCodeTheme, currentTheme, putOnCode, settings } from "../settings/index.ts";
import About from "./About.svelte";
import AlphaNotice from "./AlphaNotice.svelte";
import { wear } from "./appearance.ts";
import Header from "./Header.svelte";
import { hasTextToCopy, inPopup, isOwn, keyOf, typingIn } from "./keys.ts";
import Palette from "./Palette.svelte";
import Questions from "./Questions.svelte";
import SettingsDialog from "./SettingsDialog.svelte";
import StartPage from "./StartPage.svelte";
import StatusBar from "./StatusBar.svelte";
import type { EditorShell } from "./shell.svelte.ts";
import TitleBar from "./TitleBar.svelte";

let { shell }: { shell: EditorShell } = $props();

const title = $derived(
  shell.map
    ? t("window.title", { path: shell.map.info.path, app: t("window.app") })
    : t("window.app"),
);

// Before the page is there: it never shows in other colours than the theme's.
$effect.pre(() => wear(currentTheme(), shell.frame));
$effect(() => putOnCode(currentCodeTheme()));
$effect(() => shell.frame.scale(settings.scale));
$effect(() => void shell.frame.appear());

function onkeydown(event: KeyboardEvent): void {
  const { target } = event;
  // An open dialog has the keys.
  if (event.defaultPrevented || dialogOpen()) return;
  // A button clicked last would show its focus ring from now on.
  if (event.key === "Escape" && target instanceof HTMLButtonElement) target.blur();
  const key = keyOf(event);
  const command = key && shell.commandOf(key);
  if (!command || isOwn(target, key) || (command.boxHasIt && typingIn(target))) return;
  if (command.panelHasIt && inPopup(target)) return;
  if (key === "Ctrl+C" && hasTextToCopy(getSelection())) return;
  // The browser has its own use for some, such as saving the page.
  event.preventDefault();
  if (command.ready?.() ?? true) void command.run();
}

/** The mouse's buttons for back and forward. */
function onmouseup(event: MouseEvent): void {
  if (event.button !== 3 && event.button !== 4) return;
  event.preventDefault();
  if (!dialogOpen()) shell.walk(event.button === 3 ? -1 : 1);
}
</script>

<svelte:head><title>{title}</title></svelte:head>

<!-- A page that goes sends what is typed first. -->
<svelte:window
  {onkeydown}
  {onmouseup}
  onbeforeunload={sendTyped}
  oncontextmenu={(event) => {
    if (!typingIn(event.target)) event.preventDefault();
  }}
/>

<div class="grid h-full grid-cols-1 grid-rows-[23px_30px_1fr_22px]">
  <TitleBar {shell} />
  <Header {shell} />
  {#if shell.page}
    {@const { component: View, props } = shell.page.view}
    <div class="min-h-0"><View {...props} /></div>
  {:else}
    <StartPage {shell} />
  {/if}
  <StatusBar {shell} />
</div>

{#if shell.dialog === "settings"}
  <SettingsDialog {shell} />
{:else if shell.dialog === "about"}
  <About {shell} />
{:else if shell.dialog === "alpha"}
  <AlphaNotice onclose={() => (shell.dialog = null)} />
{:else if shell.dialog === "palette"}
  <Palette {shell} />
{/if}
<Questions session={shell.session} />
