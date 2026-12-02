import styles from './ManualKey.module.scss';
import type {HarmoniumTone} from "../../../core/model/HarmoniumTone.ts";
import type {MouseEventHandler, TouchEventHandler} from "react";
import type {KeyLabelMode} from "../../../hooks/useKeyLabelMode.ts";

function keyLabel(tone: HarmoniumTone, mode: KeyLabelMode): string {
  if (mode === "none") return "";
  return mode === "toneFrequency" ? `${tone.name} (${tone.frequency.toFixed(2)} Hz)` : tone.name;
}

type ManualKeyProps = {
  keyColor: "red" | "blue" | "white" | "yellow";
  // Null when no register is active for this key's colour: the key is unassigned and silent.
  tone: HarmoniumTone | null;
  pressed?: boolean;
  // Marked as the key chosen for editing
  selected?: boolean;
  // What the label shows (default: tone and frequency)
  label?: KeyLabelMode;
  // Computer key(s) that play this key, shown at its bottom
  hotkey?: string;
  onMouseDown?: MouseEventHandler<HTMLDivElement>;
  onMouseUp?: MouseEventHandler<HTMLDivElement>;
  onMouseLeave?: MouseEventHandler<HTMLDivElement>;
  onTouchStart?: TouchEventHandler<HTMLDivElement>;
  onTouchEnd?: TouchEventHandler<HTMLDivElement>;
  onTouchCancel?: TouchEventHandler<HTMLDivElement>;
};

export default function ManualKey({keyColor, tone, pressed, selected, label = "toneFrequency", hotkey, onMouseDown, onMouseUp, onMouseLeave, onTouchStart, onTouchEnd, onTouchCancel} : ManualKeyProps) {

  const colors = {
    red: "var(--manual-key-red)",
    blue: "var(--manual-key-blue)",
    white: "var(--manual-key-white)",
    yellow: "var(--manual-key-yellow)"
  }

  const assigned = tone !== null;

  return (
    <>
      <div
        style={{backgroundColor: colors[keyColor]}}
        className={`${styles.ManualKey} ${pressed ? styles.ManualKeyPressed : ""} ${!assigned ? styles.ManualKeyUnassigned : ""} ${selected ? styles.ManualKeySelected : ""}`}
        onMouseDown={assigned ? onMouseDown : undefined}
        onMouseUp={assigned ? onMouseUp : undefined}
        onMouseLeave={assigned ? onMouseLeave : undefined}
        onTouchStart={assigned ? onTouchStart : undefined}
        onTouchEnd={assigned ? onTouchEnd : undefined}
        onTouchCancel={assigned ? onTouchCancel : undefined}
      >
        <span className={styles.ManualKeyText}>
          {assigned ? keyLabel(tone, label) : ""}
        </span>
        {hotkey && <span className={styles.ManualKeyHotkey}>{hotkey}</span>}
      </div>
    </>
  )
}