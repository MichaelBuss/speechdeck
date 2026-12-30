import assert from "node:assert/strict";
import { test } from "vitest";
import {
  bootstrapNeedsPublish,
  isNpmAlreadyPublished,
  isNpmSetupError,
  npmSetupInstructions,
  pinManifest,
  planRelease,
  releaseCli,
  workspaceSpec,
} from "./release.ts";

test("a version npm does not have yet is published", () => {
  assert.deepEqual(planRelease({ version: "0.2.0", npmVersions: ["0.1.5"] }), { npm: true });
});

test("a version already on npm is not re-published", () => {
  assert.deepEqual(planRelease({ version: "0.2.0", npmVersions: ["0.2.0"] }), { npm: false });
});

test("registry rejections that a human must fix count as setup errors", () => {
  assert.equal(isNpmSetupError("npm error 404 Not Found - Package name not found"), true);
  assert.equal(
    isNpmSetupError("npm error 403 Forbidden - You do not have permission to publish"),
    true,
  );
  assert.equal(isNpmSetupError("npm error code ENEEDAUTH"), true);
  assert.equal(isNpmSetupError("npm error 402 Payment Required"), true);
});

test("transient npm failures are not setup errors", () => {
  assert.equal(isNpmSetupError("npm error network ECONNRESET"), false);
  assert.equal(isNpmSetupError("npm error ETIMEDOUT"), false);
  assert.equal(isNpmSetupError("npm error 500 Internal Server Error"), false);
});

test("an already-published race is recognized, not misread as a setup problem", () => {
  const stderr =
    "npm error 409 Conflict - Cannot publish over the previously published versions: 0.2.0.";
  assert.equal(isNpmAlreadyPublished(stderr), true);
  assert.equal(isNpmSetupError(stderr), false);
});

test("the setup instructions name the scope, trusted publishing, and the re-run", () => {
  const text = npmSetupInstructions("@speechdeck/core", "0.2.0");
  assert.match(text, /npmjs\.com/);
  assert.match(text, /@speechdeck/);
  assert.match(text, /trusted publishing/i);
  assert.match(text, /re-run/i);
});

test("a sibling dep is pinned to a caret range", () => {
  assert.equal(workspaceSpec("0.2.0"), "^0.2.0");
});

const manifest = JSON.stringify(
  {
    name: "@speechdeck/vite",
    version: "0.2.0",
    exports: { ".": "./src/index.ts" },
    dependencies: { "@speechdeck/core": "workspace:*", shiki: "^3.23.0" },
    peerDependencies: { vite: "^8.0.0" },
    devDependencies: { vite: "^8.2.2" },
  },
  null,
  2,
).concat("\n");

const versionsByName = new Map([["@speechdeck/core", "0.2.0"]]);

test("pinning rewrites only workspace: deps and preserves the rest", () => {
  const pinned = JSON.parse(pinManifest(manifest, versionsByName)) as {
    dependencies: Record<string, string>;
    peerDependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  assert.equal(pinned.dependencies["@speechdeck/core"], "^0.2.0");
  assert.equal(pinned.dependencies.shiki, "^3.23.0");
  assert.equal(pinned.peerDependencies.vite, "^8.0.0");
  assert.equal(pinned.devDependencies.vite, "^8.2.2");
});

test("a manifest without workspace deps passes through byte-for-byte", () => {
  const plain = manifest.replaceAll('"workspace:*"', '"^0.2.0"');
  assert.equal(pinManifest(plain, versionsByName), plain);
});

test("unknown or combined flags are refused before anything runs", async () => {
  const capture = captureStderr();
  try {
    assert.equal(await releaseCli(["--help"]), 1);
    assert.equal(await releaseCli(["--dry-run", "--bootstrap"]), 1);
    assert.equal(await releaseCli(["publish"]), 1);
    assert.match(capture.read(), /Unknown arguments/);
  } finally {
    capture.restore();
  }
});

test("bootstrap skips versions the registry already has, publishes the rest", () => {
  assert.equal(bootstrapNeedsPublish("0.0.1", ["0.0.1"]), false);
  assert.equal(bootstrapNeedsPublish("0.0.2", ["0.0.1"]), true);
  assert.equal(bootstrapNeedsPublish("0.0.1", []), true);
  // An unreadable registry must not silently skip the package.
  assert.equal(bootstrapNeedsPublish("0.0.1", undefined), true);
});

function captureStderr() {
  const chunks: string[] = [];
  const original = process.stderr.write.bind(process.stderr);
  process.stderr.write = ((chunk: string) => {
    chunks.push(chunk);
    return true;
  }) as typeof process.stderr.write;
  return {
    read: () => chunks.join(""),
    restore: () => {
      process.stderr.write = original as typeof process.stderr.write;
    },
  };
}
