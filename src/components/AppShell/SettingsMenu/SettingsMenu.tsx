import {useEffect, useRef} from "react";
import style from "./SettingsMenu.module.scss";
import MidiInputControl from "../../Player/MidiInputControl/MidiInputControl.tsx";
import {useI18n} from "../../../i18n.tsx";

/** Less used settings (MIDI input), tucked away behind a small button in the header. */
export default function SettingsMenu() {
    const {t} = useI18n();
    const ref = useRef<HTMLDetailsElement>(null);

    // Close when clicking or tapping anywhere else
    useEffect(() => {
        function handlePointerDown(event: PointerEvent) {
            if (ref.current?.open && !ref.current.contains(event.target as Node)) ref.current.open = false;
        }
        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, []);

    return (
        <details ref={ref} className={style.SettingsMenu}>
            <summary className={style.Toggle} title={t("settings.title")} aria-label={t("settings.title")}>⚙</summary>
            <div className={style.Panel}>
                <MidiInputControl/>
            </div>
        </details>
    );
}
