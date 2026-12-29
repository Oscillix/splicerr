<script lang="ts">
    import * as Command from "$lib/components/ui/command/index.js"
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import Plus from "@lucide/svelte/icons/plus"
    import Check from "@lucide/svelte/icons/check"
    import { cn } from "$lib/utils"
    import { querySplice, TagSuggestions } from "$lib/splice/api"
    import type {
        TagSuggestionsResponse,
        TagSummaryEntry,
    } from "$lib/splice/types"
    import { dataStore, fetchAssets } from "$lib/shared/store.svelte"

    let open = $state(false)
    let term = $state("")
    let results = $state<TagSummaryEntry[]>([])
    let searching = $state(false)

    let timer: NodeJS.Timeout
    const debounce = (action: () => void, time: number = 200) => {
        clearTimeout(timer)
        timer = setTimeout(() => {
            action()
        }, time)
    }

    let lastRequested = ""
    const search = () => {
        const requested = term.trim()
        lastRequested = requested
        if (!requested) {
            results = []
            return
        }
        searching = true
        // The tag search endpoint needs an account, so take the tags of the
        // samples matching the term instead, tags named like the term first
        querySplice(TagSuggestions, { query: requested }).then((response) => {
            if (requested != lastRequested) return
            const summary =
                (response as TagSuggestionsResponse | null)?.data?.assetsSearch
                    ?.tag_summary ?? []
            const lower = requested.toLowerCase()
            const named = (entry: TagSummaryEntry) =>
                entry.tag.label.toLowerCase().includes(lower)
            results = [
                ...summary.filter(named),
                ...summary.filter((entry) => !named(entry)),
            ].slice(0, 20)
            searching = false
        })
    }

    const toggleTag = (tag: TagSummaryEntry["tag"]) => {
        const index = dataStore.tags.indexOf(tag.uuid)
        if (index > -1) {
            dataStore.tags.splice(index, 1)
        } else {
            dataStore.tags.push(tag.uuid)
        }
        fetchAssets()
    }
</script>

<Popover.Root bind:open>
    <Popover.Trigger>
        {#snippet child({ props })}
            <Button
                variant="outline"
                size="icon"
                class="shrink-0 h-6 px-3.5 text-muted-foreground hover:text-foreground"
                title="Search tags"
                {...props}
            >
                <Plus size="16" />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[240px] p-0 shadow-xl" align="end">
        <Command.Root shouldFilter={false}>
            <Command.Input
                placeholder="Search tags..."
                bind:value={term}
                oninput={() => debounce(search)}
            />
            <Command.List>
                <Command.Empty>
                    {#if searching}
                        Searching...
                    {:else if term.trim()}
                        No tags found
                    {:else}
                        Type to find any tag
                    {/if}
                </Command.Empty>
                {#if results.length > 0}
                    <Command.Group>
                        {#each results as { tag, count } (tag.uuid)}
                            <Command.Item
                                value={tag.uuid}
                                onSelect={() => toggleTag(tag)}
                            >
                                <Check
                                    class={cn(
                                        "size-3.5",
                                        !dataStore.tags.includes(tag.uuid) &&
                                            "text-transparent"
                                    )}
                                />
                                <span class="flex-grow truncate"
                                    >{tag.label}</span
                                >
                                <span class="text-xs text-muted-foreground tabular-nums"
                                    >{count.toLocaleString()}</span
                                >
                            </Command.Item>
                        {/each}
                    </Command.Group>
                {/if}
            </Command.List>
        </Command.Root>
    </Popover.Content>
</Popover.Root>
