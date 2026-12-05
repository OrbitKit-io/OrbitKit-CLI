import { Command } from "commander";
import * as fs from "fs";
import { OrbitKitClient } from "../client";
import { EnvConfig, requireApiKey, resolveAppAndFile, resolveAppId } from "../env";
import { assertOk } from "../utils/errors";
import { printData, printSuccess, printWarning } from "../utils/output";

export function registerBannerCommands(program: Command, env: EnvConfig): void {
  const banner = program
    .command("banner")
    .description("Manage Smart App Banner");

  banner
    .command("get")
    .description("Get Smart App Banner config")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .action(async (argAppId?: string) => {
      requireApiKey(env);
      const appId = resolveAppId(argAppId, env);
      const client = new OrbitKitClient(env);
      const res = await client.get(`/api/apps/${encodeURIComponent(appId)}/site/smart-banner`);
      printData(assertOk(res), env.json);
    });

  banner
    .command("set")
    .description("Upload Smart App Banner config from JSON file")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .argument("[file]", "Path to JSON file")
    .action(async (first?: string, second?: string) => {
      requireApiKey(env);
      const { appId, file: filePath } = resolveAppAndFile(first, second, env);
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      const client = new OrbitKitClient(env);
      const res = await client.put<{ warnings?: string[] }>(`/api/apps/${encodeURIComponent(appId)}/site/smart-banner`, data);
      const saved = assertOk(res);
      // E.g. an appStoreId that differs from the app's App Store URL is ignored.
      for (const warning of saved?.warnings ?? []) printWarning(warning);
      printSuccess("Smart App Banner updated.");
    });
}
