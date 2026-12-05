import { Command } from "commander";
import * as fs from "fs";
import { OrbitKitClient } from "../client";
import { EnvConfig, requireApiKey, resolveAppId } from "../env";
import { assertOk } from "../utils/errors";
import { printData, printSuccess } from "../utils/output";
import { appAndArg } from "../utils/pages";

/**
 * Android's Digital Asset Links file (/.well-known/assetlinks.json): App
 * Links, credential sharing (passkeys and saved passwords) and other apps.
 * It is published only while Google Play is one of the app's stores.
 */
export function registerAssetLinksCommands(program: Command, env: EnvConfig): void {
  const assetlinks = program
    .command("assetlinks")
    .description("Manage Android Digital Asset Links (App Links, passkeys) for apps on Google Play");

  assetlinks
    .command("get")
    .description("Get the assetlinks.json configuration")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .action(async (argAppId?: string) => {
      requireApiKey(env);
      const appId = resolveAppId(argAppId, env);
      const res = await new OrbitKitClient(env).get(`/api/apps/${encodeURIComponent(appId)}/assetlinks`);
      printData(assertOk(res), env.json);
    });

  assetlinks
    .command("set")
    .description("Upload the assetlinks.json configuration from a JSON file")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .argument("[file]", "Path to JSON file")
    .action(async (first?: string, second?: string) => {
      requireApiKey(env);
      const [argAppId, file] = appAndArg(first, second);
      const appId = resolveAppId(argAppId, env);
      if (!file) {
        process.stderr.write("Error (E2001): A JSON file is required.\n");
        process.exit(2);
      }
      const data = JSON.parse(fs.readFileSync(file, "utf-8"));
      const res = await new OrbitKitClient(env).put(`/api/apps/${encodeURIComponent(appId)}/assetlinks`, data);
      assertOk(res);
      printSuccess("assetlinks.json configuration updated. Deploy to publish it.");
    });

  assetlinks
    .command("preview")
    .description("Print the assetlinks.json the next deploy publishes (null: nothing is on yet)")
    .argument("[appId]", "App ID (or set ORBITKIT_APP_ID)")
    .action(async (argAppId?: string) => {
      requireApiKey(env);
      const appId = resolveAppId(argAppId, env);
      const res = await new OrbitKitClient(env).get<{ json: string | null }>(`/api/apps/${encodeURIComponent(appId)}/assetlinks/preview`);
      const { json } = assertOk(res);
      if (env.json) return printData({ json }, true);
      process.stdout.write(json === null ? "Nothing to publish yet.\n" : `${json}\n`);
    });
}
