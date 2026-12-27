import path from "node:path";

import { listBuildAssets } from "@/platform/pwa/build-assets";

// Written once while the app is built, so it always matches the build.
export const dynamic = "force-static";

export async function GET() {
  const staticDir = path.join(process.cwd(), ".next", "static");

  return Response.json({ assets: await listBuildAssets(staticDir) });
}
