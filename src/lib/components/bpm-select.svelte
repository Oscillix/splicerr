<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import { Input } from "$lib/components/ui/input/index.js"
    import { Slider } from "$lib/components/ui/slider/index.js"
    import ChevronDown from "@lucide/svelte/icons/chevron-down"
    import { cn } from "$lib/utils"

    const MIN_BPM = 40
    const MAX_BPM = 200

    let {
        class: className,
        bpm = $bindable(),
        min_bpm = $bindable(),
        max_bpm = $bindable(),
        onsubmit,
    }: {
        class?: string
        bpm: string | null
        min_bpm: number | null
        max_bpm: number | null
        onsubmit: () => void
    } = $props()

    let open = $state(false)
    let inputText = $state("")
    let inputRange = $state<number[]>([100, 120])

    let timer: ReturnType<typeof setTimeout>
    const debounce = (action: () => void, time: number = 220) => {
        clearTimeout(timer)
        timer = setTimeout(action, time)
    }

    const active = $derived(Boolean(bpm || min_bpm != null || max_bpm != null))

    const triggerLabel = $derived.by(() => {
        if (bpm) return `${bpm} BPM`
        if (min_bpm != null && max_bpm != null) return `${min_bpm}–${max_bpm} BPM`
        if (min_bpm != null) return `≥ ${min_bpm} BPM`
        if (max_bpm != null) return `≤ ${max_bpm} BPM`
        return "Any BPM"
    })

    // Keep text input & slider in sync when filters are changed externally (e.g. Clear / History / Similar)
    $effect(() => {
        if (bpm) {
            const n = parseInt(bpm)
            if (!Number.isNaN(n)) {
                inputText = bpm
                inputRange = [n, n]
            }
        } else if (min_bpm != null && max_bpm != null) {
            inputText = `${min_bpm}-${max_bpm}`
            inputRange = [min_bpm, max_bpm]
        } else if (min_bpm == null && max_bpm == null) {
            inputText = ""
        }
    })

    const applyText = (raw: string) => {
        const cleaned = raw.replace(/[^\d\s-]/g, "").trim()
        inputText = cleaned
        if (!cleaned) {
            bpm = null
            min_bpm = null
            max_bpm = null
            debounce(onsubmit)
            return
        }
        const match = cleaned.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
        if (!match) return
        const a = parseInt(match[1])
        if (match[2] !== undefined) {
            const b = parseInt(match[2])
            const lo = Math.min(a, b)
            const hi = Math.max(a, b)
            bpm = null
            min_bpm = lo
            max_bpm = hi
            inputRange = [lo, hi]
        } else {
            bpm = String(a)
            min_bpm = null
            max_bpm = null
            inputRange = [a, a]
        }
        debounce(onsubmit)
    }

    const clear = () => {
        bpm = null
        min_bpm = null
        max_bpm = null
        inputText = ""
        open = false
        onsubmit()
    }
</script>

<Popover.Root bind:open>
    <Popover.Trigger>
        {#snippet child({ props })}
            <Button
                variant="outline"
                class={cn(
                    "w-[126px] justify-between hover:bg-muted/50 transition-colors tabular-nums",
                    active && "border-primary/60 text-foreground",
                    open && "border-ring",
                    className
                )}
                {...props}
                aria-expanded={open}
            >
                <span class="truncate">{triggerLabel}</span>
                <ChevronDown class="size-4 shrink-0 text-muted-foreground" />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[248px] p-3 flex flex-col gap-3 shadow-xl" align="start">
        <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-muted-foreground">BPM</span>
            <span class="text-xs text-muted-foreground tabular-nums">{triggerLabel}</span>
        </div>

        <Input
            type="text"
            class="h-8 text-xs tabular-nums"
            placeholder="e.g. 120 or 110-130"
            value={inputText}
            oninput={(e) => applyText((e.currentTarget as HTMLInputElement).value)}
            onkeydown={(e) => {
                if (e.key === "Enter") {
                    open = false
                    clearTimeout(timer)
                    onsubmit()
                }
            }}
        />

        <div class="px-1 py-1">
            <Slider
                type="multiple"
                bind:value={inputRange}
                onValueChange={() => {
                    if (inputRange[0] !== inputRange[1]) {
                        bpm = null
                        min_bpm = inputRange[0]
                        max_bpm = inputRange[1]
                        inputText = `${inputRange[0]}-${inputRange[1]}`
                    } else {
                        bpm = String(inputRange[0])
                        min_bpm = null
                        max_bpm = null
                        inputText = bpm
                    }
                    debounce(onsubmit)
                }}
                min={MIN_BPM}
                max={MAX_BPM}
                step={1}
            />
            <div class="flex justify-between text-[10px] text-muted-foreground mt-1.5 tabular-nums">
                <span>{MIN_BPM}</span>
                <span>{MAX_BPM}</span>
            </div>
        </div>

        <Button
            variant="ghost"
            size="sm"
            class="h-7 text-xs text-muted-foreground hover:text-foreground"
            disabled={!active}
            onclick={clear}
        >
            Clear BPM
        </Button>
    </Popover.Content>
</Popover.Root>
