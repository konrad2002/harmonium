import {describe, it, expect} from "vitest";
import tonesCsv from "../../../public/tones.csv?raw";
import registersJson from "../../../public/registers.json?raw";
import {parseCSV} from "../helper/CsvHelper.ts";
import {baseToneName, buildToneIndex, resolveRegisterTone, type Register} from "../data/RegisterConfiguration.ts";
import {KEY_COLOURS, KEY_COLOUR_POSITIONS, KEY_COLUMNS} from "../data/ManualLayout.ts";
import {BASE_FREQUENCY} from "../data/Tuning.ts";
import {centsToNote, pitchBendCents} from "./ReinharmidiumMidi.ts";
import {
    SPEC_COMMA_CENTS,
    commaLevel,
    midiNoteKey,
    parseMidiInputMessage,
    reinharmidiumColumn,
    reinharmidiumKey,
} from "./MidiInput.ts";

// The real tuning with the registers that are active by default
const toneIndex = buildToneIndex(parseCSV(tonesCsv, BASE_FREQUENCY));
const registers = JSON.parse(registersJson) as Register[];
const keyTones = KEY_COLOURS.map((colour, key) =>
    resolveRegisterTone(registers.find(r => r.colour === colour && r.active), KEY_COLOUR_POSITIONS[key], toneIndex));
const name = (key: number | null) => key === null ? null : keyTones[key]!.name;

/** What the ReinharMIDIum sends for a key: its column as note, its comma level as bend. */
function reinharmidiumMessage(key: number) {
    return {note: KEY_COLUMNS[key] - 19 + 60, bendCents: commaLevel(keyTones[key]!.name)! * SPEC_COMMA_CENTS};
}

describe("commaLevel", () => {
    it("reads the comma level from the tone name, ignoring octave marks", () => {
        expect(commaLevel("c°''")).toBe(0);
        expect(commaLevel("es+1'")).toBe(1);
        expect(commaLevel("cisis-4")).toBe(-4);
        expect(commaLevel("c")).toBeNull();
    });
});

describe("reinharmidiumKey", () => {
    it("maps the ReinharMIDIum's C (60) to the C column of c°''", () => {
        expect(reinharmidiumColumn(60)).toBe(19);
        expect(name(reinharmidiumKey(60, 0, keyTones))).toBe("c°''");
        expect(reinharmidiumColumn(40)).toBeNull();
        expect(reinharmidiumColumn(97)).toBeNull();
    });

    it("plays the tone of the comma level, not the closest pitch", () => {
        // E flat at comma level 0 (300 cents above C) is closer to dis-1 (296.4) than to es° (294)
        expect(name(reinharmidiumKey(63, 0, keyTones))).toBe("es°''");
        expect(name(reinharmidiumKey(63, SPEC_COMMA_CENTS, keyTones))).toBe("es+1''");
        expect(name(reinharmidiumKey(64, -SPEC_COMMA_CENTS, keyTones))).toBe("e-1''");
        expect(name(reinharmidiumKey(62, -2 * SPEC_COMMA_CENTS, keyTones))).toBe("d-2''");
    });

    it("tolerates bends that are not exactly whole commas", () => {
        expect(name(reinharmidiumKey(64, -19, keyTones))).toBe("e-1''");
        // The spec's example bytes 1F 39 / 61 46 stand for -21.1 / +21.1 cents, still one comma
        expect(name(reinharmidiumKey(64, pitchBendCents(0x1f | (0x39 << 7)), keyTones))).toBe("e-1''");
        expect(name(reinharmidiumKey(63, pitchBendCents(0x61 | (0x46 << 7)), keyTones))).toBe("es+1''");
    });

    it("is silent for a comma level no active register plays", () => {
        expect(reinharmidiumKey(60, -4 * SPEC_COMMA_CENTS, keyTones)).toBeNull();
    });

    it("reaches every key except the second of two equal-level keys in a column", () => {
        const unreachable: string[] = [];
        keyTones.forEach((tone, key) => {
            if (!tone) return;
            const {note, bendCents} = reinharmidiumMessage(key);
            const played = reinharmidiumKey(note, bendCents, keyTones);
            if (played !== key) {
                // Only an enharmonic partner of the same colour and comma level may stand in
                expect(KEY_COLUMNS[played!]).toBe(KEY_COLUMNS[key]);
                expect(commaLevel(keyTones[played!]!.name)).toBe(commaLevel(tone.name));
                unreachable.push(baseToneName(tone.name));
            }
        });
        // The ReinharMIDIum sends the same message for gis°/as° (and eis-1/f-1, ces+1/h+1,
        // cisis-2/d-2): the spec cannot tell them apart
        expect(new Set(unreachable)).toEqual(new Set(["gis°", "eis-1", "ces+1", "cisis-2"]));
    });
});

describe("midiNoteKey", () => {
    it("plays the closest tone in pitch mode, as written by the MIDI export", () => {
        keyTones.forEach(tone => {
            if (!tone) return;
            const {note, bendCents} = centsToNote(tone.cent);
            expect(keyTones[midiNoteKey("pitch", note, bendCents, keyTones)!]!.cent).toBeCloseTo(tone.cent, 6);
        });
    });

    it("plays nothing when MIDI input is off", () => {
        expect(midiNoteKey("off", 60, 0, keyTones)).toBeNull();
    });
});

describe("parseMidiInputMessage", () => {
    it("reads notes on any channel, a note on with velocity 0 as note off, and pitch bends", () => {
        expect(parseMidiInputMessage([0x93, 60, 100])).toEqual({kind: "noteOn", channel: 3, note: 60});
        expect(parseMidiInputMessage([0x93, 60, 0])).toEqual({kind: "noteOff", channel: 3, note: 60});
        expect(parseMidiInputMessage([0x8f, 61, 40])).toEqual({kind: "noteOff", channel: 15, note: 61});
        expect(parseMidiInputMessage([0xe2, 0x0f, 0x39])).toEqual({kind: "pitchBend", channel: 2, value: 7311});
    });

    it("ignores other messages", () => {
        expect(parseMidiInputMessage([0xb0, 101, 0])).toBeNull();
        expect(parseMidiInputMessage([0xf8])).toBeNull();
    });
});
