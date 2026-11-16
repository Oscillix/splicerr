<script lang="ts">
    import AudioLines from "lucide-svelte/icons/audio-lines"
    import Piano from "lucide-svelte/icons/piano"
    import Settings2 from "lucide-svelte/icons/settings-2"
    import { cn } from "$lib/utils"
    import { queryStore, setContentType } from "$lib/shared/store.svelte"
    import { viewStore } from "$lib/shared/library.svelte"
    import type { ContentType } from "$lib/splice/types"

    const types: { type: ContentType; label: string; title: string; icon: any }[] = [
        { type: "sample", label: "Samples", title: "Samples", icon: AudioLines },
        {
            type: "midi",
            label: "MIDI",
            title: "MIDI loops, previewed as audio",
            icon: Piano,
        },
        {
            type: "preset",
            label: "Presets",
            title: "Synth presets, previewed as audio",
            icon: Settings2,
        },
    ]
</script>

<div class="flex rounded-md border p-0.5 gap-0.5 shrink-0">
    {#each types as { type, label, title, icon: Icon }}
        {@const active = queryStore.content_type == type}
        <button
            class={cn(
                "flex items-center gap-1.5 px-2 h-7 rounded text-xs transition-colors",
                active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
            )}
            {title}
            onclick={() => {
                viewStore.view = "search"
                setContentType(type)
            }}
        >
            <Icon class="size-3.5" />
            {label}
        </button>
    {/each}
</div>
