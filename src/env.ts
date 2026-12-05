/**
 * Environment variable configuration.
 * All auth and config is via env vars — no stored credentials on disk.
 */

export interface EnvConfig {
  apiKey: string;
  appId?: string;
  apiEndpoint: string;
  debug: boolean;
  json: boolean;
}

export function loadEnv(): EnvConfig {
  return {
    apiKey: process.env.ORBITKIT_API_KEY || "",
    appId: process.env.ORBITKIT_APP_ID || undefined,
    apiEndpoint: (process.env.ORBITKIT_API_ENDPOINT || "https://api.orbitkit.io").replace(/\/$/, ""),
    debug: process.env.ORBITKIT_DEBUG === "1" || process.env.DEBUG === "1",
    json: false,
  };
}

/**
 * Resolve the app ID from the command argument or env var.
 * Exits with code 2 if neither is provided.
 */
export function resolveAppId(argAppId: string | undefined, env: EnvConfig): string {
  const appId = argAppId || env.appId;
  if (!appId) {
    process.stderr.write(
      "Error (E2001): App ID required. Provide as argument or set ORBITKIT_APP_ID.\n"
    );
    process.exit(2);
  }
  return appId;
}

/**
 * `[appId] [file]` arguments: with one argument it is the file and the app ID
 * comes from ORBITKIT_APP_ID. Exits with E2001 when no file is named.
 */
export function resolveAppAndFile(
  first: string | undefined,
  second: string | undefined,
  env: EnvConfig
): { appId: string; file: string } {
  const [argAppId, file] = second === undefined ? [undefined, first] : [first, second];
  const appId = resolveAppId(argAppId, env);
  if (!file) {
    process.stderr.write("Error (E2001): A file is required.\n");
    process.exit(2);
  }
  return { appId, file };
}

/**
 * Ensure API key is set. Exits with code 3 if missing.
 */
export function requireApiKey(env: EnvConfig): string {
  if (!env.apiKey) {
    process.stderr.write(
      "Error (E3001): API key required. Set ORBITKIT_API_KEY environment variable.\n" +
      "  Create an API key at https://orbitkit.io/account/ (API Keys; a card on file is required).\n"
    );
    process.exit(3);
  }
  return env.apiKey;
}
