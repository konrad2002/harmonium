import {ToneAudioBuffer, ToneBufferSource, now} from "tone";
import type {ToneEngine} from "./ToneEngine.ts";
import {
    findSeamlessLoopEnd,
    nearestRecording,
    parseRecordingConfig,
    validateRecordingDuration,
    type Recording,
} from "./RecordingConfig.ts";

export const RECORDING_CONFIG_URL = "/samples/recordings.json";

interface LoadedRecording extends Recording {
    buffer: AudioBuffer;
}

interface Voice {
    recording: LoadedRecording;
    rate: number;
    // Plays the rising part, then repeats the loop while the key is held
    sustain: ToneBufferSource;
    // The falling part, started when the key is released
    release: ToneBufferSource | null;
}

/**
 * Plays the harmonium recordings, each tone from the recording closest in pitch. A key press plays
 * the rising part and then loops the steady part; releasing crossfades to the release point, so
 * the falling part follows right away (see RecordingConfig).
 */
export class RecordingEngine implements ToneEngine {
    private recordings: LoadedRecording[] = [];
    private crossfade = 0;
    private loading: Promise<void> | null = null;
    // The latest voice per frequency
    private readonly voices = new Map<number, Voice>();

    prepare(): Promise<void> {
        this.loading ??= this.load().catch(error => {
            this.loading = null;
            throw error;
        });
        return this.loading;
    }

    private async load(): Promise<void> {
        const response = await fetch(RECORDING_CONFIG_URL);
        if (!response.ok) {
            throw new Error(`Could not load ${RECORDING_CONFIG_URL} (${response.status})`);
        }

        let raw: unknown;
        try {
            raw = await response.json();
        } catch {
            throw new Error(`${RECORDING_CONFIG_URL} does not exist or is not valid JSON`);
        }
        const config = parseRecordingConfig(raw, RECORDING_CONFIG_URL);

        this.recordings = await Promise.all(config.recordings.map(async recording => {
            let buffer: AudioBuffer;
            try {
                buffer = (await ToneAudioBuffer.fromUrl(recording.url)).get() as AudioBuffer;
            } catch {
                throw new Error(`Could not load the audio file ${recording.url}`);
            }
            validateRecordingDuration(recording, buffer.duration);

            if (!recording.snapLoop) return {...recording, buffer};

            const loopEnd = findSeamlessLoopEnd(buffer.getChannelData(0), buffer.sampleRate, recording.frequency, recording.loopStart, recording.loopEnd);
            const periods = Math.round((loopEnd - recording.loopStart) * recording.frequency);
            console.info(`${recording.url}: loop.end ${recording.loopEnd}s snapped to ${loopEnd.toFixed(6)}s (${periods} periods, recorded pitch ${(periods / (loopEnd - recording.loopStart)).toFixed(3)} Hz)`);
            return {...recording, loopEnd: Math.min(loopEnd, buffer.duration), buffer};
        }));
        this.crossfade = config.crossfade;
    }

    private createSource(recording: LoadedRecording, rate: number, options: {loop: boolean; fadeIn: number; onEnded?: () => void}): ToneBufferSource {
        const source: ToneBufferSource = new ToneBufferSource({
            url: recording.buffer,
            loop: options.loop,
            loopStart: recording.loopStart,
            loopEnd: recording.loopEnd,
            playbackRate: rate,
            fadeIn: options.fadeIn,
            fadeOut: this.crossfade,
            onended: () => {
                options.onEnded?.();
                // Disposing inside Tone's own end handler is not safe
                setTimeout(() => source.dispose());
            },
        }).toDestination();
        return source;
    }

    playTone(frequency: number): void {
        if (this.recordings.length === 0) return;

        // The same tone again: fade out the previous one (also its release), otherwise the new
        // attack blends into it and repeated notes sound like one long note
        this.silence(frequency);

        const recording = this.recordings[nearestRecording(this.recordings, frequency)];
        const rate = frequency / recording.frequency;
        const voice: Voice = {recording, rate, sustain: this.createSource(recording, rate, {loop: true, fadeIn: 0}), release: null};

        // Looping sources start at the loop start by default; the rising part comes first
        voice.sustain.start(now(), 0);
        this.voices.set(frequency, voice);
    }

    stopTone(frequency: number): void {
        const voice = this.voices.get(frequency);
        if (!voice || voice.release) return;

        // Crossfade from the loop into the release point of the steady part
        const time = now();
        voice.sustain.stop(time);
        voice.release = this.createSource(voice.recording, voice.rate, {
            loop: false,
            fadeIn: this.crossfade,
            onEnded: () => {
                if (this.voices.get(frequency) === voice) this.voices.delete(frequency);
            },
        });
        voice.release.start(time, voice.recording.release);
    }

    /** Fades out whatever is sounding of a voice. */
    private silence(frequency: number): void {
        const voice = this.voices.get(frequency);
        if (!voice) return;

        // Once released, the sustain part is already fading out (and may be gone)
        (voice.release ?? voice.sustain).stop(now());
        this.voices.delete(frequency);
    }

    stopAll(): void {
        for (const frequency of [...this.voices.keys()]) this.silence(frequency);
    }
}
