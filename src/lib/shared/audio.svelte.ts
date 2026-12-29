import type { SampleAsset } from "$lib/splice/types"
import { config } from "$lib/shared/config.svelte"
import { addToHistory } from "$lib/shared/library.svelte"
import { getDescrambledSampleURL, refreshSampleURLs } from "$lib/shared/store.svelte"
import { showToast } from "$lib/shared/toasts.svelte"

let prevVolume = 0.8

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

export const globalAudio = $state({
    ref: null! as HTMLAudioElement,
    currentAsset: null as SampleAsset | null,
    paused: true,
    currentTime: 0,
    duration: 0,
    loading: false,
    volume: 0.8,
    playbackRate: 1,
    preservesPitch: true,
    progress() {
        return this.duration > 0 ? this.currentTime / this.duration : 0
    },
    applyPlaybackSettings() {
        if (!this.ref) return
        this.ref.playbackRate = this.playbackRate
        this.ref.preservesPitch = this.preservesPitch
    },
    setPlaybackRate(rate: number) {
        this.playbackRate = rate
        this.applyPlaybackSettings()
    },
    togglePreservesPitch() {
        this.preservesPitch = !this.preservesPitch
        this.applyPlaybackSettings()
    },
    togglePlay() {
        if (!this.ref) return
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
        if (play) {
            await this.playSampleAsset(sampleAsset, 0)
        }
    },
    async playSampleAsset(sampleAsset: SampleAsset, from: number = 0) {
        // Stop the old sample right away, the new one may still be downloading
        if (this.currentAsset?.uuid != sampleAsset.uuid) this.ref?.pause()
        this.currentAsset = sampleAsset
        let url: string
        try {
            url = await getDescrambledSampleURL(sampleAsset)
        } catch (error) {
            // Saved samples in Likes/History/Collections can hold expired CDN URLs;
            // refresh from the parent pack and retry once.
            const refreshed = await refreshSampleURLs(sampleAsset).catch(() => false)
            if (refreshed) {
                try {
                    url = await getDescrambledSampleURL(sampleAsset)
                } catch (retryError) {
                    console.error("⚠️ Couldn't load the sample after refresh", retryError)
                    showToast("Couldn't play sample", { variant: "error" })
                    return
                }
            } else {
                console.error("⚠️ Couldn't load the sample", error)
                showToast("Couldn't play sample", { variant: "error" })
                return
            }
        }
        // Another sample was picked while this one was loading
        if (this.currentAsset?.uuid != sampleAsset.uuid) {
            return
        }
        if (this.ref.src != url) this.ref.src = url
        this.ref.currentTime = from
        this.ref.loop =
            sampleAsset.asset_category_slug == "loop" && config.repeat_audio
        this.applyPlaybackSettings()
        this.ref.play().catch(() => {})
        addToHistory(sampleAsset)
    },
})
