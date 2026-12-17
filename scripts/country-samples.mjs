// Makes sample pictures of the hidden countries' pages (with drawn stand-ins for missing photos)
// into .data/samples/countries, then puts the normal catalog back.
// Run: npm run country-samples
import { spawnSync } from "node:child_process";

const run = (cmd, args, env = {}) => spawnSync(cmd, args, { stdio: "inherit", shell: true, env: { ...process.env, ...env } }).status ?? 1;
let status = run("node", ["scripts/build-catalog.mjs"], { CATALOG_PREVIEW_HIDDEN: "true" });
if (status === 0) status = run("npx", ["vitest", "run", "tests/country-renders.test.ts"]);
run("node", ["scripts/build-catalog.mjs"], { CATALOG_PREVIEW_HIDDEN: "false" });
process.exit(status);
