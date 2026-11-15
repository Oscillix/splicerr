import type { SampleAsset } from "$lib/splice/types"
import { config } from "$lib/shared/config.svelte"
import { addToHistory } from "$lib/shared/library.svelte"
import { getDescrambledSampleURL } from "$lib/shared/store.svelte"

let prevVolume = 0.8

export const globalAudio = $state({
    ref: null! as HTMLAudioElement,
    currentAsset: null as SampleAsset | null, // TODO: selected asset & audio player asset need to be thought through again
    paused: true,
    currentTime: 0,
    duration: 0,
    loading: false,
    volume: 0.8,
    progress() {
        return this.currentTime / this.duration
    },
    togglePlay() {
        this.paused = !this.paused
    },
    toggleMute() {
        if (this.volume > 0) {
            prevVolume = this.volume
            this.volume = 0
        } else {
            this.volume = prevVolume
        }
    },
    async selectSampleAsset(sampleAsset: SampleAsset, play: boolean = true) {
        if (this.currentAsset?.uuid != sampleAsset.uuid) {
            this.paused = true
            this.currentTime = 0
            this.currentAsset = sampleAsset
        }
    },
    async playSampleAsset(sampleAsset: SampleAsset, from: number = 0) {
        // Previews are cached (bounded) in the store, so there's nothing to free here
        // Stop the old sample right away, the new one may still be downloading
        if (this.currentAsset?.uuid != sampleAsset.uuid) this.ref.pause()
        this.currentAsset = sampleAsset
        let url: string
        try {
            url = await getDescrambledSampleURL(sampleAsset)
        } catch (error) {
            console.error("⚠️ Couldn't load the sample", error)
            return
        }
        // Another sample was picked while this one was loading
        if (this.currentAsset?.uuid != sampleAsset.uuid) {
            return
        }
        if (this.ref.src != url) this.ref.src = url
        this.ref.currentTime = from
        this.ref.loop =
            sampleAsset.asset_category_slug == "loop" && config.repeat_audio
        this.ref.play().catch(() => {})
        addToHistory(sampleAsset)
    },
})
