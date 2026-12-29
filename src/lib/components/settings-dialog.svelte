<script lang="ts">
    import * as Dialog from "$lib/components/ui/dialog"
    import Settings from "@lucide/svelte/icons/settings"
    import { buttonVariants } from "$lib/components/ui/button/index.js"
    import { cn } from "$lib/utils"
    import ExternalLink from "$lib/components/external-link.svelte"
    import Input from "$lib/components/ui/input/input.svelte"
    import Button from "$lib/components/ui/button/button.svelte"
    import FolderOpen from "@lucide/svelte/icons/folder-open"
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert"
    import Undo2 from "@lucide/svelte/icons/undo-2"
    import Label from "$lib/components/ui/label/label.svelte"
    import {
        config,
        isSamplesDirValid,
        saveConfig,
        settingsDialog,
        updateTheme,
    } from "$lib/shared/config.svelte"
    import Slider from "$lib/components/ui/slider/slider.svelte"
    import { open as openDialog } from "@tauri-apps/plugin-dialog"
    import ThemeSelect from "./theme-select.svelte"
    import Switch from "$lib/components/ui/switch/switch.svelte"

    let flashbangAudio = $state<HTMLAudioElement>(null!)
</script>

<Dialog.Root bind:open={settingsDialog.open}>
    <Dialog.Trigger
        class={cn(
            buttonVariants({ variant: "outline", size: "icon" }),
            "text-muted-foreground flex-shrink-0"
        )}><Settings /></Dialog.Trigger
    >
    <Dialog.Content class="sm:max-w-[460px]">
        <Dialog.Header>
            <Dialog.Title>Settings</Dialog.Title>
        </Dialog.Header>
        <div class="flex flex-col gap-5 py-3">
            <div class="flex flex-col gap-1.5">
                <Label for="fileInput">Samples Directory</Label>
                <p class="text-muted-foreground text-xs">
                    Where Splicerr saves downloaded packs and samples.
                </p>
                <div class="flex gap-2 mt-1">
                    <Input
                        id="fileInput"
                        type="text"
                        class={cn(
                            "text-xs font-mono",
                            !isSamplesDirValid() &&
                                "border-warn focus-visible:border-warn focus-visible:outline-warn"
                        )}
                        placeholder="e.g. .../Documents/Samples/Splice"
                        bind:value={config.samples_dir}
                        oninput={saveConfig}
                    />
                    <Button
                        class="flex-shrink-0"
                        size="icon"
                        variant="outline"
                        title="Choose folder"
                        onclick={() => {
                            openDialog({
                                multiple: false,
                                directory: true,
                            }).then((path) => {
                                if (path) {
                                    config.samples_dir = path
                                    saveConfig()
                                }
                            })
                        }}><FolderOpen /></Button
                    >
                </div>
                {#if !isSamplesDirValid()}
                    <div class="flex gap-1.5 items-center text-warn text-xs mt-0.5">
                        <TriangleAlert class="size-3.5 shrink-0" />
                        Enter a valid path to an existing directory.
                    </div>
                {/if}
            </div>

            <div class="border-t pt-4 flex items-center justify-between gap-4">
                <div class="flex flex-col gap-0.5">
                    <Label for="themeSelect">Theme</Label>
                    <p class="text-muted-foreground text-xs">Choose your appearance.</p>
                </div>
                <ThemeSelect
                    bind:value={config.ui_theme}
                    onselect={() => {
                        if (config.ui_theme == "light")
                            flashbangAudio.play()
                        updateTheme()
                        saveConfig()
                    }}
                />
                <audio
                    bind:this={flashbangAudio}
                    src="/flashbang.mp3"
                    preload="auto"
                ></audio>
            </div>

            <div class="flex flex-col gap-2">
                <div class="flex items-center justify-between">
                    <Label for="uiScaleSlider">UI Scale</Label>
                    <span class="text-xs text-muted-foreground tabular-nums">
                        {Math.round(config.ui_scale * 100)}%
                    </span>
                </div>
                <div class="flex items-center gap-3">
                    <Slider
                        id="uiScaleSlider"
                        min={0.5}
                        max={2}
                        step={0.1}
                        type="single"
                        bind:value={config.ui_scale}
                        onValueCommit={saveConfig}
                    />
                    <Button
                        class="flex-shrink-0 size-8 text-muted-foreground hover:text-foreground"
                        size="icon"
                        variant="outline"
                        title="Reset scale to 100%"
                        onclick={() => {
                            config.ui_scale = 1
                            saveConfig()
                        }}
                    >
                        <Undo2 class="size-3.5" />
                    </Button>
                </div>
            </div>

            <div class="border-t pt-4 flex flex-col gap-3.5">
                <div class="flex items-center justify-between gap-4">
                    <div class="flex flex-col gap-0.5">
                        <Label for="mp3DelayToggle">MP3 Delay Correction</Label>
                        <p class="text-muted-foreground text-xs">
                            Remove the encoder delay silence that MP3 adds to the start of every sample.
                        </p>
                    </div>
                    <Switch
                        id="mp3DelayToggle"
                        bind:checked={config.cut_mp3_delay}
                        onchange={() => {
                            config.cut_mp3_delay = !config.cut_mp3_delay
                            saveConfig()
                        }}
                    />
                </div>
                <div class="flex items-center justify-between gap-4">
                    <div class="flex flex-col gap-0.5">
                        <Label for="repeatAudioToggle">Repeat Audio</Label>
                        <p class="text-muted-foreground text-xs">
                            Loop playback automatically when a sample finishes.
                        </p>
                    </div>
                    <Switch
                        id="repeatAudioToggle"
                        bind:checked={config.repeat_audio}
                        onchange={() => {
                            config.repeat_audio = !config.repeat_audio
                            saveConfig()
                        }}
                    />
                </div>
            </div>
        </div>
        <Dialog.Footer class="border-t pt-3 sm:justify-center">
            <div
                class="text-muted-foreground inline-flex items-center text-xs text-nowrap"
            >
                Made with&nbsp;
                <ExternalLink to="https://svelte.dev" class="shrink-0"
                    ><img
                        class="size-4 align-middle"
                        src="/svelte.svg"
                        alt="Svelte"
                    /></ExternalLink
                >
                &nbsp;+&nbsp;
                <ExternalLink to="https://tauri.app" class="shrink-0"
                    ><img
                        class="size-4 align-middle"
                        src="/tauri.svg"
                        alt="Tauri"
                    /></ExternalLink
                >
                &nbsp;&&nbsp;
                <ExternalLink
                    to="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                    class="text-base align-middle">❤️</ExternalLink
                >
                &nbsp;by&nbsp;
                <ExternalLink
                    to="https://github.com/Robert-K"
                    class="text-foreground hover:underline">Kosro,</ExternalLink
                >
                &nbsp;inspired by&nbsp;
                <ExternalLink
                    to="https://github.com/ascpixi"
                    class="text-foreground hover:underline">ascpixi</ExternalLink
                >
            </div>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
