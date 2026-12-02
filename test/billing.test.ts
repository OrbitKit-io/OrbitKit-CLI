import { test } from "node:test";
import assert from "node:assert/strict";
import { apiError, runCli } from "./harness";

const CHECKOUT = { url: "https://checkout.stripe.com/c/pay/cs_test_tiers", expiresAt: 1767225600 };
const CHECKOUT_ROUTE = { "POST /api/checkout-session": { body: CHECKOUT } };

test("subscribe --tier asks for an account-level Checkout link and prints it", async () => {
  const run = await runCli(["subscribe", "--tier", "studio"], CHECKOUT_ROUTE);
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests, [{ method: "POST", path: "/api/checkout-session", body: { tier: "studio", plan: "yearly" } }]);
  assert.ok(run.stdout.includes(CHECKOUT.url));
});

test("subscribe --plan sends the billing period", async () => {
  const run = await runCli(["--json", "subscribe", "--tier", "agency", "--plan", "monthly"], CHECKOUT_ROUTE);
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests.map((r) => r.body), [{ tier: "agency", plan: "monthly" }]);
  assert.deepEqual(JSON.parse(run.stdout), CHECKOUT);
});

test("subscribe without a known tier and period sends nothing", async () => {
  for (const args of [["subscribe"], ["subscribe", "--tier", "gold"], ["subscribe", "--tier", "indie", "--plan", "weekly"]]) {
    const run = await runCli(args, CHECKOUT_ROUTE);
    assert.notEqual(run.code, 0, args.join(" "));
    assert.deepEqual(run.requests, [], args.join(" "));
  }
});

const CHANGED = { tier: "indie", planType: "yearly", siteLimit: 5, currentPeriodEnd: 1767225600, takenOffline: ["app-a", "app-b"] };

test("plan change --take-offline sends the tier and the apps to take offline", async () => {
  const run = await runCli(["--json", "plan", "change", "indie", "--take-offline", "app-a", "app-b"], {
    "POST /api/change-plan": { body: CHANGED },
  });
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests, [
    { method: "POST", path: "/api/change-plan", body: { tier: "indie", takeOffline: ["app-a", "app-b"] } },
  ]);
  assert.deepEqual(JSON.parse(run.stdout).takenOffline, ["app-a", "app-b"]);
});

test("plan change sends only what is given: a period, or a tier and a period in either order", async () => {
  const routes = { "POST /api/change-plan": { body: { ...CHANGED, takenOffline: [] } } };
  const periodOnly = await runCli(["plan", "change", "yearly"], routes);
  assert.equal(periodOnly.code, 0);
  assert.deepEqual(periodOnly.requests.map((r) => r.body), [{ plan: "yearly" }]);
  const both = await runCli(["plan", "change", "monthly", "studio"], routes);
  assert.equal(both.code, 0);
  assert.deepEqual(both.requests.map((r) => r.body), [{ tier: "studio", plan: "monthly" }]);
});

test("plan change refused for the tier limit exits with the error code", async () => {
  const run = await runCli(["plan", "change", "indie"], {
    "POST /api/change-plan": apiError(409, "TIER_LIMIT_EXCEEDED", [
      { reason: "tier_limit_exceeded", tier: "indie", siteLimit: 5, publishedSites: 7, sitesToTakeOffline: 2 },
    ]),
  });
  assert.equal(run.code, 1);
  assert.ok(run.stderr.includes("TIER_LIMIT_EXCEEDED"));
});

test("plan words that aren't one tier and/or one period send nothing", async () => {
  for (const words of [["platinum"], ["studio", "agency"], ["monthly", "yearly"]]) {
    const run = await runCli(["plan", "change", ...words], { "POST /api/change-plan": { body: CHANGED } });
    assert.equal(run.code, 2, words.join(" "));
    assert.deepEqual(run.requests, [], words.join(" "));
  }
});

test("plan preview asks about the given tier", async () => {
  const run = await runCli(["--json", "plan", "preview", "studio"], {
    "POST /api/change-plan/preview": {
      body: {
        tier: "studio", plan: "yearly", amountDue: 5000, total: 5000, currency: "usd", creditToBalance: 0,
        siteLimit: 10, publishedSites: 3, sitesToTakeOffline: 0,
      },
    },
  });
  assert.equal(run.code, 0);
  assert.deepEqual(run.requests, [{ method: "POST", path: "/api/change-plan/preview", body: { tier: "studio" } }]);
});
