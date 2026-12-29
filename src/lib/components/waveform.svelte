<script lang="ts" module>
    import { fetch } from "@tauri-apps/plugin-http"
    import { inflate } from "pako"
    // Shared by every row: a sample shown again (another search, a pack, likes, history)
    // never downloads its waveform twice. Paths are cached, not the raw 800 points.
    const MAX_CACHED_WAVEFORMS = 600
    const waveformCache = new Map<string, string>()
    const inflightWaveforms = new Map<string, Promise<string>>()

    // The row is ~150-250px wide, 200 points look the same and keep the SVG light
    const POINTS = 200

    function downsample(data: number[]) {
        if (data.length <= POINTS) return data
        const bucket = data.length / POINTS
        const result = new Array<number>(POINTS)
        for (let i = 0; i < POINTS; i++) {
            let peak = 0
            const end = Math.min(Math.floor((i + 1) * bucket), data.length)
            for (let j = Math.floor(i * bucket); j < end; j++) {
                if (data[j] > peak) peak = data[j]
            }
            result[i] = peak
        }
        return result
    }

    function waveformPath(data: number[]) {
        const width = 1000
        const midHeight = 100
        const step = data.length > 1 ? width / (data.length - 1) : width
        const top: string[] = [`M0 ${midHeight}`]
        const bottom: string[] = []
        for (let i = 0; i < data.length; i++) {
            const x = (i * step).toFixed(1)
            const amplitude = (data[i] || 0) * midHeight
            top.push(`L${x} ${(midHeight - amplitude).toFixed(1)}`)
            bottom.push(`L${x} ${(midHeight + amplitude).toFixed(1)}`)
        }
        return top.join("") + bottom.reverse().join("") + "Z"
    }

    async function loadWaveform(src: string) {
        const response = await fetch(src)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        let data: number[]
        if (response.headers.get("content-encoding") == "gzip") {
            const inflated = inflate(
                new Uint8Array(await response.arrayBuffer()),
                { toText: true }
            )
            data = JSON.parse(inflated)
        } else {
            data = await response.json()
        }
        return waveformPath(downsample(data))
    }

    function getWaveform(src: string) {
        const cached = waveformCache.get(src)
        if (cached) return Promise.resolve(cached)
        let promise = inflightWaveforms.get(src)
        if (!promise) {
            promise = loadWaveform(src)
                .then((path) => {
                    waveformCache.set(src, path)
                    if (waveformCache.size > MAX_CACHED_WAVEFORMS) {
                        waveformCache.delete(waveformCache.keys().next().value!)
                    }
                    return path
                })
                .finally(() => inflightWaveforms.delete(src))
            inflightWaveforms.set(src, promise)
        }
        return promise
    }
</script>

<script lang="ts">
    import { loading } from "$lib/shared/loading.svelte"
    import { uid } from "$lib/shared/uid"
    import { cn } from "$lib/utils"
    import { untrack } from "svelte"

    const key = `progress-gradient-${uid()}`

    let ref = null! as HTMLButtonElement

    let {
        src,
        progress = 0,
        class: className,
        onseek,
    }: {
        src: string
        progress?: number
        class?: string
        onseek: (progress: number) => void
    } = $props()

    // Rows already seen draw instantly from the cache
    let path = $state<string | null>(null)
    let pathSrc = $state("")
    let isInView = $state(false)
    let failedSrc = ""

    const loaded = $derived(pathSrc == src && path != null)

    const observeInView = (node: HTMLElement) => {
        const observer = new IntersectionObserver(
            (entries) => {
                isInView = entries[0]?.isIntersecting ?? false
            },
            { rootMargin: "300px 0px" }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }

    $effect(() => {
        const wanted = src
        const cached = waveformCache.get(wanted)
        if (cached) {
            path = cached
            pathSrc = wanted
            return
        }
        // Only download for rows that are (nearly) on screen
        if (!isInView || failedSrc == wanted || loading.fetchError) return

        // untrack: `+=` reads the counter, tracking it would re-run this effect on
        // every increment, an endless loop that stops Svelte from updating anything
        untrack(() => (loading.waveformsCount += 1))
        getWaveform(wanted)
            .then((loadedPath) => {
                if (wanted == src) {
                    path = loadedPath
                    pathSrc = wanted
                }
            })
            .catch((error: Error) => {
                failedSrc = wanted
                console.error("⚠️ Failed loading waveform", error)
            })
            .finally(() => (loading.waveformsCount -= 1))
    })
</script>

<button
    class={cn(className, "focus:outline-none cursor-grab")}
    {@attach observeInView}
    tabindex={-1}
    onclick={(event) => {
        const rect = ref.getBoundingClientRect()
        progress = (event.clientX - rect.left) / rect.width
        onseek(progress)
    }}
    bind:this={ref}
    aria-label="Waveform"
>
    <svg
        class={cn(
            "size-full transition-transform duration-200 ease-out",
            !loaded && "scale-y-0"
        )}
        viewBox="0 0 1000 200"
        preserveAspectRatio="none"
    >
        <defs>
            <linearGradient id={key} x1="0" y1="0" x2="1" y2="0">
                <stop
                    offset={`${progress * 100 || 0}%`}
                    stop-color="var(--primary)"
                />
                <stop
                    offset={`${progress * 100 || 0}%`}
                    stop-color="var(--muted-foreground)"
                />
            </linearGradient>
        </defs>
        {#if path}
            <path d={path} fill={`url(#${key})`} />
        {/if}
    </svg>
</button>
