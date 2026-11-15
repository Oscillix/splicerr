// Local likes, collections and listening history.
// Splice keeps these on the account, so they live in library.json next to config.json instead.
import type { SampleAsset } from "$lib/splice/types"
import { appConfigDir } from "@tauri-apps/api/path"
import {
    BaseDirectory,
    exists,
    mkdir,
    readTextFile,
    writeTextFile,
} from "@tauri-apps/plugin-fs"

const LIBRARY_FILE_NAME = "library.json"
const HISTORY_LIMIT = 300

export type Collection = {
    id: string
    name: string
    samples: SampleAsset[]
}

export const library = $state({
    likes: [] as SampleAsset[],
    collections: [] as Collection[],
    history: [] as SampleAsset[],
})

export type View = "search" | "likes" | "history" | `collection:${string}`

export const viewStore = $state({ view: "search" as View })

export const collectionById = (id: string) =>
    library.collections.find((collection) => collection.id == id)

// The samples shown for a library view, null for the search view
export function viewAssets(view: View): SampleAsset[] | null {
    if (view == "likes") return library.likes
    if (view == "history") return library.history
    if (view.startsWith("collection:")) {
        return collectionById(view.slice("collection:".length))?.samples ?? []
    }
    return null
}

export function viewLabel(view: View) {
    if (view == "likes") return "Likes"
    if (view == "history") return "History"
    if (view.startsWith("collection:")) {
        return collectionById(view.slice("collection:".length))?.name ?? "Collection"
    }
    return "Search"
}

// Store a plain copy, so the saved asset doesn't keep a reactive proxy around
const snapshot = (sampleAsset: SampleAsset) =>
    $state.snapshot(sampleAsset) as SampleAsset

export const isLiked = (uuid: string) =>
    library.likes.some((asset) => asset.uuid == uuid)

export function toggleLike(sampleAsset: SampleAsset) {
    const index = library.likes.findIndex(
        (asset) => asset.uuid == sampleAsset.uuid
    )
    if (index > -1) {
        library.likes.splice(index, 1)
    } else {
        library.likes.unshift(snapshot(sampleAsset))
    }
    persist()
}

export function addToHistory(sampleAsset: SampleAsset) {
    if (library.history[0]?.uuid == sampleAsset.uuid) return
    library.history = [
        snapshot(sampleAsset),
        ...library.history.filter((asset) => asset.uuid != sampleAsset.uuid),
    ].slice(0, HISTORY_LIMIT)
    persist()
}

export function clearHistory() {
    library.history = []
    persist()
}

export function createCollection(name: string, firstSample?: SampleAsset) {
    const collection: Collection = {
        id: crypto.randomUUID(),
        name: name.trim() || "Untitled collection",
        samples: firstSample ? [snapshot(firstSample)] : [],
    }
    library.collections.push(collection)
    persist()
    return collection
}

export function renameCollection(id: string, name: string) {
    const collection = collectionById(id)
    if (!collection || !name.trim()) return
    collection.name = name.trim()
    persist()
}

export function deleteCollection(id: string) {
    library.collections = library.collections.filter(
        (collection) => collection.id != id
    )
    if (viewStore.view == `collection:${id}`) viewStore.view = "search"
    persist()
}

export const inCollection = (id: string, uuid: string) =>
    !!collectionById(id)?.samples.some((asset) => asset.uuid == uuid)

export function toggleInCollection(id: string, sampleAsset: SampleAsset) {
    const collection = collectionById(id)
    if (!collection) return
    const index = collection.samples.findIndex(
        (asset) => asset.uuid == sampleAsset.uuid
    )
    if (index > -1) {
        collection.samples.splice(index, 1)
    } else {
        collection.samples.unshift(snapshot(sampleAsset))
    }
    persist()
}

let loaded = false

export async function loadLibrary() {
    try {
        if (
            await exists(LIBRARY_FILE_NAME, {
                baseDir: BaseDirectory.AppConfig,
            })
        ) {
            const saved = JSON.parse(
                await readTextFile(LIBRARY_FILE_NAME, {
                    baseDir: BaseDirectory.AppConfig,
                })
            )
            library.likes = saved.likes ?? []
            library.collections = saved.collections ?? []
            library.history = saved.history ?? []
            console.log("📚 Library loaded")
        }
    } catch (error) {
        console.error("⚠️ Failed to load library", error)
    }
    loaded = true
}

let saveTimer: ReturnType<typeof setTimeout> | undefined

// Debounced, history changes on every played sample
function persist() {
    // Don't overwrite the saved library with an empty one before it was read
    if (!loaded) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(async () => {
        try {
            const appConfig = await appConfigDir()
            if (!(await exists(appConfig))) await mkdir(appConfig)
            await writeTextFile(
                LIBRARY_FILE_NAME,
                JSON.stringify($state.snapshot(library)),
                { baseDir: BaseDirectory.AppConfig }
            )
        } catch (error) {
            console.error("⚠️ Failed to save library", error)
        }
    }, 500)
}
