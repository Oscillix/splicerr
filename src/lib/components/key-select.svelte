<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import { cn, formatKey } from "$lib/utils.js"
    import ChevronDown from "@lucide/svelte/icons/chevron-down"
    import type { ChordType, Key } from "$lib/splice/types"

    let {
        key = $bindable(),
        chord_type = $bindable(),
        onselect,
    }: {
        key: Key | null
        chord_type: ChordType | null
        onselect: () => void
    } = $props()

    // One octave, laid out like a piano. Black keys sit on the boundary after
    // the white key with the given index.
    const whiteKeys: Key[] = ["C", "D", "E", "F", "G", "A", "B"]
    const blackKeys: { key: Key; after: number }[] = [
        { key: "C#", after: 0 },
        { key: "D#", after: 1 },
        { key: "F#", after: 3 },
        { key: "G#", after: 4 },
        { key: "A#", after: 5 },
    ]
    const WHITE_WIDTH = 100 / whiteKeys.length
    const BLACK_WIDTH = WHITE_WIDTH * 0.62

    const modes: { value: ChordType | null; label: string }[] = [
        { value: null, label: "Any" },
        { value: "major", label: "Major" },
        { value: "minor", label: "Minor" },
    ]

    let open = $state(false)

    const selectKey = (k: Key) => {
        key = key === k ? null : k
        onselect()
    }

    const selectMode = (mode: ChordType | null) => {
        if (chord_type === mode) return
        chord_type = mode
        if (key !== null) onselect()
    }

    const clear = () => {
        key = null
        chord_type = null
        open = false
        onselect()
    }
</script>

<Popover.Root bind:open>
    <Popover.Trigger>
        {#snippet child({ props })}
            <Button
                variant="outline"
                class={cn(
                    "w-[116px] justify-between hover:bg-muted/50 transition-colors",
                    key && "border-primary/60 text-foreground",
                    open && "border-ring"
                )}
                {...props}
                aria-expanded={open}
            >
                <span class="truncate">{key ? formatKey(key, chord_type) : "Any key"}</span>
                <ChevronDown class="size-4 shrink-0 text-muted-foreground" />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[320px] p-3 flex flex-col gap-3 shadow-xl">
        <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-muted-foreground">Key</span>
            <div class="flex rounded-md border bg-background/60 p-0.5 gap-0.5">
                {#each modes as mode}
                    <button
                        class={cn(
                            "px-2.5 h-6 rounded text-xs font-medium transition-colors",
                            chord_type === mode.value
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                        onclick={() => selectMode(mode.value)}
                    >
                        {mode.label}
                    </button>
                {/each}
            </div>
        </div>

        <div class="relative h-28 select-none rounded-b-md overflow-hidden" role="group" aria-label="Key">
            {#each whiteKeys as k}
                <button
                    class={cn(
                        "absolute inset-y-0 rounded-b-md border border-border/80 flex items-end justify-center pb-2 text-xs font-medium transition-colors",
                        key === k
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/35 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    )}
                    style:left={`${whiteKeys.indexOf(k) * WHITE_WIDTH}%`}
                    style:width={`${WHITE_WIDTH}%`}
                    aria-pressed={key === k}
                    onclick={() => selectKey(k)}
                >
                    {k}
                </button>
            {/each}
            {#each blackKeys as { key: k, after }}
                <button
                    class={cn(
                        "absolute top-0 h-[62%] z-10 rounded-b-md border border-border/70 flex items-end justify-center pb-1.5 text-[10px] font-medium transition-colors shadow-sm",
                        key === k
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-foreground/80 hover:bg-accent hover:text-foreground"
                    )}
                    style:left={`${(after + 1) * WHITE_WIDTH - BLACK_WIDTH / 2}%`}
                    style:width={`${BLACK_WIDTH}%`}
                    aria-pressed={key === k}
                    onclick={() => selectKey(k)}
                >
                    {k}
                </button>
            {/each}
        </div>

        <Button
            variant="ghost"
            size="sm"
            class="h-7 text-xs text-muted-foreground hover:text-foreground"
            disabled={key === null && chord_type === null}
            onclick={clear}
        >
            Clear key
        </Button>
    </Popover.Content>
</Popover.Root>
