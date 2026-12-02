import {useCallback, useState} from "react";
import style from "./PlayView.module.scss";
import Manual from "../../ManualView/Manual/Manual.tsx";
import KeyboardSetup from "../../ManualView/KeyboardSetup/KeyboardSetup.tsx";
import VolumeControl from "../../Player/VolumeControl/VolumeControl.tsx";
import SoundSelector from "../../Player/SoundSelector/SoundSelector.tsx";
import selectorStyle from "../../Player/SoundSelector/SoundSelector.module.scss";
import {useInstrumentTones} from "../../../hooks/useInstrumentTones.ts";
import {useKeyboardSetup} from "../../../hooks/useKeyboardSetup.ts";
import {KEY_LABEL_MODES, useKeyLabelMode, type KeyLabelMode} from "../../../hooks/useKeyLabelMode.ts";
import {slotForKey} from "../../../core/data/KeyboardMapping.ts";
import {useColumnName} from "../../../hooks/useColumnName.ts";
import {useI18n, type TranslationKey} from "../../../i18n.tsx";

/** Play the manual live: with the mouse, the computer keyboard or a MIDI device. */
export default function PlayView() {
    const {t} = useI18n();
    const instrument = useInstrumentTones();
    const {start, assign} = useKeyboardSetup();
    const columnName = useColumnName();
    const [keyLabels, setKeyLabels] = useKeyLabelMode();

    // Keyboard setup: choosing a computer key, then a manual key, assigns it
    const [setupOpen, setSetupOpen] = useState(false);
    const [assigningCode, setAssigningCode] = useState<string | null>(null);
    const [setupMessage, setSetupMessage] = useState<string | null>(null);

    const assignKey = useCallback((keyIndex: number) => {
        if (!assigningCode) return;

        const slot = slotForKey(keyIndex, start);
        if (!slot) {
            setSetupMessage(t("keyboard.outOfRange", {first: columnName(start)}));
            return;
        }

        assign(assigningCode, slot);
        setAssigningCode(null);
        setSetupMessage(null);
    }, [assigningCode, start, assign, columnName, t]);

    const changeAssigning = useCallback((code: string | null) => {
        setAssigningCode(code);
        setSetupMessage(null);
    }, []);

    const toggleSetup = useCallback(() => {
        setSetupOpen(open => !open);
        changeAssigning(null);
    }, [changeAssigning]);

    return (
        <>
            <div className={style.Controls}>
                <VolumeControl/>
                <SoundSelector/>
                <div className={selectorStyle.SoundSelector}>
                    <label htmlFor="key-labels">{t("keyLabels.label")}</label>
                    <select id="key-labels" value={keyLabels} onChange={(e) => setKeyLabels(e.target.value as KeyLabelMode)}>
                        {KEY_LABEL_MODES.map(mode => (
                            <option key={mode} value={mode}>{t(`keyLabels.${mode}` as TranslationKey)}</option>
                        ))}
                    </select>
                </div>
                <button type="button" className={style.Button} onClick={toggleSetup} aria-pressed={setupOpen}>
                    {t("keyboard.setup")}
                </button>
            </div>
            {setupOpen && (
                <KeyboardSetup
                    keyTones={instrument.keyTones}
                    assigningCode={assigningCode}
                    onAssigningChange={changeAssigning}
                    message={setupMessage}
                />
            )}
            <Manual
                layout="original"
                instrument={instrument}
                selectionMode={assigningCode !== null}
                onSelectKey={assignKey}
                showVolume={false}
                showKeyMapping={setupOpen}
                keyLabels={keyLabels}
            />
        </>
    );
}

