import style from "../SoundSelector/SoundSelector.module.scss";
import {MIDI_INPUT_MODES, type MidiInputMode} from "../../../core/midi/MidiInput.ts";
import {useMidiInput} from "../../../hooks/useMidiInput.ts";
import {useI18n, type TranslationKey} from "../../../i18n.tsx";

/** Chooses how MIDI devices play the manual, and shows whether any are connected. */
export default function MidiInputControl() {
    const {mode, status, setMode} = useMidiInput();
    const {t} = useI18n();

    let statusText: string | null = null;
    if (status.state === "unsupported") statusText = t("midi.unsupported");
    else if (status.state === "requesting") statusText = t("midi.requesting");
    else if (status.state === "denied") statusText = t("midi.denied", {message: status.message});
    else if (status.state === "ready") {
        statusText = status.inputs.length > 0 ? status.inputs.join(", ") : t("midi.noDevices");
    }

    return (
        <div className={`${style.SoundSelector} ${style.Wrap}`}>
            <label htmlFor="midi-input">{t("midi.label")}</label>
            <select id="midi-input" value={mode} onChange={(e) => setMode(e.target.value as MidiInputMode)}>
                {MIDI_INPUT_MODES.map(id => (
                    <option key={id} value={id}>{t(`midi.${id}` as TranslationKey)}</option>
                ))}
            </select>
            {statusText && (
                <span className={status.state === "ready" ? style.Status : style.Error} title={statusText}>{statusText}</span>
            )}
        </div>
    );
}
