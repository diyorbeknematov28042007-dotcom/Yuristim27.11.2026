PRAGMA foreign_keys = ON;

INSERT INTO research_source_registry (code, kind, base_url, enabled, verification_level, terms_note, updated_at) VALUES
  ('openalex', 'academic', 'https://api.openalex.org', 1, 'metadata', 'Public metadata API; bounded requests and provider limits apply.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('crossref', 'academic', 'https://api.crossref.org', 1, 'metadata', 'Public REST metadata API; polite identification, caching and backoff apply.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('semantic_scholar', 'academic', 'https://api.semanticscholar.org', 1, 'metadata', 'Public shared throttling applies; API key is required for higher volume.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('unpaywall', 'academic', 'https://api.unpaywall.org', 0, 'metadata', 'Requires a configured contact email; no paywall bypass.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('legal_knowledge', 'legal', 'https://yuristim.local/legal', 1, 'curated', 'Only verified Legal Knowledge Base versions are eligible.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('lex_uz', 'legal', 'https://lex.uz', 1, 'official', 'Official links only; no access control bypass or unapproved scraping.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO research_model_registry (id, provider, model_id, display_name, reasoning_effort, status, pricing_key, updated_at)
VALUES ('research-openai-primary', 'openai', 'configured-via-admin', 'Research', 'max', 'disabled', 'research.openai.reasoning', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO feature_flags (key, enabled, description) VALUES
  ('research_workspace', 1, 'Research projects, plans, notes and retained results'),
  ('research_source_discovery', 1, 'Verified bounded academic and legal source discovery'),
  ('research_exports', 1, 'Inline text research exports; binary exports require private storage')
ON CONFLICT(key) DO UPDATE SET enabled = excluded.enabled, description = excluded.description, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

UPDATE feature_flags SET enabled = 0, description = 'Blocked until OpenAI secret, verified pricing and durable execution are configured', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE key = 'research_execution';
