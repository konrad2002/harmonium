import {useCallback, useEffect, useState} from "react";

const SYMBOLS: Record<string, string> = {
    Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'",
    Backslash: "\\", Comma: ",", Period: ".", Slash: "/", Backquote: "`", IntlBackslash: "<", Space: "␣", Enter: "↵",
};

/** Label of a key code on a US keyboard. */
const fallbackLabel = (code: string) => SYMBOLS[code] ?? code.replace(/^(Key|Digit|Numpad)/, "");

interface LayoutMapNavigator {
    keyboard?: {getLayoutMap?: () => Promise<Map<string, string>>};
}

// Shared, since the layout is the same for every component
let layoutMap: Promise<Map<string, string> | null> | null = null;

function loadLayoutMap(): Promise<Map<string, string> | null> {
    layoutMap ??= Promise.resolve((navigator as LayoutMapNavigator).keyboard?.getLayoutMap?.())
        .then(map => map ?? null)
        .catch(() => null);
    return layoutMap;
}

/**
 * Returns a function that labels a key code (`KeyboardEvent.code`) with the character printed on
 * the user's keyboard where the browser can tell (e.g. "Z" for KeyY on a German keyboard), and
 * with the US character otherwise.
 */
export function useKeyLabels(): (code: string) => string {
    const [map, setMap] = useState<Map<string, string> | null>(null);

    useEffect(() => {
        let active = true;
        void loadLayoutMap().then(result => active && setMap(result));
        return () => {
            active = false;
        };
    }, []);

    return useCallback((code: string) => map?.get(code)?.toUpperCase() ?? fallbackLabel(code), [map]);
}
