import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdminShell } from "../src/components/shell";
import { describe, expect, it } from "vitest";

describe("admin shell accessibility", () => {
  it("provides landmark navigation and a keyboard skip link", () => {
    render(
      <MemoryRouter>
        <AdminShell
          context={{
            accountId: "a",
            roles: ["support"],
            permissions: ["dashboard:read", "users:read", "support:manage"],
            totpVerifiedAt: new Date().toISOString(),
          }}
        >
          <h1>Test dashboard</h1>
        </AdminShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole("navigation", { name: "Admin navigatsiyasi" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Asosiy kontentga o‘tish" })).toHaveAttribute(
      "href",
      "#admin-main",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "admin-main");
  });
});
