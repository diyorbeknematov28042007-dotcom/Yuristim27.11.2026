import { env, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { bearerHeaders, createBotSession, createOwnerSession } from "../helpers/auth";

const dataOf = async <T>(response: Response): Promise<T> =>
  (await response.json<{ data: T }>()).data;

describe("Stage 10 research engine", () => {
  it("keeps workspace account-isolated and execution prerequisites explicit", async () => {
    const first = await createBotSession(SELF, "910000101");
    const second = await createBotSession(SELF, "910000102");
    const firstHeaders = bearerHeaders(first.accessToken);
    const secondHeaders = bearerHeaders(second.accessToken);

    const capabilities = await SELF.fetch("https://example.test/api/v1/research/capabilities", {
      headers: firstHeaders,
    });
    expect(capabilities.status).toBe(200);
    expect(await dataOf<Record<string, unknown>>(capabilities)).toMatchObject({
      modes: ["source_finder", "deep_research", "academic_research"],
      activePro: false,
      limits: { concurrentJobs: 3, filesPerUpload: 10 },
      execution: {
        available: false,
        providerConfigured: false,
        durableExecutionConfigured: false,
      },
    });

    const projectResponse = await SELF.fetch("https://example.test/api/v1/research/projects", {
      method: "POST",
      headers: firstHeaders,
      body: JSON.stringify({ title: "Synthetic research project", locale: "uz" }),
    });
    expect(projectResponse.status).toBe(201);
    const project = await dataOf<{ id: string }>(projectResponse);

    const crossAccount = await SELF.fetch(
      `https://example.test/api/v1/research/projects/${project.id}`,
      { headers: secondHeaders },
    );
    expect(crossAccount.status).toBe(404);

    const freePlan = await SELF.fetch("https://example.test/api/v1/research/plans", {
      method: "POST",
      headers: { ...firstHeaders, "idempotency-key": "research-plan-free-001" },
      body: JSON.stringify({
        projectId: project.id,
        mode: "source_finder",
        topic: "Synthetic legal research",
        sourceTypes: ["legal", "academic"],
        citationStyle: "oscola",
      }),
    });
    expect(freePlan.status).toBe(403);
    expect(await freePlan.json()).toMatchObject({ error: { code: "FORBIDDEN" } });

    const owner = await createOwnerSession(SELF);
    const grant = await SELF.fetch(
      "https://example.test/api/v1/admin/financial/subscriptions/grant",
      {
        method: "POST",
        headers: { ...owner.headers, "idempotency-key": "research-pro-grant-001" },
        body: JSON.stringify({ accountId: first.accountId, plan: "pro", durationDays: 30 }),
      },
    );
    expect(grant.status).toBe(201);

    const planResponse = await SELF.fetch("https://example.test/api/v1/research/plans", {
      method: "POST",
      headers: { ...firstHeaders, "idempotency-key": "research-plan-pro-001" },
      body: JSON.stringify({
        projectId: project.id,
        mode: "deep_research",
        topic: "Synthetic comparative legal research",
        sourceTypes: ["legal", "academic"],
        citationStyle: "apa",
      }),
    });
    expect(planResponse.status).toBe(201);
    expect(await dataOf<Record<string, unknown>>(planResponse)).toMatchObject({
      approvalRequired: false,
      blocker: "verified_research_pricing_unavailable",
      plan: { status: "blocked", sourceTarget: 100 },
    });

    const upload = await SELF.fetch("https://example.test/api/v1/research/files", {
      method: "POST",
      headers: firstHeaders,
      body: "{}",
    });
    expect(upload.status).toBe(403);
    expect(await upload.json()).toMatchObject({ error: { code: "FEATURE_DISABLED" } });
  });

  it("defaults to deny without authentication", async () => {
    const response = await SELF.fetch("https://example.test/api/v1/research/capabilities");
    expect(response.status).toBe(401);
  });

  it("manages memory, taxonomy, notes and account-owned report versions", async () => {
    const session = await createBotSession(SELF, "910000103");
    const headers = bearerHeaders(session.accessToken);
    const projectResponse = await SELF.fetch("https://example.test/api/v1/research/projects", {
      method: "POST",
      headers,
      body: JSON.stringify({ title: "Workspace test", locale: "uz" }),
    });
    const project = await dataOf<{ id: string }>(projectResponse);

    const memory = await SELF.fetch(
      `https://example.test/api/v1/research/projects/${project.id}/memory`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ content: "Consent-bound memory", consentVersion: "research-v1" }),
      },
    );
    expect(memory.status).toBe(200);

    const folderResponse = await SELF.fetch("https://example.test/api/v1/research/folders", {
      method: "POST",
      headers,
      body: JSON.stringify({ name: "Private folder" }),
    });
    const folder = await dataOf<{ id: string }>(folderResponse);
    const tagResponse = await SELF.fetch("https://example.test/api/v1/research/tags", {
      method: "POST",
      headers,
      body: JSON.stringify({ name: "mehnat" }),
    });
    const tag = await dataOf<{ id: string }>(tagResponse);
    const organized = await SELF.fetch(
      `https://example.test/api/v1/research/projects/${project.id}/organization`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ folderId: folder.id, tagIds: [tag.id] }),
      },
    );
    expect(organized.status).toBe(200);

    const noteResponse = await SELF.fetch(
      `https://example.test/api/v1/research/projects/${project.id}/notes`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ title: "Qayd", content: "Faqat loyiha egasiga" }),
      },
    );
    const note = await dataOf<{ id: string }>(noteResponse);
    const noteUpdate = await SELF.fetch(`https://example.test/api/v1/research/notes/${note.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ title: "Yangilangan qayd", content: "Versiya" }),
    });
    expect(noteUpdate.status).toBe(200);

    const now = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO research_plans (
          id, project_id, account_id, mode, topic, source_types_json, citation_style,
          source_target, estimated_units, status, idempotency_key, request_hash, created_at
        ) VALUES ('workspace-plan', ?1, ?2, 'source_finder', 'Synthetic report fixture',
          '["academic"]', 'apa', 1, 1, 'approved', 'workspace-plan-idem', ?3, ?4)`,
      ).bind(project.id, session.accountId, "1".repeat(64), now),
      env.DB.prepare(
        `INSERT INTO research_jobs (
          id, plan_id, project_id, account_id, status, current_step, completed_steps,
          total_steps, discovered_sources, verified_sources, created_at, updated_at, finished_at
        ) VALUES ('workspace-job', 'workspace-plan', ?1, ?2, 'completed', 'completed', 8, 8, 1, 1, ?3, ?3, ?3)`,
      ).bind(project.id, session.accountId, now),
      env.DB.prepare(
        `INSERT INTO research_sources (
          id, provider, external_id, title, authors_json, published_at, doi, official_url,
          publisher, content_scope, open_access, verification_status, retraction_status,
          verified_at, created_at
        ) VALUES ('workspace-source', 'crossref', '10.1000/workspace', 'Synthetic fixture source',
          '["Fixture Author"]', '2026-01-01', '10.1000/workspace',
          'https://doi.org/10.1000/workspace', 'Fixture Publisher', 'metadata', 0,
          'verified', 'indeterminate', ?1, ?1)`,
      ).bind(now),
      env.DB.prepare(
        `INSERT INTO research_job_sources (job_id, source_id, account_id, relevance_milli, included)
         VALUES ('workspace-job', 'workspace-source', ?1, 900, 1)`,
      ).bind(session.accountId),
      env.DB.prepare(
        `INSERT INTO research_reports (
          id, job_id, project_id, account_id, report_type, title, current_version, created_at, updated_at
        ) VALUES ('workspace-report', 'workspace-job', ?1, ?2, 'source_collection',
          'Synthetic report', 1, ?3, ?3)`,
      ).bind(project.id, session.accountId, now),
      env.DB.prepare(
        `INSERT INTO research_report_versions (
          report_id, version, account_id, content_markdown, content_hash, edit_source, created_at
        ) VALUES ('workspace-report', 1, ?1, '# Synthetic report', ?2, 'research', ?3)`,
      ).bind(session.accountId, "2".repeat(64), now),
    ]);

    const edit = await SELF.fetch("https://example.test/api/v1/research/reports/workspace-report", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ title: "Edited report", contentMarkdown: "# Edited" }),
    });
    expect(edit.status).toBe(200);
    expect(await dataOf<Record<string, unknown>>(edit)).toMatchObject({ currentVersion: 2 });

    const bibliography = await SELF.fetch(
      "https://example.test/api/v1/research/reports/workspace-report/exports",
      {
        method: "POST",
        headers,
        body: JSON.stringify({ format: "bibtex" }),
      },
    );
    expect(bibliography.status).toBe(201);
    expect(await dataOf<Record<string, unknown>>(bibliography)).toMatchObject({
      format: "bibtex",
      status: "ready_inline",
    });
    const audit = await env.DB.prepare(
      "SELECT status, checked_sources AS checkedSources FROM research_citation_audits WHERE report_id = 'workspace-report'",
    ).first<{ status: string; checkedSources: number }>();
    expect(audit).toEqual({ status: "passed", checkedSources: 1 });
  });
});
