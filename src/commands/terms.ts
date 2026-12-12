import { Command } from "commander";
import * as fs from "fs";
import { OrbitKitClient } from "../client";
import { EnvConfig, requireApiKey, resolveAppAndFile, resolveAppId } from "../env";
import { assertOk } from "../utils/errors";
import { printData, printSuccess } from "../utils/output";

export function registerTermsCommands(program: Command, env: EnvConfig): void {
  const terms = program
    .command("terms")
    .description("Manage the Terms of Use page (/terms): Apple's Standard EULA or your own terms");

  terms
    .command("get")
    .description("Get the Terms of Use page config")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .action(async (argAppId?: string) => {
      requireApiKey(env);
      const appId = resolveAppId(argAppId, env);
      const client = new OrbitKitClient(env);
      const res = await client.get(`/api/apps/${encodeURIComponent(appId)}/terms-page`);
      printData(assertOk(res), env.json);
    });

  terms
    .command("set")
    .description("Upload the Terms of Use page config from a JSON file")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .argument("[file]", "Path to JSON file")
    .action(async (first?: string, second?: string) => {
      requireApiKey(env);
      const { appId, file: filePath } = resolveAppAndFile(first, second, env);
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      const client = new OrbitKitClient(env);
      const res = await client.put(`/api/apps/${encodeURIComponent(appId)}/terms-page`, data);
      assertOk(res);
      printSuccess(`Terms of Use page updated. Run \`orbitkit deploy ${appId}\` to publish.`);
    });
}
