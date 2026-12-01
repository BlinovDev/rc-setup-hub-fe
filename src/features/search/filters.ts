import type { components } from "../../api/generated/schema";
type MotorPosition = NonNullable<
  components["schemas"]["ChassisModel"]["motor_position"]
>;
import type { SetupScope } from "./SetupPresets";
export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function readFilters(params: URLSearchParams) {
  const scope = params.get("scope") ?? "all";
  const q = (params.get("q") ?? "").trim();
  const brandId = params.get("brand_id") || null;
  const motorPosition = params.get("motor_position");
  const modelId = params.get("model_id") || null;
  return {
    filters: {
      q,
      brandId,
      modelId,
      motorPosition: motorPosition as MotorPosition | null,
      limit: 20,
      scope: scope as SetupScope,
    },
    valid:
      params.getAll("motor_position").length <= 1 &&
      (motorPosition === null ||
        motorPosition === "front" ||
        motorPosition === "rear") &&
      ["all", "mine", "friends"].includes(scope) &&
      q.length <= 100 &&
      !q.includes("\0") &&
      (!brandId || isUuid(brandId)) &&
      (!modelId || isUuid(modelId)),
  };
}
export type DiscoveryFilters = Omit<
  ReturnType<typeof readFilters>["filters"],
  "scope" | "motorPosition"
> & { scope?: SetupScope; motorPosition?: MotorPosition | null };
export function filterParams(filters: DiscoveryFilters) {
  const params = new URLSearchParams();
  if (filters.scope && filters.scope !== "all")
    params.set("scope", filters.scope);
  if (filters.q) params.set("q", filters.q);
  if (filters.brandId) params.set("brand_id", filters.brandId);
  if (filters.modelId) params.set("model_id", filters.modelId);
  if (filters.motorPosition)
    params.set("motor_position", filters.motorPosition);
  return params;
}
