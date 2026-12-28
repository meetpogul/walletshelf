// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { listBuildAssets } from "../build-assets";

describe("listBuildAssets", () => {
  let dir = "";

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("lists scripts, styles and fonts at their served addresses", async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "assets-"));
    await mkdir(path.join(dir, "chunks"));
    await mkdir(path.join(dir, "media"));
    for (const file of [
      "chunks/b.js",
      "chunks/a.css",
      "chunks/a.js.map",
      "media/font.woff2",
    ]) {
      await writeFile(path.join(dir, file), "");
    }

    expect(await listBuildAssets(dir)).toEqual([
      "/_next/static/chunks/a.css",
      "/_next/static/chunks/b.js",
      "/_next/static/media/font.woff2",
    ]);
  });

  it("lists nothing when there is no build", async () => {
    expect(await listBuildAssets(path.join(os.tmpdir(), "no-build"))).toEqual(
      [],
    );
  });
});
