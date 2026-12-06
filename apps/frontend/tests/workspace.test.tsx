import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { InteractivePage } from "../src/features/interactive";
import { ResearchPage } from "../src/features/research";
import { describe, expect, it, vi } from "vitest";

const envelope = (data: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify({ success: true, data, meta: { requestId: "test" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const requestPath = (input: RequestInfo | URL): string => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  return new URL(url, "https://yuristim.test").pathname;
};

describe("Stage 12 workspaces", () => {
  it("loads interactive history and reminder states from their backend endpoints", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const path = requestPath(input);
      if (path === "/api/v1/interactive/history") return envelope({ items: [] });
      if (path === "/api/v1/interactive/reminders")
        return envelope({ items: [], delivery: "blocked_notification_adapter_not_configured" });
      return envelope({ services: [], pricing: { creditCost: 0 }, aiUsed: false });
    });
    render(
      <QueryClientProvider client={client()}>
        <InteractivePage />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Tarix" }));
    expect(await screen.findByText("Hisob-kitoblar tarixi bo‘sh")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Eslatmalar" }));
    expect(await screen.findByText("Eslatma yo‘q")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/interactive/history?limit=50",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("keeps research project creation available when execution is blocked", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const path = requestPath(input);
      if (path === "/api/v1/research/capabilities")
        return envelope({
          activePro: false,
          execution: {
            available: false,
            featureEnabled: false,
            providerConfigured: false,
            pricingConfigured: false,
            durableExecutionConfigured: false,
          },
          infrastructure: {},
          limits: { parallelJobs: 3, fileBytes: 52_428_800, filesPerUpload: 10 },
        });
      return envelope({ projects: [] });
    });
    render(
      <QueryClientProvider client={client()}>
        <ResearchPage />
      </QueryClientProvider>,
    );

    const create = await screen.findByRole("button", { name: "Yangi loyiha" });
    expect(create).toBeEnabled();
    fireEvent.click(create);
    expect(screen.getByRole("dialog", { name: "Research loyihasi yaratish" })).toBeInTheDocument();
  });
});
