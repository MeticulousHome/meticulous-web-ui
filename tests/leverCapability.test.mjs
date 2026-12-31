import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/lib/leverCapability.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const {
  MIN_PISTON_POSITION_FIRMWARE,
  supportsLeverFirmware,
  getLeverCapability,
} = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);

test("supportsLeverFirmware matches backend MIN_PISTON_POSITION_FIRMWARE (0.2.24-319)", () => {
  assert.equal(MIN_PISTON_POSITION_FIRMWARE, "0.2.24-319");

  assert.equal(supportsLeverFirmware(null), false);
  assert.equal(supportsLeverFirmware(undefined), false);
  assert.equal(supportsLeverFirmware(""), false);
  assert.equal(supportsLeverFirmware("unknown"), false);

  assert.equal(supportsLeverFirmware("0.2.23"), false);
  assert.equal(supportsLeverFirmware("0.2.24"), false);
  assert.equal(supportsLeverFirmware("0.2.24-rc1"), false);
  assert.equal(supportsLeverFirmware("0.2.24-318"), false);
  assert.equal(supportsLeverFirmware("0.2.24-318-g1234abcd"), false);

  assert.equal(supportsLeverFirmware("0.2.24-319"), true);
  assert.equal(supportsLeverFirmware("v0.2.24-319"), true);
  assert.equal(supportsLeverFirmware("0.2.24-320-gabcdef"), true);
  assert.equal(supportsLeverFirmware("0.2.25"), true);
  assert.equal(supportsLeverFirmware("0.3.0"), true);
  assert.equal(supportsLeverFirmware("1.0.0"), true);
});

test("getLeverCapability surfaces reason when unsupported or unknown", () => {
  const supported = getLeverCapability("0.2.25");
  assert.equal(supported.supported, true);
  assert.equal(supported.runningFirmware, "0.2.25");
  assert.equal(supported.reason, undefined);

  const oldFw = getLeverCapability("0.2.24-318");
  assert.equal(oldFw.supported, false);
  assert.equal(oldFw.runningFirmware, "0.2.24-318");
  assert.match(oldFw.reason ?? "", /0\.2\.24-319/);

  const unknownFw = getLeverCapability(null);
  assert.equal(unknownFw.supported, false);
  assert.equal(unknownFw.runningFirmware, null);
  assert.match(unknownFw.reason ?? "", /0\.2\.24-319/);
});
