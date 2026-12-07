import { developmentStages, hasAdminPermission, permissionsForRoles } from "../src/index";
import { describe, expect, it } from "vitest";

describe("admin authorization policy", () => {
  it("keeps Owner-only powers out of every delegated role", () => {
    for (const role of ["super_admin", "admin", "moderator", "support"]) {
      expect(hasAdminPermission([role], "pricing:manage")).toBe(false);
      expect(hasAdminPermission([role], "security:manage_roles")).toBe(false);
      expect(hasAdminPermission([role], "settings:manage")).toBe(false);
    }
  });

  it("combines permissions without inventing unknown roles", () => {
    expect(permissionsForRoles(["support", "unknown"])).toEqual([
      "dashboard:read",
      "users:read",
      "support:manage",
    ]);
  });

  it("keeps the tracker as a 16-stage README projection", () => {
    expect(developmentStages).toHaveLength(16);
    expect(
      developmentStages.filter((stage) => stage.status === "accepted").slice(-1)[0],
    ).toMatchObject({
      number: 14,
      pullRequest: 12,
    });
    expect(developmentStages[14]?.status).toBe("in_progress");
  });
});
