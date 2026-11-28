import {
  citationFromSource,
  CrossrefSourceAdapter,
  normalizeResearchTopic,
  researchLimits,
  type NormalizedResearchSource,
} from "@yuristim/research";
import { afterEach, describe, expect, it, vi } from "vitest";

const source: NormalizedResearchSource = {
  provider: "crossref",
  externalId: "10.1000/test",
  title: "Verified synthetic title",
  authors: ["Synthetic Author"],
  publishedAt: "2026-01-01",
  doi: "10.1000/test",
  officialUrl: "https://doi.org/10.1000/test",
  publisher: "Synthetic Publisher",
  abstract: null,
  accessLevel: "metadata",
  openAccess: null,
  retractionStatus: "indeterminate",
};

describe("Research domain", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("normalizes topics and preserves approved hard limits", () => {
    expect(normalizeResearchTopic("  Mehnat\n\t huquqi  ")).toBe("Mehnat huquqi");
    expect(researchLimits).toMatchObject({
      concurrentJobs: 3,
      fileBytes: 52_428_800,
      filesPerUpload: 10,
    });
  });

  it("formats only source-backed citation fields in all approved styles", () => {
    for (const style of ["apa", "oscola", "chicago", "gost"] as const) {
      const citation = citationFromSource(source, style);
      expect(citation).toContain(source.title);
      expect(citation).toContain("10.1000/test");
      expect(citation).not.toContain("undefined");
    }
  });

  it("normalizes Crossref metadata and marks retraction state indeterminate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              message: {
                items: [
                  {
                    DOI: "10.1000/TEST",
                    title: ["Synthetic verified metadata"],
                    author: [{ given: "Test", family: "Author" }],
                    publisher: "Test Publisher",
                    abstract: "<jats:p>Abstract only</jats:p>",
                  },
                ],
              },
            }),
            { headers: { "content-type": "application/json" } },
          ),
        ),
      ),
    );
    const results = await new CrossrefSourceAdapter().search(
      "synthetic query",
      5,
      new AbortController().signal,
    );
    expect(results[0]).toMatchObject({
      doi: "10.1000/test",
      accessLevel: "abstract",
      retractionStatus: "indeterminate",
    });
  });

  it("rejects oversized provider responses before parsing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response("{}", { headers: { "content-length": String(3 * 1024 * 1024) } }),
        ),
      ),
    );
    await expect(
      new CrossrefSourceAdapter().search("synthetic", 1, new AbortController().signal),
    ).rejects.toThrow("provider_payload_too_large");
  });
});
