import { lastQueryError, querySplice, SamplesSearch } from "$lib/splice/api"
import { descrambleSample } from "$lib/splice/descrambler"
import type {
    AssetCategorySlug,
    AssetSortType,
    ChordType,
    ContentType,
    Key,
    PackAsset,
    Provider,
    SampleAsset,
    SamplesSearchResponse,
    SortOrder,
    TagSummaryEntry,
} from "$lib/splice/types"
import { globalAudio } from "./audio.svelte"
import { loading } from "./loading.svelte"
import { viewStore } from "./library.svelte"
import { fetch } from "@tauri-apps/plugin-http"

export const DEFAULT_SORT = "relevance"
export const PER_PAGE = 50

export const randomSeed = () =>
    Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString()

export const dataStore = $state({
    sampleAssets: [] as SampleAsset[],
    descrambledSamples: new Map<string, string>(),
    tags: [] as string[],
    tag_summary: [] as TagSummaryEntry[],
    total_records: 0,
    total_pages: 0,
})

export const keys = [
    "C",
    "C#",
    "D",
    "D#",
    "E",
    "F",
    "F#",
    "G",
    "G#",
    "A",
    "A#",
    "B",
] as const
export const chord_types = ["major", "minor"]

export const queryStore = $state({
    // Samples, MIDI or presets
    content_type: "sample" as ContentType,
    query: "",
    sort: DEFAULT_SORT as AssetSortType,
    random_seed: randomSeed(),
    order: "DESC" as SortOrder,
    page: 1,
    asset_category_slug: null as AssetCategorySlug | null,
    bpm: null as string | null,
    min_bpm: null as number | null,
    max_bpm: null as number | null,
    key: null as Key | null,
    chord_type: null as ChordType | null,
    // Narrow the search to a single pack / label
    pack: null as PackAsset | null,
    provider: null as Provider | null,
})

// The query identity is the part of the query that uniquely identifies the returned data
// It is used to determine if the fetched data should replace the current data, be appended to it, or be ignored
const queryIdentity = $derived({
    query: queryStore.query,
    sort: queryStore.sort,
    order: queryStore.order,
    random_seed: queryStore.random_seed,
    tags: dataStore.tags,
    asset_type_slug: queryStore.content_type,
    // Loops / one-shots only exist for samples
    asset_category_slug:
        queryStore.content_type == "sample"
            ? queryStore.asset_category_slug
            : null,
    bpm: queryStore.bpm?.toString(),
    min_bpm: queryStore.min_bpm,
    max_bpm: queryStore.max_bpm,
    key: queryStore.key,
    // The major/minor toggle can be set before a key is picked, it only applies with a key
    chord_type: queryStore.key ? queryStore.chord_type : null,
    parent_asset_uuid: queryStore.pack?.uuid ?? null,
    parent_asset_type: queryStore.pack ? "pack" : null,
    provider: queryStore.provider?.uuid ?? null,
})

export const searchInPack = (pack: PackAsset) => {
    // A label filter for another label would leave the pack empty
    if (
        queryStore.provider &&
        pack.provider &&
        pack.provider.uuid != queryStore.provider.uuid
    ) {
        queryStore.provider = null
    }
    queryStore.pack = pack
    fetchAssets()
}

// Opens the label's page: all of its sounds, with its packs above them
export const searchByProvider = (provider: Provider) => {
    queryStore.provider = provider
    queryStore.pack = null
    fetchAssets()
}

// Switches the search between samples, MIDI and presets. Tags differ per type, so they reset.
export const setContentType = (type: ContentType) => {
    if (queryStore.content_type == type) return
    queryStore.content_type = type
    dataStore.tags = []
    fetchAssets()
}

// Splice's own "similar sounds" needs an account. This searches for the same kind of
// sound instead: same type, its most specific tags, and its key (and tempo for loops).
export const findSimilar = (asset: SampleAsset) => {
    const type = (asset.asset_type_slug ?? "sample") as ContentType
    queryStore.content_type = ["sample", "midi", "preset"].includes(type)
        ? type
        : "sample"
    queryStore.query = ""
    queryStore.pack = null
    queryStore.provider = null
    queryStore.sort = "relevance"
    queryStore.order = "DESC"
    queryStore.asset_category_slug = asset.asset_category_slug ?? null
    // Tags are listed broad to specific (drums, snares, ...), the last ones say the most
    dataStore.tags = asset.tags.slice(-3).map((tag) => tag.uuid)
    const key = asset.key?.toUpperCase().replace("♯", "#")
    queryStore.key = (keys as readonly string[]).includes(key ?? "")
        ? (key as Key)
        : null
    queryStore.chord_type = queryStore.key
        ? ((asset.chord_type as ChordType) ?? null)
        : null
    queryStore.bpm = null
    queryStore.min_bpm = null
    queryStore.max_bpm = null
    if (asset.bpm && asset.asset_category_slug != "oneshot") {
        // A few BPM either way still fits the groove
        queryStore.min_bpm = asset.bpm - 3
        queryStore.max_bpm = asset.bpm + 3
    }
    fetchAssets()
}

// The playable preview and the waveform data, found by kind rather than position
export const previewFile = (asset: SampleAsset) =>
    asset.files.find((file) => file.asset_file_type_slug == "preview_mp3") ??
    asset.files[0]
export const waveformFile = (asset: SampleAsset) =>
    asset.files.find((file) => file.asset_file_type_slug == "waveform")

// Only sample previews are scrambled, MIDI and preset demos are plain MP3s
const decodePreview = (asset: SampleAsset, data: Uint8Array) =>
    (asset.asset_type_slug ?? "sample") == "sample"
        ? descrambleSample(data)
        : data

const dedupeByUuid = (items: SampleAsset[]) => {
    const seen = new Set<string>()
    return items.filter((asset) => {
        if (seen.has(asset.uuid)) return false
        seen.add(asset.uuid)
        return true
    })
}

export const storeCallbacks = $state({
    onbeforedataupdate: null as (() => void) | null,
    onbeforetagsupdate: null as (() => void) | null,
})

let currentQueryIdentity: string = ""
// Only the newest request may update the list, older ones finishing late are dropped
let latestRequest = 0

type HistorySnapshot = {
    query: string
    tags: string[]
    content_type: ContentType
    asset_category_slug: AssetCategorySlug | null
    bpm: string | null
    min_bpm: number | null
    max_bpm: number | null
    key: Key | null
    chord_type: ChordType | null
    sort: AssetSortType
    order: SortOrder
    random_seed: string
    pack: PackAsset | null
    provider: Provider | null
}

const MAX_HISTORY = 25
export const navHistory = $state({
    entries: [] as HistorySnapshot[],
    index: -1,
    get canBack() {
        return this.index > 0
    },
    get canForward() {
        return this.index < this.entries.length - 1
    },
})

const snapshotQuery = (): HistorySnapshot => ({
    query: queryStore.query,
    tags: [...dataStore.tags],
    content_type: queryStore.content_type,
    asset_category_slug: queryStore.asset_category_slug,
    bpm: queryStore.bpm,
    min_bpm: queryStore.min_bpm,
    max_bpm: queryStore.max_bpm,
    key: queryStore.key,
    chord_type: queryStore.chord_type,
    sort: queryStore.sort,
    order: queryStore.order,
    random_seed: queryStore.random_seed,
    pack: queryStore.pack,
    provider: queryStore.provider,
})

const snapshotKey = (s: HistorySnapshot) =>
    JSON.stringify({
        ...s,
        pack: s.pack?.uuid ?? null,
        provider: s.provider?.uuid ?? null,
    })

function recordHistory() {
    const snap = snapshotQuery()
    const current = navHistory.entries[navHistory.index]
    if (current && snapshotKey(current) === snapshotKey(snap)) return
    navHistory.entries = navHistory.entries.slice(0, navHistory.index + 1)
    navHistory.entries.push(snap)
    if (navHistory.entries.length > MAX_HISTORY) {
        navHistory.entries.shift()
    }
    navHistory.index = navHistory.entries.length - 1
}

function applySnapshot(snap: HistorySnapshot) {
    queryStore.query = snap.query
    dataStore.tags = [...snap.tags]
    queryStore.content_type = snap.content_type
    queryStore.asset_category_slug = snap.asset_category_slug
    queryStore.bpm = snap.bpm
    queryStore.min_bpm = snap.min_bpm
    queryStore.max_bpm = snap.max_bpm
    queryStore.key = snap.key
    queryStore.chord_type = snap.chord_type
    queryStore.sort = snap.sort
    queryStore.order = snap.order
    queryStore.random_seed = snap.random_seed
    queryStore.pack = snap.pack
    queryStore.provider = snap.provider
    fetchAssets({ record: false })
}

export const goHistoryBack = () => {
    if (!navHistory.canBack) return
    navHistory.index -= 1
    applySnapshot(navHistory.entries[navHistory.index])
}

export const goHistoryForward = () => {
    if (!navHistory.canForward) return
    navHistory.index += 1
    applySnapshot(navHistory.entries[navHistory.index])
}

export const fetchAssets = (options?: { record?: boolean } | Event) => {
    const record = options && "record" in options ? options.record !== false : true
    // Any search change leaves the likes / history / collection views
    viewStore.view = "search"
    const identityBeforeFetch = JSON.stringify(queryIdentity)
    const isNewQuery = identityBeforeFetch != currentQueryIdentity
    if (isNewQuery) {
        if (record) recordHistory()
        storeCallbacks.onbeforedataupdate?.()
        // A new search starts at its first page. Carrying over the page of the
        // previous search (a pack scrolled to page 6) returned an empty or wrong list.
        queryStore.page = 1
        dataStore.total_pages = 0
    } else if (dataStore.total_pages && queryStore.page > dataStore.total_pages) {
        // Past the last page, there is nothing more to load
        queryStore.page = dataStore.total_pages
        return
    }
    const request = ++latestRequest
    loading.assets = true
    querySplice(SamplesSearch, {
        ...queryIdentity,
        page: queryStore.page,
        limit: PER_PAGE,
    })
        .then((response) => {
            const searchResult = (response as SamplesSearchResponse | null)
                ?.data?.assetsSearch
            if (!searchResult) {
                throw new Error(
                    lastQueryError ?? "Empty response from Splice"
                )
            }
            const identityAfterFetch = JSON.stringify(queryIdentity)
            if (
                request == latestRequest &&
                identityBeforeFetch == identityAfterFetch
            ) {
                if (!isNewQuery && identityBeforeFetch == currentQueryIdentity) {
                    const known = new Set(
                        dataStore.sampleAssets.map((asset) => asset.uuid)
                    )
                    dataStore.sampleAssets.push(
                        ...dedupeByUuid(searchResult.items).filter(
                            (asset) => !known.has(asset.uuid)
                        )
                    )
                    console.info("➕ Loaded more assets")
                    // Someone scrolling through pages will want the next one too,
                    // warm the query cache so it appears without a wait
                    if (
                        searchResult.pagination_metadata.totalPages >
                        queryStore.page
                    ) {
                        querySplice(SamplesSearch, {
                            ...queryIdentity,
                            page: queryStore.page + 1,
                            limit: PER_PAGE,
                        })
                    }
                } else {
                    // Old previews stay cached (bounded), so going back is instant
                    // Prevent duplicates
                    dataStore.sampleAssets = dedupeByUuid(searchResult.items)
                    currentQueryIdentity = identityAfterFetch
                    queryStore.page = 1
                    console.info("🔄️ Loaded new assets")
                }
                dataStore.total_records = searchResult.response_metadata.records
                dataStore.total_pages =
                    searchResult.pagination_metadata.totalPages

                storeCallbacks.onbeforetagsupdate?.()
                dataStore.tag_summary = searchResult.tag_summary

                loading.assets = false
                loading.beforeFirstLoad = false

                loading.fetchError = null
            } else if (request == latestRequest) {
                // The search changed while this request was out (settings restored at
                // startup, a filter set without a fetch). Nothing newer is coming, so
                // fetch the current search instead of leaving the list stuck.
                console.info("🔁 Search changed mid-request, refetching")
                fetchAssets()
            } else {
                console.info("🕜 Ignored stale assets")
            }
        })
        .catch((error: Error) => {
            if (request != latestRequest) return
            console.error("⚠️ Failed to fetch assets", error)
            loading.fetchError = error
            loading.assets = false
        })
}

// Every sample of a pack, independent of the current search
export async function fetchAllPackSamples(
    pack: PackAsset,
    onprogress?: (loaded: number, total: number) => void,
    signal?: { cancelled: boolean }
) {
    const LIMIT = 100
    const samples: SampleAsset[] = []
    let total = 0
    for (let page = 1; ; page++) {
        if (signal?.cancelled) break
        const response = (await querySplice(SamplesSearch, {
            query: null,
            tags: [],
            sort: "name",
            order: "ASC",
            random_seed: null,
            page,
            limit: LIMIT,
            parent_asset_uuid: pack.uuid,
            parent_asset_type: "pack",
        })) as SamplesSearchResponse | null
        const result = response?.data?.assetsSearch
        if (!result) throw new Error("Couldn't load the pack's samples")
        total = result.response_metadata.records
        samples.push(...result.items)
        onprogress?.(samples.length, total)
        if (
            result.items.length < LIMIT ||
            page >= result.pagination_metadata.totalPages
        )
            break
    }
    return dedupeByUuid(samples)
}

// Refreshes expired signed CDN URLs for a saved sample (Likes/History/Collections) via its parent pack
export async function refreshSampleURLs(sampleAsset: SampleAsset): Promise<boolean> {
    const pack = sampleAsset.parents?.items?.[0]
    if (!pack?.uuid) return false
    const response = (await querySplice(SamplesSearch, {
        query: null,
        tags: [],
        sort: "name",
        order: "ASC",
        random_seed: null,
        page: 1,
        limit: 100,
        parent_asset_uuid: pack.uuid,
        parent_asset_type: "pack",
        asset_type_slug: sampleAsset.asset_type_slug ?? "sample",
    })) as SamplesSearchResponse | null
    const fresh = response?.data?.assetsSearch?.items?.find(
        (item) => item.uuid === sampleAsset.uuid
    )
    if (!fresh?.files?.length) return false
    sampleAsset.files = fresh.files
    return true
}

// Descrambled preview bytes, without keeping a blob around
export async function fetchDescrambledSample(sampleAsset: SampleAsset) {
    const existingBlobURL = dataStore.descrambledSamples.get(sampleAsset.uuid)
    if (existingBlobURL) {
        return new Uint8Array(
            await (await window.fetch(existingBlobURL)).arrayBuffer()
        )
    }
    const response = await fetch(previewFile(sampleAsset).url)
    return decodePreview(sampleAsset, new Uint8Array(await response.arrayBuffer()))
}

// Previews are small (~100 KB), so keep the recently used ones around instead of
// freeing them on every search. Going back to a sample, a search or a pack is instant.
const MAX_CACHED_SAMPLES = 150
const inflightSamples = new Map<string, Promise<string>>()

// Map keeps insertion order, re-inserting moves an entry to the most recent end
function touchSample(uuid: string, blobURL: string) {
    dataStore.descrambledSamples.delete(uuid)
    dataStore.descrambledSamples.set(uuid, blobURL)
    for (const [oldUuid, oldURL] of dataStore.descrambledSamples) {
        if (dataStore.descrambledSamples.size <= MAX_CACHED_SAMPLES) break
        if (oldUuid == globalAudio.currentAsset?.uuid) continue
        dataStore.descrambledSamples.delete(oldUuid)
        window.URL.revokeObjectURL(oldURL)
    }
}

/**
 * The playable blob URL of a sample preview. Parallel calls for the same sample share
 * one download. `prefetch` downloads quietly, without the loading spinner.
 */
export function getDescrambledSampleURL(
    sampleAsset: SampleAsset,
    { prefetch = false } = {}
): Promise<string> {
    const uuid = sampleAsset.uuid
    const existingBlobURL = dataStore.descrambledSamples.get(uuid)
    if (existingBlobURL) {
        touchSample(uuid, existingBlobURL)
        return Promise.resolve(existingBlobURL)
    }

    let promise = inflightSamples.get(uuid)
    if (!promise) {
        promise = (async () => {
            const response = await fetch(previewFile(sampleAsset).url)
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const data = new Uint8Array(await response.arrayBuffer())
            const blob = new Blob([decodePreview(sampleAsset, data) as BlobPart], {
                type: "audio/mp3",
            })
            const blobURL = window.URL.createObjectURL(blob)
            touchSample(uuid, blobURL)
            return blobURL
        })().finally(() => inflightSamples.delete(uuid))
        inflightSamples.set(uuid, promise)
    }

    // Spinner only for samples someone is waiting on, and always cleared, even on errors
    if (!prefetch && !loading.samples.has(uuid)) {
        loading.samples.add(uuid)
        loading.samplesCount++
        promise
            .catch(() => {})
            .finally(() => {
                loading.samples.delete(uuid)
                loading.samplesCount--
            })
    }
    return promise
}

// Prefetches run a few at a time so they never crowd out a sample being played
const PREFETCH_CONCURRENCY = 3
const prefetchQueue: SampleAsset[] = []
let prefetchesRunning = 0

export function prefetchSample(sampleAsset: SampleAsset | undefined) {
    if (!sampleAsset) return
    if (
        dataStore.descrambledSamples.has(sampleAsset.uuid) ||
        inflightSamples.has(sampleAsset.uuid) ||
        prefetchQueue.some((queued) => queued.uuid == sampleAsset.uuid)
    )
        return
    // Newest requests first, the user has probably moved on from older ones
    prefetchQueue.unshift(sampleAsset)
    prefetchQueue.length = Math.min(prefetchQueue.length, 12)
    pumpPrefetches()
}

function pumpPrefetches() {
    while (prefetchesRunning < PREFETCH_CONCURRENCY && prefetchQueue.length) {
        const sampleAsset = prefetchQueue.shift()!
        prefetchesRunning++
        getDescrambledSampleURL(sampleAsset, { prefetch: true })
            .catch(() => {})
            .finally(() => {
                prefetchesRunning--
                pumpPrefetches()
            })
    }
}

export function freeDescrambledSample(uuid: string) {
    const existingBlobURL = dataStore.descrambledSamples.get(uuid)
    if (!existingBlobURL) return false

    dataStore.descrambledSamples.delete(uuid)
    window.URL.revokeObjectURL(existingBlobURL)
    console.info("⛓️‍💥 Freed descrambled sample")

    return true
}
