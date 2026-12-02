import {describe, it, expect} from "vitest";
import {KEY_COLUMNS, KEY_COUNT, KEY_SLOTS, getKeyIndex} from "./ManualLayout.ts";
import {MANUAL_ROW_COUNT} from "./RegisterConfiguration.ts";
import {
    DEFAULT_START,
    KEYBOARD_ROWS,
    WINDOW_REACH,
    columnNote,
    columnOctave,
    defaultSetup,
    instrumentMapping,
    parseStoredSetup,
    resolveSlot,
    slotForKey,
} from "./KeyboardMapping.ts";

describe("columnNote / columnOctave", () => {
    it("names the manual columns, which start at F", () => {
        expect(columnNote(0)).toBe(5);
        expect(columnNote(7)).toBe(0);
        expect(columnOctave(6)).toBe(0);
        expect(columnOctave(7)).toBe(1);
        expect(columnNote(DEFAULT_START)).toBe(0);
        expect(columnOctave(DEFAULT_START)).toBe(2);
    });
});

describe("resolveSlot", () => {
    it("finds the key at the slot's column and position, relative to the window start", () => {
        expect(resolveSlot({column: 0, row: 0}, 0)).toBe(getKeyIndex(0, 0));
        expect(resolveSlot({column: 2, row: 3}, 10)).toBe(getKeyIndex(12, 3));
        // Column 0 holds 5 keys, column 1 only 4
        expect(resolveSlot({column: 0, row: 4}, 0)).toBe(getKeyIndex(0, 4));
        expect(resolveSlot({column: 1, row: 4}, 0)).toBeNull();
    });

    it("returns null beyond the end of the manual", () => {
        expect(resolveSlot({column: 1, row: 0}, MANUAL_ROW_COUNT - 1)).toBeNull();
    });
});

describe("slotForKey", () => {
    it("round trips through resolveSlot for every key in reach", () => {
        for (let key = 0; key < KEY_COUNT; key++) {
            const slot = slotForKey(key, 5);
            if (KEY_COLUMNS[key] < 5 || KEY_COLUMNS[key] >= 5 + WINDOW_REACH) {
                expect(slot).toBeNull();
            } else {
                expect(slot).toEqual({column: KEY_COLUMNS[key] - 5, row: KEY_SLOTS[key]});
                expect(resolveSlot(slot!, 5)).toBe(key);
            }
        }
    });
});

describe("instrumentMapping", () => {
    it("puts the keyboard rows on the keys of a column and the keyboard columns on adjacent columns", () => {
        const mapping = instrumentMapping();
        expect(mapping.Digit1).toEqual({column: 0, row: 0});
        expect(mapping.KeyQ).toEqual({column: 0, row: 1});
        expect(mapping.KeyA).toEqual({column: 0, row: 2});
        expect(mapping.KeyZ).toEqual({column: 0, row: 3});
        expect(mapping.KeyS).toEqual({column: 1, row: 2});
        expect(mapping.Equal).toEqual({column: 11, row: 0});
        expect(mapping.Enter).toEqual({column: 12, row: 2});
    });

    it("plays every key of an octave once, except the lowest key of the 5-key columns", () => {
        const start = DEFAULT_START;
        const keys = Object.values(instrumentMapping()).map(slot => resolveSlot(slot, start));
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys).not.toContain(null);
        expect(keys.length).toBe(KEYBOARD_ROWS.flat().length);
    });
});

describe("parseStoredSetup", () => {
    it("accepts the default setup", () => {
        expect(parseStoredSetup(JSON.parse(JSON.stringify(defaultSetup())))).toEqual(defaultSetup());
    });

    it("converts the earlier colour-based format, keeping its octave", () => {
        const legacy = {octave: 2, mapping: {KeyZ: {colour: "yellow", semitone: 0}}};
        expect(parseStoredSetup(legacy)).toEqual({start: DEFAULT_START, mapping: instrumentMapping()});
        expect(parseStoredSetup({octave: 0, mapping: {}})?.start).toBe(0);
    });

    it("rejects invalid data", () => {
        const valid = defaultSetup();
        expect(parseStoredSetup(null)).toBeNull();
        expect(parseStoredSetup({...valid, start: MANUAL_ROW_COUNT})).toBeNull();
        expect(parseStoredSetup({...valid, start: 1.5})).toBeNull();
        expect(parseStoredSetup({...valid, mapping: []})).toBeNull();
        expect(parseStoredSetup({...valid, mapping: {KeyA: {column: WINDOW_REACH, row: 0}}})).toBeNull();
        expect(parseStoredSetup({...valid, mapping: {KeyA: {column: 0, row: 5}}})).toBeNull();
        expect(parseStoredSetup({...valid, mapping: {KeyA: {colour: "red", semitone: 0}}})).toBeNull();
    });
});
