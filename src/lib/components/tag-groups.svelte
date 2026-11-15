<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import Check from "lucide-svelte/icons/check"
    import ChevronDown from "lucide-svelte/icons/chevron-down"
    import { cn } from "$lib/utils"
    import type { TagSummaryEntry } from "$lib/splice/types"
    import { dataStore, fetchAssets } from "$lib/shared/store.svelte"

    // Splice's filter dropdowns, built from the taxonomy each tag in the summary belongs to
    const LABELS: Record<string, string> = {
        Instrument: "Instruments",
        Genre: "Genres",
        "Functional Attribute": "Type",
    }
    const ORDER = ["Instrument", "Genre", "Functional Attribute"]

    // Remember tags once seen, so an active tag stays in its group even when
    // the narrowed search no longer reports it
    const known = new Map<string, TagSummaryEntry>()

    const groups = $derived.by(() => {
        for (const entry of dataStore.tag_summary) known.set(entry.tag.uuid, entry)
        const byTaxonomy = new Map<string, TagSummaryEntry[]>()
        const add = (entry: TagSummaryEntry) => {
            const name = entry.tag.taxonomy?.name ?? "Other"
            if (!byTaxonomy.has(name)) byTaxonomy.set(name, [])
            byTaxonomy.get(name)!.push(entry)
        }
        dataStore.tag_summary.forEach(add)
        for (const uuid of dataStore.tags) {
            const entry = known.get(uuid)
            if (entry && !dataStore.tag_summary.some((e) => e.tag.uuid == uuid)) {
                add({ ...entry, count: 0 })
            }
        }
        const rank = (name: string) => {
            const index = ORDER.indexOf(name)
            return index == -1 ? ORDER.length : index
        }
        return [...byTaxonomy.entries()]
            .map(([name, entries]) => ({
                name,
                label: LABELS[name] ?? name,
                entries: entries.sort((a, b) => b.count - a.count),
                active: entries.filter((e) => dataStore.tags.includes(e.tag.uuid))
                    .length,
            }))
            .sort(
                (a, b) =>
                    rank(a.name) - rank(b.name) || a.label.localeCompare(b.label)
            )
    })

    const toggle = (uuid: string) => {
        const index = dataStore.tags.indexOf(uuid)
        if (index > -1) dataStore.tags.splice(index, 1)
        else dataStore.tags.push(uuid)
        fetchAssets()
    }

    const clearGroup = (entries: TagSummaryEntry[]) => {
        const uuids = new Set(entries.map((e) => e.tag.uuid))
        dataStore.tags = dataStore.tags.filter((uuid) => !uuids.has(uuid))
        fetchAssets()
    }
</script>

{#each groups as group (group.name)}
    <Popover.Root>
        <Popover.Trigger>
            {#snippet child({ props })}
                <button
                    {...props}
                    class={cn(
                        "flex items-center gap-1 h-6 px-2 rounded-md border text-xs shrink-0 transition-colors",
                        group.active
                            ? "border-primary text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    )}
                >
                    {group.label}
                    {#if group.active}
                        <span
                            class="rounded bg-primary text-primary-foreground px-1 text-[10px]"
                            >{group.active}</span
                        >
                    {/if}
                    <ChevronDown class="size-3" />
                </button>
            {/snippet}
        </Popover.Trigger>
        <Popover.Content class="w-[240px] p-1" align="start">
            <div class="flex items-center justify-between px-2 py-1">
                <span class="text-xs text-muted-foreground">{group.label}</span>
                {#if group.active}
                    <button
                        class="text-xs text-muted-foreground hover:text-foreground"
                        onclick={() => clearGroup(group.entries)}>Clear</button
                    >
                {/if}
            </div>
            <div class="max-h-72 overflow-y-auto">
                {#each group.entries as { tag, count } (tag.uuid)}
                    {@const active = dataStore.tags.includes(tag.uuid)}
                    <button
                        class="flex w-full items-center gap-2 rounded px-2 h-7 text-sm hover:bg-muted text-left"
                        onclick={() => toggle(tag.uuid)}
                    >
                        <Check
                            class={cn("size-4 shrink-0", !active && "text-transparent")}
                        />
                        <span class="truncate flex-grow">{tag.label}</span>
                        {#if count}
                            <span class="text-xs text-muted-foreground"
                                >{count.toLocaleString()}</span
                            >
                        {/if}
                    </button>
                {/each}
            </div>
        </Popover.Content>
    </Popover.Root>
{/each}
