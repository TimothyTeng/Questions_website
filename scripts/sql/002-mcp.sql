-- Tables read by the study MCP server (src/app/mcp). Apply once per Neon branch.

create extension if not exists vector;

-- One row per test-like session: a mock, an exam set, a quiz/practice batch, or a code draft.
-- Written by the site (pushAttempt in src/lib/sync/actions.ts), read by the MCP.
create table if not exists test_attempts (
  id          text primary key,
  user_id     text not null,
  course      text not null,
  kind        text not null check (kind in ('mock', 'exam-set', 'quiz', 'practice', 'code')),
  title       text,
  item_ids    text[] not null default '{}',
  state       jsonb not null default '{}',
  status      text not null default 'in_progress' check (status in ('in_progress', 'finished', 'abandoned')),
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  updated_at  timestamptz not null default now()
);
create index if not exists test_attempts_user_updated on test_attempts (user_id, updated_at desc);

-- Notes index for search_notes. Filled by scripts/rag-ingest.ts from the question banks.
create table if not exists rag_chunks (
  id           bigserial primary key,
  course       text not null,
  source_kind  text not null check (source_kind in ('lesson', 'question', 'card', 'formula', 'file')),
  source_ref   text not null,
  title        text not null,
  citation     text,
  content      text not null,
  content_hash text not null,
  embedding    vector(384),
  tsv          tsvector generated always as (to_tsvector('english', title || ' ' || content)) stored,
  unique (course, source_ref)
);
create index if not exists rag_chunks_embedding on rag_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists rag_chunks_tsv on rag_chunks using gin (tsv);
