export const researchModes = ["source_finder", "deep_research", "academic_research"] as const;
export type ResearchMode = (typeof researchModes)[number];

export const citationStyles = ["apa", "oscola", "chicago", "gost"] as const;
export type CitationStyle = (typeof citationStyles)[number];

export const sourceProviders = [
  "openalex",
  "crossref",
  "semantic_scholar",
  "unpaywall",
  "legal_knowledge",
  "lex_uz",
] as const;
export type ResearchSourceProvider = (typeof sourceProviders)[number];

export const researchLimits = {
  concurrentJobs: 3,
  fileBytes: 50 * 1024 * 1024,
  filesPerUpload: 10,
  sourceTargets: { source_finder: 30, deep_research: 100, academic_research: 300 },
} as const;

export type NormalizedResearchSource = {
  provider: ResearchSourceProvider;
  externalId: string;
  title: string;
  authors: string[];
  publishedAt: string | null;
  doi: string | null;
  officialUrl: string;
  publisher: string | null;
  abstract: string | null;
  accessLevel: "metadata" | "abstract" | "full_text";
  openAccess: boolean | null;
  retractionStatus: "not_checked" | "no_signal" | "retracted" | "indeterminate";
};

const normalizedText = (value: string, maximum: number): string =>
  value.normalize("NFKC").replace(/\s+/gu, " ").trim().slice(0, maximum);

export const normalizeResearchTopic = (value: string): string => normalizedText(value, 500);

const MAX_PROVIDER_BYTES = 2 * 1024 * 1024;

const boundedJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) throw new Error(`provider_http_${response.status}`);
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_PROVIDER_BYTES) {
    throw new Error("provider_payload_too_large");
  }
  const reader = response.body?.getReader();
  if (reader === undefined) throw new Error("provider_empty_body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    total += result.value.byteLength;
    if (total > MAX_PROVIDER_BYTES) {
      await reader.cancel("payload limit");
      throw new Error("provider_payload_too_large");
    }
    chunks.push(result.value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(body)) as T;
};

const providerFetch = async <T>(url: URL, signal: AbortSignal): Promise<T> =>
  boundedJson<T>(
    await fetch(url, {
      signal,
      headers: { accept: "application/json", "user-agent": "Yuristim-Research/0.10.1" },
    }),
  );

const cleanDoi = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const result = value
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//iu, "")
    .trim()
    .toLowerCase();
  return /^10\.\d{4,9}\/.+/u.test(result) ? result.slice(0, 255) : null;
};

export class OpenAlexSourceAdapter {
  async search(
    query: string,
    limit: number,
    signal: AbortSignal,
  ): Promise<NormalizedResearchSource[]> {
    const url = new URL("https://api.openalex.org/works");
    url.searchParams.set("search", normalizeResearchTopic(query));
    url.searchParams.set("per-page", String(Math.min(Math.max(limit, 1), 25)));
    url.searchParams.set(
      "select",
      "id,display_name,authorships,publication_date,doi,primary_location,open_access,type",
    );
    const payload = await providerFetch<{
      results?: Array<{
        id?: string;
        display_name?: string;
        authorships?: Array<{ author?: { display_name?: string } }>;
        publication_date?: string;
        doi?: string;
        primary_location?: { landing_page_url?: string; source?: { display_name?: string } };
        open_access?: { is_oa?: boolean };
      }>;
    }>(url, signal);
    return (payload.results ?? []).flatMap((item) => {
      if (typeof item.id !== "string" || typeof item.display_name !== "string") return [];
      return [
        {
          provider: "openalex" as const,
          externalId: item.id.slice(0, 255),
          title: normalizedText(item.display_name, 1000),
          authors: (item.authorships ?? [])
            .flatMap((a) =>
              a.author?.display_name ? [normalizedText(a.author.display_name, 200)] : [],
            )
            .slice(0, 50),
          publishedAt: item.publication_date ?? null,
          doi: cleanDoi(item.doi),
          officialUrl: item.primary_location?.landing_page_url ?? item.id,
          publisher: item.primary_location?.source?.display_name ?? null,
          abstract: null,
          accessLevel: "metadata" as const,
          openAccess: item.open_access?.is_oa ?? null,
          retractionStatus: "not_checked" as const,
        },
      ];
    });
  }
}

export class CrossrefSourceAdapter {
  async search(
    query: string,
    limit: number,
    signal: AbortSignal,
  ): Promise<NormalizedResearchSource[]> {
    const url = new URL("https://api.crossref.org/works");
    url.searchParams.set("query", normalizeResearchTopic(query));
    url.searchParams.set("rows", String(Math.min(Math.max(limit, 1), 20)));
    const payload = await providerFetch<{ message?: { items?: Array<Record<string, unknown>> } }>(
      url,
      signal,
    );
    return (payload.message?.items ?? []).flatMap((item) => {
      const doi = cleanDoi(item.DOI);
      const title =
        Array.isArray(item.title) && typeof item.title[0] === "string" ? item.title[0] : null;
      if (doi === null || title === null) return [];
      const authors = Array.isArray(item.author)
        ? item.author
            .flatMap((author) => {
              if (typeof author !== "object" || author === null) return [];
              const value = author as { given?: unknown; family?: unknown };
              const name = [value.given, value.family]
                .filter((v): v is string => typeof v === "string")
                .join(" ");
              return name.length > 0 ? [normalizedText(name, 200)] : [];
            })
            .slice(0, 50)
        : [];
      return [
        {
          provider: "crossref" as const,
          externalId: doi,
          title: normalizedText(title, 1000),
          authors,
          publishedAt: null,
          doi,
          officialUrl: `https://doi.org/${doi}`,
          publisher:
            typeof item.publisher === "string" ? normalizedText(item.publisher, 300) : null,
          abstract:
            typeof item.abstract === "string"
              ? normalizedText(item.abstract.replace(/<[^>]*>/gu, " "), 8000)
              : null,
          accessLevel:
            typeof item.abstract === "string" ? ("abstract" as const) : ("metadata" as const),
          openAccess: null,
          retractionStatus: "indeterminate" as const,
        },
      ];
    });
  }
}

export class SemanticScholarSourceAdapter {
  constructor(private readonly apiKey?: string) {}

  async search(
    query: string,
    limit: number,
    signal: AbortSignal,
  ): Promise<NormalizedResearchSource[]> {
    const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
    url.searchParams.set("query", normalizeResearchTopic(query));
    url.searchParams.set("limit", String(Math.min(Math.max(limit, 1), 20)));
    url.searchParams.set(
      "fields",
      "paperId,title,authors,year,publicationDate,externalIds,url,venue,abstract,openAccessPdf",
    );
    const headers = new Headers({
      accept: "application/json",
      "user-agent": "Yuristim-Research/0.10.1",
    });
    if (this.apiKey !== undefined) headers.set("x-api-key", this.apiKey);
    const payload = await boundedJson<{
      data?: Array<{
        paperId?: string;
        title?: string;
        authors?: Array<{ name?: string }>;
        publicationDate?: string;
        externalIds?: { DOI?: string };
        url?: string;
        venue?: string;
        abstract?: string;
        openAccessPdf?: { url?: string } | null;
      }>;
    }>(await fetch(url, { signal, headers }));
    return (payload.data ?? []).flatMap((item) => {
      if (item.paperId === undefined || item.title === undefined || item.url === undefined)
        return [];
      return [
        {
          provider: "semantic_scholar" as const,
          externalId: item.paperId.slice(0, 255),
          title: normalizedText(item.title, 1000),
          authors: (item.authors ?? [])
            .flatMap((a) => (a.name === undefined ? [] : [normalizedText(a.name, 200)]))
            .slice(0, 50),
          publishedAt: item.publicationDate ?? null,
          doi: cleanDoi(item.externalIds?.DOI),
          officialUrl: item.url,
          publisher: item.venue === undefined ? null : normalizedText(item.venue, 300),
          abstract: item.abstract === undefined ? null : normalizedText(item.abstract, 8000),
          accessLevel: item.abstract === undefined ? ("metadata" as const) : ("abstract" as const),
          openAccess: item.openAccessPdf !== null && item.openAccessPdf !== undefined,
          retractionStatus: "not_checked" as const,
        },
      ];
    });
  }
}

export class UnpaywallSourceAdapter {
  constructor(private readonly contactEmail?: string) {}

  async lookupDoi(doi: string, signal: AbortSignal): Promise<NormalizedResearchSource> {
    if (this.contactEmail === undefined || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(this.contactEmail)) {
      throw new Error("unpaywall_contact_email_required");
    }
    const normalizedDoi = cleanDoi(doi);
    if (normalizedDoi === null) throw new Error("invalid_doi");
    const url = new URL(`https://api.unpaywall.org/v2/${encodeURIComponent(normalizedDoi)}`);
    url.searchParams.set("email", this.contactEmail);
    const item = await providerFetch<{
      doi?: string;
      title?: string;
      genre?: string;
      published_date?: string;
      journal_name?: string;
      is_oa?: boolean;
      best_oa_location?: { url?: string } | null;
      z_authors?: Array<{ given?: string; family?: string }>;
    }>(url, signal);
    if (item.title === undefined) throw new Error("unpaywall_invalid_response");
    return {
      provider: "unpaywall",
      externalId: normalizedDoi,
      title: normalizedText(item.title, 1000),
      authors: (item.z_authors ?? [])
        .map((a) => normalizedText([a.given, a.family].filter(Boolean).join(" "), 200))
        .filter(Boolean)
        .slice(0, 50),
      publishedAt: item.published_date ?? null,
      doi: normalizedDoi,
      officialUrl: item.best_oa_location?.url ?? `https://doi.org/${normalizedDoi}`,
      publisher: item.journal_name ?? null,
      abstract: null,
      accessLevel: "metadata",
      openAccess: item.is_oa ?? null,
      retractionStatus: "not_checked",
    };
  }
}

export type OpenAIResearchResult = {
  responseId: string;
  outputText: string;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cachedInputTokens?: number;
};

export class OpenAIResearchAdapter {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = "https://api.openai.com/v1",
  ) {
    if (apiKey.trim().length === 0) throw new Error("openai_api_key_required");
  }

  async execute(input: {
    model: string;
    instructions: string;
    prompt: string;
    reasoningEffort: "high" | "max";
    signal: AbortSignal;
    maxOutputTokens?: number;
  }): Promise<OpenAIResearchResult> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/u, "")}/responses`, {
      method: "POST",
      signal: input.signal,
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        model: input.model,
        instructions: input.instructions,
        input: input.prompt,
        reasoning: { effort: input.reasoningEffort },
        max_output_tokens: input.maxOutputTokens ?? 4096,
        store: false,
      }),
    });
    const payload = await boundedJson<{
      id?: string;
      output_text?: string;
      output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
      usage?: {
        input_tokens?: number;
        input_tokens_details?: { cached_tokens?: number };
        output_tokens?: number;
        output_tokens_details?: { reasoning_tokens?: number };
      };
    }>(response);
    const outputText =
      payload.output_text ??
      (payload.output ?? [])
        .filter((item) => item.type === "message")
        .flatMap((item) => item.content ?? [])
        .filter((part) => part.type === "output_text" && typeof part.text === "string")
        .map((part) => part.text)
        .join("");
    if (
      typeof payload.id !== "string" ||
      outputText.trim().length === 0 ||
      payload.usage === undefined
    ) {
      throw new Error("openai_usage_required");
    }
    const inputTokens = payload.usage.input_tokens;
    const outputTokens = payload.usage.output_tokens;
    if (
      typeof inputTokens !== "number" ||
      typeof outputTokens !== "number" ||
      !Number.isSafeInteger(inputTokens) ||
      !Number.isSafeInteger(outputTokens) ||
      inputTokens < 0 ||
      outputTokens < 0
    ) {
      throw new Error("openai_usage_required");
    }
    return {
      responseId: payload.id,
      outputText,
      inputTokens,
      outputTokens,
      ...(payload.usage.input_tokens_details?.cached_tokens !== undefined
        ? { cachedInputTokens: payload.usage.input_tokens_details.cached_tokens }
        : {}),
      reasoningTokens: payload.usage.output_tokens_details?.reasoning_tokens ?? 0,
    };
  }
}

export const citationFromSource = (
  source: NormalizedResearchSource,
  style: CitationStyle,
): string => {
  const authors = source.authors.length > 0 ? source.authors.join(", ") : "Muallif ko‘rsatilmagan";
  const year = source.publishedAt?.slice(0, 4) ?? "sana yo‘q";
  const doi = source.doi === null ? source.officialUrl : `https://doi.org/${source.doi}`;
  if (style === "apa")
    return `${authors} (${year}). ${source.title}. ${source.publisher ?? "Nashriyot ko‘rsatilmagan"}. ${doi}`;
  if (style === "oscola") return `${authors}, ‘${source.title}’ (${year}) ${doi}`;
  if (style === "chicago")
    return `${authors}. “${source.title}.” ${source.publisher ?? "Nashriyot ko‘rsatilmagan"}, ${year}. ${doi}.`;
  return `${authors}. ${source.title}. — ${source.publisher ?? "Nashriyot ko‘rsatilmagan"}, ${year}. — ${doi}.`;
};

export type SourceVerificationCheck = {
  type: "doi" | "author" | "publisher" | "availability" | "retraction" | "full_text";
  status: "passed" | "failed" | "indeterminate";
  reason: string;
};

export type SourceVerificationResult = {
  eligibleForReport: boolean;
  checks: SourceVerificationCheck[];
};

export const verifyNormalizedSource = (
  source: NormalizedResearchSource,
): SourceVerificationResult => {
  const checks: SourceVerificationCheck[] = [];
  checks.push({
    type: "doi",
    status:
      source.doi === null
        ? "indeterminate"
        : cleanDoi(source.doi) === source.doi
          ? "passed"
          : "failed",
    reason: source.doi === null ? "doi_not_supplied" : "doi_syntax_checked",
  });
  checks.push({
    type: "author",
    status: source.authors.length > 0 ? "passed" : "indeterminate",
    reason: source.authors.length > 0 ? "author_metadata_present" : "author_metadata_missing",
  });
  checks.push({
    type: "publisher",
    status: source.publisher === null ? "indeterminate" : "passed",
    reason: source.publisher === null ? "publisher_metadata_missing" : "publisher_metadata_present",
  });
  const urlStatus: SourceVerificationCheck["status"] = (() => {
    try {
      return new URL(source.officialUrl).protocol === "https:" ? "passed" : "failed";
    } catch {
      return "failed";
    }
  })();
  checks.push({
    type: "availability",
    status: urlStatus,
    reason: urlStatus === "passed" ? "https_location_present_not_fetched" : "invalid_official_url",
  });
  checks.push({
    type: "retraction",
    status:
      source.retractionStatus === "retracted"
        ? "failed"
        : source.retractionStatus === "no_signal"
          ? "passed"
          : "indeterminate",
    reason: `retraction_${source.retractionStatus}`,
  });
  checks.push({
    type: "full_text",
    status: source.accessLevel === "full_text" ? "passed" : "indeterminate",
    reason:
      source.accessLevel === "full_text" ? "full_text_available" : `${source.accessLevel}_only`,
  });
  return {
    eligibleForReport:
      source.title.length > 0 && urlStatus === "passed" && source.retractionStatus !== "retracted",
    checks,
  };
};

export const deduplicateResearchSources = (
  sources: NormalizedResearchSource[],
): NormalizedResearchSource[] => {
  const seen = new Set<string>();
  const unique: NormalizedResearchSource[] = [];
  for (const source of sources) {
    const key =
      source.doi === null ? `${source.provider}:${source.externalId}` : `doi:${source.doi}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(source);
  }
  return unique;
};

const exportKey = (source: NormalizedResearchSource, index: number): string => {
  const author = source.authors[0]?.split(/\s+/u).at(-1) ?? "source";
  const year = source.publishedAt?.slice(0, 4) ?? "nd";
  const normalized = `${author}${year}${index + 1}`.replace(/[^A-Za-z0-9_-]/gu, "");
  return normalized.length > 0 ? normalized : `source${index + 1}`;
};

export const exportBibliography = (
  sources: NormalizedResearchSource[],
  format: "bibtex" | "ris",
): string => {
  if (format === "ris") {
    return sources
      .flatMap((source) => [
        "TY  - JOUR",
        `TI  - ${source.title}`,
        ...source.authors.map((author) => `AU  - ${author}`),
        ...(source.publishedAt === null ? [] : [`PY  - ${source.publishedAt.slice(0, 4)}`]),
        ...(source.publisher === null ? [] : [`JO  - ${source.publisher}`]),
        ...(source.doi === null ? [] : [`DO  - ${source.doi}`]),
        `UR  - ${source.officialUrl}`,
        "ER  - ",
        "",
      ])
      .join("\n");
  }
  return sources
    .map((source, index) => {
      const fields = [
        `  title = {${source.title.replace(/[{}]/gu, "")}}`,
        ...(source.authors.length === 0
          ? []
          : [`  author = {${source.authors.join(" and ").replace(/[{}]/gu, "")}}`]),
        ...(source.publishedAt === null ? [] : [`  year = {${source.publishedAt.slice(0, 4)}}`]),
        ...(source.publisher === null
          ? []
          : [`  journal = {${source.publisher.replace(/[{}]/gu, "")}}`]),
        ...(source.doi === null ? [] : [`  doi = {${source.doi}}`]),
        `  url = {${source.officialUrl}}`,
      ];
      return `@article{${exportKey(source, index)},\n${fields.join(",\n")}\n}`;
    })
    .join("\n\n");
};

export const researchInfrastructureState = {
  aiExecution: "blocked_openai_secret_and_verified_pricing_required",
  backgroundExecution: "blocked_queue_workflow_not_authorized",
  privateFiles: "blocked_private_r2_unavailable",
  semanticSearch: "blocked_vectorize_unavailable",
  durableState: "d1_checkpoint_foundation_available",
} as const;
