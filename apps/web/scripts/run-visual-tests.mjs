import { spawn, spawnSync } from "node:child_process";
import { resolve } from "node:path";

const appRoot = process.cwd();
const environment = {
  ...process.env,
  CHARTO_EXTERNAL_WEB_SERVER: "1",
  CHARTO_VISUAL_TEST: "1",
};
const nextCli = resolve(appRoot, "node_modules/next/dist/bin/next");
const playwrightCli = resolve(appRoot, "node_modules/@playwright/test/cli.js");
const forwardedArguments =
  process.argv[2] === "--" ? process.argv.slice(3) : process.argv.slice(2);

function run(script, args) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: appRoot,
    env: environment,
    stdio: "inherit",
  });

  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
  return result.status === 0;
}

async function waitForServer() {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    try {
      const response = await fetch("http://127.0.0.1:3100");
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }

    await new Promise((resolveDelay) => setTimeout(resolveDelay, 100));
  }

  throw new Error("Timed out waiting for the visual-test server.");
}

if (!run(nextCli, ["build"])) process.exit();

const server = spawn(
  process.execPath,
  [nextCli, "start", "--hostname", "127.0.0.1", "--port", "3100"],
  {
    cwd: appRoot,
    env: environment,
    stdio: "inherit",
  },
);

try {
  await waitForServer();
  run(playwrightCli, ["test", ...forwardedArguments]);
} finally {
  server.kill();
}
