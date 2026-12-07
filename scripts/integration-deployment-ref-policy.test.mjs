import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Stage 15 deployment uses trusted branch validation, isolated staging and existing exact-SHA gate", async () => {
  const source = await readFile(
    new URL("../.github/workflows/deploy-integration-staging.yml", import.meta.url),
    "utf8",
  );
  assert.match(source, /ref: development\/stage-15-integration-testing/);
  assert.match(source, /validate-integration-deployment-ref/);
  assert.match(source, /name: staging/);
  assert.match(source, /pnpm frontend:deploy:staging && pnpm admin:deploy:staging/);
  assert.doesNotMatch(source, /run:[^\n]*\$\{\{\s*inputs\.commit_sha/);
  assert.doesNotMatch(source, /ref:\s*\$\{\{\s*inputs\.commit_sha/);
  assert.doesNotMatch(source, /production|bot:configure/);
});
