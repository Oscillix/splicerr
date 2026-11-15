<script lang="ts">
    import * as HoverCard from "$lib/components/ui/hover-card/index.js"
    import type { PackAsset } from "$lib/splice/types"
    import { openUrl } from "@tauri-apps/plugin-opener"
    import { Button } from "$lib/components/ui/button/index.js"
    import Package from "lucide-svelte/icons/package"
    import Building from "lucide-svelte/icons/building-2"
    import {
        queryStore,
        searchByProvider,
        searchInPack,
    } from "$lib/shared/store.svelte"
    const {
        pack,
        side = "right",
        size = 12,
        class: className,
    }: {
        pack: PackAsset | undefined
        side?: "right" | "top" | "bottom" | "left"
        size?: number
        class?: string
    } = $props()

    const name = $derived(pack?.name.split("/").slice(-1)[0])
    const imgSrc = $derived(pack?.files[0].url)

    const packURL = $derived(
        `https://splice.com/sounds/packs/${pack?.permalink_base_url}/${pack?.permalink_slug}`
    )
</script>

{#if pack}
    <HoverCard.Root>
        <HoverCard.Trigger
            class="flex-shrink-0"
            title="Open pack"
            onclick={() => pack && searchInPack(pack)}
        >
            <img
                src={imgSrc}
                alt={name}
                class={`size-${size} rounded`}
                draggable="false"
            />
        </HoverCard.Trigger>
        <HoverCard.Content {side} class="flex flex-col justify-center gap-2">
            <button onclick={() => pack && openUrl(packURL)}>
                <img src={imgSrc} alt={name} class="w-full rounded" />
            </button>
            <p>{name}</p>
            {#if pack.provider}
                <p class="text-xs text-muted-foreground -mt-1">
                    {pack.provider.name}
                </p>
            {/if}
            <div class="flex flex-col gap-1">
                <Button
                    variant="outline"
                    size="sm"
                    class="justify-start"
                    disabled={queryStore.pack?.uuid == pack.uuid}
                    onclick={() => searchInPack(pack)}
                >
                    <Package /> Open pack
                </Button>
                {#if pack.provider}
                    {@const provider = pack.provider}
                    <Button
                        variant="outline"
                        size="sm"
                        class="justify-start"
                        disabled={queryStore.provider?.uuid == provider.uuid &&
                            !queryStore.pack}
                        onclick={() => searchByProvider(provider)}
                    >
                        <Building />
                        <span class="truncate">More from {provider.name}</span>
                    </Button>
                {/if}
            </div>
        </HoverCard.Content>
    </HoverCard.Root>
{:else}
    <div class={`size-${size} rounded flex-shrink-0 bg-muted`}></div>
{/if}
