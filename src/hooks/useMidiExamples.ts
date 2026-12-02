import {useEffect, useState} from "react";
import {MIDI_EXAMPLES_URL, parseMidiExamples, type MidiExample} from "../core/data/MidiExamples.ts";

// Loaded once and shared; a missing or broken list just means there are no examples
let examples: Promise<MidiExample[]> | null = null;

function loadExamples(): Promise<MidiExample[]> {
    examples ??= fetch(MIDI_EXAMPLES_URL)
        .then(response => response.ok ? response.json() : [])
        .then(raw => parseMidiExamples(raw, MIDI_EXAMPLES_URL))
        .catch(error => {
            console.warn(`Could not load the MIDI examples from ${MIDI_EXAMPLES_URL}:`, error);
            return [];
        });
    return examples;
}

/** The example compositions of public/midi/examples.json (empty until loaded). */
export function useMidiExamples(): MidiExample[] {
    const [list, setList] = useState<MidiExample[]>([]);

    useEffect(() => {
        let active = true;
        void loadExamples().then(result => active && setList(result));
        return () => {
            active = false;
        };
    }, []);

    return list;
}
