import {describe, it, expect} from "vitest";
import type {HarmoniumTone} from "../model/HarmoniumTone.ts";
import type {Register} from "./RegisterConfiguration.ts";
import {
    baseToneName,
    getKeyColour,
    getManualKeyColours,
    computeKeyColourPositions,
    buildToneIndex,
    shiftToneByOctaves,
    formatToneNameWithOctave,
    resolveRegisterTone,
    MANUAL_ROW_COUNT,
} from "./RegisterConfiguration.ts";

const BASE_FREQUENCY = 261.63;

function makeTone(name: string, cent: number): HarmoniumTone {
    return {name, cent, millioctave: cent / 1.2, frequency: BASE_FREQUENCY + cent / 5};
}

function makeRegister(overrides: Partial<Register> = {}): Register {
    return {
        id: 1,
        register: "I",
        label: "Test",
        colour: "yellow",
        active: false,
        first_tone: 0,
        tones: [],
        ...overrides,
    };
}

// Total number of individual keys rendered across a given number of rows (4 or 5 keys per row).
function totalKeysForRows(rowCount: number): number {
    let total = 0;
    for (let i = 0; i < rowCount; i++) {
        total += i % 3 === 0 ? 5 : 4;
    }
    return total;
}

describe("getManualKeyColours", () => {
    it("returns one colour per rendered key, not one per row", () => {
        const colours = getManualKeyColours();
        expect(colours).toHaveLength(totalKeysForRows(MANUAL_ROW_COUNT));
        // The manual renders far more individual keys than rows (4-5 keys per row).
        expect(colours.length).toBeGreaterThan(MANUAL_ROW_COUNT);
    });

    it("matches getKeyColour for every row/column", () => {
        const colours = getManualKeyColours();
        let index = 0;
        for (let i = 0; index < colours.length; i++) {
            const rowSize = i % 3 === 0 ? 5 : 4;
            for (let j = 0; j < rowSize && index < colours.length; j++, index++) {
                expect(colours[index]).toBe(getKeyColour(i, j));
            }
        }
    });

    it("respects a custom row count", () => {
        expect(getManualKeyColours(10)).toHaveLength(totalKeysForRows(10));
    });
});

describe("computeKeyColourPositions", () => {
    it("assigns sequential 0-based positions per colour", () => {
        const colours = ["red", "red", "yellow", "red", "yellow"] as const;
        expect(computeKeyColourPositions([...colours])).toEqual([0, 1, 0, 2, 1]);
    });

    it("matches the counts of colours in the real manual layout", () => {
        const colours = getManualKeyColours();
        const positions = computeKeyColourPositions(colours);

        const maxPositionPerColour = new Map<string, number>();
        colours.forEach((colour, i) => {
            const current = maxPositionPerColour.get(colour) ?? -1;
            maxPositionPerColour.set(colour, Math.max(current, positions[i]));
        });

        // Every colour appears many times across all rendered keys, not just a handful.
        for (const maxPosition of maxPositionPerColour.values()) {
            expect(maxPosition).toBeGreaterThan(10);
        }
    });
});

describe("buildToneIndex", () => {
    it("indexes tones by their name", () => {
        const tones = [makeTone("c°", 0), makeTone("d°", 204)];
        const index = buildToneIndex(tones);

        expect(index.get("c°")).toEqual(tones[0]);
        expect(index.get("d°")).toEqual(tones[1]);
        expect(index.get("missing")).toBeUndefined();
    });
});

describe("shiftToneByOctaves", () => {
    it("returns the same tone unchanged for zero octaves", () => {
        const tone = makeTone("c°", 0);
        expect(shiftToneByOctaves(tone, 0)).toBe(tone);
    });

    it("adds 1200 cents / 1000 millioctave and doubles the frequency per octave", () => {
        const tone = makeTone("c°", 0);
        const shifted = shiftToneByOctaves(tone, 1);

        expect(shifted.cent).toBe(1200);
        expect(shifted.millioctave).toBe(1000);
        expect(shifted.frequency).toBeCloseTo(tone.frequency * 2);
    });

    it("supports shifting by multiple octaves, quadrupling the frequency for two octaves", () => {
        const tone = makeTone("d°", 204);
        const shifted = shiftToneByOctaves(tone, 2);

        expect(shifted.cent).toBe(204 + 2400);
        expect(shifted.millioctave).toBeCloseTo(204 / 1.2 + 2000);
        expect(shifted.frequency).toBeCloseTo(tone.frequency * 4);
    });
});

describe("formatToneNameWithOctave", () => {
    it("leaves the name untouched for zero octaves", () => {
        expect(formatToneNameWithOctave("c°", 0)).toBe("c°");
    });

    it("appends one apostrophe per octave shifted up", () => {
        expect(formatToneNameWithOctave("c°", 1)).toBe("c°'");
        expect(formatToneNameWithOctave("c°", 3)).toBe("c°'''");
    });
});

describe("baseToneName", () => {
    it("removes the octave marks only", () => {
        expect(baseToneName("c°''")).toBe("c°");
        expect(baseToneName("es+1")).toBe("es+1");
    });
});

describe("resolveRegisterTone", () => {
    const tones = Array.from({length: 15}, (_, i) => makeTone(`tone-${i}`, i * 80));
    const toneIndex = buildToneIndex(tones);

    it("returns null when there is no active register", () => {
        expect(resolveRegisterTone(undefined, 0, toneIndex)).toBeNull();
    });

    it("returns null when the register has no tones configured", () => {
        const register = makeRegister({tones: []});
        expect(resolveRegisterTone(register, 0, toneIndex)).toBeNull();
    });

    it("returns null when a referenced tone name isn't found", () => {
        const register = makeRegister({tones: ["does-not-exist"]});
        expect(resolveRegisterTone(register, 0, toneIndex)).toBeNull();
    });

    it("picks the tone at position % tones.length with no octave shift within the first cycle", () => {
        const register = makeRegister({tones: tones.map(t => t.name)});
        const resolved = resolveRegisterTone(register, 1, toneIndex);

        expect(resolved?.name).toBe("tone-1");
        expect(resolved?.cent).toBe(tones[1].cent);
        expect(resolved?.frequency).toBeCloseTo(tones[1].frequency);
    });

    it("wraps around and shifts up an octave for the worked example (15 tones, 17th key)", () => {
        // 17th key (1-indexed) -> 0-indexed position 16; 16 % 15 === 1, 1 octave up.
        const register = makeRegister({tones: tones.map(t => t.name)});
        const positionInColour = 16;

        const resolved = resolveRegisterTone(register, positionInColour, toneIndex);

        expect(resolved?.name).toBe("tone-1'");
        expect(resolved?.cent).toBe(tones[1].cent + 1200);
        expect(resolved?.frequency).toBeCloseTo(tones[1].frequency * 2);
    });

    it("shifts up multiple octaves after multiple wraps, doubling frequency per octave", () => {
        const register = makeRegister({tones: tones.map(t => t.name)});
        // position 31 -> 31 % 15 = 1, floor(31/15) = 2 octaves up.
        const resolved = resolveRegisterTone(register, 31, toneIndex);

        expect(resolved?.name).toBe("tone-1''");
        expect(resolved?.cent).toBe(tones[1].cent + 2400);
        expect(resolved?.frequency).toBeCloseTo(tones[1].frequency * 4);
    });

    it("starts at first_tone and moves up an octave where the tone list wraps", () => {
        const register = makeRegister({tones: tones.map(t => t.name), first_tone: 6});

        expect(resolveRegisterTone(register, 0, toneIndex)?.name).toBe("tone-6");
        expect(resolveRegisterTone(register, 8, toneIndex)?.name).toBe("tone-14");
        expect(resolveRegisterTone(register, 9, toneIndex)?.name).toBe("tone-0'");
        expect(resolveRegisterTone(register, 9, toneIndex)?.cent).toBe(1200);
    });

    it("keeps the pitch running on where a tone lies across the octave boundary from its name", () => {
        // As in the tones CSV: c-1 just below the next c, hisis just above it, as just below gis
        const boundaryTones = [makeTone("c-1", 1178.4), makeTone("cis-1", 92.4), makeTone("gis", 816), makeTone("as", 792), makeTone("his", 1137.6), makeTone("hisis", 51.6)];
        const index = buildToneIndex(boundaryTones);
        const register = makeRegister({tones: boundaryTones.map(t => t.name)});
        const expected = [-21.6, 92.4, 816, 792, 1137.6, 1251.6, 1178.4, 1292.4];

        expected.forEach((cent, position) => expect(resolveRegisterTone(register, position, index)?.cent).toBeCloseTo(cent));
        expect(resolveRegisterTone(register, 6, index)?.name).toBe("c-1'");
        expect(resolveRegisterTone(register, 0, index)?.frequency).toBeCloseTo(boundaryTones[0].frequency / 2);
    });

    it("never returns null for any position once a register has tones, across many octaves", () => {
        const register = makeRegister({tones: tones.map(t => t.name)});
        for (let position = 0; position < 243; position++) {
            expect(resolveRegisterTone(register, position, toneIndex)).not.toBeNull();
        }
    });
});

