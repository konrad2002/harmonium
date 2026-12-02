import {KEY_COLUMNS, KEY_SLOTS, getColumnSize, getKeyIndex} from "./ManualLayout.ts";
import {MANUAL_ROW_COUNT} from "./RegisterConfiguration.ts";

/**
 * Playing the manual with the computer keyboard, laid out like the instrument: the manual is a
 * grid of columns (one per semitone) with 4 or 5 keys stacked in each (the microtonal variants),
 * and the computer keyboard is a grid too. Each computer key (by `KeyboardEvent.code`) is assigned
 * a slot: a column relative to the start of the playing window, and a key position in that column.
 * Moving the window shifts everything at once.
 */
export interface KeySlot {
    // Columns to the right of the window start (0 to WINDOW_REACH - 1)
    column: number;
    // Position of the key within its column, 0 = top (0 to 4)
    row: number;
}

export type KeyboardMapping = Record<string, KeySlot>;

export interface KeyboardSetup {
    // Manual column played by the leftmost computer key column
    start: number;
    mapping: KeyboardMapping;
}

export const MIN_START = 0;
export const MAX_START = MANUAL_ROW_COUNT - 1;
// Slots can reach this many columns to the right of the window start
export const WINDOW_REACH = 36;
// Most keys a manual column holds
const MAX_COLUMN_SIZE = 5;

/** Semitone of a manual column within its octave (0 = C); the manual starts at F. */
export function columnNote(column: number): number {
    return (column + 5) % 12;
}

/** Octave a manual column belongs to; octave 2 starts at middle C (c°''). */
export function columnOctave(column: number): number {
    return Math.floor((column + 5) / 12);
}

// The C of octave 2
export const DEFAULT_START = 19;

/** The manual key a slot plays with the window at `start`, or null if there is no such key. */
export function resolveSlot(slot: KeySlot, start: number): number | null {
    const column = start + slot.column;
    if (column < 0 || column >= MANUAL_ROW_COUNT || slot.row >= getColumnSize(column)) return null;
    return getKeyIndex(column, slot.row);
}

/** The slot that plays a manual key with the window at `start`, or null if it is out of reach. */
export function slotForKey(key: number, start: number): KeySlot | null {
    const column = KEY_COLUMNS[key] - start;
    if (column < 0 || column >= WINDOW_REACH) return null;
    return {column, row: KEY_SLOTS[key]};
}

/**
 * The computer keyboard as a grid: every row lists the codes of one key row from left to right,
 * so that the keys below each other (1, Q, A, Z) form a column. The rows play the keys of a manual
 * column from top to bottom; 5-key columns keep their lowest key unassigned.
 */
export const KEYBOARD_ROWS: string[][] = [
    ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal"],
    ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight"],
    ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote", "Backslash", "Enter"],
    ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"],
];

/** The layout of the instrument: one octave of manual columns across the computer keyboard. */
export function instrumentMapping(): KeyboardMapping {
    return Object.fromEntries(KEYBOARD_ROWS.flatMap((codes, row) =>
        codes.map((code, column) => [code, {column, row}])
    ));
}

export function defaultSetup(): KeyboardSetup {
    return {start: DEFAULT_START, mapping: instrumentMapping()};
}

export function clampStart(start: number): number {
    return Math.min(Math.max(start, MIN_START), MAX_START);
}

const isIntegerIn = (value: unknown, min: number, max: number): value is number =>
    typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/**
 * Validates stored JSON; returns null unless it is a complete, valid setup. A setup of the earlier
 * colour-based format keeps its octave and gets the instrument layout.
 */
export function parseStoredSetup(raw: unknown): KeyboardSetup | null {
    if (typeof raw !== "object" || raw === null) return null;
    const {start, octave, mapping} = raw as Record<string, unknown>;

    if (start === undefined && isIntegerIn(octave, 0, 4)) {
        return {start: clampStart(octave * 12 - 5), mapping: instrumentMapping()};
    }

    if (!isIntegerIn(start, MIN_START, MAX_START)) return null;
    if (typeof mapping !== "object" || mapping === null || Array.isArray(mapping)) return null;

    const result: KeyboardMapping = {};
    for (const [code, value] of Object.entries(mapping)) {
        if (typeof value !== "object" || value === null) return null;
        const {column, row} = value as Record<string, unknown>;

        if (!isIntegerIn(column, 0, WINDOW_REACH - 1) || !isIntegerIn(row, 0, MAX_COLUMN_SIZE - 1)) return null;
        result[code] = {column, row};
    }

    return {start, mapping: result};
}
