import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { InteractivePage } from "../src/features/interactive";
import { describe, expect, it, vi } from "vitest";

const envelope = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data, meta: { requestId: "test" } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("interactive services UI", () => {
  it("shows all eight free deterministic services and fail-closed duty state", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      envelope({
        services: [],
        pricing: { creditCost: 0, freeFor: ["free", "pro"] },
        engine: "deterministic_typescript",
        aiUsed: false,
      }),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <InteractivePage />
      </QueryClientProvider>,
    );
    for (const name of [
      "Aliment",
      "Davlat boji",
      "Mehnat",
      "Huquqiy muddatlar",
      "Meros",
      "Jarimalar",
      "Sudlovlilik",
      "Ipoteka",
    ]) {
      expect(
        await screen.findByRole("button", { name: new RegExp(name, "i") }),
      ).toBeInTheDocument();
    }
    expect(screen.getAllByText("0 kredit · AI ishlatilmaydi")).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: /Davlat boji/i }));
    expect(screen.getByText("Tasdiqlangan stavka reyestri mavjud emas")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hisoblash" })).not.toBeInTheDocument();
  });
});
