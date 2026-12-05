import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { InteractivePage } from "../src/features/interactive";

describe("frontend accessibility baseline", () => {
  it("has no representative automated axe violations", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            services: [],
            pricing: { creditCost: 0, freeFor: ["free", "pro"] },
            engine: "deterministic_typescript",
            aiUsed: false,
          },
          meta: { requestId: "axe-test" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={client}>
        <main>
          <InteractivePage />
        </main>
      </QueryClientProvider>,
    );
    const result = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(result.violations).toEqual([]);
  });
});
