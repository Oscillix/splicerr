<script lang="ts">
    import "../app.css"
    import { ModeWatcher } from "mode-watcher"
    import { getCurrentWebview } from "@tauri-apps/api/webview"
    import {
        config,
        isSamplesDirValid,
        loadConfig,
        settingsDialog,
    } from "$lib/shared/config.svelte"
    import { onMount } from "svelte"
    import { loadLibrary } from "$lib/shared/library.svelte"
    import * as Tooltip from "$lib/components/ui/tooltip"
    import Toaster from "$lib/components/toaster.svelte"

    let { children } = $props()

    const DEFAULT_SCALE = 0.8

    $effect(() => {
        getCurrentWebview().setZoom(config.ui_scale * DEFAULT_SCALE)
    })

    onMount(() => {
        loadLibrary()
        loadConfig().then(() => {
            if (!isSamplesDirValid()) {
                settingsDialog.open = true
            }
        })
    })
</script>

<ModeWatcher />
<Tooltip.Provider delayDuration={300}>
    {@render children?.()}
    <Toaster />
</Tooltip.Provider>
