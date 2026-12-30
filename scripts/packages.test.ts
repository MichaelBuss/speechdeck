import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { packageDirs } from "./packages.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("packageDirs lists every packages/* dir that has a package.json, in publish order", () => {
  const found = readdirSync(join(root, "packages")).filter((name) =>
    existsSync(join(root, "packages", name, "package.json")),
  );
  expect([...packageDirs].sort()).toEqual([...found].sort());
  expect(packageDirs).toEqual(["core", "themes", "vite", "create", "solid"]);
});
