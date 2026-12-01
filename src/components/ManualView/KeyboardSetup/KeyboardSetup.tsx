import style from "./KeyboardSetup.module.scss";
import type {HarmoniumTone} from "../../../core/model/HarmoniumTone.ts";
import {KEY_COLOURS} from "../../../core/data/ManualLayout.ts";
import {KEYBOARD_ROWS, MAX_START, MIN_START, resolveSlot} from "../../../core/data/KeyboardMapping.ts";
import {useKeyboardSetup} from "../../../hooks/useKeyboardSetup.ts";
import {useKeyLabels} from "../../../hooks/useKeyLabels.ts";
import {useColumnName} from "../../../hooks/useColumnName.ts";
import {useI18n} from "../../../i18n.tsx";

// Horizontal offset of every key row, in key widths, as on a computer keyboard
const ROW_OFFSETS = [0, 0.5, 0.75, 1.25];

// Buttons that move the playing window, by manual columns
const SHIFTS = [
    {delta: -12, label: "«", aria: "keyboard.octaveDown"},
    {delta: -1, label: "‹", aria: "keyboard.semitoneDown"},
    {delta: 1, label: "›", aria: "keyboard.semitoneUp"},
    {delta: 12, label: "»", aria: "keyboard.octaveUp"},
] as const;

type KeyboardSetupProps = {
    // Tone of every manual key (null = unassigned)
    keyTones: (HarmoniumTone | null)[];
    // The computer key waiting for a manual key to be assigned to it
    assigningCode: string | null;
    onAssigningChange: (code: string | null) => void;
    message: string | null;
};

/** Move the playing window and choose which manual key each computer key plays. */
export default function KeyboardSetup({keyTones, assigningCode, onAssigningChange, message}: KeyboardSetupProps) {
    const {t} = useI18n();
    const keyLabel = useKeyLabels();
    const columnName = useColumnName();
    const {start, mapping, shift, unassign, resetLayout} = useKeyboardSetup();

    const shiftButton = ({delta, label, aria}: typeof SHIFTS[number]) => (
        <button
            key={delta}
            type="button"
            className={style.Button}
            onClick={() => shift(delta)}
            disabled={delta < 0 ? start <= MIN_START : start >= MAX_START}
            aria-label={t(aria)}
            title={t(aria)}
        >
            {label}
        </button>
    );

    return (
        <div className={style.KeyboardSetup}>
            <div className={style.Row}>
                <div className={style.Group}>
                    {SHIFTS.slice(0, 2).map(shiftButton)}
                    <span className={style.Start}>{columnName(start)}</span>
                    {SHIFTS.slice(2).map(shiftButton)}
                </div>
                <button
                    type="button"
                    className={style.Button}
                    onClick={() => {
                        resetLayout();
                        onAssigningChange(null);
                    }}
                >
                    {t("keyboard.reset")}
                </button>
            </div>

            <div className={style.Keyboard}>
                {KEYBOARD_ROWS.map((row, i) => (
                    <div key={i} className={style.KeyRow} style={{marginLeft: `calc(${ROW_OFFSETS[i]} * (var(--cap-width) + var(--cap-gap)))`}}>
                        {row.map(code => {
                            const slot = mapping[code];
                            const key = slot ? resolveSlot(slot, start) : null;
                            const tone = key === null ? null : keyTones[key];

                            return (
                                <button
                                    key={code}
                                    type="button"
                                    className={`${style.Cap} ${code === assigningCode ? style.CapSelected : ""}`}
                                    onClick={() => onAssigningChange(code === assigningCode ? null : code)}
                                >
                                    <span className={style.CapLabel}>{keyLabel(code)}</span>
                                    <span
                                        className={`${style.CapTone} ${key === null ? style.CapEmpty : ""}`}
                                        style={key === null ? undefined : {backgroundColor: `var(--manual-key-${KEY_COLOURS[key]})`}}
                                    >
                                        {slot ? (tone?.name ?? "–") : ""}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ))}
            </div>

            <div className={style.Hint}>
                {assigningCode ? t("keyboard.assignHint", {key: keyLabel(assigningCode)}) : t("keyboard.help")}
                {assigningCode && mapping[assigningCode] && (
                    <button
                        type="button"
                        className={style.Button}
                        onClick={() => {
                            unassign(assigningCode);
                            onAssigningChange(null);
                        }}
                    >
                        {t("keyboard.unassign")}
                    </button>
                )}
            </div>
            {message && <div className={style.Message} role="status">{message}</div>}
        </div>
    );
}
