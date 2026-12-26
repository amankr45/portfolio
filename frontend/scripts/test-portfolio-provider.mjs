import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  isPublicPortfolioRoute,
  shouldFetchProjectFallback,
} from "../src/context/portfolioContext.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = join(__dirname, "..");

test("isPublicPortfolioRoute matches only / and /projects/:id", () => {
  assert.equal(isPublicPortfolioRoute("/"), true);
  assert.equal(isPublicPortfolioRoute(""), true);
  assert.equal(isPublicPortfolioRoute("/projects/1"), true);
  assert.equal(isPublicPortfolioRoute("/projects/42/"), true);
  assert.equal(isPublicPortfolioRoute("/projects/abc"), true);

  assert.equal(isPublicPortfolioRoute("/login"), false);
  assert.equal(isPublicPortfolioRoute("/admin"), false);
  assert.equal(isPublicPortfolioRoute("/admin/projects"), false);
  assert.equal(isPublicPortfolioRoute("/unknown"), false);
  assert.equal(isPublicPortfolioRoute("/projects/1/extra"), false);
});

test("shouldFetchProjectFallback blocks GET /projects/:id while portfolio.loading is true", () => {
  assert.equal(
    shouldFetchProjectFallback({
      contextProject: null,
      isValidNumericId: true,
      isPortfolioLoading: true,
      isPortfolioOffline: false,
    }),
    false
  );
});

test("shouldFetchProjectFallback blocks fallback when project exists in context, id is invalid, or app is offline", () => {
  assert.equal(
    shouldFetchProjectFallback({
      contextProject: { id: 1, title: "Portfolio" },
      isValidNumericId: true,
      isPortfolioLoading: false,
      isPortfolioOffline: false,
    }),
    false
  );

  assert.equal(
    shouldFetchProjectFallback({
      contextProject: null,
      isValidNumericId: false,
      isPortfolioLoading: false,
      isPortfolioOffline: false,
    }),
    false
  );

  assert.equal(
    shouldFetchProjectFallback({
      contextProject: null,
      isValidNumericId: true,
      isPortfolioLoading: false,
      isPortfolioOffline: true,
    }),
    false
  );
});

test("shouldFetchProjectFallback allows single fallback only after portfolio settles and project is missing", () => {
  assert.equal(
    shouldFetchProjectFallback({
      contextProject: null,
      isValidNumericId: true,
      isPortfolioLoading: false,
      isPortfolioOffline: false,
    }),
    true
  );
});

test("App.jsx hoists exactly one PortfolioProvider above Routes without duplicate context declarations", () => {
  const appSource = readFileSync(join(frontendRoot, "src", "App.jsx"), "utf8");

  const providerOpenTags = appSource.match(/<PortfolioProvider\b/g) || [];
  assert.equal(
    providerOpenTags.length,
    1,
    `Expected exactly 1 <PortfolioProvider> in App.jsx, found ${providerOpenTags.length}`
  );

  const providerIndex = appSource.indexOf("<PortfolioProvider");
  const routesIndex = appSource.indexOf("<Routes");
  assert.ok(
    providerIndex !== -1 && routesIndex !== -1 && providerIndex < routesIndex,
    "Expected <PortfolioProvider> to wrap <Routes> in App.jsx"
  );

  assert.equal(
    /const\s+PortfolioContext\s*=/.test(appSource),
    false,
    "App.jsx must not redeclare PortfolioContext locally"
  );
  assert.equal(
    /const\s+usePortfolio\s*=/.test(appSource),
    false,
    "App.jsx must not redeclare usePortfolio locally"
  );
});

test("ProjectDetail.jsx gates getProjectById fallback on portfolio.loading via shouldFetchProjectFallback", () => {
  const detailSource = readFileSync(
    join(frontendRoot, "src", "components", "ProjectDetail.jsx"),
    "utf8"
  );

  assert.ok(
    detailSource.includes("shouldFetchProjectFallback"),
    "ProjectDetail.jsx must gate fallback fetching with shouldFetchProjectFallback"
  );
  assert.ok(
    detailSource.includes("portfolio?.loading"),
    "ProjectDetail.jsx must read portfolio?.loading"
  );
});
