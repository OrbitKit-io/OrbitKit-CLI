import { test } from "node:test";
import assert from "node:assert/strict";
import { apiError, runCli } from "./harness";

test("unpublish posts to the app's unpublish route, with no body and no prompt", async () => {
  const run = await runCli(["unpublish", "app-a"], { "POST /api/apps/app-a/unpublish": { body: { published: false } } });
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests, [{ method: "POST", path: "/api/apps/app-a/unpublish", body: undefined }]);
});

test("unpublish takes the app from ORBITKIT_APP_ID and prints the answer with --json", async () => {
  const run = await runCli(
    ["--json", "unpublish"],
    { "POST /api/apps/app-b/unpublish": { body: { published: false } } },
    { ORBITKIT_APP_ID: "app-b" }
  );
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests.map((r) => r.path), ["/api/apps/app-b/unpublish"]);
  assert.deepEqual(JSON.parse(run.stdout), { published: false });
});

test("deploy refused for the site limit names the tier to move to", async () => {
  const run = await runCli(["deploy", "app-a"], {
    "POST /api/apps/app-a/deploy": apiError(402, "SITE_LIMIT_REACHED", [
      { reason: "site_limit_reached", tier: "indie", siteLimit: 5, publishedSites: 5, upgradeTo: "studio" },
    ]),
  });
  assert.equal(run.code, 1);
  assert.ok(run.stderr.includes("SITE_LIMIT_REACHED"));
  assert.ok(run.stderr.includes("orbitkit plan change studio"));
});

test("deploy refused for the site limit with no tier and no upgradeTo names no plan change", async () => {
  const run = await runCli(["deploy", "app-a"], {
    "POST /api/apps/app-a/deploy": apiError(402, "SITE_LIMIT_REACHED", [
      { reason: "site_limit_reached", tier: null, siteLimit: 0, publishedSites: 1, upgradeTo: null },
    ]),
  });
  assert.equal(run.code, 1);
  assert.ok(run.stderr.includes("SITE_LIMIT_REACHED"));
  assert.ok(!run.stderr.includes("plan change"));
});
