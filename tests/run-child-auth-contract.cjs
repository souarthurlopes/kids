const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const cacheDir = fs.mkdtempSync(
  path.join(os.tmpdir(), "powerkids-child-auth-test-"),
);

// Public, deliberately synthetic test values. Never export them to dist/.
const build = spawnSync(
  "./node_modules/.bin/expo",
  [
    "export",
    "--platform",
    "web",
    "--clear",
    "--output-dir",
    ".child-auth-test-dist",
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      TMPDIR: cacheDir,
      EXPO_NO_TELEMETRY: "1",
      EXPO_NO_DOTENV: "1",
      EXPO_PUBLIC_SUPABASE_URL: "https://child-auth-fixture.invalid",
      EXPO_PUBLIC_CHILD_LOGIN_ENABLED: "true",
      EXPO_PUBLIC_SUPABASE_ANON_KEY: "fixture-child-public-anon-key",
    },
  },
);
fs.rmSync(cacheDir, { recursive: true, force: true });
if (build.status !== 0) process.exit(build.status || 1);
const bundleDir = ".child-auth-test-dist/_expo/static/js/web";
const hasFixture = fs
  .readdirSync(bundleDir)
  .some(
    (file) =>
      file.endsWith(".js") &&
      fs
        .readFileSync(path.join(bundleDir, file), "utf8")
        .includes("https://child-auth-fixture.invalid"),
  );
if (!hasFixture)
  throw Error(
    "O export de contrato não recebeu a configuração isolada de teste.",
  );
const tests = spawnSync(
  "./node_modules/.bin/playwright",
  ["test", "--config", "playwright.child-auth.config.ts"],
  { stdio: "inherit" },
);
process.exit(tests.status ?? 1);
