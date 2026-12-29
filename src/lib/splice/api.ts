// ------------- Templates are copy-pasted from the browser devtools network tab -------------
// Make sure the variables are complete and have appropriate default values

interface QueryTemplate {
    operationName: string
    variables: any
    query: string
}

export const SamplesSearch = {
    operationName: "SamplesSearch",
    variables: {
        order: "DESC",
        sort: "random",
        limit: 50,
        page: 1,
        tags: [],
        key: null,
        chord_type: null,
        bpm: null,
        min_bpm: null,
        max_bpm: null,
        asset_category_slug: null,
        random_seed: null,
        query: null,
        ac_uuid: null,
        parent_asset_uuid: null,
        parent_asset_type: null,
        provider: null,
        asset_type_slug: "sample",
    },
    query: "query SamplesSearch($parent_asset_uuid: GUID, $query: String, $order: SortOrder = DESC, $sort: AssetSortType = popularity, $random_seed: String, $tags: [ID], $key: String, $chord_type: String, $bpm: String, $min_bpm: Int, $max_bpm: Int, $limit: Int = 50, $asset_category_slug: AssetCategorySlug, $page: Int = 1, $ac_uuid: String, $parent_asset_type: AssetTypeSlug, $provider: GUID, $asset_type_slug: AssetTypeSlug = sample) {\n  assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: $asset_type_slug, query: $query, tag_ids: $tags, key: $key, chord_type: $chord_type, bpm: $bpm, min_bpm: $min_bpm, max_bpm: $max_bpm, asset_category_slug: $asset_category_slug, ac_uuid: $ac_uuid, provider: $provider}\n    children: {parent_asset_uuid: $parent_asset_uuid}\n    pagination: {page: $page, limit: $limit}\n    sort: {sort: $sort, order: $order, random_seed: $random_seed}\n    legacy: {parent_asset_type: $parent_asset_type}\n  ) {\n    ...assetDetails\n    __typename\n  }\n}\n\nfragment assetDetails on AssetPage {\n  ...assetPageItems\n  ...assetTagSummaries\n  pagination_metadata {\n    currentPage\n    totalPages\n    __typename\n  }\n  response_metadata {\n    records\n    __typename\n  }\n  __typename\n}\n\nfragment assetPageItems on AssetPage {\n  items {\n    ... on IAsset {\n      asset_type_slug\n      asset_prices {\n        amount\n        currency\n        __typename\n      }\n      uuid\n      name\n      tags {\n        uuid\n        label\n        __typename\n      }\n      files {\n        uuid\n        name\n        hash\n        path\n        asset_file_type_slug\n        url\n        __typename\n      }\n      __typename\n    }\n    ... on IAssetChild {\n      parents(filter: {asset_type_slug: pack}) {\n        items {\n          ... on PackAsset {\n            permalink_slug\n            permalink_base_url\n            uuid\n            name\n            provider {\n              uuid\n              name\n              permalink_slug\n              __typename\n            }\n            files {\n              uuid\n              path\n              asset_file_type_slug\n              url\n              __typename\n            }\n            __typename\n          }\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on SampleAsset {\n      bpm\n      chord_type\n      key\n      duration\n      uuid\n      name\n      asset_category_slug\n      __typename\n    }\n    ... on MidiAsset {\n      bpm\n      chord_type\n      key\n      uuid\n      name\n      __typename\n    }\n    ... on PresetAsset {\n      uuid\n      name\n      asset_devices {\n        uuid\n        device {\n          name\n          uuid\n          minimum_device_version\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on PackAsset {\n      uuid\n      name\n      provider {\n        name\n        permalink_slug\n        __typename\n      }\n      provider_uuid\n      uuid\n      permalink_slug\n      permalink_base_url\n      main_genre\n      __typename\n    }\n    __typename\n  }\n  __typename\n}\n\nfragment assetTagSummaries on AssetPage {\n  tag_summary {\n    count\n    tag {\n      uuid\n      label\n      taxonomy {\n        uuid\n        name\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n  __typename\n}",
}

export const CategoryList = {
    operationName: "CategoryList",
    variables: { tagCategory: "genres" },
    query: "query CategoryList($tagCategory: String!) {\n  categories: tagCategoryList(permalink_slug: $tagCategory, v2Enabled: true) {\n    uuid\n    permalink_slug\n    name\n    categories {\n      uuid\n      name\n      permalink\n      description\n      altDescription\n      altName\n      tags {\n        uuid\n        label\n        __typename\n      }\n      subcategories {\n        uuid\n        name\n        permalink\n        description\n        altDescription\n        altName\n        tags {\n          uuid\n          label\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}",
}

export const GenreByPermalink = {
    operationName: "GenreByPermalink",
    variables: { permalink: "hip-hop" },
    query: "query GenreByPermalink($permalink: String!) {\n  genre: wwwGenre(permalink: $permalink) {\n    description\n    seo_description\n    name\n    permalink\n    bpm_high\n    bpm_low\n    year\n    locations\n    genres_influenced {\n      name\n      permalink\n      __typename\n    }\n    genres_influenced_by {\n      name\n      permalink\n      __typename\n    }\n    __typename\n  }\n}",
}

export const GenreOverview = {
    operationName: "GenreOverview",
    variables: { tags: [] },
    query: "query GenreOverview($tags: [ID]) {\n  samples: assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: sample, tag_ids: $tags}\n    pagination: {page: 1, limit: 9}\n    sort: {sort: popularity, order: DESC}\n  ) {\n    ...assetPageItems\n    __typename\n  }\n  presets: assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: preset, tag_ids: $tags}\n    pagination: {limit: 9}\n  ) {\n    ...assetPageItems\n    __typename\n  }\n  packs: assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: pack, tag_ids: $tags}\n    pagination: {page: 1, limit: 6}\n    sort: {sort: popularity, order: DESC}\n  ) {\n    ...assetPageItems\n    __typename\n  }\n}\n\nfragment assetPageItems on AssetPage {\n  items {\n    ... on IAsset {\n      asset_type_slug\n      asset_prices {\n        amount\n        currency\n        __typename\n      }\n      uuid\n      name\n      tags {\n        uuid\n        label\n        __typename\n      }\n      files {\n        uuid\n        name\n        hash\n        path\n        asset_file_type_slug\n        url\n        __typename\n      }\n      __typename\n    }\n    ... on IAssetChild {\n      parents(filter: {asset_type_slug: pack}) {\n        items {\n          ... on PackAsset {\n            permalink_slug\n            permalink_base_url\n            uuid\n            name\n            files {\n              uuid\n              path\n              asset_file_type_slug\n              url\n              __typename\n            }\n            __typename\n          }\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on SampleAsset {\n      bpm\n      chord_type\n      key\n      duration\n      uuid\n      name\n      asset_category_slug\n      __typename\n    }\n    ... on PresetAsset {\n      uuid\n      name\n      asset_devices {\n        uuid\n        device {\n          name\n          uuid\n          minimum_device_version\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on PackAsset {\n      uuid\n      name\n      provider {\n        name\n        permalink_slug\n        __typename\n      }\n      provider_uuid\n      uuid\n      permalink_slug\n      permalink_base_url\n      main_genre\n      __typename\n    }\n    __typename\n  }\n  __typename\n}",
}

export const PacksSearch = {
    operationName: "PacksSearch",
    variables: {
        order: "DESC",
        limit: 50,
        sort: "popularity",
        tags: ["hip hop"],
        random_seed: null,
        page: 1,
    },
    query: "query PacksSearch($page: Int, $order: SortOrder = DESC, $limit: Int = 50, $sort: AssetSortType = relevance, $random_seed: String, $tags: [ID!], $query: String, $ac_uuid: String) {\n  assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: pack, tag_ids: $tags, query: $query, ac_uuid: $ac_uuid}\n    pagination: {page: $page, limit: $limit}\n    sort: {sort: $sort, order: $order, random_seed: $random_seed}\n  ) {\n    ...assetDetails\n    __typename\n  }\n}\n\nfragment assetDetails on AssetPage {\n  ...assetPageItems\n  ...assetTagSummaries\n  pagination_metadata {\n    currentPage\n    totalPages\n    __typename\n  }\n  response_metadata {\n    records\n    __typename\n  }\n  __typename\n}\n\nfragment assetPageItems on AssetPage {\n  items {\n    ... on IAsset {\n      asset_type_slug\n      asset_prices {\n        amount\n        currency\n        __typename\n      }\n      uuid\n      name\n      tags {\n        uuid\n        label\n        __typename\n      }\n      files {\n        uuid\n        name\n        hash\n        path\n        asset_file_type_slug\n        url\n        __typename\n      }\n      __typename\n    }\n    ... on IAssetChild {\n      parents(filter: {asset_type_slug: pack}) {\n        items {\n          ... on PackAsset {\n            permalink_slug\n            permalink_base_url\n            uuid\n            name\n            files {\n              uuid\n              path\n              asset_file_type_slug\n              url\n              __typename\n            }\n            __typename\n          }\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on SampleAsset {\n      bpm\n      chord_type\n      key\n      duration\n      uuid\n      name\n      asset_category_slug\n      __typename\n    }\n    ... on PresetAsset {\n      uuid\n      name\n      asset_devices {\n        uuid\n        device {\n          name\n          uuid\n          minimum_device_version\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    ... on PackAsset {\n      uuid\n      name\n      provider {\n        name\n        permalink_slug\n        __typename\n      }\n      provider_uuid\n      uuid\n      permalink_slug\n      permalink_base_url\n      main_genre\n      __typename\n    }\n    __typename\n  }\n  __typename\n}\n\nfragment assetTagSummaries on AssetPage {\n  tag_summary {\n    count\n    tag {\n      uuid\n      label\n      taxonomy {\n        uuid\n        name\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n  __typename\n}",
}

export const PacksByPermalink = {
    operationName: "PackByPermalink",
    variables: { permalink: "oliver-vol-3" },
    query: "query PackByPermalink($permalink: String!) {\n  pack: packAsset(permalink: $permalink) {\n    uuid\n    name\n    main_genre\n    description\n    permalink_slug\n    permalink_base_url\n    provider {\n      uuid\n      name\n      permalink_slug\n      __typename\n    }\n    files {\n      uuid\n      asset_file_type_slug\n      url\n      path\n      __typename\n    }\n    child_asset_counts {\n      type\n      count\n      __typename\n    }\n    companion_packs {\n      uuid\n      description\n      permalink_slug\n      files {\n        uuid\n        asset_file_type_slug\n        url\n        path\n        __typename\n      }\n      main_genre\n      provider {\n        uuid\n        name\n        permalink_slug\n        __typename\n      }\n      main_genre\n      name\n      __typename\n    }\n    story {\n      uuid\n      background_url\n      description\n      title\n      videos {\n        background_url\n        url\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}",
}

export const SoundsSearchAutocomplete = {
    operationName: "SoundsSearchAutocomplete",
    variables: { term: "" },
    query: 'query SoundsSearchAutocomplete($term: String!) {\n  soundsSearchSuggestions(searchTerm: $term, limit: 7, context: "marketplace") {\n    autocompleteUuid\n    results {\n      autocompleteTerm\n      termType\n      length\n      offset\n      __typename\n    }\n    __typename\n  }\n}',
}

// The following templates were found by probing the API (introspection is disabled).
// similarSounds, recommendedPacks and tags(query) exist too, but need a logged in account.

// Tags of the samples matching a term, the tags(query) search is not public
export const TagSuggestions = {
    operationName: "TagSuggestions",
    variables: { query: "" },
    query: "query TagSuggestions($query: String) {\n  assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: sample, query: $query}\n    pagination: {page: 1, limit: 1}\n  ) {\n    tag_summary {\n      count\n      tag {\n        uuid\n        label\n        taxonomy {\n          uuid\n          name\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}",
}

export const PacksBrowse = {
    operationName: "PacksBrowse",
    variables: { sort: "popularity", order: "DESC", page: 1, limit: 30 },
    query: "query PacksBrowse($sort: AssetSortType = popularity, $order: SortOrder = DESC, $page: Int = 1, $limit: Int = 30) {\n  assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: pack}\n    pagination: {page: $page, limit: $limit}\n    sort: {sort: $sort, order: $order}\n  ) {\n    items {\n      ... on PackAsset {\n        uuid\n        name\n        permalink_slug\n        permalink_base_url\n        provider {\n          uuid\n          name\n          permalink_slug\n          __typename\n        }\n        files {\n          uuid\n          path\n          asset_file_type_slug\n          url\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}",
}

// The packs of one label (provider), the same provider filter the sample search uses
export const LabelPacks = {
    operationName: "LabelPacks",
    variables: {
        provider: null,
        sort: "popularity",
        order: "DESC",
        page: 1,
        limit: 50,
    },
    query: "query LabelPacks($provider: GUID, $sort: AssetSortType = popularity, $order: SortOrder = DESC, $page: Int = 1, $limit: Int = 50) {\n  assetsSearch(\n    filter: {legacy: true, published: true, asset_type_slug: pack, provider: $provider}\n    pagination: {page: $page, limit: $limit}\n    sort: {sort: $sort, order: $order}\n  ) {\n    items {\n      ... on PackAsset {\n        uuid\n        name\n        permalink_slug\n        permalink_base_url\n        provider {\n          uuid\n          name\n          permalink_slug\n          __typename\n        }\n        files {\n          uuid\n          path\n          asset_file_type_slug\n          url\n          __typename\n        }\n        __typename\n      }\n      __typename\n    }\n    pagination_metadata {\n      currentPage\n      totalPages\n      __typename\n    }\n    response_metadata {\n      records\n      __typename\n    }\n    __typename\n  }\n}",
}

// ---------------------------------------------------------------

import { invoke } from "@tauri-apps/api/core"

// Identical queries within a few minutes are answered from memory: going back to a
// search, removing a filter, reopening a pack or retyping a term is instant.
// Random sorts carry their seed in the variables, so a new shuffle is a new key.
const CACHE_TTL = 10 * 60 * 1000
const MAX_CACHED_QUERIES = 150
const queryCache = new Map<string, { time: number; json: any }>()
const inflightQueries = new Map<string, Promise<any>>()
export let lastQueryError: string | null = null

export async function querySplice(
    template: QueryTemplate,
    variables: typeof template.variables = {}
) {
    // Copy the variables too, assigning into template.variables would leak them into later queries
    const body = {
        ...template,
        variables: { ...template.variables, ...variables },
    }
    const bodyText = JSON.stringify(body)

    const cached = queryCache.get(bodyText)
    if (cached && Date.now() - cached.time < CACHE_TTL) {
        // Most recently used goes to the end, so the oldest are evicted first
        queryCache.delete(bodyText)
        queryCache.set(bodyText, cached)
        // Callers keep / mutate what they get, hand out a copy
        return structuredClone(cached.json)
    }

    let promise = inflightQueries.get(bodyText)
    if (!promise) {
        promise = sendWithRetry(body, bodyText).finally(() =>
            inflightQueries.delete(bodyText)
        )
        inflightQueries.set(bodyText, promise)
    }
    const json = await promise
    return json == null ? null : structuredClone(json)
}

// Answers normally take well under a second, but the bridge now and then loses a request
// and it would sit until its timeout. After a few seconds without an answer a second copy
// goes out, and whichever answers first wins. Errors get two more tries.
const HEDGE_AFTER_MS = 8000

function sendHedged(body: QueryTemplate, bodyText: string): Promise<any> {
    return new Promise((resolve) => {
        let settled = false
        let pending = 0
        let lastResult: any = null
        const attempt = () => {
            pending++
            sendQuery(body, bodyText).then((json) => {
                pending--
                if (settled) return
                if (json?.data && !json.errors?.length) {
                    settled = true
                    clearTimeout(hedge)
                    resolve(json)
                } else {
                    lastResult = json
                    if (!pending) {
                        settled = true
                        clearTimeout(hedge)
                        resolve(lastResult)
                    }
                }
            })
        }
        const hedge = setTimeout(() => !settled && attempt(), HEDGE_AFTER_MS)
        attempt()
    })
}

async function sendWithRetry(body: QueryTemplate, bodyText: string) {
    for (let attempt = 0; ; attempt++) {
        const json = await sendHedged(body, bodyText)
        if ((json?.data && !json.errors?.length) || attempt >= 2) return json
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
    }
}

async function sendQuery(body: QueryTemplate, bodyText: string) {
    const startTime = Date.now()
    console.log("💌 Requesting", body)
    try {
        // Routed through the `splice_graphql` Rust command, which relays the
        // request through a hidden webview parked on the Splice origin. Splice's
        // Cloudflare now serves a managed challenge to every native HTTP client
        // (reqwest/curl/fetch all get a 403), so the request has to originate
        // from a real browser engine. See src-tauri/src/lib.rs.
        const text = await invoke<string>("splice_graphql", {
            body: bodyText,
        })
        const json = JSON.parse(text)
        console.log("📬 Received", json, "after", Date.now() - startTime, "ms")
        // Only cache complete answers, never errors
        if (json?.data && !json.errors?.length) {
            lastQueryError = null
            queryCache.set(bodyText, { time: Date.now(), json })
            if (queryCache.size > MAX_CACHED_QUERIES) {
                queryCache.delete(queryCache.keys().next().value!)
            }
        } else if (json?.errors?.length) {
            lastQueryError = json.errors[0]?.message ?? "Unknown GraphQL error"
        }
        return json
    } catch (error) {
        lastQueryError = error instanceof Error ? error.message : String(error)
        console.error("⚠️ Splice query failed", lastQueryError)
        return null
    }
}
