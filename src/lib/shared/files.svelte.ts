import type { PackAsset, SampleAsset } from "$lib/splice/types"
import { join, sep } from "@tauri-apps/api/path"
import { exists, create, mkdir } from "@tauri-apps/plugin-fs"
import { fetch as tauriFetch } from "@tauri-apps/plugin-http"
import { fetchAllPackSamples, fetchDescrambledSample } from "./store.svelte"
import { config, isSamplesDirValid } from "$lib/shared/config.svelte"
import { encode } from "node-wav"
import { Buffer } from "buffer"

globalThis.Buffer = Buffer // node-wav needs Buffer which is not defined when using Vite

let audioContext: AudioContext | undefined

const sanitizePath = (path: string) => path.replace(/[^a-zA-Z0-9#_\-\.\/]/g, "_")

// MIDI and presets are saved as their audio demo, so they get a .wav name that says so
// instead of a .mid / .fxp name with audio inside
const fileName = (sampleAsset: SampleAsset) =>
    (sampleAsset.asset_type_slug ?? "sample") == "sample"
        ? sampleAsset.name
        : `${sampleAsset.name.replace(/\.[a-z0-9]{2,12}$/i, "")}_demo.wav`

const sampleAssetPath = (sampleAsset: SampleAsset) =>
    sanitizePath(
        `${sampleAsset.parents.items[0]?.name ?? "Splice"}/${fileName(sampleAsset)}`
    )

async function ensureFileDirectoryExists(filePath: string) {
    const separator = sep()
    const dirs = filePath.split(separator).slice(0, -1) // Remove the filename
    let currentPath = ""

    for (const dir of dirs) {
        currentPath += dir + separator
        if (!(await exists(currentPath))) {
            // recursive doesn't fail when a parallel save created it in the meantime
            await mkdir(currentPath, { recursive: true })
        }
    }
}

export async function absoluteSamplePath(sampleAsset: SampleAsset) {
    if (!config.samples_dir) {
        throw new Error("❌ Samples Directory not set")
    }

    if (!isSamplesDirValid()) {
        throw new Error("❌ Samples Directory invalid")
    }

    return await join(config.samples_dir, sampleAssetPath(sampleAsset))
}

export async function saveSample(sampleAsset: SampleAsset) {
    const absolutePath = await absoluteSamplePath(sampleAsset)

    if (!absolutePath) {
        throw new Error("❌ Invalid path")
    }

    if (await exists(absolutePath)) {
        console.log("🗃️ Sample already exists at", absolutePath)
        return absolutePath
    }

    const data = await fetchDescrambledSample(sampleAsset)
    const buffer = data.buffer.slice(
        data.byteOffset,
        data.byteOffset + data.byteLength
    ) as ArrayBuffer

    // One decoding context for every save, browsers cap how many can exist at once
    audioContext ??= new AudioContext()
    const samples = await audioContext.decodeAudioData(buffer)
    const channels: Float32Array[] = []

    for (let i = 0; i < samples.numberOfChannels; i++) {
        const channel = samples.getChannelData(i)
        
        // Calculate 12ms in samples based on the actual sample rate
        const trimSamples = config.cut_mp3_delay ? Math.floor(samples.sampleRate * 0.012) : 0
        
        const start = trimSamples
        // Demos of MIDI and presets have no duration, keep all of them
        const end = sampleAsset.duration
            ? (sampleAsset.duration / 1000) * samples.sampleRate + start
            : channel.length
        
        // Make sure we don't try to slice beyond the available data
        const safeEnd = Math.min(end, channel.length)
        
        channels.push(channel.subarray(start, safeEnd))
    }

    const wavData = encode(channels as any, {
        bitDepth: 16,
        sampleRate: samples.sampleRate,
    })

    console.log("🏆 Sample converted! Saving at", absolutePath)

    await ensureFileDirectoryExists(absolutePath)

    const file = await create(absolutePath)
    await file.write(new Uint8Array(wavData))
    await file.close()

    console.log("🎉 Success!")

    return absolutePath
}

export type PackDownload = {
    packUuid: string
    stage: "listing" | "saving" | "done" | "error" | "cancelled"
    done: number
    total: number
    failed: number
    folder: string | null
    error: string | null
    signal: { cancelled: boolean }
}

// One pack download at a time, shown in the pack header
export const packDownload = $state<{ current: PackDownload | null }>({
    current: null,
})

// Saves every sample preview of a pack (plus the cover and demo) into the samples directory
export async function downloadPack(pack: PackAsset, demoURL?: string) {
    if (packDownload.current?.stage == "listing" || packDownload.current?.stage == "saving") return

    const state: PackDownload = {
        packUuid: pack.uuid,
        stage: "listing",
        done: 0,
        total: 0,
        failed: 0,
        folder: null,
        error: null,
        signal: { cancelled: false },
    }
    packDownload.current = state
    // Work on the reactive proxy so the UI follows along
    const download = packDownload.current!

    try {
        if (!config.samples_dir || !isSamplesDirValid()) {
            throw new Error("Set a samples directory in the settings first")
        }

        const samples = await fetchAllPackSamples(
            pack,
            (_, total) => (download.total = total),
            download.signal
        )
        if (download.signal.cancelled) {
            download.stage = "cancelled"
            return
        }
        if (samples.length == 0) throw new Error("This pack has no samples")

        download.stage = "saving"
        download.total = samples.length
        download.folder = await join(config.samples_dir, sanitizePath(pack.name))

        // Cover and demo are extras, a failure there shouldn't stop the download
        await savePackImage(samples[0]).catch((error) =>
            console.warn("⚠️ Couldn't save the pack cover", error)
        )
        if (demoURL) {
            await saveDemo(download.folder, demoURL).catch((error) =>
                console.warn("⚠️ Couldn't save the pack demo", error)
            )
        }

        // A few at a time, decoding is the slow part
        let next = 0
        const worker = async () => {
            while (next < samples.length && !download.signal.cancelled) {
                const sampleAsset = samples[next++]
                try {
                    await saveSample(sampleAsset)
                } catch (error) {
                    console.error("⚠️ Couldn't save", sampleAsset.name, error)
                    download.failed++
                }
                download.done++
            }
        }
        await Promise.all(Array.from({ length: 4 }, worker))

        download.stage = download.signal.cancelled ? "cancelled" : "done"
    } catch (error: any) {
        download.stage = "error"
        download.error = error?.message ?? String(error)
    }
}

async function saveDemo(folder: string, demoURL: string) {
    const path = await join(folder, "demo.mp3")
    if (await exists(path)) return
    const response = await tauriFetch(demoURL)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    await ensureFileDirectoryExists(path)
    const file = await create(path)
    await file.write(new Uint8Array(await response.arrayBuffer()))
    await file.close()
}

export async function absolutePackImagePath(sampleAsset: SampleAsset) {
    if (!config.samples_dir) {
        throw new Error("❌ Samples Directory not set")
    }

    if (!isSamplesDirValid()) {
        throw new Error("❌ Samples Directory invalid")
    }

    const pack = sampleAsset.parents.items[0]
    const packDir = sanitizePath(pack.name)
    return await join(config.samples_dir, packDir, "cover.jpg")
}

export async function savePackImage(sampleAsset: SampleAsset) {
    const pack = sampleAsset.parents.items[0]
    const packImageUrl = pack?.files[0].url

    const absolutePath = await absolutePackImagePath(sampleAsset)

    if (!absolutePath) {
        throw new Error("❌ Invalid path")
    }

    if (await exists(absolutePath)) {
        console.log("🗃️ Image already exists at", absolutePath)
        return absolutePath
    }

    if (!packImageUrl) return null

    try {
        const response = await fetch(packImageUrl)
        if (!response.ok) throw new Error("Failed to fetch image")
        const buffer = await response.arrayBuffer()

        console.log("🖼️ Saving pack image at", absolutePath)

        await ensureFileDirectoryExists(absolutePath)

        const file = await create(absolutePath)
        await file.write(new Uint8Array(buffer))
        await file.close()

        console.log("🎉 Pack image saved!")

        return absolutePath
    } catch (e: any) {
        console.log(e.message)
        if (e instanceof TypeError && (e.message.includes("Failed to fetch") || e.message.includes("Load failed"))) {
            console.warn("⚠️ CORS error or network issue when fetching pack image", e)
            return null
        }
        throw e
    }
}

