import { describe, it, expect } from "vitest"
import { formatDuration, formatKey, formatSeconds, getKeyMatch, normalizeKey } from "./utils"

describe("formatKey", () => {
    it("formats root key only", () => {
        expect(formatKey("C")).toBe("C")
        expect(formatKey("f#")).toBe("F#")
    })

    it("formats key with chord type", () => {
        expect(formatKey("A", "minor")).toBe("A min")
        expect(formatKey("C#", "major")).toBe("C# maj")
    })
})

describe("formatDuration", () => {
    it("returns -- for invalid or zero duration", () => {
        expect(formatDuration(0)).toBe("--")
        expect(formatDuration(-500)).toBe("--")
        expect(formatDuration(Number.NaN)).toBe("--")
    })

    it("formats sub-minute durations in seconds and longer as m:ss", () => {
        expect(formatDuration(420)).toBe("0.42 s")
        expect(formatDuration(990)).toBe("0.99 s")
        expect(formatDuration(4000)).toBe("4.0 s")
        expect(formatDuration(12400)).toBe("12.4 s")
        expect(formatDuration(65000)).toBe("1:05")
        expect(formatDuration(120000)).toBe("2:00")
    })
})

describe("formatSeconds", () => {
    it("handles negative and invalid values safely", () => {
        expect(formatSeconds(-1)).toBe("0:00")
        expect(formatSeconds(Number.NaN)).toBe("0:00")
    })

    it("formats seconds cleanly", () => {
        expect(formatSeconds(0)).toBe("0:00")
        expect(formatSeconds(9.8)).toBe("0:09")
        expect(formatSeconds(72.2)).toBe("1:12")
    })
})

describe("normalizeKey & getKeyMatch", () => {
    it("normalizes unicode sharp and flat symbols", () => {
        expect(normalizeKey("f♯")).toBe("F#")
        expect(normalizeKey("e♭")).toBe("EB")
        expect(normalizeKey(null)).toBeNull()
    })

    it("detects exact matches including enharmonics", () => {
        expect(getKeyMatch("C#", "minor", "Db", "minor")).toBe("exact")
        expect(getKeyMatch("A", "minor", "A", null)).toBe("exact")
        expect(getKeyMatch("A", "major", "A", "minor")).toBeNull()
    })

    it("detects relative major/minor pairs", () => {
        expect(getKeyMatch("A", "minor", "C", "major")).toBe("relative")
        expect(getKeyMatch("C", "major", "A", "minor")).toBe("relative")
        expect(getKeyMatch("F#", "minor", "A", "major")).toBe("relative")
        expect(getKeyMatch("G", "major", "C", "major")).toBeNull()
    })
})
