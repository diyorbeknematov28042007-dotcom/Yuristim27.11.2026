import { appendFile } from "node:fs/promises";
import { verifyDeploymentCommit } from "./deployment-ref-policy.mjs";

export const FRONTEND_DEPLOYMENT_BRANCH = "development/stage-12-frontend";

const sha = await verifyDeploymentCommit({
  commitSha: process.env.DEPLOY_COMMIT_SHA,
  repository: process.env.GITHUB_REPOSITORY,
  approvedBranch: FRONTEND_DEPLOYMENT_BRANCH,
  token: process.env.GITHUB_TOKEN,
  fetchImpl: fetch,
});

if (typeof process.env.GITHUB_OUTPUT !== "string" || process.env.GITHUB_OUTPUT.length === 0) {
  throw new Error("GITHUB_OUTPUT is missing");
}
await appendFile(process.env.GITHUB_OUTPUT, `sha=${sha}\n`, "utf8");
console.log(`Authorized frontend staging deployment commit ${sha}`);
