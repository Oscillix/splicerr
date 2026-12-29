<script lang="ts">
    import * as HoverCard from "$lib/components/ui/hover-card/index.js"
    import type { PackAsset } from "$lib/splice/types"
    import { openUrl } from "@tauri-apps/plugin-opener"
    import { Button } from "$lib/components/ui/button/index.js"
    import Package from "@lucide/svelte/icons/package"
    import Building from "@lucide/svelte/icons/building-2"
    import { cn } from "$lib/utils"
    import {
        queryStore,
        searchByProvider,
        searchInPack,
    } from "$lib/shared/store.svelte"

    const {
        pack,
        side = "right",
        sizeClass = "size-12",
        class: className,
    }: {
        pack: PackAsset | undefined
        side?: "right" | "top" | "bottom" | "left"
        sizeClass?: string
        class?: string
    } = $props()

    const name = $derived(pack?.name.split("/").slice(-1)[0])
    const imgSrc = $derived(pack?.files?.[0]?.url)
    const provider = $derived(pack?.provider)

    const packURL = $derived(
        `https://splice.com/sounds/packs/${pack?.permalink_base_url}/${pack?.permalink_slug}`
    )
</script>

{#if pack}
    <HoverCard.Root>
        <HoverCard.Trigger
            class={cn("flex-shrink-0", className)}
            title="Open pack"
            onclick={() => searchInPack(pack)}
        >
            {#if imgSrc}
                <img
                    src={imgSrc}
                    alt={name}
                    class={cn(sizeClass, "rounded object-cover bg-muted ring-1 ring-[var(--gray-a4)]")}
                    draggable="false"
                />
            {:else}
                <div class={cn(sizeClass, "rounded bg-muted")}></div>
            {/if}
        </HoverCard.Trigger>
        <HoverCard.Content {side} class="flex flex-col justify-center gap-2 shadow-xl">
            {#if imgSrc}
                <button onclick={() => openUrl(packURL)}>
                    <img src={imgSrc} alt={name} class="w-full rounded" />
                </button>
            {/if}
            <p class="font-medium text-sm leading-snug">{name}</p>
            {#if provider}
                <p class="text-xs text-muted-foreground -mt-1">
                    {provider.name}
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
                {#if provider}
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
    <div class={cn(sizeClass, "rounded flex-shrink-0 bg-muted", className)}></div>
{/if}
