/**
 * Runs the CLI as a child process against a stub of the OrbitKit API on
 * localhost, and records the requests it sent.
 */

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import * as path from "node:path";

/** One request the CLI sent; `body` is the parsed JSON, undefined when it sent none. */
export interface SentRequest {
  method: string;
  path: string;
  body: unknown;
}

/** The stub's answers, keyed "METHOD /path". Any other request gets a 404. */
export type Routes = Record<string, { status?: number; body: unknown }>;

export interface CliRun {
  code: number | null;
  stdout: string;
  stderr: string;
  requests: SentRequest[];
}

/** The CLI compiled next to the tests (tsconfig.test.json). */
const CLI = path.join(__dirname, "..", "src", "index.js");

/** An error answer in the API's envelope. */
export function apiError(status: number, code: string, details?: unknown[]): { status: number; body: unknown } {
  return { status, body: { error: { code, message: `${code} (stub)`, ...(details ? { details } : {}) } } };
}

export async function runCli(args: string[], routes: Routes = {}, env: Record<string, string> = {}): Promise<CliRun> {
  const requests: SentRequest[] = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => (raw += chunk));
    req.on("end", () => {
      const key = `${req.method} ${req.url}`;
      requests.push({ method: req.method ?? "", path: req.url ?? "", body: raw ? JSON.parse(raw) : undefined });
      const route = routes[key];
      res.writeHead(route ? route.status ?? 200 : 404, { "Content-Type": "application/json" });
      res.end(JSON.stringify(route ? route.body : { error: { code: "NOT_FOUND", message: `No stub for ${key}` } }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return await new Promise<CliRun>((resolve, reject) => {
      // Only these variables (none of the tester's ORBITKIT_*). stdin stays open
      // and silent, so a command that asked for confirmation would time out.
      const child = spawn(process.execPath, [CLI, ...args], {
        env: { ORBITKIT_API_KEY: "ok_test_key", ORBITKIT_API_ENDPOINT: `http://127.0.0.1:${port}`, NO_COLOR: "1", ...env },
      });
      let stdout = "";
      let stderr = "";
      child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
      child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error(`orbitkit ${args.join(" ")} did not exit within 10 s (waiting for input?)`));
      }, 10_000);
      child.on("error", reject);
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve({ code, stdout, stderr, requests });
      });
    });
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
