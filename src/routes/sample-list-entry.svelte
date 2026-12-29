<script lang="ts">
    import { globalAudio } from "$lib/shared/audio.svelte"
    import PackPreview from "$lib/components/pack-preview.svelte"
    import TagBadge from "$lib/components/tag-badge.svelte"
    import Waveform from "$lib/components/waveform.svelte"
    import type { SampleAsset } from "$lib/splice/types"
    import CircleX from "@lucide/svelte/icons/circle-x"
    import Pause from "@lucide/svelte/icons/pause"
    import Play from "@lucide/svelte/icons/play"
    import Check from "@lucide/svelte/icons/check"
    import Button from "$lib/components/ui/button/button.svelte"
    import * as Tooltip from "$lib/components/ui/tooltip/index.js"
    import LoaderCircle from "@lucide/svelte/icons/loader-circle"
    import {
        dataStore,
        fetchAssets,
        prefetchSample,
        queryStore,
        waveformFile,
    } from "$lib/shared/store.svelte"
    import { cn, formatDuration, formatKey, getKeyMatch } from "$lib/utils"
    import { loading } from "$lib/shared/loading.svelte"
    import { assetIconKey, assetIcons } from "$lib/shared/icons.svelte"
    import { handleSampleDrag } from "$lib/shared/drag.svelte"
    import { checkSampleSaved, getSavedSamplePath } from "$lib/shared/files.svelte"
    import { revealItemInDir } from "@tauri-apps/plugin-opener"
    import SampleActions from "$lib/components/sample-actions.svelte"

    let {
        class: className,
        selected,
        playing,
        sampleAsset,
    }: {
        class?: string
        selected: boolean
        playing: boolean
        sampleAsset: SampleAsset
    } = $props()

    let playButtonRef = $state<HTMLButtonElement>(null!)
    let hoverTimer: ReturnType<typeof setTimeout>

    $effect(() => () => clearTimeout(hoverTimer))

    $effect(() => {
        if (selected && playButtonRef) {
            playButtonRef.focus({ preventScroll: true })
        }
    })

    $effect(() => {
        checkSampleSaved(sampleAsset)
    })

    const pack = $derived(sampleAsset.parents.items[0])
    const waveform = $derived(waveformFile(sampleAsset))
    const device = $derived(sampleAsset.asset_devices?.[0]?.device.name)
    const iconKey = $derived(assetIconKey(sampleAsset))
    const RowIcon = $derived(iconKey in assetIcons ? assetIcons[iconKey] : CircleX)
    const name = $derived(sampleAsset.name.split("/").slice(-1)[0])
    const savedPath = $derived(getSavedSamplePath(sampleAsset.uuid))
    const keyMatch = $derived(
        queryStore.key
            ? getKeyMatch(
                  sampleAsset.key,
                  sampleAsset.chord_type,
                  queryStore.key,
                  queryStore.chord_type
              )
            : null
    )
</script>

<button
    class={cn(
        "group/row flex gap-4 items-center justify-between px-1.5 h-[56px] w-full rounded-lg focus:outline-none cursor-grab transition-colors duration-100",
        selected ? "bg-muted" : "hover:bg-muted/45",
        className
    )}
    id={`sample-list-entry-${sampleAsset.uuid}`}
    draggable="true"
    tabindex="-1"
    onmouseenter={() => {
        clearTimeout(hoverTimer)
        hoverTimer = setTimeout(() => prefetchSample(sampleAsset), 120)
    }}
    onmouseleave={() => clearTimeout(hoverTimer)}
    onmousedown={() => globalAudio.selectSampleAsset(sampleAsset, false)}
    ondragstart={(event) => handleSampleDrag(event, sampleAsset)}
>
    <PackPreview {pack} />
    <Button
        variant="ghost"
        bind:ref={playButtonRef}
        class="group flex-shrink-0 focus:outline-none"
        size="icon-lg"
        onclick={() =>
            playing
                ? globalAudio.ref?.pause()
                : globalAudio.playSampleAsset(sampleAsset)}
    >
        {#if (selected && globalAudio.loading) || (loading.samplesCount && loading.samples.has(sampleAsset.uuid))}
            <LoaderCircle class="animate-spin" />
        {:else if playing}
            <Pause />
        {:else}
            <Play class="group-hover:block hidden" />
            <RowIcon class="group-hover:hidden" />
        {/if}
    </Button>
    <div class="min-w-32 w-96 flex-[3_1_auto] overflow-clip">
        <div
            class={cn(
                "text-left relative after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-5 after:bg-gradient-to-r after:from-transparent after:pointer-events-none",
                selected ? "after:to-muted" : "after:to-background group-hover/row:after:to-transparent"
            )}
        >
            <div class="flex items-center gap-1.5 min-w-0">
                <Tooltip.Root>
                    <Tooltip.Trigger
                        class={cn(
                            "overflow-clip text-nowrap text-sm cursor-grab truncate",
                            selected ? "font-medium text-foreground" : "text-foreground/90"
                        )}
                    >
                        {name}
                    </Tooltip.Trigger>
                    <Tooltip.Content>
                        {name}
                    </Tooltip.Content>
                </Tooltip.Root>
                {#if savedPath}
                    <span
                        role="button"
                        tabindex="-1"
                        title="Saved locally — click to show in Finder"
                        class="shrink-0 inline-flex items-center justify-center rounded-full bg-muted/80 p-0.5 text-foreground/75 hover:text-foreground hover:bg-accent transition-colors"
                        onmousedown={(e) => e.stopPropagation()}
                        onclick={(e) => {
                            e.stopPropagation()
                            revealItemInDir(savedPath)
                        }}
                        onkeydown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.stopPropagation()
                                revealItemInDir(savedPath)
                            }
                        }}
                    >
                        <Check class="size-3" />
                    </span>
                {/if}
            </div>
            <div class="flex gap-0.5 text-xs overflow-clip text-nowrap mt-0.5">
                {#if device}
                    <span
                        class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-foreground"
                        title="Made for {device}">{device}</span
                    >
                {/if}
                {#each sampleAsset.tags as tag (tag.uuid)}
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
    {#if waveform && sampleAsset.duration}
        <Waveform
            src={waveform.url}
            progress={selected ? globalAudio.progress() : 0}
            onseek={(progress) => {
                const startTime = progress * ((sampleAsset.duration ?? 0) / 1000)
                globalAudio.playSampleAsset(sampleAsset, startTime)
            }}
            class="min-w-32 w-[150px] h-11 flex-grow md:block hidden"
        />
    {:else}
        <div class="min-w-32 w-[150px] flex-grow md:flex hidden items-center">
            <div class="h-1 w-full rounded-full bg-muted overflow-hidden">
                <div
                    class="h-full bg-primary transition-[width]"
                    style="width: {selected ? globalAudio.progress() * 100 : 0}%"
                ></div>
            </div>
        </div>
    {/if}
    <div class="text-muted-foreground text-sm tabular-nums flex-shrink-0 w-14 flex-grow">
        {formatDuration(sampleAsset.duration)}
    </div>
    <div
        class={cn(
            "text-sm tabular-nums flex-shrink-0 w-14 flex-grow",
            keyMatch === "exact"
                ? "text-foreground font-medium"
                : keyMatch === "relative"
                  ? "text-foreground/75"
                  : "text-muted-foreground"
        )}
        title={keyMatch === "exact"
            ? "Exact key match"
            : keyMatch === "relative"
              ? "Relative key match"
              : undefined}
    >
        {(sampleAsset.key &&
            formatKey(sampleAsset.key, sampleAsset.chord_type)) ??
            "--"}
    </div>
    <div class="text-muted-foreground text-sm tabular-nums flex-shrink-0 w-14 flex-grow">
        {sampleAsset.bpm ?? "--"}
    </div>
    <SampleActions {sampleAsset} />
</button>
