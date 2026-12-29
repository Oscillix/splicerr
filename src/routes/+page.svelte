<script lang="ts">
    import SampleListEntry from "./sample-list-entry.svelte"
    import SearchInput from "$lib/components/search-input.svelte"
    import { ScrollArea } from "$lib/components/ui/scroll-area"
    import { onMount, tick } from "svelte"
    import SortSelect from "$lib/components/sort-select.svelte"
    import Search from "@lucide/svelte/icons/search"
    import Smile from "@lucide/svelte/icons/smile"
    import Ghost from "@lucide/svelte/icons/ghost"
    import Shuffle from "@lucide/svelte/icons/shuffle"
    import Heart from "@lucide/svelte/icons/heart"
    import History from "@lucide/svelte/icons/history"
    import FolderHeart from "@lucide/svelte/icons/folder-heart"
    import ArrowLeft from "@lucide/svelte/icons/arrow-left"
    import ArrowRight from "@lucide/svelte/icons/arrow-right"
    import Button from "$lib/components/ui/button/button.svelte"
    import ProgressLoading from "$lib/components/progress-loading.svelte"
    import Separator from "$lib/components/ui/separator/separator.svelte"
    import SortHeader from "$lib/components/sort-header.svelte"
    import ChevronDown from "@lucide/svelte/icons/chevron-down"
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
        navHistory,
        goHistoryBack,
        goHistoryForward,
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
    import { showToast } from "$lib/shared/toasts.svelte"

    // Fixed row height for lightweight virtualization (56px row + 1px divider + 4px gap)
    const ROW_STRIDE = 57
    const OVERSCAN = 8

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
        viewportRef?.scrollTo({ top: 0, behavior: "smooth" })
        scrollTop = 0
    }

    storeCallbacks.onbeforetagsupdate = () => {
        if (tagsDrawerRef && tagsContainerRef) {
            tagsDrawerRef.style.height = `${tagsContainerRef.offsetHeight}px`
        }
    }

    let expandTags = $state(false)
    let viewportRef = $state<HTMLElement>(null!)
    let tagsContainerRef = $state<HTMLElement>(null!)
    let tagsDrawerRef = $state<HTMLElement>(null!)
    let searchInputRef = $state<HTMLInputElement>(null!)

    // Virtual scroll state
    let scrollTop = $state(0)
    let viewportHeight = $state(600)

    const sortedTagSummary = $derived(
        [...dataStore.tag_summary].sort(
            (a, b) =>
                Number(dataStore.tags.includes(b.tag.uuid)) -
                Number(dataStore.tags.includes(a.tag.uuid))
        )
    )

    const hasActiveFilters = $derived(
        Boolean(
            queryStore.query.trim() ||
                queryStore.key ||
                queryStore.chord_type ||
                queryStore.bpm ||
                queryStore.min_bpm != null ||
                queryStore.max_bpm != null ||
                queryStore.asset_category_slug ||
                dataStore.tags.length > 0
        )
    )

    const clearAllFilters = () => {
        queryStore.query = ""
        queryStore.key = null
        queryStore.chord_type = null
        queryStore.bpm = null
        queryStore.min_bpm = null
        queryStore.max_bpm = null
        queryStore.asset_category_slug = null
        dataStore.tags = []
        fetchAssets()
    }

    const inSearch = $derived(viewStore.view == "search")
    const assets = $derived(viewAssets(viewStore.view) ?? dataStore.sampleAssets)

    const totalHeight = $derived(assets.length * ROW_STRIDE)
    const startIndex = $derived(
        Math.max(0, Math.floor(scrollTop / ROW_STRIDE) - OVERSCAN)
    )
    const endIndex = $derived(
        Math.min(
            assets.length,
            Math.ceil((scrollTop + viewportHeight) / ROW_STRIDE) + OVERSCAN
        )
    )
    const visibleAssets = $derived(assets.slice(startIndex, endIndex))

    $effect(() => {
        viewStore.view
        viewportRef?.scrollTo({ top: 0 })
        scrollTop = 0
    })

    const selectedSampleIndex = $derived(
        assets.findIndex(
            (sampleAsset) => sampleAsset.uuid == globalAudio.currentAsset?.uuid
        )
    )

    $effect(() => {
        const index = selectedSampleIndex
        if (index < 0) return
        prefetchSample(assets[index + 1])
        prefetchSample(assets[index + 2])
        prefetchSample(assets[index - 1])
    })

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

    const scrollToIndex = (index: number) => {
        if (!viewportRef || index < 0) return
        const rowTop = index * ROW_STRIDE
        const rowBottom = rowTop + ROW_STRIDE
        if (rowTop < viewportRef.scrollTop) {
            viewportRef.scrollTo({ top: rowTop, behavior: "smooth" })
        } else if (rowBottom > viewportRef.scrollTop + viewportRef.clientHeight) {
            viewportRef.scrollTo({
                top: rowBottom - viewportRef.clientHeight,
                behavior: "smooth",
            })
        }
    }

    const locateCurrent = () => {
        const index = selectedSampleIndex
        if (index >= 0) {
            scrollToIndex(index)
        } else if (globalAudio.currentAsset) {
            const pack = globalAudio.currentAsset.parents.items[0]
            if (pack) searchInPack(pack)
        }
    }

    const playAt = (index: number) => {
        const sampleAsset = assets[index]
        if (!sampleAsset) return
        globalAudio.playSampleAsset(sampleAsset)
        scrollToIndex(index)
    }

    const gotoPrev = () => {
        if (selectedSampleIndex > 0) playAt(selectedSampleIndex - 1)
    }

    const gotoNext = () => playAt(selectedSampleIndex + 1)

    const sampleName = (sampleAsset: SampleAsset) =>
        sampleAsset.name.split("/").slice(-1)[0]

    async function saveCurrent(sampleAsset: SampleAsset) {
        showToast(`Saving ${sampleName(sampleAsset)}...`, { duration: 1500 })
        loading.setCursor(true)
        try {
            await saveSample(sampleAsset)
            showToast(`Saved ${sampleName(sampleAsset)}`)
        } catch (error: any) {
            if (String(error?.message).includes("Samples Directory")) {
                settingsDialog.open = true
            }
            showToast(`Couldn't save: ${error?.message ?? error}`, {
                variant: "error",
                duration: 4000,
            })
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
        if ((event.ctrlKey || event.metaKey) && event.key == "[") {
            event.preventDefault()
            goHistoryBack()
            return
        }
        if ((event.ctrlKey || event.metaKey) && event.key == "]") {
            event.preventDefault()
            goHistoryForward()
            return
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return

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

    const emptyLibrary = $derived(
        emptyLibraryText[viewStore.view] ?? [
            "This collection is empty",
            "Add samples with the folder button on each row",
        ]
    )

    onMount(() => {
        viewportHeight = viewportRef.clientHeight || 600
        const resizeObserver = new ResizeObserver(() => {
            viewportHeight = viewportRef.clientHeight || 600
        })
        resizeObserver.observe(viewportRef)

        const onScroll = () => {
            scrollTop = viewportRef.scrollTop
            if (
                viewStore.view == "search" &&
                !loading.assets &&
                viewportRef.scrollTop + viewportRef.clientHeight >=
                    viewportRef.scrollHeight - viewportRef.clientHeight
            ) {
                queryStore.page += 1
                console.log("📃 End of list reached, loading more assets")
                fetchAssets({ record: false })
            }
        }
        viewportRef.addEventListener("scroll", onScroll, { passive: true })

        searchInputRef.focus()
        fetchAssets()

        return () => {
            resizeObserver.disconnect()
            viewportRef.removeEventListener("scroll", onScroll)
        }
    })
</script>

<svelte:window {onkeydown} />

<main class="flex flex-col size-full">
    <div class="flex flex-col px-4 pt-3.5 pb-2 gap-3">
        <div class="flex gap-2 justify-between items-center">
            <SettingsDialog />
            <div class="flex items-center gap-0.5 shrink-0">
                <Button
                    variant="outline"
                    size="icon"
                    class="size-9 text-muted-foreground hover:text-foreground"
                    title="Back (⌘[)"
                    disabled={!navHistory.canBack}
                    onclick={goHistoryBack}
                >
                    <ArrowLeft class="size-4" />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    class="size-9 text-muted-foreground hover:text-foreground"
                    title="Forward (⌘])"
                    disabled={!navHistory.canForward}
                    onclick={goHistoryForward}
                >
                    <ArrowRight class="size-4" />
                </Button>
            </div>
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
                class="flex justify-between gap-2 items-start"
                bind:this={tagsContainerRef}
            >
                <div class="flex gap-1 shrink-0 self-start">
                    <TagGroups />
                </div>
                <div
                    class={cn(
                        "min-w-0 relative flex-grow",
                        !expandTags &&
                            "pr-6 after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-6 after:bg-gradient-to-r after:from-transparent after:to-background after:pointer-events-none"
                    )}
                >
                    <div
                        class={cn(
                            "flex text-nowrap gap-1 overflow-clip flex-shrink",
                            expandTags && "flex-wrap max-h-36 overflow-y-auto pr-1"
                        )}
                    >
                        {#each sortedTagSummary as tag (tag.tag.uuid)}
                            <TagBadge
                                label={tag.tag.label}
                                count={tag.count}
                                active={dataStore.tags.includes(tag.tag.uuid)}
                                onclick={() => {
                                    const index = dataStore.tags.indexOf(
                                        tag.tag.uuid
                                    )
                                    if (index > -1) {
                                        dataStore.tags.splice(index, 1)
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
                    title={expandTags ? "Collapse tags" : "Expand tags"}
                    onclick={() => {
                        expandTags = !expandTags
                        tick().then(() => {
                            tagsDrawerRef.style.height =
                                tagsContainerRef.offsetHeight + "px"
                        })
                    }}
                    class="shrink-0 h-6 px-3.5 text-muted-foreground hover:text-foreground"
                >
                    <ChevronDown
                        size="16"
                        class={cn(
                            "transition-transform duration-150 ease-in-out",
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

        <div class="flex justify-between items-center gap-2">
            <div class="flex flex-wrap items-center gap-2 flex-grow min-w-0">
                <LibraryNav />
                {#if inSearch}
                    <SearchScope />
                    <div class="text-muted-foreground text-xs tabular-nums">
                        {dataStore.total_records.toLocaleString()} results
                    </div>
                    {#if hasActiveFilters}
                        <button
                            class="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
                            onclick={clearAllFilters}>Clear filters</button
                        >
                    {/if}
                {:else}
                    <div class="text-muted-foreground text-xs tabular-nums">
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
            </div>
            <DiscoverPacks />
            <Button
                variant="outline"
                size="icon"
                class="text-muted-foreground hover:text-foreground"
                title="Shuffle"
                onclick={() => {
                    queryStore.random_seed = randomSeed()
                    queryStore.sort = "random"
                    fetchAssets()
                }}
            >
                <Shuffle class="size-4" />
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
        {#if assets.length > 0}
            <div
                class="relative w-full py-1"
                style="height: {totalHeight + 8}px"
            >
                <div
                    class="absolute inset-x-0 flex flex-col"
                    style="transform: translateY({startIndex * ROW_STRIDE}px)"
                >
                    {#each visibleAssets as sampleAsset, offset (sampleAsset.uuid)}
                        <SampleListEntry
                            {sampleAsset}
                            selected={globalAudio.currentAsset?.uuid ==
                                sampleAsset.uuid}
                            playing={globalAudio.currentAsset?.uuid ==
                                sampleAsset.uuid && !globalAudio.paused}
                        />
                        {#if startIndex + offset < assets.length - 1}
                            <div
                                class={globalAudio.currentAsset?.uuid ==
                                    sampleAsset.uuid ||
                                startIndex + offset + 1 == selectedSampleIndex
                                    ? "px-2"
                                    : ""}
                            >
                                <Separator />
                            </div>
                        {/if}
                    {/each}
                </div>
            </div>
            {#if inSearch && loading.fetchError}
                <div
                    class="flex flex-col py-8 gap-2 justify-center items-center text-muted-foreground"
                >
                    <Ghost size="40" />
                    <p class="font-semibold text-base">Couldn't load more samples</p>
                    <p class="text-xs max-w-md text-center">{loading.fetchError.message}</p>
                    <Button size="sm" onclick={() => fetchAssets({ record: false })}>Retry</Button>
                </div>
            {/if}
        {:else}
            <div
                class="flex flex-col gap-2 justify-center items-center size-full text-muted-foreground py-16"
            >
                {#if !inSearch}
                    {#if viewStore.view == "likes"}
                        <Heart size="48" />
                    {:else if viewStore.view == "history"}
                        <History size="48" />
                    {:else}
                        <FolderHeart size="48" />
                    {/if}
                    <p class="font-bold text-xl">{emptyLibrary[0]}</p>
                    <p class="text-sm">{emptyLibrary[1]}</p>
                {:else if loading.fetchError}
                    <Ghost size="48" />
                    <p class="font-bold text-xl">Something went wrong :/</p>
                    <p class="text-sm max-w-md text-center">
                        {loading.fetchError.message || "Couldn't load any samples"}
                    </p>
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
        {/if}
    </ScrollArea>
    <AudioPlayer onprev={gotoPrev} onnext={gotoNext} onlocate={locateCurrent} />
</main>
