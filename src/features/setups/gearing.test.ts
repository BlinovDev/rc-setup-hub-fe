import { expect, it } from "vitest";
import { finalDriveRatio, formatDriveRatio, mstInternalRatio } from "./gearing";

it("derives FDR from saved teeth and ratios and formats the result", () => {
  const teeth = { pinion_teeth: 24, spur_teeth: 84 };
  expect(
    formatDriveRatio(finalDriveRatio({ ...teeth, internal_ratio: 2.6 })),
  ).toBe("9.10:1");
  expect(
    formatDriveRatio(finalDriveRatio({ ...teeth, internal_ratio: 2.85 })),
  ).toBe("9.98:1");
  expect(formatDriveRatio(0.1 + 0.2)).toBe("0.30:1");
  expect(formatDriveRatio(1e22)).not.toMatch(/e\+/i);
});

it.each([null, 0, -2, 2.5, Infinity, NaN, 2147483648])(
  "does not compute FDR with invalid teeth %s",
  (pinion_teeth) => {
    expect(
      finalDriveRatio({ pinion_teeth, spur_teeth: 84, internal_ratio: 2.6 }),
    ).toBeNull();
  },
);

it.each([undefined, null, 0, -2, Infinity, NaN])(
  "does not compute FDR with invalid ratio %s",
  (internal_ratio) => {
    expect(
      finalDriveRatio({
        pinion_teeth: 24,
        spur_teeth: 84,
        internal_ratio: internal_ratio ?? null,
      }),
    ).toBeNull();
  },
);

it.each([
  [40, 13, 600 / 91, "14.39:1"],
  [42, 11, 90 / 11, "17.85:1"],
])(
  "uses verified MST teeth %i/%i at full precision",
  (big_bevel_gear, small_bevel_gear, expected, fdr) => {
    const gears = {
      gear_a: 30,
      gear_b: 28,
      tail_gear_a: 38,
      tail_gear_b: 19,
      big_bevel_gear,
      small_bevel_gear,
    };
    const ratio = mstInternalRatio(gears);
    expect(ratio).toBeCloseTo(expected, 12);
    expect(
      formatDriveRatio(
        finalDriveRatio({
          pinion_teeth: 22,
          spur_teeth: 48,
          internal_ratio: ratio,
        }),
      ),
    ).toBe(fdr);
    expect(mstInternalRatio({ ...gears, gear_b: 0 })).toBeNull();
  },
);
