import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("admin deployment is limited to a validated Stage 14 SHA and isolated V3 staging", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/deploy-admin-staging.yml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(workflow, /run:[^\n]*\$\{\{\s*inputs\.commit_sha/);
  assert.doesNotMatch(workflow, /ref:\s*\$\{\{\s*inputs\.commit_sha/);
  assert.match(workflow, /DEPLOY_COMMIT_SHA:\s*\$\{\{\s*inputs\.commit_sha\s*\}\}/);
  assert.match(workflow, /ref:\s*development\/stage-14-admin-panel/);
  assert.match(workflow, /pnpm admin:deploy:staging/);
  assert.match(workflow, /yuristim-admin-v3-staging/);
  assert.doesNotMatch(workflow, /production|db:migrate:staging/);
});
