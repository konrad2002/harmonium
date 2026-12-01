import {describe, it, expect} from "vitest";
import {
    DEFAULT_CROSSFADE,
    findSeamlessLoopEnd,
    nearestRecording,
    parseRecordingConfig,
    validateRecordingDuration,
} from "./RecordingConfig.ts";

const CONFIG_URL = "/samples/recordings.json";
const recording = {file: "a.wav", frequency: 213.43, loop: {start: 0.3, end: 1.8}, release: 1.95};

describe("parseRecordingConfig", () => {
    it("reads the recordings, with defaults for the optional settings", () => {
        expect(parseRecordingConfig({recordings: [recording]}, CONFIG_URL)).toEqual({
            crossfade: DEFAULT_CROSSFADE,
            recordings: [{url: "/samples/a.wav", frequency: 213.43, loopStart: 0.3, loopEnd: 1.8, release: 1.95, snapLoop: true}],
        });
        const config = parseRecordingConfig({crossfade: 0.1, recordings: [{...recording, snapLoop: false}]}, CONFIG_URL);
        expect(config.crossfade).toBe(0.1);
        expect(config.recordings[0].snapLoop).toBe(false);
    });

    it("rejects invalid descriptions with a readable message", () => {
        const bad = (value: unknown) => () => parseRecordingConfig(value, CONFIG_URL);
        expect(bad(null)).toThrow("JSON object");
        expect(bad({recordings: []})).toThrow('"recordings"');
        expect(bad({recordings: [{...recording, file: ""}]})).toThrow('"recordings[0].file"');
        expect(bad({recordings: [{...recording, frequency: 0}]})).toThrow('"recordings[0].frequency"');
        expect(bad({recordings: [{...recording, loop: {start: 1, end: 0.5}}]})).toThrow('"recordings[0].loop.end"');
        expect(bad({recordings: [{...recording, release: -1}]})).toThrow('"recordings[0].release"');
        expect(bad({recordings: [{...recording, snapLoop: "yes"}]})).toThrow('"recordings[0].snapLoop"');
        expect(bad({recordings: [recording], crossfade: -0.1})).toThrow('"crossfade"');
    });
});

describe("validateRecordingDuration", () => {
    const parsed = parseRecordingConfig({recordings: [recording]}, CONFIG_URL).recordings[0];

    it("needs the loop and the release point inside the audio", () => {
        expect(() => validateRecordingDuration(parsed, 2.6)).not.toThrow();
        expect(() => validateRecordingDuration(parsed, 1.7)).toThrow('"loop.end"');
        expect(() => validateRecordingDuration(parsed, 1.9)).toThrow('"release"');
    });
});

describe("nearestRecording", () => {
    it("picks the recording closest in pitch (by ratio, not by Hz)", () => {
        const recordings = [{frequency: 100}, {frequency: 200}, {frequency: 400}];
        expect(nearestRecording(recordings, 90)).toBe(0);
        expect(nearestRecording(recordings, 145)).toBe(1);
        expect(nearestRecording(recordings, 280)).toBe(1);
        expect(nearestRecording(recordings, 290)).toBe(2);
    });
});

describe("findSeamlessLoopEnd", () => {
    const sampleRate = 48000;
    // The recorded pitch differs a little from the nominal one, as in a real recording
    const nominal = 213.43;
    const actual = 213.386;
    const samples = Float32Array.from({length: sampleRate * 2}, (_, i) => {
        const t = i / sampleRate;
        return Math.sin(2 * Math.PI * actual * t) + 0.5 * Math.sin(2 * Math.PI * 5 * actual * t + 1);
    });

    it("ends the loop after a whole number of the recorded periods, to a fraction of a sample", () => {
        const loopStart = 0.3;
        const loopEnd = findSeamlessLoopEnd(samples, sampleRate, nominal, loopStart, 1.6037);
        const periods = (loopEnd - loopStart) * actual;

        expect(Math.round(periods)).toBe(278);
        // Within a tenth of a sample
        expect(Math.abs(periods - 278) / actual * sampleRate).toBeLessThan(0.1);
    });

    it("leaves the end alone when there is not enough audio around it to compare", () => {
        expect(findSeamlessLoopEnd(samples, sampleRate, nominal, 0, 1)).toBe(1);
        expect(findSeamlessLoopEnd(samples, sampleRate, nominal, 0.3, 1.999)).toBe(1.999);
    });
});
