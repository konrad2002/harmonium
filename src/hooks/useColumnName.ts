import {useCallback} from "react";
import {columnNote, columnOctave} from "../core/data/KeyboardMapping.ts";
import {useI18n, type TranslationKey} from "../i18n.tsx";

/** Returns a function naming a manual column by its note and octave, e.g. "C, octave 2". */
export function useColumnName(): (column: number) => string {
    const {t} = useI18n();
    return useCallback((column: number) => t("keyboard.start", {
        note: t(`keyboard.note${columnNote(column)}` as TranslationKey),
        octave: columnOctave(column),
    }), [t]);
}
