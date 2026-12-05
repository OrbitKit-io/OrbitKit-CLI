import { test } from "node:test";
import assert from "node:assert/strict";
import { publishStatus } from "../src/commands/overview";
import { runCli } from "./harness";

const DEPLOYED_AT = Date.UTC(2026, 11, 1);

/** An app overview as the API answers it. */
function overview(published: boolean, state: "never" | "current" | "changes") {
  const deployed = state !== "never";
  return {
    appId: "app-a",
    appName: "Weather",
    slug: "weather",
    published,
    stores: ["apple"],
    capabilities: [{ id: "privacy-policy", store: "both", status: "done" }],
    deploy: { state, deployedAt: deployed ? DEPLOYED_AT : null, publishable: true, reviewPending: false, missing: [] },
    live: published && deployed
      ? { baseUrl: "https://sites.orbitkit.io/weather", urls: { privacy: "https://sites.orbitkit.io/weather/privacy" } }
      : null,
  };
}

test("overview status: published only when the API says so; the deploy state only tells changes apart", () => {
  assert.equal(publishStatus(overview(false, "never")), "never");
  assert.equal(publishStatus(overview(false, "current")), "offline");
  assert.equal(publishStatus(overview(false, "changes")), "offline");
  assert.equal(publishStatus(overview(true, "current")), "current");
  assert.equal(publishStatus(overview(true, "changes")), "changes");
});

test("overview prints another status line for an app taken offline than for a live one", async () => {
  const statusLine = async (published: boolean) => {
    const run = await runCli(["overview", "app-a"], { "GET /api/apps/app-a/overview": { body: overview(published, "current") } });
    assert.equal(run.code, 0);
    return run.stdout.split("\n")[1];
  };
  assert.notEqual(await statusLine(false), await statusLine(true));
});
