import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";
import { apiUrl } from "../../../api/config";
import { server } from "../../../test/server";
import { testSetup } from "../testFixtures";
import { activeBrand, activeModel } from "../testUtils";
import { SetupForm } from "./SetupForm";
import type { SetupFormValues } from "./formSchema";
import { serializePatch } from "./serialization";
import { TechnicalData } from "../TechnicalData";

const factory = {
  gear_a: 30,
  gear_b: 28,
  tail_gear_a: 38,
  tail_gear_b: 19,
  big_bevel_gear: 40,
  small_bevel_gear: 13,
};

function openGearing() {
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Setup sections" }),
    ).getByRole("button", { name: "Gearing" }),
  );
  return within(
    screen.getByRole("group", { name: "Transmission configuration" }),
  );
}

it("prefills verified advanced defaults, preserves mode drafts and serializes only the active configuration", async () => {
  const save = vi.fn<(values: SetupFormValues) => Promise<boolean>>(
    async () => false,
  );
  const user = userEvent.setup();
  server.use(
    http.get(`${apiUrl}/api/v1/chassis/brands/${activeBrand}/models`, () =>
      HttpResponse.json([
        {
          id: activeModel,
          name: "Model",
          internal_ratio: 2.6,
          transmission_type: "mst_three_stage",
          factory_gears: factory,
        },
      ]),
    ),
  );
  const setup = {
    ...testSetup,
    chassis_model_id: activeModel,
    chassis: { ...testSetup.chassis, brand_id: activeBrand },
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SetupForm setup={setup} pending={false} onSave={save} />
    </QueryClientProvider>,
  );
  const modes = openGearing();
  await waitFor(() =>
    expect(modes.getByRole("radio", { name: "Stock" })).toBeChecked(),
  );
  expect(modes.getAllByRole("radio")).toHaveLength(3);
  await user.type(screen.getByLabelText("Pinion (T)"), "24");
  await user.type(screen.getByLabelText("Spur (T)"), "84");
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "9.10:1",
  );
  await user.click(modes.getByRole("radio", { name: "Custom" }));
  const custom = screen.getByLabelText("Custom internal ratio");
  expect(custom).toHaveValue("2.6");
  await user.clear(custom);
  await user.type(custom, "2,85");
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "9.98:1",
  );
  await user.click(modes.getByRole("radio", { name: "Advanced" }));
  const driven = screen.getByLabelText("Gear A (driven) (T)");
  expect(driven).toHaveValue("30");
  await user.clear(driven);
  await user.type(driven, "32");
  await user.click(modes.getByRole("radio", { name: "Custom" }));
  expect(custom).toHaveValue("2,85");
  await user.click(modes.getByRole("radio", { name: "Advanced" }));
  expect(driven).toHaveValue("32");
  await user.click(modes.getByRole("radio", { name: "Custom" }));
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(serializePatch(save.mock.calls[0]![0]).data?.gearing).toEqual({
    mode: "custom",
    pinion_teeth: 24,
    spur_teeth: 84,
    internal_ratio: 2.85,
  });
  expect(
    modes
      .getAllByRole("radio")
      .filter((radio) => (radio as HTMLInputElement).checked),
  ).toHaveLength(1);
});

it("shows the saved stock value until explicitly refreshed and can remove gearing alone", async () => {
  const save = vi.fn<(values: SetupFormValues) => Promise<boolean>>(
    async () => false,
  );
  const user = userEvent.setup();
  server.use(
    http.get(`${apiUrl}/api/v1/chassis/brands/${activeBrand}/models`, () =>
      HttpResponse.json([
        {
          id: activeModel,
          name: "Model",
          internal_ratio: 3,
          transmission_type: "standard",
        },
      ]),
    ),
  );
  const setup = {
    ...testSetup,
    chassis_model_id: activeModel,
    chassis: { ...testSetup.chassis, brand_id: activeBrand },
    data: {
      ...testSetup.data,
      gearing: {
        mode: "stock" as const,
        pinion_teeth: 24,
        spur_teeth: 84,
        internal_ratio: 2.6,
      },
    },
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SetupForm setup={setup} pending={false} onSave={save} />
    </QueryClientProvider>,
  );
  const modes = openGearing();
  expect(modes.getAllByRole("radio")).toHaveLength(2);
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "9.10:1",
  );
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(serializePatch(save.mock.calls[0]![0])).not.toHaveProperty(
    "refresh_stock_gearing",
  );
  await user.click(
    await screen.findByRole("button", { name: "Use current factory ratio" }),
  );
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "10.50:1",
  );
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(serializePatch(save.mock.calls[1]![0]).refresh_stock_gearing).toBe(
    true,
  );
  await user.click(screen.getByRole("button", { name: "Remove Gearing" }));
  await user.click(
    screen.getByRole("button", { name: "Confirm remove Gearing" }),
  );
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(serializePatch(save.mock.calls[2]![0]).data?.gearing).toBeUndefined();
});

it("defaults custom chassis to Custom and rejects an invalid draft before saving", async () => {
  const save = vi.fn<(values: SetupFormValues) => Promise<boolean>>(
    async () => false,
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SetupForm
        setup={{ ...testSetup, chassis_model_id: null, chassis: null }}
        pending={false}
        onSave={save}
      />
    </QueryClientProvider>,
  );
  const modes = openGearing();
  expect(modes.getByRole("radio", { name: "Stock" })).toBeDisabled();
  expect(modes.getByRole("radio", { name: "Custom" })).toBeChecked();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Pinion (T)"), "2.5");
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(
    screen.getAllByText(/positive whole tooth count/).length,
  ).toBeGreaterThan(0);
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "Unavailable",
  );
});

it("renders detail using the same display precision without showing hidden mode data", () => {
  render(
    <TechnicalData
      data={{
        gearing: {
          mode: "stock",
          pinion_teeth: 24,
          spur_teeth: 84,
          internal_ratio: 2.6,
        },
      }}
    />,
  );
  expect(screen.getByText("24T")).toBeVisible();
  expect(screen.getByText("2.60:1")).toBeVisible();
  expect(screen.getByText("9.10:1")).toBeVisible();
  expect(screen.queryByText(/Gear B/)).toBeNull();
});

it("does not carry a stock snapshot to another chassis", async () => {
  const save = vi.fn<(values: SetupFormValues) => Promise<boolean>>(
    async () => false,
  );
  const user = userEvent.setup();
  const nextId = "22222222-2222-4222-8222-222222222222";
  server.use(
    http.get(`${apiUrl}/api/v1/chassis/brands`, () =>
      HttpResponse.json([{ id: activeBrand, name: "Brand" }]),
    ),
    http.get(`${apiUrl}/api/v1/chassis/brands/${activeBrand}/models`, () =>
      HttpResponse.json([
        { id: activeModel, name: "Original", internal_ratio: 3 },
        { id: nextId, name: "New model", internal_ratio: 4.25 },
      ]),
    ),
  );
  const setup = {
    ...testSetup,
    chassis_model_id: activeModel,
    chassis: { ...testSetup.chassis, brand_id: activeBrand },
    data: {
      ...testSetup.data,
      gearing: {
        mode: "stock" as const,
        pinion_teeth: 24,
        spur_teeth: 84,
        internal_ratio: 2.6,
      },
    },
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SetupForm setup={setup} pending={false} onSave={save} />
    </QueryClientProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Change chassis" }));
  await screen.findByRole("option", { name: "Brand" });
  await user.selectOptions(screen.getByLabelText("Brand"), activeBrand);
  await screen.findByRole("option", { name: "New model" });
  await user.selectOptions(screen.getByLabelText("Model"), nextId);
  openGearing();
  expect(screen.getByLabelText("Final Drive Ratio")).toHaveTextContent(
    "14.88:1",
  );
  await user.click(screen.getByRole("button", { name: "Save setup" }));
  expect(serializePatch(save.mock.calls[0]![0])).toMatchObject({
    chassis_model_id: nextId,
    data: { gearing: { mode: "stock", pinion_teeth: 24, spur_teeth: 84 } },
  });
  expect(
    serializePatch(save.mock.calls[0]![0]).data?.gearing,
  ).not.toHaveProperty("internal_ratio");
});
