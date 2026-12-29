<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Input } from "$lib/components/ui/input/index.js"
    import Heart from "@lucide/svelte/icons/heart"
    import FolderPlus from "@lucide/svelte/icons/folder-plus"
    import Check from "@lucide/svelte/icons/check"
    import Plus from "@lucide/svelte/icons/plus"
    import Sparkles from "@lucide/svelte/icons/sparkles"
    import { findSimilar } from "$lib/shared/store.svelte"
    import { cn } from "$lib/utils"
    import type { SampleAsset } from "$lib/splice/types"
    import {
        createCollection,
        inCollection,
        isLiked,
        library,
        toggleInCollection,
        toggleLike,
    } from "$lib/shared/library.svelte"

    let { sampleAsset }: { sampleAsset: SampleAsset } = $props()

    let open = $state(false)
    let newName = $state("")

    const liked = $derived(isLiked(sampleAsset.uuid))
    const collected = $derived(
        library.collections.some((collection) =>
            inCollection(collection.id, sampleAsset.uuid)
        )
    )
</script>

<!-- Inside the row button, so stop clicks from selecting / dragging the row -->
<div
    class="flex items-center shrink-0"
    role="presentation"
    onmousedown={(event) => event.stopPropagation()}
>
    <button
        class="p-1.5 rounded-md hover:bg-background/60 text-muted-foreground hover:text-foreground"
        title="Find similar (S)"
        onclick={(event) => {
            event.stopPropagation()
            findSimilar(sampleAsset)
        }}
    >
        <Sparkles class="size-4" />
    </button>
    <button
        class={cn(
            "p-1.5 rounded-md hover:bg-background/60",
            liked
                ? "text-destructive"
                : "text-muted-foreground hover:text-foreground"
        )}
        title={liked ? "Unlike (L)" : "Like (L)"}
        onclick={(event) => {
            event.stopPropagation()
            toggleLike(sampleAsset)
        }}
    >
        <Heart class={cn("size-4", liked && "fill-current")} />
    </button>
    <Popover.Root bind:open>
        <Popover.Trigger>
            {#snippet child({ props })}
                <button
                    {...props}
                    class={cn(
                        "p-1.5 rounded-md hover:bg-background/60",
                        collected
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    )}
                    title="Add to collection"
                    onclick={(event) => {
                        event.stopPropagation()
                        open = !open
                    }}
                >
                    <FolderPlus class="size-4" />
                </button>
            {/snippet}
        </Popover.Trigger>
        <Popover.Content class="w-[220px] p-2 flex flex-col gap-1" align="end">
            <p class="text-xs text-muted-foreground px-1">Add to collection</p>
            {#each library.collections as collection (collection.id)}
                <button
                    class="flex items-center gap-2 rounded px-1 h-7 text-sm hover:bg-muted text-left"
                    onclick={() => toggleInCollection(collection.id, sampleAsset)}
                >
                    <Check
                        class={cn(
                            "size-4 shrink-0",
                            !inCollection(collection.id, sampleAsset.uuid) &&
                                "text-transparent"
                        )}
                    />
                    <span class="truncate flex-grow">{collection.name}</span>
                </button>
            {/each}
            <form
                class="flex gap-1 pt-1 border-t mt-1"
                onsubmit={(event) => {
                    event.preventDefault()
                    if (!newName.trim()) return
                    createCollection(newName, sampleAsset)
                    newName = ""
                }}
            >
                <Input
                    class="h-7 text-xs"
                    placeholder="New collection"
                    bind:value={newName}
                    onkeydown={(event) => event.stopPropagation()}
                />
                <button
                    type="submit"
                    class="shrink-0 p-1.5 rounded border hover:bg-muted"
                    title="Create and add"
                >
                    <Plus class="size-3.5" />
                </button>
            </form>
        </Popover.Content>
    </Popover.Root>
</div>
