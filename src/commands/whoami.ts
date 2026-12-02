import { Command } from "commander";
import { OrbitKitClient } from "../client";
import { EnvConfig, requireApiKey } from "../env";
import { assertOk } from "../utils/errors";
import { printData, maskApiKey } from "../utils/output";
import { tierName } from "../utils/tiers";

export function registerWhoamiCommand(program: Command, env: EnvConfig): void {
  program
    .command("whoami")
    .description("Show current user info (verifies API key)")
    .action(async () => {
      requireApiKey(env);
      const client = new OrbitKitClient(env);
      const res = await client.get<{
        profile: { email: string; displayName: string | null; memberSince: number };
        stats: { appCount: number; publishedSites: number };
        subscription: { status: string; tier: string | null; siteLimit: number } | null;
      }>("/api/account");
      const data = assertOk(res);
      if (env.json) {
        printData(data, true);
      } else {
        // An incomplete subscription (a first payment started but not completed) counts as none, as on the Account page.
        const sub = data.subscription?.status === "incomplete" ? null : data.subscription;
        printData({
          Email: data.profile.email,
          Name: data.profile.displayName || "(not set)",
          "Member since": new Date(data.profile.memberSince).toLocaleDateString(),
          Apps: data.stats.appCount,
          Subscription: sub?.status ?? "(none)",
          Tier: sub?.tier ? `${tierName(sub.tier)} (up to ${sub.siteLimit} published sites)` : "(none)",
          "Published sites": data.stats.publishedSites,
          "API key": maskApiKey(env.apiKey),
        }, false);
      }
    });
}
