import {useCallback, useState} from "react";

/** What the manual keys show: nothing, the tone name, or the tone name and its frequency. */
export type KeyLabelMode = "none" | "tone" | "toneFrequency";
export const KEY_LABEL_MODES: KeyLabelMode[] = ["none", "tone", "toneFrequency"];

const STORAGE_KEY = "harmonium.keyLabels";
const DEFAULT_MODE: KeyLabelMode = "toneFrequency";

function loadMode(): KeyLabelMode {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (KEY_LABEL_MODES.includes(stored as KeyLabelMode)) return stored as KeyLabelMode;
    } catch {
        // Storage can be unavailable (private mode); fall back to the default
    }
    return DEFAULT_MODE;
}

/** The labelling of the keys in the Play view, remembered in the browser. */
export function useKeyLabelMode(): [KeyLabelMode, (mode: KeyLabelMode) => void] {
    const [mode, setMode] = useState(loadMode);

    const change = useCallback((next: KeyLabelMode) => {
        setMode(next);
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // Not persisting is fine
        }
    }, []);

    return [mode, change];
}
