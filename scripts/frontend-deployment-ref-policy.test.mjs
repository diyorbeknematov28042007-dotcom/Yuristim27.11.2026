import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("frontend deployment uses a trusted Stage 12 checkout and validated SHA", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/deploy-frontend-staging.yml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(workflow, /run:[^\n]*\$\{\{\s*inputs\.commit_sha/);
  assert.doesNotMatch(workflow, /ref:\s*\$\{\{\s*inputs\.commit_sha/);
  assert.match(workflow, /DEPLOY_COMMIT_SHA:\s*\$\{\{\s*inputs\.commit_sha\s*\}\}/);
  assert.match(workflow, /ref:\s*development\/stage-12-frontend/);
  assert.match(workflow, /pnpm frontend:deploy:staging/);
  assert.doesNotMatch(workflow, /db:migrate|deploy:staging Worker/);
});
