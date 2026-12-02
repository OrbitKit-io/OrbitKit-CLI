import { Command } from "commander";
import { OrbitKitClient } from "../client";
import { EnvConfig, requireApiKey } from "../env";
import { assertOk } from "../utils/errors";
import { printData, printError, printSuccess } from "../utils/output";
import { Tier, isTier, tierName } from "../utils/tiers";

type Plan = "monthly" | "yearly";

const isPlan = (value: string): value is Plan => value === "monthly" || value === "yearly";

function planArg(value: string): Plan {
  if (!isPlan(value)) {
    printError(`Unknown plan: ${value}. Use monthly or yearly.`);
    process.exit(2);
  }
  return value;
}

function tierArg(value: string): Tier {
  if (!isTier(value)) {
    printError(`Unknown tier: ${value}. Use indie, studio or agency.`);
    process.exit(2);
  }
  return value;
}

/**
 * `plan preview|change` arguments: a tier and/or a billing period, in either
 * order (`studio`, `yearly`, `studio yearly`). A missing one keeps the current one.
 */
function targetArgs(words: string[]): { tier?: Tier; plan?: Plan } {
  const target: { tier?: Tier; plan?: Plan } = {};
  for (const word of words) {
    if (isTier(word) && !target.tier) target.tier = word;
    else if (isPlan(word) && !target.plan) target.plan = word;
    else {
      printError(`Unexpected ${word}: give one tier (indie, studio or agency) and/or one billing period (monthly or yearly).`);
      process.exit(2);
    }
  }
  return target;
}

const money = (cents: number, currency = "usd") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);

const TARGET_HELP = "a tier (indie, studio or agency) and/or a billing period (monthly or yearly)";

export function registerBillingCommands(program: Command, env: EnvConfig): void {
  program
    .command("subscribe")
    .description("Subscribe the account: prints a Stripe Checkout link for a tier and billing period")
    .requiredOption("--tier <tier>", "indie, studio or agency")
    .option("--plan <plan>", "monthly or yearly", "yearly")
    .action(async (opts: { tier: string; plan: string }) => {
      requireApiKey(env);
      const tier = tierArg(opts.tier);
      const plan = planArg(opts.plan);
      const session = assertOk(
        await new OrbitKitClient(env).post<{ url: string; expiresAt?: number }>("/api/checkout-session", { tier, plan })
      );
      if (env.json) return printData(session, true);
      process.stdout.write(
        `Open this link to subscribe (${tierName(tier)}, ${plan}), then run \`orbitkit deploy\` for each app to publish:\n\n  ${session.url}\n\n`
      );
      if (session.expiresAt) {
        process.stdout.write(`The link expires ${new Date(session.expiresAt * 1000).toLocaleString()}.\n`);
      }
    });

  const plan = program.command("plan").description("Change the tier or the billing period (monthly or yearly)");

  plan
    .command("preview")
    .description("Show what a change of tier or billing period would invoice today, without changing anything")
    .argument("<target...>", TARGET_HELP)
    .action(async (words: string[]) => {
      requireApiKey(env);
      const target = targetArgs(words);
      const data = assertOk(
        await new OrbitKitClient(env).post<{
          tier: Tier;
          plan: Plan;
          amountDue: number;
          currency: string;
          creditToBalance: number;
          siteLimit: number;
          sitesToTakeOffline: number;
        }>("/api/change-plan/preview", target)
      );
      if (env.json) return printData(data, true);
      process.stdout.write(`${tierName(data.tier)}, ${data.plan}: up to ${data.siteLimit} published sites\n`);
      process.stdout.write(`Due today: ${money(data.amountDue, data.currency)}\n`);
      if (data.creditToBalance > 0) {
        process.stdout.write(`Credit to your balance: ${money(data.creditToBalance, data.currency)}\n`);
      }
      if (data.sitesToTakeOffline > 0) {
        process.stdout.write(
          `Sites to take offline: ${data.sitesToTakeOffline}. Pass them to \`orbitkit plan change\` with --take-offline <appId...> (\`orbitkit apps list\` shows which apps are published).\n`
        );
      }
    });

  plan
    .command("change")
    .description("Change the tier or the billing period (`orbitkit plan preview` shows what it invoices today)")
    .argument("<target...>", TARGET_HELP)
    .option("--take-offline <appId...>", "Published apps to take offline, for a move to a tier with fewer published sites")
    .action(async (words: string[], opts: { takeOffline?: string[] }) => {
      requireApiKey(env);
      const body = { ...targetArgs(words), ...(opts.takeOffline ? { takeOffline: opts.takeOffline } : {}) };
      const data = assertOk(
        await new OrbitKitClient(env).post<{ tier: Tier; planType: Plan; siteLimit: number; takenOffline?: string[] }>(
          "/api/change-plan",
          body
        )
      );
      if (env.json) return printData(data, true);
      printSuccess(`Changed to ${tierName(data.tier)}, ${data.planType}: up to ${data.siteLimit} published sites.`);
      const offline = data.takenOffline ?? [];
      if (offline.length > 0) {
        process.stdout.write(
          `Taken offline: ${offline.join(", ")}. Their content is kept; a deploy of one publishes it again when a slot is free.\n`
        );
      }
    });

  program
    .command("cancel")
    .description("Cancel the subscription at the end of the billing period (sites stay live until then)")
    .action(async () => {
      requireApiKey(env);
      const data = assertOk(await new OrbitKitClient(env).post("/api/cancel-subscription"));
      if (env.json) return printData(data, true);
      printSuccess("Subscription will end at the end of the billing period.");
    });

  program
    .command("reactivate")
    .description("Undo a pending cancellation")
    .action(async () => {
      requireApiKey(env);
      const data = assertOk(await new OrbitKitClient(env).post("/api/reactivate-subscription"));
      if (env.json) return printData(data, true);
      printSuccess("Subscription reactivated.");
    });

  program
    .command("invoices")
    .description("List recent invoices")
    .action(async () => {
      requireApiKey(env);
      const data = assertOk(
        await new OrbitKitClient(env).get<{
          invoices: Array<{ number: string; amount: number; currency: string; status: string; created: number; pdfUrl?: string }>;
        }>("/api/invoices")
      );
      if (env.json) return printData(data, true);
      printData(
        data.invoices.map((i) => ({
          Date: new Date(i.created * 1000).toLocaleDateString(),
          Number: i.number,
          Amount: money(i.amount, i.currency),
          Status: i.status,
          PDF: i.pdfUrl ?? "",
        })),
        false
      );
    });
}
