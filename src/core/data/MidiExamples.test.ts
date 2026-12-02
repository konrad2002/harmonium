import {describe, it, expect} from "vitest";
import {MIDI_EXAMPLES_URL, parseMidiExamples} from "./MidiExamples.ts";

describe("parseMidiExamples", () => {
    it("reads the titles and resolves the files next to the list", () => {
        expect(parseMidiExamples([{file: "a.mid", title: " Chorale "}, {file: "/other/b.mid", title: "B"}], MIDI_EXAMPLES_URL)).toEqual([
            {title: "Chorale", url: "/midi/a.mid"},
            {title: "B", url: "/other/b.mid"},
        ]);
        expect(parseMidiExamples([], MIDI_EXAMPLES_URL)).toEqual([]);
    });

    it("rejects invalid lists with a readable message", () => {
        expect(() => parseMidiExamples({}, MIDI_EXAMPLES_URL)).toThrow("JSON array");
        expect(() => parseMidiExamples([{title: "A"}], MIDI_EXAMPLES_URL)).toThrow('Example 1: "file"');
        expect(() => parseMidiExamples([{file: "a.mid", title: ""}], MIDI_EXAMPLES_URL)).toThrow('Example 1: "title"');
    });
});
