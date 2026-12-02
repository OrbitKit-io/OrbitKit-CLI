import { test } from "node:test";
import assert from "node:assert/strict";
import { runCli } from "./harness";

const CREATED = Date.UTC(2026, 10, 24);
const ROUTES = {
  "GET /api/apps": {
    body: [
      { appId: "app-a", appName: "Weather", createdAt: CREATED, updatedAt: CREATED, published: true },
      { appId: "app-b", appName: "Notes", createdAt: CREATED, updatedAt: CREATED, published: false },
    ],
  },
};

test("apps list --json keeps the API's published field", async () => {
  const run = await runCli(["--json", "apps", "list"], ROUTES);
  assert.equal(run.code, 0);
  const listed = JSON.parse(run.stdout) as Array<{ appId: string; published: boolean }>;
  assert.deepEqual(listed.map((a) => [a.appId, a.published]), [["app-a", true], ["app-b", false]]);
});

test("apps list has a Published column that tells published apps from the others", async () => {
  const run = await runCli(["apps", "list"], ROUTES);
  assert.equal(run.code, 0);
  // Columns are two or more spaces apart; the second line is the rule under the header.
  const [header, , ...rows] = run.stdout.trimEnd().split("\n").map((line) => line.trim().split(/\s{2,}/));
  const column = header.indexOf("Published");
  assert.ok(column > 0);
  const cell = (appId: string) => rows.find((row) => row[0] === appId)?.[column];
  assert.ok(cell("app-a"));
  assert.ok(cell("app-b"));
  assert.notEqual(cell("app-a"), cell("app-b"));
});
