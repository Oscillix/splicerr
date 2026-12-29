<script lang="ts">
    import { toasts, dismissToast } from "$lib/shared/toasts.svelte"
    import { cn } from "$lib/utils"
    import X from "@lucide/svelte/icons/x"
</script>

{#if toasts.length > 0}
    <div
        class="fixed bottom-16 right-4 z-50 flex flex-col gap-1.5 pointer-events-none max-w-sm"
        aria-live="polite"
    >
        {#each toasts as toast (toast.id)}
            <div
                class={cn(
                    "pointer-events-auto flex items-center gap-2 rounded-lg border px-3 py-2 text-xs shadow-xl backdrop-blur-md transition-all",
                    toast.variant === "error"
                        ? "border-destructive/60 bg-popover/95 text-foreground"
                        : "border-border bg-popover/95 text-foreground"
                )}
            >
                <span class="truncate flex-grow">{toast.message}</span>
                <button
                    class="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    aria-label="Dismiss"
                    onclick={() => dismissToast(toast.id)}
                >
                    <X class="size-3" />
                </button>
            </div>
        {/each}
    </div>
{/if}
