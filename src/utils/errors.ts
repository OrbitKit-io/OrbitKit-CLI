/**
 * Map API error codes to user-friendly, actionable messages.
 * Per CLI best practices: trackable codes + actionable guidance.
 */

import { ApiResponse } from "../client";
import { printError } from "./output";
import { tierName } from "./tiers";

interface ErrorBody {
  code?: string;
  message?: string;
  error?: string | { code?: string; message?: string; details?: unknown };
}

/** An error's first `details` entry: the facts behind the code (reason, tier, ...). */
type ErrorDetail = Record<string, unknown>;

/**
 * 402 SITE_LIMIT_REACHED: a deploy of an app that isn't published, with no
 * free slot on the account's tier. The details carry the current tier and
 * `upgradeTo`, the smallest tier with room (null when no tier has room or the
 * subscription can't be changed now: the message then says why).
 */
function siteLimitGuidance(detail: ErrorDetail): string {
  const takeOffline = "take a site offline with `orbitkit unpublish <appId>` (`orbitkit apps list` shows which apps are published)";
  const upgradeTo = typeof detail.upgradeTo === "string" ? detail.upgradeTo : null;
  if (detail.tier === null) {
    // No tier yet: a change has to name both the tier and the billing period.
    // Without upgradeTo the subscription can't be changed now (overdue or
    // set to cancel), so no command is named: the message says what to do.
    return upgradeTo
      ? `Choose a tier and billing period with \`orbitkit plan change ${upgradeTo} <monthly|yearly>\`, then deploy again.`
      : "";
  }
  if (upgradeTo) {
    return `Run \`orbitkit plan preview ${upgradeTo}\` to see the charge and \`orbitkit plan change ${upgradeTo}\` to move to ${tierName(upgradeTo)}, or ${takeOffline}; then deploy again.`;
  }
  return `To publish this app, ${takeOffline}; then deploy again.`;
}

const ERROR_GUIDANCE: Record<string, string | ((detail: ErrorDetail) => string)> = {
  UNAUTHORIZED: "Check your API key. Set ORBITKIT_API_KEY or create a new key at https://orbitkit.io/account/.",
  FORBIDDEN: "You don't have permission. Verify the app ID and your account access.",
  NOT_FOUND: "Resource not found. Check the app ID and resource name.",
  SUBSCRIPTION_REQUIRED: "Run `orbitkit subscribe --tier <tier>` (indie, studio or agency) to get a link to subscribe, or subscribe at https://orbitkit.io/account/.",
  SITE_LIMIT_REACHED: siteLimitGuidance,
  TIER_LIMIT_EXCEEDED: "Run `orbitkit apps list` to see which apps are published, then pass the ones to take offline with --take-offline.",
  VALIDATION_FAILED: "Invalid input. Check the data format and try again.",
  RATE_LIMITED: "Rate limit exceeded. Wait a moment and try again.",
  // The message above says how many apps to delete and how to hold more
  // (move to Agency, or first pay or reactivate); the hint only adds the commands.
  APP_LIMIT_REACHED: "`orbitkit apps list` shows your apps and `orbitkit apps delete <appId>` deletes one.",
  DEPLOY_FAILED: "Deploy failed on the server. Try again or contact support.",
  GONE: "This version of the CLI uses an API endpoint that was removed. Update it: npm install -g @orbitkit-io/cli",
};

/** The first entry of an error's `details`, or nothing. */
function firstDetail(details: unknown): ErrorDetail {
  const first: unknown = Array.isArray(details) ? details[0] : undefined;
  return typeof first === "object" && first !== null ? (first as ErrorDetail) : {};
}

/**
 * Handle an API error response: print actionable message, exit with appropriate code.
 */
export function handleApiError(res: ApiResponse): never {
  const body = (typeof res.data === "object" && res.data !== null ? res.data : {}) as ErrorBody;
  // API errors may be nested: { error: { code, message } } or flat: { code, message }
  const nested = typeof body?.error === "object" && body.error !== null ? body.error : null;
  const code = nested?.code || body?.code || (typeof body?.error === "string" ? body.error : null) || `HTTP_${res.status}`;
  const message = nested?.message || body?.message || (res.status === 404 ? "Not found" : "Request failed");
  const entry = ERROR_GUIDANCE[code];
  const guidance = typeof entry === "function" ? entry(firstDetail(nested?.details)) : entry || "";
  const requestId = res.requestId ? ` (request: ${res.requestId})` : "";

  printError(`${code}: ${message}${requestId}`);
  if (guidance) {
    process.stderr.write(`  → ${guidance}\n`);
  }

  // Exit codes: 1=general, 2=validation, 3=auth
  if (res.status === 401 || res.status === 403) {
    process.exit(3);
  } else if (res.status === 400 || res.status === 422) {
    process.exit(2);
  } else {
    process.exit(1);
  }
}

/**
 * Assert response is OK, or handle the error.
 */
export function assertOk<T>(res: ApiResponse<T>): T {
  if (!res.ok) {
    handleApiError(res);
  }
  return res.data;
}
