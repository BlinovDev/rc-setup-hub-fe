import { z } from "zod";
import type { components } from "../../../api/generated/schema";
import {
  mstGearKeys,
  positiveRatio,
  validTeeth,
  type Gearing,
  type MSTGearPairs,
} from "../gearing";

export function parseTeeth(text: string): number | undefined {
  const trimmed = text.trim();
  const value = Number(trimmed);
  return /^\d+$/.test(trimmed) && validTeeth(value) ? value : undefined;
}

export function parseRatio(text: string): number | undefined {
  const trimmed = text.trim();
  if (!/^[+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(trimmed))
    return undefined;
  const value = Number(trimmed.replace(",", "."));
  return positiveRatio(value) ? value : undefined;
}

const gearStrings = z.object({
  gear_a: z.string(),
  gear_b: z.string(),
  tail_gear_a: z.string(),
  tail_gear_b: z.string(),
  big_bevel_gear: z.string(),
  small_bevel_gear: z.string(),
});

export const gearingSchema = z
  .object({
    mode: z.enum(["", "stock", "custom", "advanced"]),
    pinion: z.string(),
    spur: z.string(),
    customRatio: z.string(),
    gears: gearStrings,
    refreshStock: z.boolean(),
  })
  .superRefine((draft, ctx) => {
    for (const key of ["pinion", "spur"] as const) {
      if (draft[key].trim() && parseTeeth(draft[key]) === undefined)
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "Enter a positive whole tooth count.",
        });
    }
    if (
      draft.mode === "custom" &&
      draft.customRatio.trim() &&
      parseRatio(draft.customRatio) === undefined
    )
      ctx.addIssue({
        code: "custom",
        path: ["customRatio"],
        message: "Enter a finite ratio greater than zero.",
      });
    if (draft.mode === "advanced")
      for (const key of mstGearKeys) {
        if (parseTeeth(draft.gears[key]) === undefined)
          ctx.addIssue({
            code: "custom",
            path: ["gears", key],
            message: "Enter a positive whole tooth count.",
          });
      }
  });

export type GearingDraft = z.infer<typeof gearingSchema>;
type Model = components["schemas"]["ChassisModel"];

export function gearInputs(value?: MSTGearPairs | null): GearingDraft["gears"] {
  return {
    gear_a: String(value?.gear_a ?? ""),
    gear_b: String(value?.gear_b ?? ""),
    tail_gear_a: String(value?.tail_gear_a ?? ""),
    tail_gear_b: String(value?.tail_gear_b ?? ""),
    big_bevel_gear: String(value?.big_bevel_gear ?? ""),
    small_bevel_gear: String(value?.small_bevel_gear ?? ""),
  };
}

export function gearingToDraft(saved?: Gearing | null): GearingDraft {
  return {
    pinion: String(saved?.pinion_teeth ?? ""),
    spur: String(saved?.spur_teeth ?? ""),
    mode: saved?.mode ?? "",
    customRatio:
      saved?.mode === "custom" ? String(saved.internal_ratio ?? "") : "",
    gears: gearInputs(saved?.internal_gears),
    refreshStock: false,
  };
}

export function parsedGearPairs(draft: GearingDraft): MSTGearPairs | undefined {
  const {
    gear_a: a,
    gear_b: b,
    tail_gear_a: ta,
    tail_gear_b: tb,
    big_bevel_gear: big,
    small_bevel_gear: small,
  } = draft.gears;
  const gear_a = parseTeeth(a),
    gear_b = parseTeeth(b),
    tail_gear_a = parseTeeth(ta),
    tail_gear_b = parseTeeth(tb),
    big_bevel_gear = parseTeeth(big),
    small_bevel_gear = parseTeeth(small);
  if (
    !gear_a ||
    !gear_b ||
    !tail_gear_a ||
    !tail_gear_b ||
    !big_bevel_gear ||
    !small_bevel_gear
  )
    return undefined;
  return {
    gear_a,
    gear_b,
    tail_gear_a,
    tail_gear_b,
    big_bevel_gear,
    small_bevel_gear,
  };
}

export function gearingSelection(
  draft: GearingDraft,
  model: Model | undefined,
  historical?: Gearing | null,
) {
  const stock =
    positiveRatio(model?.internal_ratio) || historical?.mode === "stock";
  const advanced =
    model?.transmission_type === "mst_three_stage" ||
    historical?.mode === "advanced";
  const mode =
    draft.mode === "custom" ||
    (draft.mode === "stock" && stock) ||
    (draft.mode === "advanced" && advanced)
      ? draft.mode
      : stock
        ? "stock"
        : "custom";
  const stockRatio =
    historical?.mode === "stock" && !draft.refreshStock
      ? historical.internal_ratio
      : model?.internal_ratio;
  return { mode, stock, advanced, stockRatio };
}

export function serializeGearing(draft: GearingDraft): Gearing | undefined {
  const mode = draft.mode || "custom";
  const pinion = parseTeeth(draft.pinion),
    spur = parseTeeth(draft.spur);
  const ratio = mode === "custom" ? parseRatio(draft.customRatio) : undefined;
  const gears = mode === "advanced" ? parsedGearPairs(draft) : undefined;
  if (
    pinion === undefined &&
    spur === undefined &&
    ratio === undefined &&
    !gears &&
    !draft.mode
  )
    return undefined;
  // Auto modes are materialized by the form only for configured data.
  return {
    mode,
    ...(pinion !== undefined && { pinion_teeth: pinion }),
    ...(spur !== undefined && { spur_teeth: spur }),
    ...(ratio !== undefined && { internal_ratio: ratio }),
    ...(gears && {
      transmission_type: "mst_three_stage",
      internal_gears: gears,
    }),
  };
}
