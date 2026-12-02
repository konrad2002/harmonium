import {describe, it, expect} from "vitest";
import tonesCsv from "../../../public/tones.csv?raw";
import {parseCSV} from "../helper/CsvHelper.ts";
import {buildToneIndex, shiftToneByOctaves} from "./RegisterConfiguration.ts";
import {BASE_FREQUENCY} from "./Tuning.ts";

describe("BASE_FREQUENCY", () => {
    const toneIndex = buildToneIndex(parseCSV(tonesCsv, BASE_FREQUENCY));

    it("makes a-2'' sound at the measured 213.43 Hz", () => {
        expect(shiftToneByOctaves(toneIndex.get("a-2")!, 2).frequency).toBeCloseTo(213.43, 6);
    });

    it("tunes all other tones relative to it by their cents", () => {
        expect(toneIndex.get("c°")!.frequency).toBeCloseTo(32.4157, 4);
        expect(toneIndex.get("a°")!.frequency / toneIndex.get("a-2")!.frequency).toBeCloseTo(2 ** (43.2 / 1200), 10);
    });
});
