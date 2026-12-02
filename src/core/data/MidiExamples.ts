import {resolveFileUrl} from "../audio/SampleConfig.ts";

/**
 * Example compositions people can load in the Compose view, listed in public/midi/examples.json:
 *
 *   [
 *     {"file": "chorale.mid", "title": "Chorale in C"},
 *     {"file": "scale.mid", "title": "Just C major scale"}
 *   ]
 *
 * The files are MIDI files as exported by the app (see docs/ai_midi_composition_manual.md), next
 * to the list or given by an absolute path.
 */
export interface MidiExample {
    title: string;
    url: string;
}

export const MIDI_EXAMPLES_URL = "/midi/examples.json";

/** Validates the parsed JSON list; throws a readable error for invalid entries. */
export function parseMidiExamples(raw: unknown, listUrl: string): MidiExample[] {
    if (!Array.isArray(raw)) throw new Error("The example list must be a JSON array");

    return raw.map((entry, index) => {
        const {file, title} = (typeof entry === "object" && entry !== null ? entry : {}) as Record<string, unknown>;
        if (typeof file !== "string" || file.trim() === "") throw new Error(`Example ${index + 1}: "file" must be the name of a MIDI file`);
        if (typeof title !== "string" || title.trim() === "") throw new Error(`Example ${index + 1}: "title" is missing`);
        return {title: title.trim(), url: resolveFileUrl(file, listUrl)};
    });
}
