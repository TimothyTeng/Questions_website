// Hybrid notes search: pgvector cosine ranking fused with Postgres full-text ranking (reciprocal
// rank fusion). Falls back to keyword-only when the embedding model can't load in time.

import { sql } from "@/lib/db";
import type { Course } from "./content";
import { embedQuery, toVectorLiteral } from "./embed";

export interface Passage {
  course: string;
  kind: string;
  ref: string;
  title: string;
  citation: string | null;
  content: string;
  score: number;
}

export interface SearchResult {
  passages: Passage[];
  /** "hybrid" normally; "keyword" when the embedding model was unavailable. */
  mode: "hybrid" | "keyword";
  note?: string;
}

const RRF_K = 60;

export async function searchNotes(query: string, opts: { course?: Course | null; k?: number; kinds?: string[] } = {}): Promise<SearchResult> {
  const k = Math.min(Math.max(opts.k ?? 6, 1), 20);
  const course = opts.course ?? null;
  const kinds = opts.kinds?.length ? opts.kinds : null;
  const pool = k * 4;

  let vec: string | null = null;
  let note: string | undefined;
  try {
    vec = toVectorLiteral(await embedQuery(query));
  } catch (e) {
    note = `Semantic search unavailable (${(e as Error).message}); keyword results only.`;
  }

  const rows = vec
    ? await sql()`
        with sem as (
          select id, row_number() over (order by embedding <=> ${vec}::vector) as r
          from rag_chunks
          where embedding is not null
            and (${course}::text is null or course = ${course})
            and (${kinds}::text[] is null or source_kind = any(${kinds}::text[]))
          order by embedding <=> ${vec}::vector
          limit ${pool}
        ),
        kw as (
          select id, row_number() over (order by ts_rank_cd(tsv, q) desc) as r
          from rag_chunks, websearch_to_tsquery('english', ${query}) q
          where tsv @@ q
            and (${course}::text is null or course = ${course})
            and (${kinds}::text[] is null or source_kind = any(${kinds}::text[]))
          order by ts_rank_cd(tsv, q) desc
          limit ${pool}
        ),
        fused as (
          select id, sum(1.0 / (${RRF_K} + r)) as score
          from (select * from sem union all select * from kw) x
          group by id
        )
        select c.course, c.source_kind as kind, c.source_ref as ref, c.title, c.citation, c.content, f.score
        from fused f join rag_chunks c using (id)
        order by f.score desc
        limit ${k}`
    : await sql()`
        select course, source_kind as kind, source_ref as ref, title, citation, content, ts_rank_cd(tsv, q) as score
        from rag_chunks, websearch_to_tsquery('english', ${query}) q
        where tsv @@ q
          and (${course}::text is null or course = ${course})
          and (${kinds}::text[] is null or source_kind = any(${kinds}::text[]))
        order by score desc
        limit ${k}`;

  return {
    passages: rows.map((r) => ({ ...(r as Omit<Passage, "score">), score: Number(r.score) })),
    mode: vec ? "hybrid" : "keyword",
    note,
  };
}
