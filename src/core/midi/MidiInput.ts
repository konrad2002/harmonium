import type {HarmoniumTone} from "../model/HarmoniumTone.ts";
import {getColumnSize, getKeyIndex} from "../data/ManualLayout.ts";
import {MANUAL_ROW_COUNT} from "../data/RegisterConfiguration.ts";
import {findNearestKey, noteToCents} from "./ReinharmidiumMidi.ts";

/**
 * Playing the manual from a MIDI device (live, via Web MIDI). Two ways of reading what a note
 * means:
 *
 * - "pitch": any MIDI keyboard or sequencer. Note and pitch bend give a real pitch (like a MIDI
 *   file exported by the app); the key with the closest tone plays.
 * - "reinharmidium": the ReinharMIDIum controller (docs/reinharmidium_midi_data_format_
 *   specification.md). It sends the column of the pressed key as a note (C = 60) and the comma
 *   level as a bend of whole syntonic commas on top of 12-TET. That is not the pitch of the tone
 *   (the yellow keys are Pythagorean, up to ~25 cents away from 12-TET), so the pitch would pick
 *   wrong keys (an E flat at comma level 0 is closest to the red dis-1, not the yellow es°).
 *   Instead the note selects the manual column and the bend the comma level, and the key in that
 *   column with that comma level plays, at its true tuning.
 */
export type MidiInputMode = "off" | "pitch" | "reinharmidium";
export const MIDI_INPUT_MODES: MidiInputMode[] = ["off", "pitch", "reinharmidium"];

// Syntonic comma in cents as used by the ReinharMIDIum specification
export const SPEC_COMMA_CENTS = 21.51;
// The ReinharMIDIum's C (60) plays the C column of c°'' (the octave the computer keyboard starts in)
const REINHARMIDIUM_C_NOTE = 60;
const REINHARMIDIUM_C_COLUMN = 19;

/** Comma level of a tone from its name: c° = 0, es+1 = +1, d-2 = -2; null if it has none. */
export function commaLevel(toneName: string): number | null {
    const match = /(°|[+-]\d+)'*$/.exec(toneName);
    if (!match) return null;
    return match[1] === "°" ? 0 : Number(match[1]);
}

/** Manual column a ReinharMIDIum note stands for, or null beyond the manual. */
export function reinharmidiumColumn(note: number): number | null {
    const column = note - REINHARMIDIUM_C_NOTE + REINHARMIDIUM_C_COLUMN;
    return column >= 0 && column < MANUAL_ROW_COUNT ? column : null;
}

/**
 * The key a ReinharMIDIum note plays: in the note's column, the key whose tone has the comma
 * level of the bend. Where two keys have that level (enharmonic pairs such as gis° and as°), the
 * one closer to the pitch the message describes wins. Null when no active register has a tone
 * of that comma level in the column (the key would be silent on the instrument as well).
 */
export function reinharmidiumKey(note: number, bendCents: number, keyTones: (HarmoniumTone | null)[]): number | null {
    const column = reinharmidiumColumn(note);
    if (column === null) return null;

    const level = Math.round(bendCents / SPEC_COMMA_CENTS);
    // Pitch the message describes, in cents above c° (column 7 is the C at 1200 cents)
    const described = (column + 5) * 100 + bendCents;

    let best: number | null = null;
    let bestDistance = Infinity;
    for (let slot = 0; slot < getColumnSize(column); slot++) {
        const key = getKeyIndex(column, slot);
        const tone = keyTones[key];
        if (!tone || commaLevel(tone.name) !== level) continue;

        const distance = Math.abs(tone.cent - described);
        if (distance < bestDistance) {
            best = key;
            bestDistance = distance;
        }
    }
    return best;
}

/** The key a MIDI note (with the bend of its channel) plays in the given mode. */
export function midiNoteKey(mode: MidiInputMode, note: number, bendCents: number, keyTones: (HarmoniumTone | null)[]): number | null {
    if (mode === "reinharmidium") return reinharmidiumKey(note, bendCents, keyTones);
    if (mode === "pitch") return findNearestKey(noteToCents(note, bendCents), keyTones.map(tone => tone?.cent ?? null));
    return null;
}

export type MidiInputMessage =
    | {kind: "noteOn" | "noteOff"; channel: number; note: number}
    | {kind: "pitchBend"; channel: number; value: number};

/** Reads the messages the manual cares about from raw MIDI bytes; null for anything else. */
export function parseMidiInputMessage(data: ArrayLike<number>): MidiInputMessage | null {
    if (data.length < 3) return null;
    const type = data[0] & 0xf0;
    const channel = data[0] & 0x0f;

    if (type === 0x90 && data[2] > 0) return {kind: "noteOn", channel, note: data[1]};
    // A note on with velocity 0 is a note off as well
    if (type === 0x80 || type === 0x90) return {kind: "noteOff", channel, note: data[1]};
    if (type === 0xe0) return {kind: "pitchBend", channel, value: data[1] | (data[2] << 7)};
    return null;
}
