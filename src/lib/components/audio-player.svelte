<script lang="ts">
    import { cn, formatSeconds } from "$lib/utils"
    import Button from "$lib/components/ui/button/button.svelte"
    import * as Popover from "$lib/components/ui/popover/index.js"
    import Play from "@lucide/svelte/icons/play"
    import Pause from "@lucide/svelte/icons/pause"
    import SkipForward from "@lucide/svelte/icons/skip-forward"
    import SkipBack from "@lucide/svelte/icons/skip-back"
    import { globalAudio, PLAYBACK_RATES } from "$lib/shared/audio.svelte"
    import type { MouseEventHandler } from "svelte/elements"
    import LoaderCircle from "@lucide/svelte/icons/loader-circle"
    import { loading } from "$lib/shared/loading.svelte"
    import PackPreview from "$lib/components/pack-preview.svelte"
    import * as Tooltip from "$lib/components/ui/tooltip"
    import { dataStore, fetchAssets, searchInPack } from "$lib/shared/store.svelte"
    import TagBadge from "$lib/components/tag-badge.svelte"
    import { assetIconKey, assetIcons } from "$lib/shared/icons.svelte"
    import CircleX from "@lucide/svelte/icons/circle-x"
    import VolumeX from "@lucide/svelte/icons/volume-x"
    import Volume1 from "@lucide/svelte/icons/volume-1"
    import Volume2 from "@lucide/svelte/icons/volume-2"
    import Repeat from "@lucide/svelte/icons/repeat"
    import LocateFixed from "@lucide/svelte/icons/locate-fixed"
    import { config, saveConfig } from "$lib/shared/config.svelte"

    let {
        class: className,
        onnext,
        onprev,
        onlocate,
        ...restProps
    }: {
        class?: string
        onnext: MouseEventHandler<HTMLButtonElement> &
            MouseEventHandler<HTMLAnchorElement>
        onprev: MouseEventHandler<HTMLButtonElement> &
            MouseEventHandler<HTMLAnchorElement>
        onlocate?: () => void
    } = $props()

    const currentPack = $derived(globalAudio.currentAsset?.parents.items[0])
    const currentName = $derived(globalAudio.currentAsset?.name.split("/").slice(-1)[0])
    const CurrentIcon = $derived(
        globalAudio.currentAsset && assetIconKey(globalAudio.currentAsset) in assetIcons
            ? assetIcons[assetIconKey(globalAudio.currentAsset)]
            : CircleX
    )
    const rateModified = $derived(globalAudio.playbackRate !== 1)
</script>

<div class={cn("flex flex-col w-full border-t bg-card/60 backdrop-blur-sm", className)} {...restProps}>
    <audio
        bind:this={globalAudio.ref}
        bind:paused={globalAudio.paused}
        bind:currentTime={globalAudio.currentTime}
        bind:duration={globalAudio.duration}
        bind:volume={globalAudio.volume}
        onloadstart={() => {
            globalAudio.loading = true
        }}
        oncanplaythrough={() => {
            globalAudio.loading = false
            globalAudio.applyPlaybackSettings()
        }}
    ></audio>
    <input
        style="--progress: {globalAudio.progress() * 100 || 0}%"
        type="range"
        aria-label="Seek"
        class="slider-nothumb seek-slider"
        min={0}
        max={globalAudio.duration || 0}
        step="any"
        bind:value={globalAudio.currentTime}
        onclick={() => globalAudio.ref?.play()}
    />
    <div class="flex items-center justify-between py-2 px-4 gap-4">
        <div class="flex items-center gap-0.5 shrink-0">
            <Button
                variant="ghost"
                size="icon-lg"
                title="Previous (↑)"
                onclick={onprev}
                disabled={!globalAudio.currentAsset}><SkipBack class="size-4" /></Button
            >
            <Button
                variant="ghost"
                size="icon-lg"
                title={globalAudio.paused ? "Play (Space)" : "Pause (Space)"}
                onclick={() => globalAudio.togglePlay()}
                disabled={!globalAudio.currentAsset}
            >
                {#if globalAudio.loading || loading.samplesCount}
                    <LoaderCircle class="size-4 animate-spin" />
                {:else if globalAudio.paused}
                    <Play class="size-4" />
                {:else}
                    <Pause class="size-4" />
                {/if}
            </Button>
            <Button
                variant="ghost"
                size="icon-lg"
                title="Next (↓)"
                onclick={onnext}
                disabled={!globalAudio.currentAsset}><SkipForward class="size-4" /></Button
            >
            <Button
                variant="ghost"
                size="icon"
                class={cn(
                    "size-8 ml-1 transition-colors",
                    config.repeat_audio
                        ? "text-foreground bg-muted"
                        : "text-muted-foreground hover:text-foreground"
                )}
                title={config.repeat_audio ? "Repeat on" : "Repeat off"}
                onclick={() => {
                    config.repeat_audio = !config.repeat_audio
                    if (globalAudio.ref && globalAudio.currentAsset) {
                        globalAudio.ref.loop =
                            globalAudio.currentAsset.asset_category_slug == "loop" &&
                            config.repeat_audio
                    }
                    saveConfig()
                }}
            >
                <Repeat class="size-3.5" />
            </Button>
            {#if onlocate && globalAudio.currentAsset}
                <Button
                    variant="ghost"
                    size="icon"
                    class="size-8 text-muted-foreground hover:text-foreground"
                    title="Jump to playing sample"
                    onclick={onlocate}
                >
                    <LocateFixed class="size-3.5" />
                </Button>
            {/if}
        </div>
        {#if globalAudio.currentAsset}
            <div class="flex gap-3 items-center shrink min-w-0 flex-grow justify-center max-w-2xl">
                <PackPreview side="top" pack={currentPack} />
                <div class="shrink-0 text-muted-foreground">
                    <CurrentIcon class="size-4" />
                </div>
                <div class="min-w-32 flex-grow overflow-clip">
                    <div
                        class="text-left pr-4 relative after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-gradient-to-r after:from-transparent after:pointer-events-none after:to-card"
                    >
                        <div class="flex items-baseline gap-2">
                            <Tooltip.Root>
                                <Tooltip.Trigger
                                    class="overflow-clip text-nowrap text-sm font-medium hover:underline underline-offset-2 text-left"
                                    onclick={() => currentPack && searchInPack(currentPack)}
                                >
                                    {currentName}
                                </Tooltip.Trigger>
                                <Tooltip.Content>
                                    {currentName} — click to open pack
                                </Tooltip.Content>
                            </Tooltip.Root>
                            {#if globalAudio.duration > 0}
                                <span class="text-[11px] text-muted-foreground tabular-nums shrink-0">
                                    {formatSeconds(globalAudio.currentTime)} / {formatSeconds(globalAudio.duration)}
                                </span>
                            {/if}
                        </div>
                        <div
                            class="flex gap-0.5 text-xs overflow-clip text-nowrap pr-2"
                        >
                            {#each globalAudio.currentAsset.tags as tag (tag.uuid)}
                                <TagBadge
                                    label={tag.label}
                                    variant="ghost"
                                    class="px-1 py-0.5 h-auto"
                                    count={dataStore.tag_summary.find(
                                        (t) => t.tag.uuid == tag.uuid
                                    )?.count ?? 0}
                                    onclick={() => {
                                        if (!dataStore.tags.includes(tag.uuid)) {
                                            dataStore.tags.push(tag.uuid)
                                            fetchAssets()
                                        }
                                    }}
                                />
                            {/each}
                        </div>
                    </div>
                </div>
            </div>
        {/if}
        <div class="flex items-center gap-1.5 shrink-0">
            <Popover.Root>
                <Popover.Trigger>
                    {#snippet child({ props })}
                        <button
                            {...props}
                            class={cn(
                                "h-7 px-2 rounded-md border text-[11px] font-medium tabular-nums transition-colors",
                                rateModified
                                    ? "border-primary/60 text-foreground bg-muted"
                                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/60"
                            )}
                            title="Playback speed & pitch"
                        >
                            {globalAudio.playbackRate}×
                        </button>
                    {/snippet}
                </Popover.Trigger>
                <Popover.Content class="w-[210px] p-2.5 flex flex-col gap-2 shadow-xl" align="end" side="top">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-medium text-muted-foreground">Speed</span>
                        <span class="text-xs tabular-nums text-muted-foreground">{globalAudio.playbackRate}×</span>
                    </div>
                    <div class="grid grid-cols-3 gap-1">
                        {#each PLAYBACK_RATES as rate}
                            <button
                                class={cn(
                                    "h-7 rounded text-xs font-medium tabular-nums transition-colors",
                                    globalAudio.playbackRate === rate
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                                )}
                                onclick={() => globalAudio.setPlaybackRate(rate)}
                            >
                                {rate}×
                            </button>
                        {/each}
                    </div>
                    <button
                        class="flex items-center justify-between rounded px-2 h-7 text-xs hover:bg-muted transition-colors border-t pt-1 mt-0.5"
                        onclick={() => globalAudio.togglePreservesPitch()}
                    >
                        <span class="text-muted-foreground">Preserve pitch</span>
                        <span class={cn("font-medium", globalAudio.preservesPitch ? "text-foreground" : "text-muted-foreground")}>
                            {globalAudio.preservesPitch ? "On" : "Off"}
                        </span>
                    </button>
                </Popover.Content>
            </Popover.Root>

            <div class="flex items-center gap-1.5 w-32">
                <Button
                    variant="ghost"
                    size="icon"
                    class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                    title={globalAudio.volume == 0 ? "Unmute" : "Mute"}
                    onclick={() => globalAudio.toggleMute()}
                >
                    {#if globalAudio.volume == 0}
                        <VolumeX class="size-4" />
                    {:else if globalAudio.volume < 0.5}
                        <Volume1 class="size-4" />
                    {:else}
                        <Volume2 class="size-4" />
                    {/if}
                </Button>
                <input
                    style="--progress: {globalAudio.volume * 100}%"
                    type="range"
                    aria-label="Volume"
                    class="slider-nothumb h-1.5 rounded-full"
                    min={0}
                    max={1}
                    step="any"
                    bind:value={globalAudio.volume}
                />
            </div>
        </div>
    </div>
</div>

<style>
    .slider-nothumb {
        -webkit-appearance: none;
        appearance: none;
        background: transparent;
        cursor: pointer;
        width: 100%;
        overflow: clip;
    }

    .seek-slider {
        height: 3px;
        transition: height 120ms ease;
    }

    .seek-slider:hover {
        height: 6px;
    }

    .slider-nothumb:focus {
        outline: none;
    }

    .slider-nothumb::-webkit-slider-runnable-track {
        height: 100%;
        background: linear-gradient(
            to right,
            var(--foreground) 0%,
            var(--foreground) calc(var(--progress, 0%)),
            var(--muted) calc(var(--progress, 0%)),
            var(--muted) 100%
        );
    }

    .slider-nothumb::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 1rem;
        height: 100%;
        opacity: 0;
    }

    .slider-nothumb:focus::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 1rem;
        height: 100%;
        opacity: 0;
    }

    .slider-nothumb::-moz-range-track {
        height: 100%;
        background: linear-gradient(
            to right,
            var(--foreground) 0%,
            var(--foreground) calc(var(--progress, 0%)),
            var(--muted) calc(var(--progress, 0%)),
            var(--muted) 100%
        );
    }

    .slider-nothumb::-moz-range-thumb {
        appearance: none;
        width: 1rem;
        height: 100%;
        opacity: 0;
    }

    .slider-nothumb:focus::-moz-range-thumb {
        appearance: none;
        width: 1rem;
        height: 100%;
        opacity: 0;
    }
</style>
