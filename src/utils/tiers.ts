/**
 * The account tiers, as the API names them (`tier`). One subscription covers
 * the whole account; its tier sets how many sites can be published at once.
 * The limits and prices live on the server, which answers with them.
 */

export const TIER_IDS = ["indie", "studio", "agency"] as const;
export type Tier = (typeof TIER_IDS)[number];

export function isTier(value: unknown): value is Tier {
  return typeof value === "string" && (TIER_IDS as readonly string[]).includes(value);
}

/** The tier's name as the product shows it ("Indie"); any other value as given. */
export function tierName(tier: string): string {
  return isTier(tier) ? tier[0].toUpperCase() + tier.slice(1) : tier;
}
