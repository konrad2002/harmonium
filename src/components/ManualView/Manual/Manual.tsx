import ManualKey from "../ManualKey/ManualKey.tsx";
import style from "./Manual.module.scss";
import ManualKeySpacer from "../ManualKeySpacer/ManualKeySpacer.tsx";
import RegisterSelector from "../RegisterSelector/RegisterSelector.tsx";
import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import useHarmoniumSynth from "../../../hooks/useHarmoniumSynth.ts";
import type {InstrumentTones} from "../../../hooks/useInstrumentTones.ts";
import {KEY_COLOURS} from "../../../core/data/ManualLayout.ts";
import {resolveSlot} from "../../../core/data/KeyboardMapping.ts";
import {useKeyboardSetup} from "../../../hooks/useKeyboardSetup.ts";
import {useKeyLabels} from "../../../hooks/useKeyLabels.ts";
import type {KeyLabelMode} from "../../../hooks/useKeyLabelMode.ts";
import {useMidiInput, useMidiMessages} from "../../../hooks/useMidiInput.ts";
import {midiNoteKey, type MidiInputMessage} from "../../../core/midi/MidiInput.ts";
import {PITCH_BEND_CENTER, pitchBendCents} from "../../../core/midi/ReinharmidiumMidi.ts";
import Keyboard from "../../KeyboardView/Keyboard/Keyboard.tsx";
import {useI18n} from "../../../i18n.tsx";

type ManualProps = {
    layout: "original" | "compact" | "compose";
    // Tones and registers (see useInstrumentTones)
    instrument: InstrumentTones;
    // Keys (by index) to show as pressed, e.g. while a timeline plays
    activeKeys?: ReadonlySet<number>;
    // Selection mode: pressing a key also selects it (for editing) instead of only playing it
    selectionMode?: boolean;
    selectedKey?: number | null;
    onSelectKey?: (keyIndex: number) => void;
    // Rendered inside the horizontally scrolling area, above the piano reference
    topSlot?: ReactNode;
    // Callbacks for recording key presses
    onKeyDown?: (frequency: number) => void;
    onKeyUp?: (frequency: number) => void;
    // Show the manual's own volume slider (default true)
    showVolume?: boolean;
    // Show the register selector above the keys (default true)
    showRegisters?: boolean;
    // What the keys show (default: tone and frequency)
    keyLabels?: KeyLabelMode;
    // Fill the height of a flex column parent: the topSlot gets 60% and the keys 40% of the space
    // left over by the piano reference. The topSlot has to take part in that flex layout.
    fill?: boolean;
    // Label every manual key with the computer key that plays it (default false)
    showKeyMapping?: boolean;
}

// Arrow keys move the playing window: up/down by an octave, left/right by a semitone
const SHIFTS: Record<string, number> = {ArrowUp: 12, ArrowDown: -12, ArrowRight: 1, ArrowLeft: -1};


export default function Manual({layout, instrument, activeKeys, selectionMode = false, selectedKey = null, onSelectKey, topSlot, onKeyDown, onKeyUp, showVolume = true, showRegisters = true, keyLabels = "toneFrequency", fill = false, showKeyMapping = false}: ManualProps) {
    const {registers, activeRegisterIds, toggleRegister, keyTones} = instrument;
    const {t} = useI18n();

    const {playTone, stopTone, setVolume} = useHarmoniumSynth();
    const [pressedFrequencies, setPressedFrequencies] = useState<Set<number>>(new Set());

    const press = useCallback((frequency: number) => {
        playTone(frequency);
        onKeyDown?.(frequency);
        setPressedFrequencies(prev => new Set(prev).add(frequency));
    }, [playTone, onKeyDown]);

    const release = useCallback((frequency: number) => {
        stopTone(frequency);
        onKeyUp?.(frequency);
        setPressedFrequencies(prev => {
            const next = new Set(prev);
            next.delete(frequency);
            return next;
        });
    }, [stopTone, onKeyUp]);

    // Held computer keys by physical key (e.code): a release must find the note that its press
    // started, even when Shift/Caps Lock changed the character (e.key) in between.
    const heldKeysRef = useRef(new Map<string, number>());
    const {start, mapping, shift} = useKeyboardSetup();
    const keyLabel = useKeyLabels();

    // Play the manual via the computer keyboard: each key is assigned a manual key relative to the
    // playing window, which the arrow keys move.
    useEffect(() => {
        const held = heldKeysRef.current;

        function handleKeyDown(e: KeyboardEvent) {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            if ((e.target as HTMLElement).closest("input, select, textarea")) return;

            if (e.code in SHIFTS) {
                e.preventDefault();
                shift(SHIFTS[e.code]);
                return;
            }

            const slot = mapping[e.code];
            if (!slot) return;
            // Keeps assigned keys like Enter from also clicking the focused button (repeats too)
            e.preventDefault();

            if (e.repeat || held.has(e.code)) return;
            const key = resolveSlot(slot, start);
            const tone = key === null ? null : keyTones[key];
            if (!tone) return;

            held.set(e.code, tone.frequency);
            press(tone.frequency);
        }

        function handleKeyUp(e: KeyboardEvent) {
            const frequency = held.get(e.code);
            if (frequency === undefined) return;

            held.delete(e.code);
            release(frequency);
        }

        // keyup is not delivered after the window lost focus
        function releaseAll() {
            for (const frequency of held.values()) release(frequency);
            held.clear();
        }

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", releaseAll);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener("blur", releaseAll);
        };
    }, [keyTones, start, mapping, shift, press, release]);

    // Play the manual from MIDI devices (see MidiInput). Pitch bends are kept per channel and
    // apply to the notes that start on that channel afterwards.
    const {mode: midiMode} = useMidiInput();
    const midiBendsRef = useRef<number[]>(Array(16).fill(PITCH_BEND_CENTER));
    // Held MIDI notes (channel * 128 + note) and the frequency they sound
    const midiHeldRef = useRef(new Map<number, number>());

    const handleMidiMessage = useCallback((message: MidiInputMessage) => {
        const held = midiHeldRef.current;
        if (message.kind === "pitchBend") {
            midiBendsRef.current[message.channel] = message.value;
            return;
        }

        const id = message.channel * 128 + message.note;
        if (message.kind === "noteOff") {
            const frequency = held.get(id);
            if (frequency === undefined) return;
            held.delete(id);
            release(frequency);
            return;
        }

        if (held.has(id)) return;
        const key = midiNoteKey(midiMode, message.note, pitchBendCents(midiBendsRef.current[message.channel]), keyTones);
        const tone = key === null ? null : keyTones[key];
        if (!tone) return;

        held.set(id, tone.frequency);
        press(tone.frequency);
    }, [midiMode, keyTones, press, release]);
    useMidiMessages(handleMidiMessage);

    // Notes still held when the mode changes or the manual goes away would never get their note off
    const releaseRef = useRef(release);
    useEffect(() => {
        releaseRef.current = release;
    }, [release]);
    useEffect(() => {
        const held = midiHeldRef.current;
        return () => {
            for (const frequency of held.values()) releaseRef.current(frequency);
            held.clear();
        };
    }, [midiMode]);

    // Computer key label of every manual key in reach (only computed when shown)
    const keyMappingLabels = useMemo(() => {
        const labels = new Map<number, string>();
        if (!showKeyMapping) return labels;

        for (const [code, slot] of Object.entries(mapping)) {
            const key = resolveSlot(slot, start);
            if (key !== null) labels.set(key, labels.has(key) ? `${labels.get(key)} ${keyLabel(code)}` : keyLabel(code));
        }
        return labels;
    }, [showKeyMapping, mapping, start, keyLabel]);

    const buttons = [];

    let n = -1;
    for (let i = 0; i < 56; i++) {
        const row = [];

        row.push(<ManualKeySpacer size={[1, 3, 2][i % 3] as 1 | 2 | 3}/>);

        for (let j = 0; j < (i % 3 === 0 ? 5 : 4); j++) {
            // color patter:
            // R W B G R G R W B W B G R G R W B G B G R W R W B G B G R W B W B G R G R W B

            n++;
            const colour = KEY_COLOURS[n];
            const keyIndex = n;

            // Null when no register is active for this colour (or it has no tones configured yet):
            // the key is then unassigned, showing no label and playing no sound.
            const tone = keyTones[keyIndex];

            row.push(
                <ManualKey
                    key={j}
                    keyColor={colour}
                    tone={tone}
                    selected={selectionMode && selectedKey === keyIndex}
                    label={keyLabels}
                    hotkey={keyMappingLabels.get(keyIndex)}
                    pressed={(!!tone && pressedFrequencies.has(tone.frequency)) || activeKeys?.has(keyIndex) || false}
                    onMouseDown={() => {
                        if (!tone) return;
                        if (selectionMode) onSelectKey?.(keyIndex);
                        press(tone.frequency);
                    }}
                    onMouseUp={() => tone && release(tone.frequency)}
                    onMouseLeave={() => tone && pressedFrequencies.has(tone.frequency) && release(tone.frequency)}
                    onTouchStart={() => {
                        if (!tone) return;
                        if (selectionMode) onSelectKey?.(keyIndex);
                        press(tone.frequency);
                    }}
                    onTouchEnd={(e) => {
                        // Suppress emulated mouse events that would retrigger the note
                        e.preventDefault();
                        if (tone) release(tone.frequency);
                    }}
                    // Fired when the browser takes over the touch to scroll the instrument
                    onTouchCancel={() => {
                        if (tone) release(tone.frequency);
                    }}
                />
            );
        }

        row.push(<ManualKeySpacer size={[1, 2, 3][i % 3] as 1 | 2 | 3}/>);

        buttons.push(
            <div
                className={`${style.ManualKeyRow} ${style[`ManualRow` + ([1, 3, 6, 8, 10].includes((i + 5) % 12) ? 1 : 2)]}`}
                key={i}>
                {row}
            </div>
        );
    }

    return (
        <>
            {showVolume && (
                <div className={style.VolumeControl}>
                    <label>
                        {t("volume.label")}
                        <input
                            type="range"
                            min={-40}
                            max={6}
                            defaultValue={0}
                            step={1}
                            onChange={(e) => setVolume(Number(e.target.value))}
                        />
                    </label>
                </div>
            )}
            {showRegisters && (
                <RegisterSelector
                    registers={registers}
                    activeRegisterIds={activeRegisterIds}
                    onToggleRegister={toggleRegister}
                />
            )}
            <div className={`${style.Scroller} ${fill ? style.ScrollerFill : ""}`}>
                <div className={`${style[layout]} ${fill ? style.InnerFill : ""}`}>
                    {topSlot}
                    <Keyboard/>
                    <div className={style.Keys}>
                        {buttons}
                    </div>
                </div>
            </div>
        </>
    )
}