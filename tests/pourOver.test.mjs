import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Use the project's compiler so this also runs on CI's Node 20.
const source = readFileSync(
  new URL("../src/lib/pourOver.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const {
  filterPourOverProfiles,
  formatApiErrorData,
  formatBrewTime,
  formatBrewTimeRange,
  formatPourPattern,
  formatRatio,
  isPourOverProfile,
  pourOverImageUrl,
  sanitizeProfileFilename,
} = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);

test("detects pour-over profiles by brew_type without matching espresso profiles", () => {
  assert.equal(
    isPourOverProfile({ brew_type: "pour_over", name: "V60" }),
    true,
  );
  assert.equal(
    isPourOverProfile({ brew_type: "espresso", name: "Lever" }),
    false,
  );
  assert.equal(isPourOverProfile({ name: "Simple" }), false);
  assert.equal(isPourOverProfile(null), false);
});

test("builds encoded pour-over image URLs", () => {
  assert.equal(
    pourOverImageUrl(
      "http://192.168.10.142",
      "4b6e4078-21e0-4f0b-a627-54e59668e731",
    ),
    "http://192.168.10.142/api/v1/pour-over/profile/image/4b6e4078-21e0-4f0b-a627-54e59668e731",
  );
});

test("formats brew times, ranges, ratios, and pour patterns", () => {
  assert.equal(formatBrewTime(0), "0:00");
  assert.equal(formatBrewTime(65), "1:05");
  assert.equal(formatBrewTimeRange(150, 180), "2:30–3:00");
  assert.equal(formatBrewTimeRange(150, 150), "2:30");
  assert.equal(formatBrewTimeRange(150), "2:30");
  assert.equal(formatRatio(15, 250), "1:16.7");
  assert.equal(formatRatio(15, 240), "1:16");
  assert.equal(formatRatio(0, 250), "—");
  assert.equal(formatPourPattern("spiral_out"), "Spiral out");
  assert.equal(formatPourPattern("concentric_rings"), "Concentric rings");
  assert.equal(formatPourPattern(undefined), null);
});

test("formats 422 pour-over validation details and falls back to error/description", () => {
  assert.equal(
    formatApiErrorData({
      status: "error",
      error: "Invalid Pour Over profile",
      details: [
        {
          path: "stages[0].pour.flow_rate_g_s",
          message: "must match water_g / duration_s",
          code: "consistency",
        },
        {
          path: "recipe.total_water_g",
          message: "must equal the sum of all pours",
          code: "consistency",
        },
      ],
    }),
    "stages[0].pour.flow_rate_g_s: must match water_g / duration_s (+1 more)",
  );
  assert.equal(
    formatApiErrorData({ error: "Pour Over profile limit reached" }),
    "Pour Over profile limit reached",
  );
  assert.equal(
    formatApiErrorData({ description: "Machine busy" }),
    "Machine busy",
  );
});

test("filters pour-over profiles by name, author, description, or brewer", () => {
  const sample = [
    {
      name: "Lance 2 pour",
      author: "Meticulous Community",
      display: { shortDescription: "Two smaller pours then main pour." },
      recipe: { brewer: { name: "Hario V60" } },
    },
    {
      name: "DAK Filter",
      author: "Meticulous",
      display: { shortDescription: "Slow low pour to 250 g." },
      recipe: { brewer: { name: "Origami" } },
    },
  ];
  assert.equal(filterPourOverProfiles(sample, "").length, 2);
  assert.deepEqual(
    filterPourOverProfiles(sample, "v60").map((p) => p.name),
    ["Lance 2 pour"],
  );
  assert.deepEqual(
    filterPourOverProfiles(sample, "slow low").map((p) => p.name),
    ["DAK Filter"],
  );
});

test("sanitizes filenames for profile JSON exports", () => {
  assert.equal(sanitizeProfileFilename("Roy's GoTo V60"), "Roys GoTo V60.json");
  assert.equal(sanitizeProfileFilename("///"), "profile.json");
});
