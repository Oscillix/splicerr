<script lang="ts">
    import type { LabelPacksResponse, PackAsset, Provider } from "$lib/splice/types"
    import { querySplice, LabelPacks } from "$lib/splice/api"
    import { openUrl } from "@tauri-apps/plugin-opener"
    import { Button } from "$lib/components/ui/button/index.js"
    import Building from "@lucide/svelte/icons/building-2"
    import ExternalLink from "@lucide/svelte/icons/external-link"
    import LoaderCircle from "@lucide/svelte/icons/loader-circle"
    import X from "@lucide/svelte/icons/x"
    import { cn } from "$lib/utils"
    import { untrack } from "svelte"
    import {
        dataStore,
        fetchAssets,
        queryStore,
        searchInPack,
    } from "$lib/shared/store.svelte"

    let { provider }: { provider: Provider } = $props()

    const sorts = [
        { sort: "popularity", label: "Popular" },
        { sort: "recency", label: "New" },
    ] as const

    let sort = $state<(typeof sorts)[number]["sort"]>("popularity")
    let packs = $state<PackAsset[]>([])
    let totalPacks = $state(0)
    let page = $state(1)
    let totalPages = $state(1)
    let status = $state<"loading" | "more" | "done" | "error">("loading")

    let requestId = 0

    function load(reset: boolean) {
        const id = ++requestId
        const forProvider = provider.uuid
        if (reset) {
            packs = []
            page = 1
        }
        status = reset ? "loading" : "more"
        querySplice(LabelPacks, {
            provider: forProvider,
            sort,
            order: "DESC",
            page,
            limit: 50,
        }).then((response) => {
            if (id != requestId) return
            const result = (response as LabelPacksResponse | null)?.data
                ?.assetsSearch
            if (!result) {
                status = "error"
                return
            }
            // Guard against the filter being ignored, only keep this label's packs
            const own = result.items.filter(
                (pack) => !pack.provider || pack.provider.uuid == forProvider
            )
            const known = new Set(packs.map((pack) => pack.uuid))
            packs = [...packs, ...own.filter((pack) => !known.has(pack.uuid))]
            totalPacks = result.response_metadata.records
            totalPages = result.pagination_metadata.totalPages
            status = "done"
        })
    }

    // Reload on a new label or sort only. load() reads and writes page / packs,
    // tracking those here would loop
    $effect(() => {
        provider.uuid
        sort
        untrack(() => load(true))
    })

    const coverURL = (pack: PackAsset) =>
        (
            pack.files.find((file) => file.asset_file_type_slug == "cover_image") ??
            pack.files[0]
        )?.url

    const labelURL = $derived(
        `https://splice.com/sounds/labels/${provider.permalink_slug}`
    )
</script>

<div class="flex flex-col gap-2.5 rounded-lg border bg-card p-3">
    <div class="flex items-center gap-3">
        <div
            class="size-10 rounded-md bg-muted flex items-center justify-center shrink-0 ring-1 ring-border"
        >
            <Building class="size-5 text-muted-foreground" />
        </div>
        <div class="min-w-0 flex-grow">
            <p class="text-[11px] font-medium text-muted-foreground tracking-wide uppercase">Label</p>
            <h2 class="text-base font-semibold leading-snug tracking-tight truncate">
                {provider.name}
            </h2>
            <p class="text-xs text-muted-foreground tabular-nums">
                {#if status != "error" && totalPacks}
                    {totalPacks.toLocaleString()} packs ·
                {/if}
                {dataStore.total_records.toLocaleString()} samples
            </p>
        </div>
        <div class="flex rounded-md border bg-background/50 p-0.5 gap-0.5 shrink-0">
            {#each sorts as option}
                <button
                    class={cn(
                        "px-2.5 h-6 rounded text-xs font-medium transition-colors",
                        sort == option.sort
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    )}
                    onclick={() => (sort = option.sort)}
                >
                    {option.label}
                </button>
            {/each}
        </div>
        <Button
            variant="ghost"
            size="sm"
            class="h-7 shrink-0 text-muted-foreground hover:text-foreground"
            onclick={() => openUrl(labelURL)}
        >
            <ExternalLink /> Splice
        </Button>
        <Button
            variant="ghost"
            size="icon"
            class="shrink-0 size-7 text-muted-foreground hover:text-foreground"
            title="Close label"
            onclick={() => {
                queryStore.provider = null
                fetchAssets()
            }}
        >
            <X class="size-4" />
        </Button>
    </div>

    {#if status == "loading"}
        <div class="flex justify-center py-6 text-muted-foreground">
            <LoaderCircle class="animate-spin" />
        </div>
    {:else if status == "error"}
        <div class="flex items-center gap-2 text-xs text-muted-foreground py-2">
            Couldn't load this label's packs
            <Button variant="outline" size="sm" class="h-7" onclick={() => load(true)}
                >Retry</Button
            >
        </div>
    {:else if packs.length}
        <div class="relative after:content-[''] after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-l after:from-card after:to-transparent after:pointer-events-none">
            <div class="flex gap-2 overflow-x-auto pb-1.5 pr-4">
                {#each packs as pack (pack.uuid)}
                    <button
                        class="group flex flex-col gap-1.5 w-[88px] shrink-0 text-left rounded-md p-1 transition-colors hover:bg-muted/70"
                        title={pack.name}
                        onclick={() => searchInPack(pack)}
                    >
                        <img
                            src={coverURL(pack)}
                            alt={pack.name}
                            loading="lazy"
                            class="w-full aspect-square rounded object-cover bg-muted ring-1 ring-[var(--gray-a4)] transition-transform duration-150 group-hover:scale-[1.03]"
                            draggable="false"
                        />
                        <span class="text-[11px] line-clamp-2 leading-tight text-muted-foreground group-hover:text-foreground transition-colors"
                            >{pack.name}</span
                        >
                    </button>
                {/each}
                {#if page < totalPages}
                    <button
                        class="w-[88px] shrink-0 aspect-square rounded-md border border-dashed text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center justify-center transition-colors mt-1"
                        disabled={status != "done"}
                        onclick={() => {
                            page += 1
                            load(false)
                        }}
                    >
                        {#if status == "more"}
                            <LoaderCircle class="size-4 animate-spin" />
                        {:else}
                            More packs
                        {/if}
                    </button>
                {/if}
            </div>
        </div>
    {/if}
</div>
