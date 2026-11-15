<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import { cn, formatKey } from "$lib/utils.js"
    import ChevronDown from "lucide-svelte/icons/chevron-down"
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
                    "w-[120px] justify-between hover:bg-transparent",
                    open && "border-ring"
                )}
                {...props}
                aria-expanded={open}
            >
                {key ? formatKey(key, chord_type) : "Any key"}
                <ChevronDown class="size-4 shrink-0 text-muted-foreground" />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[320px] p-3 flex flex-col gap-3">
        <div class="flex items-center justify-between">
            <span class="text-xs text-muted-foreground">Key</span>
            <div class="flex rounded-md border p-0.5 gap-0.5">
                {#each modes as mode}
                    <button
                        class={cn(
                            "px-2 h-6 rounded text-xs transition-colors",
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

        <div class="relative h-28 select-none" role="group" aria-label="Key">
            {#each whiteKeys as k}
                <button
                    class={cn(
                        "absolute inset-y-0 rounded-b-md border flex items-end justify-center pb-1.5 text-xs transition-colors",
                        key === k
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground hover:bg-muted"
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
                        "absolute top-0 h-[62%] z-10 rounded-b-md flex items-end justify-center pb-1 text-[10px] transition-colors",
                        key === k
                            ? "bg-primary text-primary-foreground"
                            : "bg-foreground text-background hover:bg-foreground/80"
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
            class="h-7 text-xs text-muted-foreground"
            disabled={key === null && chord_type === null}
            onclick={clear}
        >
            Any key
        </Button>
    </Popover.Content>
</Popover.Root>
