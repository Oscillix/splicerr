<script lang="ts">
    import { querySplice, SoundsSearchAutocomplete } from "$lib/splice/api"
    import Search from "@lucide/svelte/icons/search"
    import X from "@lucide/svelte/icons/x"
    import { Button } from "$lib/components/ui/button"
    import { cn } from "$lib/utils"
    import type {
        AutocompleteSuggestion,
        SoundsSearchAutocompleteResponse,
    } from "$lib/splice/types"

    let {
        value = $bindable(),
        onsubmit,
        class: className,
        inputRef = $bindable(null!),
    }: {
        value: string
        onsubmit: () => void
        class?: string
        inputRef?: HTMLInputElement
    } = $props()

    let wrapperRef = $state<HTMLElement>(null!)
    let lastSubmittedValue = ""
    let lastSuggestionValue = $state("")
    let open = $state(false)
    let selectIndex = $state(-1)
    let suggestions = $state<AutocompleteSuggestion[]>([])

    let suggestTimer: ReturnType<typeof setTimeout>
    let latestTerm = ""

    let timer: ReturnType<typeof setTimeout>
    const debounce = (action: () => void, time: number = 200) => {
        clearTimeout(timer)
        timer = setTimeout(action, time)
    }

    const submit = () => {
        lastSubmittedValue = value
        onsubmit()
    }

    const clear = () => {
        value = ""
        suggestions = []
        selectIndex = -1
        open = false
        clearTimeout(timer)
        submit()
        inputRef?.focus()
    }

    const selectSuggestion = (term: string) => {
        value = term
        open = false
        selectIndex = -1
        submit()
    }

    const onWindowMouseDown = (event: MouseEvent) => {
        if (open && wrapperRef && !wrapperRef.contains(event.target as Node)) {
            open = false
        }
    }
</script>

<svelte:window onmousedown={onWindowMouseDown} />

<div
    bind:this={wrapperRef}
    class={cn("relative w-[180px] flex-grow flex-shrink-0", className)}
>
    <div
        class={cn(
            "flex items-center border-input border px-3 rounded-md w-full cursor-text gap-2 h-9 whitespace-nowrap bg-transparent text-sm shadow-sm transition-colors focus-within:ring-1 focus-within:ring-ring focus-within:border-ring",
            className
        )}
        role="search"
    >
        <Search class="size-4 shrink-0 text-muted-foreground" />
        <input
            bind:value
            bind:this={inputRef}
            placeholder="Search samples..."
            aria-label="Search samples"
            aria-autocomplete="list"
            aria-expanded={open && suggestions.length > 0}
            onfocus={() => (open = true)}
            onkeydown={(event) => {
                if (event.key === "Enter") {
                    if (open && selectIndex >= 0 && selectIndex < suggestions.length) {
                        selectSuggestion(suggestions[selectIndex].autocompleteTerm)
                    } else {
                        open = false
                        if (value !== lastSubmittedValue) submit()
                    }
                    return
                } else if (event.key === "Escape") {
                    open = false
                    return
                }
                if (event.key === "ArrowDown" && suggestions.length > 0) {
                    event.preventDefault()
                    selectIndex = Math.min(selectIndex + 1, suggestions.length - 1)
                    open = true
                } else if (event.key === "ArrowUp" && suggestions.length > 0) {
                    event.preventDefault()
                    if (selectIndex === -1) open = false
                    selectIndex = Math.max(selectIndex - 1, -1)
                }
            }}
            oninput={() => {
                selectIndex = -1
                open = true
                if (value !== lastSubmittedValue) {
                    debounce(submit)
                }
                clearTimeout(suggestTimer)
                suggestTimer = setTimeout(() => {
                    const term = value
                    latestTerm = term
                    if (!term.trim()) {
                        suggestions = []
                        lastSuggestionValue = ""
                        return
                    }
                    querySplice(SoundsSearchAutocomplete, { term }).then(
                        (response) => {
                            if (term != latestTerm || term != value) return
                            suggestions =
                                (response as SoundsSearchAutocompleteResponse | null)
                                    ?.data?.soundsSearchSuggestions?.results ?? []
                            lastSuggestionValue = term.trim().toLowerCase()
                        }
                    )
                }, 90)
            }}
            class="select-all placeholder:text-muted-foreground flex h-full w-full rounded-md bg-transparent outline-none text-sm"
        />
        {#if value}
            <button
                type="button"
                aria-label="Clear search"
                title="Clear search"
                class="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                onclick={clear}
            >
                <X class="size-3.5" />
            </button>
        {/if}
    </div>

    {#if open && suggestions.length > 0}
        <div
            role="listbox"
            class="absolute left-0 right-0 top-full mt-1.5 z-50 flex flex-col rounded-md border bg-popover p-1 text-popover-foreground shadow-xl"
        >
            {#each suggestions as suggestion, index (suggestion.autocompleteTerm)}
                <Button
                    role="option"
                    aria-selected={index === selectIndex}
                    class={cn(
                        "w-full text-left justify-normal font-normal text-sm h-7 px-2",
                        index == selectIndex
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-muted/70 hover:text-foreground"
                    )}
                    onmousemove={() => (selectIndex = index)}
                    size="sm"
                    tabindex={-1}
                    variant="ghost"
                    onmousedown={(e) => {
                        e.preventDefault()
                        selectSuggestion(suggestion.autocompleteTerm)
                    }}
                >
                    <Search class="size-3 shrink-0 text-muted-foreground mr-1.5 opacity-60" />
                    <span class="truncate">
                        <span class="font-medium text-foreground">{lastSuggestionValue}</span><span
                            class="text-muted-foreground"
                            >{suggestion.autocompleteTerm.substring(lastSuggestionValue.length)}</span
                        >
                    </span>
                </Button>
            {/each}
        </div>
    {/if}
</div>
