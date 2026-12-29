import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { ChordType, Key } from "./splice/types"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export const formatKey = (key: Key | string, chord_type: ChordType | null = null) => {
    return key.toUpperCase() + (chord_type ? ` ${chord_type.substring(0, 3)}` : "")
}

export const formatDuration = (millis: number | null | undefined): string => {
    if (millis == null || !Number.isFinite(millis) || millis <= 0) return "--"
    if (millis < 995) return `${(millis / 1000).toFixed(2)} s`
    if (millis < 59_950) return `${(millis / 1000).toFixed(1)} s`
    const totalSeconds = Math.round(millis / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`
}

export const formatSeconds = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
    const totalSeconds = Math.floor(seconds)
    const minutes = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${minutes}:${secs < 10 ? "0" : ""}${secs}`
}

const SEMITONES: Record<string, number> = {
    C: 0,
    "C#": 1,
    DB: 1,
    D: 2,
    "D#": 3,
    EB: 3,
    E: 4,
    F: 5,
    "F#": 6,
    GB: 6,
    G: 7,
    "G#": 8,
    AB: 8,
    A: 9,
    "A#": 10,
    BB: 10,
    B: 11,
}

export const normalizeKey = (key: string | null | undefined): string | null => {
    if (!key) return null
    return key.toUpperCase().replace("♯", "#").replace("♭", "B").trim()
}

export type KeyMatch = "exact" | "relative" | null

/**
 * Checks whether a sample's key matches the selected target key exactly
 * or is its relative major/minor (same key signature).
 */
export function getKeyMatch(
    sampleKey: string | null | undefined,
    sampleChord: ChordType | null | undefined,
    targetKey: string | null | undefined,
    targetChord: ChordType | null | undefined
): KeyMatch {
    const sk = normalizeKey(sampleKey)
    const tk = normalizeKey(targetKey)
    if (!sk || !tk) return null
    const si = SEMITONES[sk]
    const ti = SEMITONES[tk]
    if (si === undefined || ti === undefined) return null

    if (si === ti) {
        if (!targetChord || !sampleChord || sampleChord === targetChord) {
            return "exact"
        }
        return null
    }

    // Relative minor is 3 semitones below major; relative major is 3 above minor
    if (targetChord === "major" && sampleChord === "minor" && (si + 3) % 12 === ti) {
        return "relative"
    }
    if (targetChord === "minor" && sampleChord === "major" && (ti + 3) % 12 === si) {
        return "relative"
    }
    return null
}
