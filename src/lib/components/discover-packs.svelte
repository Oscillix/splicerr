<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import Compass from "@lucide/svelte/icons/compass"
    import LoaderCircle from "@lucide/svelte/icons/loader-circle"
    import { cn } from "$lib/utils"
    import { querySplice, PacksBrowse } from "$lib/splice/api"
    import type { PackAsset, PacksBrowseResponse } from "$lib/splice/types"
    import { searchInPack } from "$lib/shared/store.svelte"

    // recommendedPacks needs an account, so browse public packs instead
    const tabs = [
        { sort: "popularity", label: "Popular" },
        { sort: "recency", label: "New" },
    ] as const
    type TabSort = (typeof tabs)[number]["sort"]

    let open = $state(false)
    let tab = $state<TabSort>("popularity")
    let packs = $state<Partial<Record<TabSort, PackAsset[] | null>>>({})

    const load = (sort: TabSort) => {
        packs[sort] = undefined
        querySplice(PacksBrowse, { sort, order: "DESC", page: 1, limit: 30 }).then(
            (response) => {
                packs[sort] =
                    (response as PacksBrowseResponse | null)?.data?.assetsSearch
                        ?.items ?? null
            }
        )
    }

    $effect(() => {
        if (open && !(tab in packs)) load(tab)
    })

    const current = $derived(packs[tab])

    const coverURL = (pack: PackAsset) =>
        (
            pack.files.find((file) =>
                file.asset_file_type_slug.includes("cover")
            ) ?? pack.files[0]
        )?.url
</script>

<Popover.Root bind:open>
    <Popover.Trigger>
        {#snippet child({ props })}
            <Button variant="outline" size="icon" title="Discover packs" {...props}>
                <Compass />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[360px] p-3 flex flex-col gap-2" align="end">
        <div class="flex items-center justify-between">
            <span class="text-xs text-muted-foreground">Packs</span>
            <div class="flex rounded-md border p-0.5 gap-0.5">
                {#each tabs as t}
                    <button
                        class={cn(
                            "px-2 h-6 rounded text-xs transition-colors",
                            tab === t.sort
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                        onclick={() => (tab = t.sort)}
                    >
                        {t.label}
                    </button>
                {/each}
            </div>
        </div>
        {#if current === undefined}
            <div class="flex justify-center py-6 text-muted-foreground">
                <LoaderCircle class="animate-spin" />
            </div>
        {:else if current === null || current.length == 0}
            <div
                class="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground"
            >
                {current === null ? "Couldn't load packs" : "No packs found"}
                <Button variant="outline" size="sm" onclick={() => load(tab)}
                    >Retry</Button
                >
            </div>
        {:else}
            <div class="grid grid-cols-3 gap-2 max-h-[360px] overflow-y-auto">
                {#each current as pack (pack.uuid)}
                    <button
                        class="flex flex-col gap-1 text-left rounded-md p-1 hover:bg-muted"
                        onclick={() => {
                            open = false
                            searchInPack(pack)
                        }}
                    >
                        <img
                            src={coverURL(pack)}
                            alt={pack.name}
                            class="w-full aspect-square rounded object-cover bg-muted"
                            draggable="false"
                        />
                        <span class="text-xs line-clamp-2">{pack.name}</span>
                        {#if pack.provider}
                            <span
                                class="text-[10px] text-muted-foreground truncate"
                                >{pack.provider.name}</span
                            >
                        {/if}
                    </button>
                {/each}
            </div>
        {/if}
    </Popover.Content>
</Popover.Root>
