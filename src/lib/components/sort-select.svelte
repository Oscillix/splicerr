<script lang="ts">
    import * as Select from "$lib/components/ui/select/index"
    import ChevronDown from "@lucide/svelte/icons/chevron-down"
    import { cn } from "$lib/utils"
    import type { SortOrder } from "$lib/splice/types"

    let {
        sort = $bindable(),
        onselect,
        order,
    }: {
        sort: string
        onselect: () => void
        order: SortOrder
    } = $props()

    const options = [
        { value: "random", label: "Random" },
        { value: "relevance", label: "Most relevant" },
        { value: "popularity", label: "Most popular" },
        { value: "recency", label: "Most recent" },
    ]

    const ordered = [
        { value: "name", label: "Filename" },
        { value: "duration", label: "Time" },
        { value: "key", label: "Key" },
        { value: "bpm", label: "BPM" },
    ]

    const orderedLabel = $derived(
        ordered.find((option) => option.value === sort)?.label
    )
    const showOrder = $derived(Boolean(orderedLabel))
    const triggerLabel = $derived(
        orderedLabel ??
            options.find((option) => option.value === sort)?.label ??
            "Sort by..."
    )
</script>

<Select.Root type="single" bind:value={sort} onValueChange={() => onselect()}>
    <Select.Trigger class="w-[156px]">
        <div class="flex items-center gap-1">
            {triggerLabel}
            {#if showOrder}
                <ChevronDown
                    size="16"
                    class={cn(
                        "transition-transform duration-150 ease-in-out",
                        order == "ASC" ? "rotate-[-180deg]" : ""
                    )}
                />
            {/if}
        </div>
    </Select.Trigger>
    <Select.Content>
        <Select.Group>
            <Select.GroupHeading
                class="text-xs text-muted-foreground font-normal"
                >Sort by</Select.GroupHeading
            >
            {#each options as option}
                <Select.Item value={option.value} label={option.label}
                    >{option.label}</Select.Item
                >
            {/each}
        </Select.Group>
        <Select.Separator />
        <Select.Group>
            <Select.GroupHeading
                class="text-xs text-muted-foreground font-normal"
                >Sort by column</Select.GroupHeading
            >
            {#each ordered as option}
                <Select.Item value={option.value} label={option.label}
                    >{option.label}</Select.Item
                >
            {/each}
        </Select.Group>
    </Select.Content>
</Select.Root>
