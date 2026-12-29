<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Input } from "$lib/components/ui/input/index.js"
    import Search from "@lucide/svelte/icons/search"
    import Heart from "@lucide/svelte/icons/heart"
    import History from "@lucide/svelte/icons/history"
    import FolderHeart from "@lucide/svelte/icons/folder-heart"
    import ChevronDown from "@lucide/svelte/icons/chevron-down"
    import Pencil from "@lucide/svelte/icons/pencil"
    import Trash from "@lucide/svelte/icons/trash-2"
    import Plus from "@lucide/svelte/icons/plus"
    import { cn } from "$lib/utils"
    import {
        createCollection,
        deleteCollection,
        library,
        renameCollection,
        viewStore,
        type View,
    } from "$lib/shared/library.svelte"

    let collectionsOpen = $state(false)
    let newName = $state("")
    let renaming = $state<string | null>(null)
    let renameValue = $state("")
    // Deleting asks once inline, the viewer has no confirm() dialog
    let confirmDelete = $state<string | null>(null)

    const inCollectionView = $derived(viewStore.view.startsWith("collection:"))

    const tabClass = (active: boolean) =>
        cn(
            "flex items-center gap-1.5 px-2 h-6 rounded text-xs transition-colors",
            active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
        )

    const open = (view: View) => {
        viewStore.view = view
        collectionsOpen = false
    }
</script>

<div class="flex rounded-md border p-0.5 gap-0.5 shrink-0">
    <button
        class={tabClass(viewStore.view == "search")}
        onclick={() => open("search")}
        title="Search results"
    >
        <Search class="size-3.5" /> Search
    </button>
    <button
        class={tabClass(viewStore.view == "likes")}
        onclick={() => open("likes")}
        title="Liked samples (L)"
    >
        <Heart class="size-3.5" /> Likes
        {#if library.likes.length}
            <span class="opacity-70">{library.likes.length}</span>
        {/if}
    </button>
    <button
        class={tabClass(viewStore.view == "history")}
        onclick={() => open("history")}
        title="Recently played"
    >
        <History class="size-3.5" /> History
    </button>
    <Popover.Root bind:open={collectionsOpen}>
        <Popover.Trigger>
            {#snippet child({ props })}
                <button class={tabClass(inCollectionView)} {...props}>
                    <FolderHeart class="size-3.5" /> Collections
                    <ChevronDown class="size-3" />
                </button>
            {/snippet}
        </Popover.Trigger>
        <Popover.Content class="w-[260px] p-2 flex flex-col gap-1" align="start">
            {#each library.collections as collection (collection.id)}
                {#if renaming == collection.id}
                    <form
                        class="flex gap-1"
                        onsubmit={(event) => {
                            event.preventDefault()
                            renameCollection(collection.id, renameValue)
                            renaming = null
                        }}
                    >
                        <Input
                            class="h-7 text-xs"
                            bind:value={renameValue}
                            autofocus
                            onblur={() => (renaming = null)}
                            onkeydown={(event) => {
                                if (event.key == "Escape") renaming = null
                            }}
                        />
                    </form>
                {:else if confirmDelete == collection.id}
                    <div class="flex items-center gap-1 text-xs px-1 h-7">
                        <span class="flex-grow truncate">
                            Delete "{collection.name}"?
                        </span>
                        <button
                            class="px-2 h-6 rounded bg-destructive text-destructive-foreground"
                            onclick={() => {
                                deleteCollection(collection.id)
                                confirmDelete = null
                            }}>Delete</button
                        >
                        <button
                            class="px-2 h-6 rounded hover:bg-muted"
                            onclick={() => (confirmDelete = null)}
                            >Keep</button
                        >
                    </div>
                {:else}
                    <div
                        class={cn(
                            "group flex items-center gap-1 rounded px-1 h-7 text-sm hover:bg-muted",
                            viewStore.view == (`collection:${collection.id}` as View) && "bg-muted"
                        )}
                    >
                        <button
                            class="flex-grow flex items-center gap-2 min-w-0 text-left"
                            onclick={() => open(`collection:${collection.id}` as View)}
                        >
                            <span class="truncate">{collection.name}</span>
                            <span class="text-xs text-muted-foreground"
                                >{collection.samples.length}</span
                            >
                        </button>
                        <button
                            class="p-1 rounded text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100"
                            title="Rename"
                            onclick={() => {
                                renameValue = collection.name
                                renaming = collection.id
                            }}
                        >
                            <Pencil class="size-3.5" />
                        </button>
                        <button
                            class="p-1 rounded text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100"
                            title="Delete"
                            onclick={() => (confirmDelete = collection.id)}
                        >
                            <Trash class="size-3.5" />
                        </button>
                    </div>
                {/if}
            {:else}
                <p class="text-xs text-muted-foreground px-1 py-2">
                    No collections yet. Make one here, or add a sample to a new
                    one from its <span class="font-semibold">+</span> button.
                </p>
            {/each}
            <form
                class="flex gap-1 pt-1 border-t mt-1"
                onsubmit={(event) => {
                    event.preventDefault()
                    if (!newName.trim()) return
                    const collection = createCollection(newName)
                    newName = ""
                    open(`collection:${collection.id}`)
                }}
            >
                <Input
                    class="h-7 text-xs"
                    placeholder="New collection"
                    bind:value={newName}
                />
                <button
                    type="submit"
                    class="shrink-0 p-1.5 rounded border hover:bg-muted"
                    title="Create"
                >
                    <Plus class="size-3.5" />
                </button>
            </form>
        </Popover.Content>
    </Popover.Root>
</div>
