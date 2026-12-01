import {resolveFileUrl} from "./SampleConfig.ts";

/**
 * Description of the harmonium recordings (public/samples/recordings.json) used by the recording
 * engine. Each file holds one held tone: a rising part, a long steady part and a falling part.
 *
 *   0 ──── rising ──── loop.start ═══ loop ═══ loop.end ─── ... ─── release ──── falling ──── end
 *
 * A key press plays the file from the beginning and then repeats [loop.start, loop.end] for as
 * long as the key is held. Releasing crossfades to `release` (a point in the steady part shortly
 * before the falling edge), so the sound ends right away, however long the recording is.
 */
export interface Recording {
    // Resolved URL of the audio file
    url: string;
    // Frequency in Hz of the recorded tone
    frequency: number;
    // Seconds into the file
    loopStart: number;
    loopEnd: number;
    release: number;
    // Move loop.end slightly so that the loop joins the waveform without a click
    snapLoop: boolean;
}

export interface RecordingSet {
    recordings: Recording[];
    // Seconds over which the loop fades into the release part (also used for hard stops)
    crossfade: number;
}

export const DEFAULT_CROSSFADE = 0.05;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function requireNumber(value: unknown, name: string, min: number, allowMin: boolean): number {
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || (!allowMin && value === min)) {
        throw new Error(`"${name}" must be a number ${allowMin ? "of at least" : "above"} ${min}`);
    }
    return value;
}

function parseRecording(raw: unknown, index: number, configUrl: string): Recording {
    const at = `recordings[${index}]`;
    if (!isObject(raw)) throw new Error(`"${at}" must be an object`);
    const {file, frequency, loop, release, snapLoop} = raw;

    if (typeof file !== "string" || file.trim() === "") throw new Error(`"${at}.file" must be the name of the audio file`);
    if (!isObject(loop)) throw new Error(`"${at}.loop" must contain "start" and "end"`);
    if (snapLoop !== undefined && typeof snapLoop !== "boolean") throw new Error(`"${at}.snapLoop" must be true or false`);

    const loopStart = requireNumber(loop.start, `${at}.loop.start`, 0, true);
    const loopEnd = requireNumber(loop.end, `${at}.loop.end`, 0, false);
    if (loopEnd <= loopStart) throw new Error(`"${at}.loop.end" must be after "loop.start"`);

    return {
        url: resolveFileUrl(file, configUrl),
        frequency: requireNumber(frequency, `${at}.frequency`, 0, false),
        loopStart,
        loopEnd,
        release: requireNumber(release, `${at}.release`, 0, true),
        snapLoop: snapLoop ?? true,
    };
}

/** Validates the parsed JSON and resolves the file names relative to the config's own URL. */
export function parseRecordingConfig(raw: unknown, configUrl: string): RecordingSet {
    if (!isObject(raw)) throw new Error("The recording config must be a JSON object");
    const {recordings, crossfade} = raw;

    if (!Array.isArray(recordings) || recordings.length === 0) {
        throw new Error('"recordings" must list at least one recording');
    }

    return {
        recordings: recordings.map((recording, index) => parseRecording(recording, index, configUrl)),
        crossfade: crossfade === undefined ? DEFAULT_CROSSFADE : requireNumber(crossfade, "crossfade", 0, true),
    };
}

/** The loop and the release point have to lie inside the decoded audio. */
export function validateRecordingDuration(recording: Recording, duration: number): void {
    const name = recording.url.slice(recording.url.lastIndexOf("/") + 1);
    if (recording.loopEnd > duration) {
        throw new Error(`"loop.end" (${recording.loopEnd}s) is beyond the end of ${name} (${duration.toFixed(2)}s)`);
    }
    if (recording.release >= duration) {
        throw new Error(`"release" (${recording.release}s) is beyond the end of ${name} (${duration.toFixed(2)}s)`);
    }
}

/** Index of the recording closest in pitch, which has to be stretched the least. */
export function nearestRecording(recordings: readonly {frequency: number}[], frequency: number): number {
    let best = 0;
    for (let i = 1; i < recordings.length; i++) {
        if (Math.abs(Math.log(frequency / recordings[i].frequency)) < Math.abs(Math.log(frequency / recordings[best].frequency))) {
            best = i;
        }
    }
    return best;
}

/**
 * Moves the loop end so that the waveform at the end continues seamlessly into the one at the
 * start. The loop is first made a whole number of periods of `frequency` long; since the recorded
 * pitch is never exactly the nominal one (and drifts a little), the end is then shifted by up to
 * half a period to where the waveform around it matches the one around the start best, to a
 * fraction of a sample. Returns the new loop end in seconds (loop points need not fall on samples).
 */
export function findSeamlessLoopEnd(samples: Float32Array, sampleRate: number, frequency: number, loopStart: number, loopEnd: number): number {
    const period = sampleRate / frequency;
    const start = loopStart * sampleRate;
    const periods = Math.max(1, Math.round((loopEnd - loopStart) * frequency));
    const target = start + periods * period;

    // Compare one period on either side of the start and of the candidate end
    const half = Math.max(1, Math.round(period));
    if (start - half < 0 || target + period / 2 + half + 1 >= samples.length) return loopEnd;

    // Sample value at a fractional position, linearly interpolated
    const at = (position: number) => {
        const index = Math.floor(position);
        const fraction = position - index;
        return samples[index] * (1 - fraction) + samples[index + 1] * fraction;
    };
    const mismatch = (end: number) => {
        let sum = 0;
        for (let k = -half; k < half; k++) {
            const difference = at(start + k) - at(end + k);
            sum += difference * difference;
        }
        return sum;
    };
    const bestIn = (from: number, to: number, step: number) => {
        let best = from;
        let bestScore = Infinity;
        for (let end = from; end <= to; end += step) {
            const score = mismatch(end);
            if (score < bestScore) {
                best = end;
                bestScore = score;
            }
        }
        return best;
    };

    // Whole samples first, then sixteenths of a sample around the best one
    const coarse = bestIn(target - period / 2, target + period / 2, 1);
    return bestIn(coarse - 1, coarse + 1, 1 / 16) / sampleRate;
}
