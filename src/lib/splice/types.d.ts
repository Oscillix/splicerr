export type SamplesSearchResponse = {
    data: {
        assetsSearch: {
            items: Array<SampleAsset>
            __typename: string
            tag_summary: Array<TagSummaryEntry>
            pagination_metadata: {
                currentPage: number
                totalPages: number
                __typename: string
            }
            response_metadata: {
                records: number
                __typename: string
            }
        }
    }
}

export type AssetPrice = {
    amount: number
    currency: string
    __typename: string
}

export type AssetTag = {
    uuid: string
    label: string
    __typename: string
}

export type TagSummaryEntry = {
    count: number
    tag: {
        uuid: string
        label: string
        taxonomy: {
            uuid: string
            name: string
            __typename: string
        }
        __typename: string
    }
    __typename: string
}

export type AssetFile = {
    uuid: string
    name?: string
    hash?: string
    path: string
    asset_file_type_slug: string
    url: string
    __typename: string
}

export type SampleAsset = {
    asset_type_slug: AssetTypeSlug
    asset_prices: Array<AssetPrice>
    uuid: string
    name: string
    tags: Array<AssetTag>
    files: Array<AssetFile>
    __typename: string
    parents: {
        items: Array<PackAsset>
        __typename: string
    }
    bpm?: number
    chord_type?: string
    key?: string
    // MIDI and presets have no duration, category or waveform
    duration?: number
    asset_category_slug?: AssetCategorySlug
    // Presets only: the synth they are made for
    asset_devices?: Array<{ device: { name: string } }>
}

export type PackAsset = {
    permalink_slug: string
    permalink_base_url: string
    uuid: string
    name: string
    files: Array<AssetFile>
    provider?: Provider
    __typename: string
}

export type Provider = {
    uuid: string
    name: string
    permalink_slug: string
    __typename: string
}

export type PackDetails = PackAsset & {
    description?: string
    main_genre?: string
    child_asset_counts?: Array<{ type: string; count: number }>
}

export type PackByPermalinkResponse = {
    data: {
        pack: PackDetails | null
    }
}

export type TagSuggestionsResponse = {
    data: {
        assetsSearch: {
            tag_summary: Array<TagSummaryEntry>
        }
    }
}

export type PacksBrowseResponse = {
    data: {
        assetsSearch: {
            items: Array<PackAsset>
        }
    }
}

export type LabelPacksResponse = {
    data: {
        assetsSearch: {
            items: Array<PackAsset>
            pagination_metadata: { currentPage: number; totalPages: number }
            response_metadata: { records: number }
        }
    }
}

export type SoundsSearchAutocompleteResponse = {
    data: {
        soundsSearchSuggestions: {
            autocompleteUuid: string
            results: Array<AutocompleteSuggestion>
            __typename: string
        }
    }
}

export type AutocompleteSuggestion = {
    autocompleteTerm: string
    termType: string
    length: number
    offset: number
    __typename: string
}

export type SortOrder = "ASC" | "DESC"

export type AssetSortType =
    | "popularity"
    | "random"
    | "relevance"
    | "recency"
    | "bpm"
    | "duration"
    | "key"
    | "name"

export type AssetTypeSlug = "sample" | "midi" | "preset" | "pack"

// What the main search lists
export type ContentType = "sample" | "midi" | "preset"

export type AssetCategorySlug = "loop" | "oneshot"

export type Key = (typeof keys)[number]

export type ChordType = (typeof chordTypes)[number]