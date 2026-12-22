import { existsSync } from "node:fs";
import { resolve } from "node:path";

import * as Sentry from "@sentry/nestjs";
import { nodeProfilingIntegration } from "@sentry/profiling-node";

// Sentry must be initialized before any other application module is loaded.
function loadEnvironment(): void {
  const candidates = [
    resolve(process.cwd(), ".env"),
    resolve(process.cwd(), "../../.env"),
  ];

  const candidate = candidates.find((path) => existsSync(path));
  if (candidate) {
    process.loadEnvFile(candidate);
  }
}

loadEnvironment();

const isProduction = process.env.NODE_ENV === "production";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment:
    process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "development",
  release: process.env.SENTRY_RELEASE,
  integrations: [nodeProfilingIntegration()],
  tracesSampleRate: isProduction ? 0.1 : 1.0,
  profileSessionSampleRate: isProduction ? 0.1 : 1.0,
  profileLifecycle: "trace",
});
