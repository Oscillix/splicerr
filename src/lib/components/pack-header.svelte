<script lang="ts">
    import type {
        PackAsset,
        PackByPermalinkResponse,
        PackDetails,
    } from "$lib/splice/types"
    import { querySplice, PacksByPermalink } from "$lib/splice/api"
    import { descrambleSample } from "$lib/splice/descrambler"
    import { fetch } from "@tauri-apps/plugin-http"
    import { openUrl, revealItemInDir } from "@tauri-apps/plugin-opener"
    import { Button } from "$lib/components/ui/button/index.js"
    import Play from "@lucide/svelte/icons/play"
    import Pause from "@lucide/svelte/icons/pause"
    import Download from "@lucide/svelte/icons/download"
    import ExternalLink from "@lucide/svelte/icons/external-link"
    import FolderOpen from "@lucide/svelte/icons/folder-open"
    import LoaderCircle from "@lucide/svelte/icons/loader-circle"
    import X from "@lucide/svelte/icons/x"
    import Building from "@lucide/svelte/icons/building-2"
    import {
        dataStore,
        fetchAssets,
        queryStore,
        searchByProvider,
    } from "$lib/shared/store.svelte"
    import { globalAudio } from "$lib/shared/audio.svelte"
    import { downloadPack, packDownload } from "$lib/shared/files.svelte"
    import { settingsDialog } from "$lib/shared/config.svelte"
    import { cn } from "$lib/utils"

    let { pack }: { pack: PackAsset } = $props()

    // Description, banner, demo and counts only come with the full pack query
    let details = $state<PackDetails | null>(null)
    let loadedFor = ""

    $effect(() => {
        const uuid = pack.uuid
        if (loadedFor == uuid) return
        loadedFor = uuid
        details = null
        stopDemo()
        querySplice(PacksByPermalink, { permalink: pack.permalink_slug }).then(
            (response) => {
                const loaded = (response as PackByPermalinkResponse | null)
                    ?.data?.pack
                if (loadedFor == uuid && loaded?.uuid == uuid) details = loaded
            }
        )
    })

    const info = $derived<PackDetails>(details ?? pack)
    const name = $derived(info.name.split("/").slice(-1)[0])
    const provider = $derived(info.provider ?? pack.provider)
    const fileURL = (type: string) =>
        info.files?.find((file) => file.asset_file_type_slug == type)?.url ??
        pack.files?.find((file) => file.asset_file_type_slug == type)?.url
    const cover = $derived(fileURL("cover_image") ?? pack.files?.[0]?.url)
    const banner = $derived(fileURL("banner_image"))
    const demo = $derived(fileURL("demo_mp3") ?? fileURL("preview_mp3"))
    const sampleCount = $derived(
        details?.child_asset_counts?.find((entry) => entry.type == "sample")
            ?.count
    )
    // Splice sends the description as HTML, keep only its text, one entry per paragraph
    const paragraphs = $derived.by(() => {
        if (!info.description) return []
        const doc = new DOMParser().parseFromString(
            info.description,
            "text/html"
        )
        const blocks = [...doc.body.querySelectorAll("p, li, h1, h2, h3, h4")]
        const texts = (blocks.length ? blocks : [doc.body]).map((element) =>
            (element.textContent ?? "").replace(/\s+/g, " ").trim()
        )
        return texts.filter((text) => text.length > 0)
    })

    let expanded = $state(false)
    let overflowing = $state(false)
    let descriptionRef = $state<HTMLElement | null>(null)

    $effect(() => {
        pack.uuid
        expanded = false
    })

    // Only offer "More" when the collapsed text is actually cut off
    $effect(() => {
        paragraphs
        if (!descriptionRef || expanded) return
        const element = descriptionRef
        const measure = () =>
            (overflowing = element.scrollHeight > element.clientHeight + 1)
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    })

    const packURL = $derived(
        `https://splice.com/sounds/packs/${pack.permalink_base_url}/${pack.permalink_slug}`
    )

    // ------------------------------- Demo -------------------------------
    let demoAudio: HTMLAudioElement | null = null
    let demoBlobURL: string | null = null
    let demoState = $state<"idle" | "loading" | "playing" | "paused">("idle")

    function stopDemo() {
        demoAudio?.pause()
        demoAudio = null
        if (demoBlobURL) URL.revokeObjectURL(demoBlobURL)
        demoBlobURL = null
        demoState = "idle"
    }

    // The demo is a plain mp3 for most packs, fall back to descrambling like the previews
    async function loadDemo(url: string) {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const data = new Uint8Array(await response.arrayBuffer())
        const isMP3 =
            (data[0] == 0x49 && data[1] == 0x44 && data[2] == 0x33) || // ID3
            (data[0] == 0xff && (data[1] & 0xe0) == 0xe0) // frame sync
        const bytes = isMP3 ? data : descrambleSample(data)
        return URL.createObjectURL(new Blob([bytes as BlobPart], { type: "audio/mp3" }))
    }

    async function toggleDemo() {
        if (!demo) return
        if (demoAudio) {
            if (demoAudio.paused) {
                globalAudio.ref?.pause()
                demoAudio.play()
            } else {
                demoAudio.pause()
            }
            return
        }
        demoState = "loading"
        const forPack = pack.uuid
        try {
            const url = await loadDemo(demo)
            if (forPack != pack.uuid) return URL.revokeObjectURL(url)
            demoBlobURL = url
            demoAudio = new Audio(url)
            demoAudio.volume = globalAudio.volume
            demoAudio.onplay = () => (demoState = "playing")
            demoAudio.onpause = () => (demoState = "paused")
            demoAudio.onended = () => (demoState = "paused")
            globalAudio.ref?.pause()
            await demoAudio.play()
        } catch (error) {
            console.error("⚠️ Couldn't play the pack demo", error)
            demoState = "idle"
        }
    }

    // Playing a sample stops the demo
    $effect(() => {
        if (!globalAudio.paused) demoAudio?.pause()
    })

    $effect(() => stopDemo)

    // ----------------------------- Download -----------------------------
    const download = $derived(
        packDownload.current?.packUuid == pack.uuid
            ? packDownload.current
            : null
    )
    const busy = $derived(
        download?.stage == "listing" || download?.stage == "saving"
    )
    const otherBusy = $derived(
        !download &&
            (packDownload.current?.stage == "listing" ||
                packDownload.current?.stage == "saving")
    )

    function startDownload() {
        downloadPack(pack, fileURL("demo_mp3")).then(() => {
            if (packDownload.current?.error?.includes("samples directory")) {
                settingsDialog.open = true
            }
        })
    }
</script>

<div class="relative overflow-hidden rounded-lg border bg-card">
    {#if banner}
        <img
            src={banner}
            alt=""
            class="absolute inset-0 size-full object-cover opacity-20 blur-md scale-110"
            draggable="false"
        />
    {/if}
    <div
        class="relative flex gap-3.5 p-3 bg-gradient-to-r from-background/95 via-background/85 to-background/60"
    >
        <img
            src={cover}
            alt={name}
            class="size-24 rounded-md object-cover shrink-0 bg-muted ring-1 ring-[var(--gray-a5)]"
            draggable="false"
        />
        <div class="flex flex-col gap-1 min-w-0 flex-grow">
            <div class="flex items-start gap-2">
                <div class="min-w-0 flex-grow">
                    <p class="text-[11px] font-medium text-muted-foreground tracking-wide uppercase">Pack</p>
                    <h2 class="text-base font-semibold leading-snug tracking-tight truncate">
                        {name}
                    </h2>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    class="shrink-0 size-7 text-muted-foreground hover:text-foreground"
                    title="Close pack (Esc)"
                    onclick={() => {
                        stopDemo()
                        queryStore.pack = null
                        fetchAssets()
                    }}
                >
                    <X class="size-4" />
                </Button>
            </div>
            <div
                class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground"
            >
                {#if provider}
                    <button
                        class="flex items-center gap-1 hover:text-foreground hover:underline underline-offset-2 transition-colors"
                        title="More from this label"
                        onclick={() => searchByProvider(provider)}
                    >
                        <Building class="size-3.5" />
                        {provider.name}
                    </button>
                    <span class="opacity-40">·</span>
                {/if}
                {#if info.main_genre}
                    <span class="capitalize">{info.main_genre}</span>
                    <span class="opacity-40">·</span>
                {/if}
                <span class="tabular-nums">
                    {(sampleCount ?? dataStore.total_records).toLocaleString()} samples
                </span>
            </div>
            {#if paragraphs.length}
                <div class="flex flex-col items-start gap-0.5 max-w-3xl">
                    <div
                        bind:this={descriptionRef}
                        class={cn(
                            "text-xs leading-relaxed text-muted-foreground min-w-0 w-full",
                            expanded
                                ? "flex flex-col gap-1.5 max-h-32 overflow-y-auto pr-2"
                                : "line-clamp-2"
                        )}
                    >
                        {#each paragraphs as paragraph, index}
                            {#if expanded}
                                <p>{paragraph}</p>
                            {:else}
                                <!-- One flowing block, so line-clamp can cut it -->
                                {index > 0 ? " " : ""}{paragraph}
                            {/if}
                        {/each}
                    </div>
                    {#if overflowing || expanded}
                        <button
                            class="text-[11px] font-medium text-foreground/75 hover:text-foreground hover:underline underline-offset-2 transition-colors"
                            onclick={() => (expanded = !expanded)}
                        >
                            {expanded ? "Show less" : "Show more"}
                        </button>
                    {/if}
                </div>
            {/if}
            <div class="flex flex-wrap items-center gap-1.5 mt-auto pt-1.5">
                {#if demo}
                    <Button
                        variant="secondary"
                        size="sm"
                        class="h-7"
                        onclick={toggleDemo}
                        disabled={demoState == "loading"}
                    >
                        {#if demoState == "loading"}
                            <LoaderCircle class="animate-spin" />
                        {:else if demoState == "playing"}
                            <Pause />
                        {:else}
                            <Play />
                        {/if}
                        Demo
                    </Button>
                {/if}
                {#if busy && download}
                    <div class="flex items-center gap-2 text-xs">
                        <LoaderCircle class="size-4 animate-spin" />
                        {#if download.stage == "listing"}
                            Listing samples{download.total
                                ? ` (${download.total})`
                                : ""}...
                        {:else}
                            Saving {download.done}/{download.total}
                        {/if}
                        <div class="w-24 h-1 rounded-full bg-muted overflow-hidden">
                            <div
                                class="h-full bg-primary transition-[width]"
                                style="width: {download.total
                                    ? (download.done / download.total) * 100
                                    : 0}%"
                            ></div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            class="h-7"
                            onclick={() => (download.signal.cancelled = true)}
                        >
                            Cancel
                        </Button>
                    </div>
                {:else}
                    <Button
                        variant="secondary"
                        size="sm"
                        class="h-7"
                        onclick={startDownload}
                        disabled={otherBusy}
                        title={otherBusy
                            ? "Another pack is downloading"
                            : "Save every sample of this pack to the samples directory"}
                    >
                        <Download /> Download pack
                    </Button>
                    {#if download?.stage == "done"}
                        <span class="text-xs text-muted-foreground">
                            Saved {download.done - download.failed}{download.failed
                                ? `, ${download.failed} failed`
                                : ""}
                        </span>
                    {:else if download?.stage == "cancelled"}
                        <span class="text-xs text-muted-foreground">
                            Cancelled after {download.done}
                        </span>
                    {:else if download?.stage == "error"}
                        <span class="text-xs text-destructive">
                            {download.error}
                        </span>
                    {/if}
                    {#if download?.folder && download.done > 0}
                        <Button
                            variant="ghost"
                            size="sm"
                            class="h-7"
                            onclick={() => download?.folder && revealItemInDir(download.folder)}
                        >
                            <FolderOpen /> Show folder
                        </Button>
                    {/if}
                {/if}
                <Button
                    variant="ghost"
                    size="sm"
                    class="h-7 ml-auto"
                    onclick={() => openUrl(packURL)}
                >
                    <ExternalLink /> Splice
                </Button>
            </div>
        </div>
    </div>
</div>
