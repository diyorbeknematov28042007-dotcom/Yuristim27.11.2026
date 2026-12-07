import { appendFile } from "node:fs/promises";
import { verifyDeploymentCommit } from "./deployment-ref-policy.mjs";

export const INTEGRATION_DEPLOYMENT_BRANCH = "development/stage-15-integration-testing";
const sha = await verifyDeploymentCommit({
  commitSha: process.env.DEPLOY_COMMIT_SHA,
  repository: process.env.GITHUB_REPOSITORY,
  approvedBranch: INTEGRATION_DEPLOYMENT_BRANCH,
  token: process.env.GITHUB_TOKEN,
  fetchImpl: fetch,
});
if (!process.env.GITHUB_OUTPUT) throw new Error("GITHUB_OUTPUT is missing");
await appendFile(process.env.GITHUB_OUTPUT, `sha=${sha}\n`, "utf8");
console.log(`Authorized V3 integration staging commit ${sha}`);
