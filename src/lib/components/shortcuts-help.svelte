<script lang="ts">
    import * as Popover from "$lib/components/ui/popover/index.js"
    import { Button } from "$lib/components/ui/button/index.js"
    import Keyboard from "@lucide/svelte/icons/keyboard"

    const SHORTCUTS = [
        ["Space", "Play / pause"],
        ["↑ / ↓", "Previous / next sample"],
        ["← / →", "Seek backward / forward"],
        ["Enter", "Play from the start"],
        ["L", "Like / unlike"],
        ["S", "Find similar sounds"],
        ["D", "Save to the samples directory"],
        ["P", "Open the sample's pack"],
        ["/ or ⌘F", "Focus the search"],
        ["⌘[ / ⌘]", "Back / forward in history"],
        ["Esc", "Leave search / close pack"],
    ] as const
</script>

<Popover.Root>
    <Popover.Trigger>
        {#snippet child({ props })}
            <Button
                variant="outline"
                size="icon"
                title="Keyboard shortcuts"
                class="text-muted-foreground hover:text-foreground"
                {...props}
            >
                <Keyboard class="size-4" />
            </Button>
        {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-[290px] p-3 shadow-xl" align="end">
        <p class="text-xs font-medium text-muted-foreground mb-2">Keyboard shortcuts</p>
        <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            {#each SHORTCUTS as [keys, action]}
                <kbd
                    class="justify-self-start rounded border bg-muted px-1.5 font-mono text-xs leading-5"
                    >{keys}</kbd
                >
                <span class="text-xs self-center">{action}</span>
            {/each}
        </div>
    </Popover.Content>
</Popover.Root>
