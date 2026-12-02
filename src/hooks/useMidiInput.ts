import {useEffect, useSyncExternalStore} from "react";
import {MIDI_INPUT_MODES, parseMidiInputMessage, type MidiInputMessage, type MidiInputMode} from "../core/midi/MidiInput.ts";

export type MidiAccessStatus =
    | {state: "off"}
    | {state: "unsupported"}
    | {state: "requesting"}
    | {state: "denied"; message: string}
    | {state: "ready"; inputs: string[]};

interface MidiInputState {
    mode: MidiInputMode;
    status: MidiAccessStatus;
}

const STORAGE_KEY = "harmonium.midiInputMode";

function loadMode(): MidiInputMode {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (MIDI_INPUT_MODES.includes(stored as MidiInputMode)) return stored as MidiInputMode;
    } catch {
        // Storage can be unavailable (private mode); fall back to the default
    }
    return "off";
}

// Shared by all views: there is one connection to the MIDI devices
let state: MidiInputState = {mode: loadMode(), status: {state: "off"}};
let access: MIDIAccess | null = null;
const stateListeners = new Set<() => void>();
const messageListeners = new Set<(message: MidiInputMessage) => void>();

function setState(next: MidiInputState): void {
    state = next;
    stateListeners.forEach(listener => listener());
}

function readyStatus(midi: MIDIAccess): MidiAccessStatus {
    const inputs = [...midi.inputs.values()].filter(input => input.state === "connected").map(input => input.name ?? input.id);
    return {state: "ready", inputs};
}

function handleMessage(event: MIDIMessageEvent): void {
    if (state.mode === "off" || !event.data) return;
    const message = parseMidiInputMessage(event.data);
    if (message) messageListeners.forEach(listener => listener(message));
}

// Listens to every connected input, also devices plugged in later
function attachInputs(midi: MIDIAccess): void {
    midi.inputs.forEach(input => {
        input.onmidimessage = handleMessage;
    });
}

async function requestAccess(): Promise<void> {
    if (access) {
        setState({...state, status: readyStatus(access)});
        return;
    }
    if (!("requestMIDIAccess" in navigator)) {
        setState({...state, status: {state: "unsupported"}});
        return;
    }

    setState({...state, status: {state: "requesting"}});
    try {
        const midi = await navigator.requestMIDIAccess();
        access = midi;
        attachInputs(midi);
        midi.onstatechange = () => {
            attachInputs(midi);
            if (state.mode !== "off") setState({...state, status: readyStatus(midi)});
        };
        if (state.mode !== "off") setState({...state, status: readyStatus(midi)});
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setState({...state, status: {state: "denied", message}});
    }
}

/** Switches how MIDI input is read; any mode but "off" asks the browser for MIDI access. */
function setMode(mode: MidiInputMode): void {
    try {
        localStorage.setItem(STORAGE_KEY, mode);
    } catch {
        // Not persisting is fine
    }

    if (mode === "off") {
        setState({mode, status: {state: "off"}});
        return;
    }
    setState({...state, mode});
    void requestAccess();
}

if (state.mode !== "off") void requestAccess();

function subscribe(listener: () => void): () => void {
    stateListeners.add(listener);
    return () => stateListeners.delete(listener);
}

const getState = () => state;

/** The MIDI input mode and the connection status, plus a way to change the mode. */
export function useMidiInput() {
    return {...useSyncExternalStore(subscribe, getState), setMode};
}

/** Calls `listener` with every note and pitch bend from the MIDI devices while MIDI input is on. */
export function useMidiMessages(listener: (message: MidiInputMessage) => void): void {
    useEffect(() => {
        messageListeners.add(listener);
        return () => {
            messageListeners.delete(listener);
        };
    }, [listener]);
}
