import type { components } from "../../api/generated/schema";

type Schemas = components["schemas"];
export type Gearing = Schemas["Gearing"];
export type MSTGearPairs = Schemas["MSTGearPairs"];
export const gearingModes = {
  stock: "Stock",
  custom: "Custom",
  advanced: "Advanced",
} as const;

export const mstGearGroups = [
  [
    "Gearbox",
    [
      ["gear_b", "Gear B (driving)"],
      ["gear_a", "Gear A (driven)"],
    ],
  ],
  [
    "Tail gears",
    [
      ["tail_gear_b", "Tail gear B (driving)"],
      ["tail_gear_a", "Tail gear A (driven)"],
    ],
  ],
  [
    "Differential gears",
    [
      ["small_bevel_gear", "Small bevel gear (driving)"],
      ["big_bevel_gear", "Big bevel gear (driven)"],
    ],
  ],
] as const;
export const mstGearKeys = mstGearGroups.flatMap(([, pair]) =>
  pair.map(([key]) => key),
);

export function positiveRatio(
  value: number | null | undefined,
): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function validTeeth(value: number | null | undefined): value is number {
  return positiveRatio(value) && Number.isInteger(value) && value <= 2147483647;
}

export function mstInternalRatio(gears: Partial<MSTGearPairs>): number | null {
  const {
    gear_a: a,
    gear_b: b,
    tail_gear_a: ta,
    tail_gear_b: tb,
    big_bevel_gear: big,
    small_bevel_gear: small,
  } = gears;
  if (
    !validTeeth(a) ||
    !validTeeth(b) ||
    !validTeeth(ta) ||
    !validTeeth(tb) ||
    !validTeeth(big) ||
    !validTeeth(small)
  )
    return null;
  return (a / b) * (ta / tb) * (big / small);
}

export function finalDriveRatio(
  gearing?: Pick<
    Gearing,
    "pinion_teeth" | "spur_teeth" | "internal_ratio"
  > | null,
): number | null {
  if (
    !gearing ||
    !validTeeth(gearing.pinion_teeth) ||
    !validTeeth(gearing.spur_teeth) ||
    !positiveRatio(gearing.internal_ratio)
  )
    return null;
  const ratio =
    (gearing.spur_teeth / gearing.pinion_teeth) * gearing.internal_ratio;
  return positiveRatio(ratio) ? ratio : null;
}

const ratioFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});
export function formatDriveRatio(
  value: number | null | undefined,
): string | null {
  return positiveRatio(value) ? ratioFormat.format(value) + ":1" : null;
}
