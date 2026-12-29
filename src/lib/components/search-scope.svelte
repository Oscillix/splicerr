<script lang="ts">
    import X from "@lucide/svelte/icons/x"
    import Building from "@lucide/svelte/icons/building-2"
    import { queryStore, fetchAssets } from "$lib/shared/store.svelte"

    // The pack and label headers show their own scope. The chip is only needed for
    // a label kept underneath an open pack, it leads back to the label page.
</script>

{#if queryStore.provider && queryStore.pack}
    <div
        class="flex items-center gap-1.5 h-6 pl-2 pr-1 rounded-md border text-xs max-w-64"
    >
        <Building class="size-3.5 shrink-0 text-muted-foreground" />
        <span class="text-muted-foreground shrink-0">Label</span>
        <button
            class="truncate hover:underline underline-offset-2"
            title="Back to the label page"
            onclick={() => {
                queryStore.pack = null
                fetchAssets()
            }}>{queryStore.provider.name}</button
        >
        <button
            class="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Clear"
            onclick={() => {
                queryStore.provider = null
                fetchAssets()
            }}
        >
            <X class="size-3.5" />
        </button>
    </div>
{/if}
