/* eslint-disable react-refresh/only-export-components */
import {createContext, useContext, useEffect, useState, type ReactNode} from "react";
import {useCallback} from "react";

export type Language = "en" | "de";

const english = {
    "app.title": "Eitz Harmonium",
    "language.label": "Language",
    "language.english": "English",
    "language.german": "German",
    "keyboard.note0": "C",
    "keyboard.note1": "C#/Db",
    "keyboard.note2": "D",
    "keyboard.note3": "D#/Eb",
    "keyboard.note4": "E",
    "keyboard.note5": "F",
    "keyboard.note6": "F#/Gb",
    "keyboard.note7": "G",
    "keyboard.note8": "G#/Ab",
    "keyboard.note9": "A",
    "keyboard.note10": "A#/Bb",
    "keyboard.note11": "B",
    "theme.toggle": "Toggle color theme",
    "theme.light": "☀ Light",
    "theme.dark": "☾ Dark",
    "navigation.play": "Play",
    "navigation.compose": "Compose",
    "playback.stop": "⏹ Stop",
    "playback.stopAria": "Stop playback",
    "playback.pause": "⏸ Pause",
    "playback.pauseAria": "Pause playback",
    "playback.play": "▶ Play",
    "playback.playAria": "Play",
    "sound.label": "Sound",
    "sound.synth": "Synthesizer",
    "sound.sample": "Recorded sample",
    "sound.recording": "Recording 2026-11-30",
    "sound.loading": "loading…",
    "sound.unavailable": "unavailable: {{message}}",
    "sound.retry": "retry",
    "settings.title": "Settings",
    "keyLabels.label": "Key labels",
    "keyLabels.none": "none",
    "keyLabels.tone": "tone",
    "keyLabels.toneFrequency": "tone + frequency",
    "midi.label": "MIDI input",
    "midi.off": "off",
    "midi.pitch": "MIDI keyboard (by pitch)",
    "midi.reinharmidium": "ReinharMIDIum",
    "midi.unsupported": "This browser has no MIDI support (use Chrome or Edge).",
    "midi.requesting": "waiting for MIDI access…",
    "midi.denied": "no MIDI access: {{message}}",
    "midi.noDevices": "no device connected",
    "volume.label": "Volume",
    "compose.editDone": "✓ Done editing",
    "compose.edit": "✎ Edit",
    "compose.fullscreen": "⛶ Fullscreen",
    "compose.exitFullscreen": "✕ Exit fullscreen",
    "compose.hint": "Select a key, then click its highlighted column to add a note. Drag a note to move it, drag its top or bottom edge to resize it, press Delete to remove it.",
    "compose.import": "📥 Import MIDI",
    "compose.examples": "🎵 Examples",
    "compose.speed": "Playback speed",
    "compose.speedValue": "⏱ {{percent}} %",
    "compose.noExamples": "No examples available yet",
    "compose.exampleMissing": "the example \"{{title}}\" could not be loaded",
    "compose.export": "📤 Export MIDI",
    "compose.clear": "🗑 Clear",
    "compose.octaveDown": "↓ −1 octave",
    "compose.octaveUp": "↑ +1 octave",
    "compose.transposed": "The composition was moved by one octave.",
    "compose.transposedWithRemoved": "The composition was moved by one octave. {{removed}} notes were removed because there is no such key in that octave.",
    "compose.clearConfirm": "Remove all notes from the composition?",
    "compose.cleared": "The composition was cleared.",
    "compose.importConfirm": "Importing replaces the current composition. Continue?",
    "compose.imported": "Imported {{count}} notes.",
    "compose.importedWithSkipped": "Imported {{count}} notes. {{skipped}} notes were skipped because no key plays a matching tone with the current registers.",
    "compose.importFailed": "Import failed: {{message}}",
    "compose.exported": "Exported {{count}} notes.",
    "compose.exportedWithSkipped": "Exported {{count}} notes. {{skipped}} notes were skipped (keys without a tone in the current registers, out of MIDI range, or more than 16 notes at once).",
    "compose.tonesNotLoaded": "The tones are not loaded yet.",
    "keyboard.setup": "⌨ Keyboard",
    "project.save": "💾 Save project",
    "project.load": "📂 Load project",
    "project.saved": "Project saved: composition, keyboard layout, registers and sound.",
    "project.loaded": "Project loaded.",
    "project.loadConfirm": "Loading replaces the current composition, keyboard layout, registers and sound. Continue?",
    "project.loadFailed": "Loading failed: {{message}}",
    "project.registersMissing": "The registers are not loaded yet.",
    "keyboard.start": "{{note}}, octave {{octave}}",
    "keyboard.octaveDown": "Octave down",
    "keyboard.octaveUp": "Octave up",
    "keyboard.semitoneDown": "Semitone down",
    "keyboard.semitoneUp": "Semitone up",
    "keyboard.reset": "Reset layout",
    "keyboard.help": "The computer keys are laid out like the manual: the key rows 1, Q, A and Z play the keys of a manual column from top to bottom, and the 12 columns side by side play one octave. Arrow up/down move the keys by an octave, arrow left/right by a semitone. Click a computer key, then a key on the manual, to change what it plays.",
    "keyboard.assignHint": "Now click a key on the manual for \"{{key}}\".",
    "keyboard.unassign": "Unassign",
    "keyboard.outOfRange": "That key is out of reach: choose one from {{first}} up to three octaves higher, or move the keys first.",
    "register.title": "Registers",
    "placeholder.comingSoon": "This view is coming in a future phase.",
} as const;

export type TranslationKey = keyof typeof english;
type TranslationValues = Record<string, string | number>;
type Translator = (key: TranslationKey, values?: TranslationValues) => string;

const german: Record<TranslationKey, string> = {
    "app.title": "Eitz Harmonium",
    "language.label": "Sprache",
    "language.english": "Englisch",
    "language.german": "Deutsch",
    "keyboard.note0": "C",
    "keyboard.note1": "Cis/Des",
    "keyboard.note2": "D",
    "keyboard.note3": "Dis/Es",
    "keyboard.note4": "E",
    "keyboard.note5": "F",
    "keyboard.note6": "Fis/Ges",
    "keyboard.note7": "G",
    "keyboard.note8": "Gis/As",
    "keyboard.note9": "A",
    "keyboard.note10": "Ais/B",
    "keyboard.note11": "H",
    "theme.toggle": "Farbschema umschalten",
    "theme.light": "☀ Hell",
    "theme.dark": "☾ Dunkel",
    "navigation.play": "Spielen",
    "navigation.compose": "Komponieren",
    "playback.stop": "⏹ Stopp",
    "playback.stopAria": "Wiedergabe stoppen",
    "playback.pause": "⏸ Pause",
    "playback.pauseAria": "Wiedergabe pausieren",
    "playback.play": "▶ Abspielen",
    "playback.playAria": "Abspielen",
    "sound.label": "Klang",
    "sound.synth": "Synthesizer",
    "sound.sample": "Aufnahme",
    "sound.recording": "Aufnahme 30.11.2026",
    "sound.loading": "wird geladen…",
    "sound.unavailable": "nicht verfügbar: {{message}}",
    "sound.retry": "erneut versuchen",
    "settings.title": "Einstellungen",
    "keyLabels.label": "Beschriftung",
    "keyLabels.none": "keine",
    "keyLabels.tone": "Ton",
    "keyLabels.toneFrequency": "Ton + Frequenz",
    "midi.label": "MIDI-Eingang",
    "midi.off": "aus",
    "midi.pitch": "MIDI-Keyboard (nach Tonhöhe)",
    "midi.reinharmidium": "ReinharMIDIum",
    "midi.unsupported": "Dieser Browser unterstützt kein MIDI (Chrome oder Edge verwenden).",
    "midi.requesting": "warte auf MIDI-Zugriff…",
    "midi.denied": "kein MIDI-Zugriff: {{message}}",
    "midi.noDevices": "kein Gerät verbunden",
    "volume.label": "Lautstärke",
    "compose.editDone": "✓ Bearbeitung beenden",
    "compose.edit": "✎ Bearbeiten",
    "compose.fullscreen": "⛶ Vollbild",
    "compose.exitFullscreen": "✕ Vollbild beenden",
    "compose.hint": "Wähle eine Taste aus und klicke dann auf die hervorgehobene Spalte, um eine Note hinzuzufügen. Ziehe eine Note, um sie zu verschieben, ziehe an ihrer oberen oder unteren Kante, um ihre Länge anzupassen, oder drücke Entf, um sie zu löschen.",
    "register.title": "Register",
    "compose.import": "📥 MIDI importieren",
    "compose.examples": "🎵 Beispiele",
    "compose.speed": "Wiedergabegeschwindigkeit",
    "compose.speedValue": "⏱ {{percent}} %",
    "compose.noExamples": "Noch keine Beispiele vorhanden",
    "compose.exampleMissing": "das Beispiel \"{{title}}\" konnte nicht geladen werden",
    "compose.export": "📤 MIDI exportieren",
    "compose.clear": "🗑 Leeren",
    "compose.octaveDown": "↓ −1 Oktave",
    "compose.octaveUp": "↑ +1 Oktave",
    "compose.transposed": "Die Komposition wurde um eine Oktave verschoben.",
    "compose.transposedWithRemoved": "Die Komposition wurde um eine Oktave verschoben. {{removed}} Noten wurden entfernt, weil es in dieser Oktave keine passende Taste gibt.",
    "compose.clearConfirm": "Alle Noten aus der Komposition entfernen?",
    "compose.cleared": "Die Komposition wurde geleert.",
    "compose.importConfirm": "Der Import ersetzt die aktuelle Komposition. Fortfahren?",
    "compose.imported": "{{count}} Noten importiert.",
    "compose.importedWithSkipped": "{{count}} Noten importiert. {{skipped}} Noten wurden übersprungen, weil keine Taste mit den aktuellen Registern einen passenden Ton spielt.",
    "compose.importFailed": "Import fehlgeschlagen: {{message}}",
    "compose.exported": "{{count}} Noten exportiert.",
    "compose.exportedWithSkipped": "{{count}} Noten exportiert. {{skipped}} Noten wurden übersprungen (Tasten ohne Ton in den aktuellen Registern, außerhalb des MIDI-Bereichs oder mehr als 16 gleichzeitige Noten).",
    "compose.tonesNotLoaded": "Die Töne sind noch nicht geladen.",
    "keyboard.setup": "⌨ Tastatur",
    "project.save": "💾 Projekt speichern",
    "project.load": "📂 Projekt laden",
    "project.saved": "Projekt gespeichert: Komposition, Tastaturbelegung, Register und Klang.",
    "project.loaded": "Projekt geladen.",
    "project.loadConfirm": "Beim Laden werden die aktuelle Komposition, Tastaturbelegung, Register und der Klang ersetzt. Fortfahren?",
    "project.loadFailed": "Laden fehlgeschlagen: {{message}}",
    "project.registersMissing": "Die Register sind noch nicht geladen.",
    "keyboard.start": "{{note}}, Oktave {{octave}}",
    "keyboard.octaveDown": "Oktave tiefer",
    "keyboard.octaveUp": "Oktave höher",
    "keyboard.semitoneDown": "Halbton tiefer",
    "keyboard.semitoneUp": "Halbton höher",
    "keyboard.reset": "Belegung zurücksetzen",
    "keyboard.help": "Die Computertasten sind wie das Manual angeordnet: Die Tastenreihen 1, Q, A und Y/Z spielen die Tasten einer Manualspalte von oben nach unten, die 12 Spalten nebeneinander spielen eine Oktave. Pfeil hoch/runter verschiebt die Tasten um eine Oktave, Pfeil links/rechts um einen Halbton. Klicke eine Computertaste und dann eine Taste des Manuals, um zu ändern, was sie spielt.",
    "keyboard.assignHint": "Klicke jetzt eine Taste des Manuals für \"{{key}}\".",
    "keyboard.unassign": "Zuordnung entfernen",
    "keyboard.outOfRange": "Diese Taste ist nicht erreichbar: Wähle eine ab {{first}} bis zu drei Oktaven höher oder verschiebe zuerst die Tasten.",
    "placeholder.comingSoon": "Diese Ansicht wird in einer späteren Phase verfügbar sein.",
};

const LANGUAGE_STORAGE_KEY = "harmonium.language";

function getInitialLanguage(): Language {
    try {
        const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored === "en" || stored === "de") return stored;
    } catch (error) {
        console.warn("Could not read the saved language preference:", error);
    }
    return navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
}

type I18nContextValue = {
    language: Language;
    setLanguage: (language: Language) => void;
    t: Translator;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({children}: {children: ReactNode}) {
    const [language, setLanguageState] = useState<Language>(getInitialLanguage);
    const dictionary = language === "de" ? german : english;

    const setLanguage = useCallback((nextLanguage: Language) => {
        setLanguageState(nextLanguage);
        try {
            localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
        } catch (error) {
            console.warn("Could not save the language preference:", error);
        }
    }, []);

    const t = useCallback<Translator>((key, values) => Object.entries(values ?? {}).reduce(
        (text, [name, value]) => text.replace(new RegExp(`\\{\\{${name}\\}\\}`, "g"), String(value)),
        dictionary[key],
    ), [dictionary]);

    useEffect(() => {
        document.documentElement.lang = language;
        document.title = t("app.title");
    }, [language, t]);

    return (
        <I18nContext.Provider value={{language, setLanguage, t}}>
            {children}
        </I18nContext.Provider>
    );
}

export function useI18n(): I18nContextValue {
    const context = useContext(I18nContext);
    if (!context) throw new Error("useI18n must be used within I18nProvider");
    return context;
}
