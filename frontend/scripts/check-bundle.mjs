import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = join(__dirname, "..");
const distAssetsDir = join(frontendRoot, "dist", "assets");

const FORBIDDEN_PACKAGES = ["react-router-dom", "axios", "framer-motion"];
const FORBIDDEN_BUNDLE_SIGNATURES = [
  "framer-motion",
  "react-router-dom",
  "AxiosError",
];

const MAX_RAW_KIB = 260;
const MAX_GZIP_KIB = 85;

const failures = [];

// 1. Verify package.json does not declare forbidden dependencies
const pkg = JSON.parse(
  readFileSync(join(frontendRoot, "package.json"), "utf8"),
);
for (const section of [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
]) {
  const deps = pkg[section] || {};
  for (const forbidden of FORBIDDEN_PACKAGES) {
    if (Object.hasOwn(deps, forbidden)) {
      failures.push(
        `Forbidden package "${forbidden}" found in package.json (${section}).`,
      );
    }
  }
}

// 2. Verify production JS chunks in dist/assets/
let assetFiles = [];
try {
  assetFiles = readdirSync(distAssetsDir).filter((file) =>
    file.endsWith(".js"),
  );
} catch {
  failures.push(`Could not read ${distAssetsDir}. Run "vite build" first.`);
}

if (assetFiles.length === 0 && failures.length === 0) {
  failures.push(`No JavaScript chunks found in ${distAssetsDir}.`);
}

for (const file of assetFiles) {
  const filePath = join(distAssetsDir, file);
  const content = readFileSync(filePath);
  const text = content.toString("utf8");
  const rawKiB = content.byteLength / 1024;
  const gzipKiB = gzipSync(content).byteLength / 1024;

  console.log(
    `[bundle-check] ${file}: ${rawKiB.toFixed(2)} KiB raw | ${gzipKiB.toFixed(2)} KiB gzip`,
  );

  for (const sig of FORBIDDEN_BUNDLE_SIGNATURES) {
    if (text.includes(sig)) {
      failures.push(
        `Forbidden library signature "${sig}" detected in dist/assets/${file}.`,
      );
    }
  }

  if (rawKiB > MAX_RAW_KIB) {
    failures.push(
      `Bundle dist/assets/${file} (${rawKiB.toFixed(2)} KiB raw) exceeds limit of ${MAX_RAW_KIB} KiB.`,
    );
  }

  if (gzipKiB > MAX_GZIP_KIB) {
    failures.push(
      `Bundle dist/assets/${file} (${gzipKiB.toFixed(2)} KiB gzip) exceeds limit of ${MAX_GZIP_KIB} KiB.`,
    );
  }
}

if (failures.length > 0) {
  console.error("\n[bundle-check] FAILED:");
  for (const msg of failures) {
    console.error(`  - ${msg}`);
  }
  process.exit(1);
}

console.log("[bundle-check] PASSED");
