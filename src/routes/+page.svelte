<script lang="ts">
    import SampleListEntry from "./sample-list-entry.svelte"
    import SearchInput from "$lib/components/search-input.svelte"
    import { ScrollArea } from "$lib/components/ui/scroll-area"
    import { onMount, tick } from "svelte"
    import SortSelect from "$lib/components/sort-select.svelte"
    import Search from "lucide-svelte/icons/search"
    import Smile from "lucide-svelte/icons/smile"
    import Ghost from "lucide-svelte/icons/ghost"
    import Shuffle from "lucide-svelte/icons/shuffle"
    import Heart from "lucide-svelte/icons/heart"
    import History from "lucide-svelte/icons/history"
    import FolderHeart from "lucide-svelte/icons/folder-heart"
    import Button from "$lib/components/ui/button/button.svelte"
    import ProgressLoading from "$lib/components/progress-loading.svelte"
    import Separator from "$lib/components/ui/separator/separator.svelte"
    import SortHeader from "$lib/components/sort-header.svelte"
    import ChevronDown from "lucide-svelte/icons/chevron-down"
    import { cn } from "$lib/utils"
    import AssetCategorySelect from "$lib/components/asset-category-select.svelte"
    import BpmSelect from "$lib/components/bpm-select.svelte"
    import AudioPlayer from "$lib/components/audio-player.svelte"
    import TagBadge from "$lib/components/tag-badge.svelte"
    import { globalAudio } from "$lib/shared/audio.svelte"
    import type { AssetSortType, SampleAsset } from "$lib/splice/types"
    import { loading } from "$lib/shared/loading.svelte"
    import {
        dataStore,
        storeCallbacks,
        queryStore,
        fetchAssets,
        DEFAULT_SORT,
        randomSeed,
        searchInPack,
        prefetchSample,
        findSimilar,
    } from "$lib/shared/store.svelte"
    import ContentTypeSwitch from "$lib/components/content-type-switch.svelte"
    import SettingsDialog from "$lib/components/settings-dialog.svelte"
    import KeySelect from "$lib/components/key-select.svelte"
    import TagSearch from "$lib/components/tag-search.svelte"
    import TagGroups from "$lib/components/tag-groups.svelte"
    import DiscoverPacks from "$lib/components/discover-packs.svelte"
    import SearchScope from "$lib/components/search-scope.svelte"
    import LibraryNav from "$lib/components/library-nav.svelte"
    import PackHeader from "$lib/components/pack-header.svelte"
    import LabelHeader from "$lib/components/label-header.svelte"
    import ShortcutsHelp from "$lib/components/shortcuts-help.svelte"
    import {
        clearHistory,
        toggleLike,
        viewAssets,
        viewLabel,
        viewStore,
    } from "$lib/shared/library.svelte"
    import { saveSample } from "$lib/shared/files.svelte"
    import { settingsDialog } from "$lib/shared/config.svelte"

    $effect(() => {
        if (
            ["random", "popularity", "relevance", "recency"].includes(
                queryStore.sort
            )
        ) {
            queryStore.order = "DESC"
        }
    })

    storeCallbacks.onbeforedataupdate = () => {
        viewportRef.scrollTo({ top: 0, behavior: "smooth" })
    }

    storeCallbacks.onbeforetagsupdate = () => {
        tagsDrawerRef.style.height = `${tagsContainerRef.offsetHeight}px`
    }

    let expandTags = $state(false)

    let viewportRef = $state<HTMLElement>(null!)
    let tagsContainerRef = $state<HTMLElement>(null!)
    let tagsDrawerRef = $state<HTMLElement>(null!)
    let searchInputRef = $state<HTMLInputElement>(null!)

    const inSearch = $derived(viewStore.view == "search")

    // Search results, or the likes / history / collection being looked at
    const assets = $derived(viewAssets(viewStore.view) ?? dataStore.sampleAssets)

    $effect(() => {
        // Back to the top when switching views
        viewStore.view
        viewportRef?.scrollTo({ top: 0 })
    })

    const selectedSampleIndex = $derived(
        assets.findIndex(
            (sampleAsset) => sampleAsset.uuid == globalAudio.currentAsset?.uuid
        )
    )

    // Arrow-key browsing: have the next samples ready before they're asked for
    $effect(() => {
        const index = selectedSampleIndex
        if (index < 0) return
        prefetchSample(assets[index + 1])
        prefetchSample(assets[index + 2])
        prefetchSample(assets[index - 1])
    })

    // The first rows of a new result list are the likeliest to be played
    $effect(() => {
        if (selectedSampleIndex >= 0) return
        prefetchSample(assets[0])
    })

    const updateSort = (newSort: AssetSortType) => {
        if (queryStore.sort == newSort) {
            if (queryStore.order == "DESC") {
                queryStore.order = "ASC"
            } else {
                queryStore.sort = DEFAULT_SORT
            }
        } else {
            queryStore.sort = newSort
            queryStore.order = "DESC"
        }
        fetchAssets()
    }

    const playAt = (index: number) => {
        const sampleAsset = assets[index]
        if (!sampleAsset) return
        globalAudio.playSampleAsset(sampleAsset)
        document
            .getElementById(`sample-list-entry-${sampleAsset.uuid}`)
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }

    const gotoPrev = () => {
        if (selectedSampleIndex > 0) playAt(selectedSampleIndex - 1)
    }

    // Starts at the top when nothing from this list is selected
    const gotoNext = () => playAt(selectedSampleIndex + 1)

    // A short status line for keyboard actions without a visible button
    let flash = $state<string | null>(null)
    let flashTimer: ReturnType<typeof setTimeout>
    const showFlash = (message: string) => {
        flash = message
        clearTimeout(flashTimer)
        flashTimer = setTimeout(() => (flash = null), 2500)
    }

    const sampleName = (sampleAsset: SampleAsset) =>
        sampleAsset.name.split("/").slice(-1)[0]

    async function saveCurrent(sampleAsset: SampleAsset) {
        showFlash(`Saving ${sampleName(sampleAsset)}...`)
        loading.setCursor(true)
        try {
            await saveSample(sampleAsset)
            showFlash(`Saved ${sampleName(sampleAsset)}`)
        } catch (error: any) {
            if (String(error?.message).includes("Samples Directory")) {
                settingsDialog.open = true
            }
            showFlash(`Couldn't save: ${error?.message ?? error}`)
        } finally {
            loading.setCursor(false)
        }
    }

    const isTyping = (target: EventTarget | null) =>
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))

    function onkeydown(event: KeyboardEvent) {
        if (event.defaultPrevented) return

        if (isTyping(event.target)) {
            if (event.key == "Escape" && event.target == searchInputRef) {
                searchInputRef.blur()
            }
            return
        }

        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() == "f") {
            event.preventDefault()
            searchInputRef.focus()
            searchInputRef.select()
            return
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return

        // Leave keys alone while a popover / dialog has focus
        if (
            event.target instanceof HTMLElement &&
            event.target.closest("[role=dialog], [data-popover-content]")
        )
            return

        const current = globalAudio.currentAsset
        switch (event.key) {
            case " ":
                event.preventDefault()
                if (current) globalAudio.togglePlay()
                else gotoNext()
                break
            case "ArrowUp":
                event.preventDefault()
                gotoPrev()
                break
            case "ArrowDown":
                event.preventDefault()
                gotoNext()
                break
            case "ArrowLeft":
            case "ArrowRight": {
                event.preventDefault()
                const duration = globalAudio.duration
                if (!current || !duration) break
                const step = Math.max(duration * 0.1, 0.1)
                globalAudio.ref.currentTime = Math.min(
                    Math.max(
                        globalAudio.ref.currentTime +
                            (event.key == "ArrowLeft" ? -step : step),
                        0
                    ),
                    duration
                )
                break
            }
            case "Enter":
                event.preventDefault()
                if (current) globalAudio.playSampleAsset(current, 0)
                else gotoNext()
                break
            case "l":
            case "L":
                if (!current) break
                event.preventDefault()
                toggleLike(current)
                break
            case "d":
            case "D":
                if (!current) break
                event.preventDefault()
                saveCurrent(current)
                break
            case "s":
            case "S":
                if (!current) break
                event.preventDefault()
                findSimilar(current)
                break
            case "p":
            case "P": {
                const pack = current?.parents.items[0]
                if (!pack) break
                event.preventDefault()
                searchInPack(pack)
                break
            }
            case "/":
                event.preventDefault()
                searchInputRef.focus()
                searchInputRef.select()
                break
            case "Escape":
                if (inSearch && queryStore.pack) {
                    queryStore.pack = null
                    fetchAssets()
                }
                break
        }
    }

    const emptyLibraryText: Record<string, [string, string]> = {
        likes: ["No likes yet", "Press L or click a sample's heart"],
        history: ["Nothing played yet", "Samples you play show up here"],
    }

    onMount(() => {
        viewportRef.addEventListener("scroll", () => {
            if (
                viewStore.view == "search" &&
                !loading.assets &&
                viewportRef.scrollTop + viewportRef.clientHeight >=
                    viewportRef.scrollHeight - viewportRef.clientHeight
            ) {
                queryStore.page += 1
                console.log("📃 End of list reached, loading more assets")
                fetchAssets()
            }
        })

        searchInputRef.focus()

        fetchAssets()
    })
</script>

<svelte:window {onkeydown} />

<main class="flex flex-col size-full">
    <div class="flex flex-col p-4 gap-4">
        <div class="flex gap-4 justify-between items-center">
            <SettingsDialog />
            <ContentTypeSwitch />
            <SearchInput
                bind:value={queryStore.query}
                onsubmit={fetchAssets}
                class="flex-grow"
                bind:inputRef={searchInputRef}
            />
            <KeySelect
                bind:key={queryStore.key}
                bind:chord_type={queryStore.chord_type}
                onselect={fetchAssets}
            />
            <BpmSelect
                bind:bpm={queryStore.bpm}
                bind:min_bpm={queryStore.min_bpm}
                bind:max_bpm={queryStore.max_bpm}
                onsubmit={fetchAssets}
            />
            {#if queryStore.content_type == "sample"}
                <AssetCategorySelect
                    bind:asset_category_slug={queryStore.asset_category_slug}
                    onselect={fetchAssets}
                />
            {/if}
            <ShortcutsHelp />
        </div>

        <div
            class="transition-[height] ease-in-out overflow-clip"
            bind:this={tagsDrawerRef}
        >
            <div
                class="flex justify-between gap-2"
                bind:this={tagsContainerRef}
            >
                <div class="flex gap-1 shrink-0 self-start">
                    <TagGroups />
                </div>
                <div
                    class={cn(
                        "min-w-0 relative flex-grow",
                        !expandTags &&
                            "pr-4 after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-gradient-to-r after:from-transparent after:to-background after:pointer-events-none"
                    )}
                >
                    <div
                        class={cn(
                            "flex text-nowrap gap-1 overflow-clip flex-shrink",
                            expandTags && "flex-wrap"
                        )}
                    >
                        {#each dataStore.tag_summary as tag}
                            {@const active = dataStore.tags.includes(
                                tag.tag.uuid
                            )}
                            <TagBadge
                                label={tag.tag.label}
                                count={tag.count}
                                {active}
                                onclick={() => {
                                    if (active) {
                                        dataStore.tags.splice(
                                            dataStore.tags.indexOf(
                                                tag.tag.uuid
                                            ),
                                            1
                                        )
                                    } else {
                                        dataStore.tags.push(tag.tag.uuid)
                                    }
                                    fetchAssets()
                                }}
                            />
                        {/each}
                    </div>
                </div>
                <TagSearch />
                <Button
                    variant="outline"
                    size="icon"
                    onclick={() => {
                        expandTags = !expandTags
                        tick().then(() => {
                            tagsDrawerRef.style.height =
                                tagsContainerRef.offsetHeight + "px"
                        })
                    }}
                    class="shrink-0 h-6 px-5 text-muted-foreground"
                >
                    <ChevronDown
                        size="18"
                        class={cn(
                            "transition-transform ease-in-out",
                            expandTags ? "rotate-[-180deg]" : ""
                        )}
                    /></Button
                >
            </div>
        </div>

        {#if inSearch && queryStore.pack}
            <PackHeader pack={queryStore.pack} />
        {:else if inSearch && queryStore.provider}
            <LabelHeader provider={queryStore.provider} />
        {/if}

        <div class="flex justify-between items-end gap-2">
            <div class="flex flex-wrap items-center gap-2 flex-grow min-w-0">
                <LibraryNav />
                {#if inSearch}
                    <SearchScope />
                    <div class="text-muted-foreground text-xs">
                        {dataStore.total_records.toLocaleString()} results
                    </div>
                {:else}
                    <div class="text-muted-foreground text-xs">
                        {assets.length.toLocaleString()}
                        {assets.length == 1 ? "sample" : "samples"} in {viewLabel(
                            viewStore.view
                        )}
                    </div>
                    {#if viewStore.view == "history" && assets.length}
                        <button
                            class="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
                            onclick={clearHistory}>Clear history</button
                        >
                    {/if}
                {/if}
                {#if flash}
                    <div class="text-xs text-muted-foreground truncate">
                        · {flash}
                    </div>
                {/if}
            </div>
            <DiscoverPacks />
            <Button
                variant="outline"
                size="icon"
                title="Shuffle"
                onclick={() => {
                    queryStore.random_seed = randomSeed()
                    queryStore.sort = "random"
                    fetchAssets()
                }}
            >
                <Shuffle />
            </Button>
            <SortSelect
                bind:sort={queryStore.sort}
                onselect={fetchAssets}
                order={queryStore.order}
            />
        </div>

        <div class="flex flex-col gap-2">
            <Separator />
            <div
                class="flex gap-2 items-center justify-between overflow-clip px-2"
            >
                <div class="w-12 flex-shrink-0 text-xs text-muted-foreground">
                    Pack
                </div>
                <div
                    class="w-12 flex-shrink-0 text-xs text-muted-foreground"
                ></div>
                <SortHeader
                    value="name"
                    label="Filename"
                    sort={queryStore.sort}
                    order={queryStore.order}
                    onsort={updateSort}
                    class="min-w-32 w-96 flex-[3_1_auto]"
                />
                <div class="min-w-32 w-[150px] flex-grow md:block hidden"></div>
                <SortHeader
                    value="duration"
                    label="Time"
                    sort={queryStore.sort}
                    order={queryStore.order}
                    onsort={updateSort}
                    class="flex-shrink-0 w-14 flex-grow"
                />
                <SortHeader
                    value="key"
                    label="Key"
                    sort={queryStore.sort}
                    order={queryStore.order}
                    onsort={updateSort}
                    class="flex-shrink-0 w-14 flex-grow"
                />
                <SortHeader
                    value="bpm"
                    label="BPM"
                    sort={queryStore.sort}
                    order={queryStore.order}
                    onsort={updateSort}
                    class="flex-shrink-0 w-14 flex-grow"
                />
                <div class="w-14 flex-shrink-0"></div>
            </div>
            <ProgressLoading
                loading={(inSearch && loading.assets) ||
                    loading.waveformsCount > 0}
            />
        </div>
    </div>
    <ScrollArea
        class="px-4 flex-grow before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-4 before:bg-gradient-to-t before:from-transparent before:to-background before:pointer-events-none after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-4 after:bg-gradient-to-b after:from-transparent after:to-background after:pointer-events-none"
        bind:viewportRef
    >
        <div class="flex flex-col py-2 size-full">
            {#each assets as sampleAsset, index (sampleAsset.uuid)}
                {@const selected =
                    globalAudio.currentAsset?.uuid == sampleAsset.uuid}
                <SampleListEntry
                    {sampleAsset}
                    {selected}
                    playing={selected && !globalAudio.paused}
                />
                {#if index < assets.length - 1}
                    <div
                        class={selected || index + 1 == selectedSampleIndex
                            ? "px-2"
                            : ""}
                    >
                        <Separator />
                    </div>
                {/if}
            {:else}
                <div
                    class="flex flex-col gap-2 justify-center items-center size-full text-muted-foreground"
                >
                    {#if !inSearch}
                        {@const [title, hint] = emptyLibraryText[
                            viewStore.view
                        ] ?? [
                            "This collection is empty",
                            "Add samples with the folder button on each row",
                        ]}
                        {#if viewStore.view == "likes"}
                            <Heart size="48" />
                        {:else if viewStore.view == "history"}
                            <History size="48" />
                        {:else}
                            <FolderHeart size="48" />
                        {/if}
                        <p class="font-bold text-xl">{title}</p>
                        <p class="text-sm">{hint}</p>
                    {:else if loading.fetchError}
                        <Ghost size="48" />
                        <p class="font-bold text-xl">Something went wrong :/</p>
                        <p class="text-sm">Couldn't load any samples</p>
                        <Button onclick={fetchAssets}>Retry</Button>
                    {:else if loading.beforeFirstLoad}
                        <Smile size="48" />
                        <p class="font-bold text-xl">Hey there!</p>
                        <p class="text-sm">Make some cool music, will ya?</p>
                    {:else}
                        <Search size="48" />
                        <p class="font-bold text-xl">No results</p>
                        <p class="text-sm">Try different keywords</p>
                    {/if}
                </div>
            {/each}
            {#if inSearch && loading.fetchError && dataStore.sampleAssets.length > 0}
                <div
                    class="flex flex-col py-8 gap-2 justify-center items-center text-muted-foreground"
                >
                    <Ghost size="48" />
                    <p class="font-bold text-xl">Something went wrong :/</p>
                    <p class="text-sm">Couldn't load any more samples</p>
                    <Button onclick={fetchAssets}>Retry</Button>
                </div>
            {/if}
        </div>
    </ScrollArea>
    <AudioPlayer onprev={gotoPrev} onnext={gotoNext} />
</main>
