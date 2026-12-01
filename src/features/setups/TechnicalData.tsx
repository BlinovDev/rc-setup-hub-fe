import {
  finalDriveRatio,
  formatDriveRatio,
  gearingModes,
  mstGearGroups,
  type Gearing,
} from "./gearing";
import {
  technicalSections,
  type TechnicalValue,
  type TechnicalProps,
} from "./technicalSections";
import { WeightDistributionView } from "./WeightDistributionView";
import { calculateWeightDistribution } from "./weightDistribution";
function Values({
  title,
  values,
}: {
  title: string;
  values: TechnicalValue[];
}) {
  const present = values.filter(
    ([, value, , showMissing]) =>
      showMissing || (value !== undefined && value !== null),
  );
  if (!present.length) return null;
  return (
    <section className="technical-panel">
      <h3 className="font-semibold">{title}</h3>
      <dl className="technical-values">
        {present.map(([label, value], index) => (
          <div key={index}>
            <dt>{label}:</dt>
            <dd className="whitespace-pre-wrap">{value ?? "Not specified"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function GearingView({ gearing }: { gearing: Gearing }) {
  const teeth = (value: number | null | undefined) =>
    value == null ? null : `${value}T`;
  const values: TechnicalValue[] = [
    ["Pinion", teeth(gearing.pinion_teeth), undefined, true],
    ["Spur", teeth(gearing.spur_teeth), undefined, true],
    [
      "Internal ratio",
      formatDriveRatio(gearing.internal_ratio),
      undefined,
      true,
    ],
    ["Transmission", gearingModes[gearing.mode]],
  ];
  if (gearing.mode === "advanced" && gearing.internal_gears) {
    const gears = gearing.internal_gears;
    for (const [, pair] of mstGearGroups)
      for (const [key, label] of pair) values.push([label, teeth(gears[key])]);
  }
  values.push([
    "Final Drive Ratio",
    formatDriveRatio(finalDriveRatio(gearing)),
    undefined,
    true,
  ]);
  return <Values title="Gearing" values={values} />;
}

export function TechnicalData(props: TechnicalProps) {
  const sections = technicalSections(props);
  const hasData =
    !!props.data.gearing ||
    Boolean(calculateWeightDistribution(props.data.weight_distribution)) ||
    sections.some((section) =>
      section.values.some(
        ([, value, , showMissing, key]) =>
          value != null || (showMissing && !key),
      ),
    );
  return (
    <>
      {!hasData && <p>No technical setup data yet.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <WeightDistributionView
          value={props.data.weight_distribution ?? null}
        />
        {props.data.gearing && <GearingView gearing={props.data.gearing} />}
        {sections.map((section) => (
          <Values key={section.title} {...section} />
        ))}
      </div>
    </>
  );
}
