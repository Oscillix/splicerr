import Settings2 from "@lucide/svelte/icons/settings-2"
import DiscAlbum from "@lucide/svelte/icons/disc-album"
import AudioLines from "@lucide/svelte/icons/audio-lines"
import Repeat from "@lucide/svelte/icons/repeat"
import Piano from "@lucide/svelte/icons/piano"

import type { SampleAsset } from "$lib/splice/types"

// MIDI and presets get their own icon, samples show loop / one-shot
export const assetIconKey = (asset: SampleAsset) =>
    asset.asset_type_slug == "preset" || asset.asset_type_slug == "midi"
        ? asset.asset_type_slug
        : (asset.asset_category_slug ?? "")

export const assetIcons: { [index: string]: any } = {
    oneshot: AudioLines,
    loop: Repeat,
    preset: Settings2,
    midi: Piano,
    pack: DiscAlbum,
}