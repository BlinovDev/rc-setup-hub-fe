import { expect, it } from "vitest";
import { filterParams, readFilters } from "./filters";
import { activeBrand, activeModel } from "../setups/testUtils";
it("normalizes text and round trips filters without exposing a cursor", () => {
  const result = readFilters(
    new URLSearchParams(
      `q=%20rd2%20&brand_id=${activeBrand}&model_id=${activeModel}&cursor=secret`,
    ),
  );
  expect(result.valid).toBe(true);
  expect(result.filters).toEqual({
    q: "rd2",
    brandId: activeBrand,
    modelId: activeModel,
    motorPosition: null,
    limit: 20,
    scope: "all",
  });
  expect(filterParams(result.filters).toString()).toBe(
    `q=rd2&brand_id=${activeBrand}&model_id=${activeModel}`,
  );
  expect(
    filterParams({ q: "", brandId: null, modelId: null, limit: 20 }).toString(),
  ).toBe("");
});
it.each(["brand_id=bad", "model_id=bad", `q=${"a".repeat(101)}`, "q=%00"])(
  "rejects untrusted URL %s",
  (value) => {
    expect(readFilters(new URLSearchParams(value)).valid).toBe(false);
  },
);

it.each(["front", "rear"])(
  "round trips motor position %s and omits the cursor",
  (position) => {
    const result = readFilters(
      new URLSearchParams(`motor_position=${position}&cursor=old&q=track`),
    );
    expect(result.valid).toBe(true);
    expect(result.filters.motorPosition).toBe(position);
    expect(filterParams(result.filters).get("motor_position")).toBe(position);
    expect(filterParams(result.filters).has("cursor")).toBe(false);
    expect(
      filterParams({ ...result.filters, motorPosition: null }).has(
        "motor_position",
      ),
    ).toBe(false);
  },
);
it.each([
  "motor_position=",
  "motor_position=mid",
  "motor_position=FRONT",
  "motor_position=front&motor_position=rear",
])("rejects invalid motor URL %s", (query) => {
  expect(readFilters(new URLSearchParams(query)).valid).toBe(false);
});
