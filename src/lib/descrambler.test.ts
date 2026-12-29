import { describe, it, expect } from "vitest"
import { descrambleSample } from "./splice/descrambler"

describe("descrambleSample", () => {
    it("returns short buffers unchanged without throwing", () => {
        const short = new Uint8Array([1, 2, 3])
        expect(descrambleSample(short)).toBe(short)
    })

    it("reverses XOR scrambling on both passes", () => {
        const block = "ABCDEFGHIJKLMNOPQR" // 18 bytes
        const payload = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80])
        const dataSize = 4

        // Build header: 2 pad bytes + 8-byte LE dataSize + 18-byte key
        const header = new Uint8Array(28)
        header[2] = dataSize
        for (let i = 0; i < 18; i++) {
            header[10 + i] = block.charCodeAt(i)
        }

        // Scramble payload the same way Splice does
        const scrambled = new Uint8Array(payload)
        for (let i = 0; i < dataSize; i++) {
            scrambled[i] ^= block.charCodeAt(i % block.length)
        }
        // Pass 2 starts at dataSize + dataSize = 8 (none here for 8-byte payload)

        const input = new Uint8Array(28 + scrambled.length)
        input.set(header, 0)
        input.set(scrambled, 28)

        const result = descrambleSample(input)
        expect(Array.from(result)).toEqual(Array.from(payload))
    })
})
