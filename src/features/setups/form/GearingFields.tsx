import { useFormContext, useWatch } from "react-hook-form";
import { useId } from "react";
import type { components } from "../../../api/generated/schema";
import { Button } from "../../../shared/components/Button";
import {
  finalDriveRatio,
  formatDriveRatio,
  gearingModes,
  mstGearGroups,
  mstInternalRatio,
  type Gearing,
} from "../gearing";
import {
  gearInputs,
  gearingSelection,
  parseRatio,
  parsedGearPairs,
  parseTeeth,
} from "./gearingDraft";
import type { SetupFormValues } from "./formSchema";
import { SetupField } from "./SetupField";
import { ComponentCard } from "./ComponentCard";

export function GearingFields({
  model,
  historical,
}: {
  model: components["schemas"]["ChassisModel"] | undefined;
  historical: Gearing | null | undefined;
}) {
  const { control, setValue, clearErrors } = useFormContext<SetupFormValues>();
  const draft = useWatch({ control, name: "gearing" });
  const id = useId();
  const { mode, stock, advanced, stockRatio } = gearingSelection(
    draft,
    model,
    historical,
  );
  const internal =
    mode === "stock"
      ? stockRatio
      : mode === "custom"
        ? parseRatio(draft.customRatio)
        : mstInternalRatio(parsedGearPairs(draft) ?? {});
  const fdr = finalDriveRatio({
    pinion_teeth: parseTeeth(draft.pinion) ?? null,
    spur_teeth: parseTeeth(draft.spur) ?? null,
    internal_ratio: internal ?? null,
  });

  function changeMode(next: Gearing["mode"]) {
    if (next === "custom" && !draft.customRatio.trim() && internal != null)
      setValue("gearing.customRatio", String(internal), { shouldDirty: true });
    if (
      next === "advanced" &&
      model?.factory_gears &&
      Object.values(draft.gears).every((v) => !v.trim())
    )
      setValue("gearing.gears", gearInputs(model.factory_gears), {
        shouldDirty: true,
      });
    if (
      next === "stock" &&
      mode !== "stock" &&
      historical?.mode === "stock" &&
      model?.internal_ratio
    )
      setValue("gearing.refreshStock", true, { shouldDirty: true });
    setValue("gearing.mode", next, { shouldDirty: true });
    clearErrors(["gearing.gears", "gearing.customRatio"]);
  }

  return (
    <ComponentCard id="gearing">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <SetupField
            name="gearing.pinion"
            label="Pinion (T)"
            numeric
            integer
          />
          <SetupField name="gearing.spur" label="Spur (T)" numeric integer />
        </div>
        <fieldset>
          <legend className="font-medium">Transmission configuration</legend>
          <div className="mt-1 flex w-full rounded border">
            {(advanced
              ? (["stock", "custom", "advanced"] as const)
              : (["stock", "custom"] as const)
            ).map((value) => (
              <label key={value} className="relative min-w-0 flex-1">
                <input
                  type="radio"
                  name={id}
                  value={value}
                  className="peer sr-only"
                  checked={mode === value}
                  disabled={value === "stock" && !stock}
                  onChange={() => changeMode(value)}
                />
                <span className="block min-h-11 cursor-pointer px-1 py-3 text-center text-sm peer-checked:bg-[var(--accent)] peer-checked:text-white peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-2px]">
                  {gearingModes[value]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {mode === "custom" && (
          <SetupField
            name="gearing.customRatio"
            label="Custom internal ratio"
            numeric
          />
        )}
        {mode === "advanced" &&
          mstGearGroups.map(([group, pair]) => (
            <fieldset key={group}>
              <legend className="font-medium">{group}</legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {pair.map(([key, label]) => (
                  <SetupField
                    key={key}
                    name={`gearing.gears.${key}`}
                    label={label + " (T)"}
                    numeric
                    integer
                  />
                ))}
              </div>
            </fieldset>
          ))}
        {mode !== "custom" && (
          <RatioRow label="Internal ratio" value={internal} />
        )}
        {mode === "stock" &&
          historical?.mode === "stock" &&
          model?.internal_ratio &&
          !draft.refreshStock && (
            <Button
              type="button"
              onClick={() =>
                setValue("gearing.refreshStock", true, { shouldDirty: true })
              }
            >
              Use current factory ratio
            </Button>
          )}
        <RatioRow label="Final Drive Ratio" value={fdr} />
      </div>
    </ComponentCard>
  );
}

function RatioRow({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="shrink-0">{label}</span>
      <output
        aria-label={label}
        className="min-w-0 break-all text-right font-semibold tabular-nums"
      >
        {formatDriveRatio(value) ?? "Unavailable"}
      </output>
    </div>
  );
}
