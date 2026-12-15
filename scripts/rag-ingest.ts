// Builds the notes index for the study MCP (npm run rag:ingest).
//  - Walks every course bank (lessons, questions with worked solutions, flashcards, formulas) into chunks.
//  - Embeds only new or changed chunks with the local bge-small model, upserts them into rag_chunks,
//    and removes chunks whose source no longer exists. Raw-file chunks (source_kind 'file') are kept.
// Needs DATABASE_URL (read from .env.local by the npm script).
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { allChunks } from "../src/lib/mcp/content";
import { EMBED_MODEL, embedPassages, toVectorLiteral } from "../src/lib/mcp/embed";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (put it in .env.local)");
const sql = neon(url);
const force = process.argv.includes("--force");

const chunks = allChunks();
const hashOf = (c: (typeof chunks)[number]) => createHash("sha256").update(`${EMBED_MODEL}\n${c.title}\n${c.citation ?? ""}\n${c.content}`).digest("hex").slice(0, 32);
const keyOf = (course: string, ref: string) => `${course}\u0000${ref}`;

const dupes = new Set<string>();
const seen = new Set<string>();
for (const c of chunks) {
  const k = keyOf(c.course, c.sourceRef);
  if (seen.has(k)) dupes.add(k);
  seen.add(k);
}
if (dupes.size) throw new Error(`Duplicate chunk refs: ${[...dupes].slice(0, 5).join(", ")}`);

async function main() {
  const existing = await sql`select course, source_ref, content_hash, embedding is not null as has_vec from rag_chunks where source_kind <> 'file'`;
  const have = new Map(existing.map((r) => [keyOf(r.course, r.source_ref), r as { content_hash: string; has_vec: boolean }]));

  const todo = chunks.filter((c) => {
    const h = have.get(keyOf(c.course, c.sourceRef));
    return force || !h || !h.has_vec || h.content_hash !== hashOf(c);
  });

  const byCourse = chunks.reduce<Record<string, number>>((a, c) => ((a[c.course] = (a[c.course] ?? 0) + 1), a), {});
  console.log(`${chunks.length} chunks (${Object.entries(byCourse).map(([k, v]) => `${k} ${v}`).join(", ")}); ${todo.length} to embed.`);

  // Embed and save in batches, so an interrupted run resumes where it stopped.
  const t0 = Date.now();
  const BATCH = 64;
  for (let i = 0; i < todo.length; i += BATCH) {
    const part = todo.slice(i, i + BATCH);
    const vecs = await embedPassages(part.map((c) => `${c.title}
${c.content}`), 16);
    const rows = part.map((c, j) => ({
      course: c.course,
      kind: c.sourceKind,
      ref: c.sourceRef,
      title: c.title,
      citation: c.citation ?? null,
      content: c.content,
      hash: hashOf(c),
      vec: toVectorLiteral(vecs[j]),
    }));
    await sql`
      insert into rag_chunks (course, source_kind, source_ref, title, citation, content, content_hash, embedding)
      select r.course, r.kind, r.ref, r.title, r.citation, r.content, r.hash, r.vec::vector
      from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
        as r(course text, kind text, ref text, title text, citation text, content text, hash text, vec text)
      on conflict (course, source_ref) do update
        set source_kind = excluded.source_kind, title = excluded.title, citation = excluded.citation,
            content = excluded.content, content_hash = excluded.content_hash, embedding = excluded.embedding`;
    const done = Math.min(i + BATCH, todo.length);
    if (done % 640 < BATCH || done === todo.length) console.log(`  ${done}/${todo.length} embedded and saved (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }

  const current = chunks.map((c) => ({ course: c.course, ref: c.sourceRef }));
  const gone = await sql`
    delete from rag_chunks c
    where c.source_kind <> 'file'
      and not exists (
        select 1 from jsonb_to_recordset(${JSON.stringify(current)}::jsonb) as k(course text, ref text)
        where k.course = c.course and k.ref = c.source_ref)
    returning 1`;
  console.log(`Upserted ${todo.length}, removed ${gone.length} stale chunk(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
