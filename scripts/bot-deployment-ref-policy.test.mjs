import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("bot deployment is limited to a validated Stage 13 SHA and V3 staging", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/deploy-bot-staging.yml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(workflow, /run:[^\n]*\$\{\{\s*inputs\.commit_sha/);
  assert.doesNotMatch(workflow, /ref:\s*\$\{\{\s*inputs\.commit_sha/);
  assert.match(workflow, /DEPLOY_COMMIT_SHA:\s*\$\{\{\s*inputs\.commit_sha\s*\}\}/);
  assert.match(workflow, /ref:\s*development\/stage-13-telegram-bot/);
  assert.match(workflow, /yuristim-bot-v3-staging/);
  assert.match(workflow, /pnpm bot:deploy:staging/);
  assert.doesNotMatch(workflow, /production|yuristimbot07082026|Yuristim09092026/iu);
});
