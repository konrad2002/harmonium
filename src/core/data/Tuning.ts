/**
 * Absolute pitch of the instrument. The tones CSV gives every tone in cents above c°; the
 * frequencies follow from one tone measured on the instrument: a-2'' (a-2 at 862.8 cents, two
 * octaves up) sounds at 213.43 Hz, as recorded in public/samples/sample2.wav.
 */
const REFERENCE_CENTS = 862.8 + 2 * 1200;
const REFERENCE_FREQUENCY = 213.43;

/** Frequency of c° (0 cents) in Hz, about 32.42 Hz. */
export const BASE_FREQUENCY = REFERENCE_FREQUENCY / 2 ** (REFERENCE_CENTS / 1200);
