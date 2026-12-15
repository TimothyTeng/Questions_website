// Checks the study MCP (npm run check:mcp):
//  - every bank item resolves, and the auto-graders accept each item's own answer key and reject a wrong option,
//  - Verilog reference designs pass and starters don't,
//  - notes search finds the expected lesson for a set of spot queries,
//  - every tool runs end to end through an in-memory MCP client for a real user (needs DATABASE_URL).
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { neon } from "@neondatabase/serverless";
import { COURSES, itemsOf, type Course } from "../src/lib/mcp/content";
import { searchNotes } from "../src/lib/mcp/rag";
import { createStudyServer } from "../src/lib/mcp/server";
import { vet } from "../src/lib/mcp/vet";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`✗ ${msg}`);
};
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

function checkGraders() {
  const counts: Record<string, number> = {};
  let verilog = 0;
  for (const course of Object.keys(COURSES) as Course[]) {
    for (const it of itemsOf(course).values()) {
      const raw = it.raw as Record<string, unknown>;
      let right: unknown;
      let wrong: unknown;
      switch (it.kind) {
        case "mcq":
        case "tfn":
          right = raw.answer;
          wrong = ((raw.answer as number) + 1) % (it.options?.length ?? 2);
          break;
        case "short":
          right = (raw.accept as string[])[0];
          wrong = "definitely not the answer 12345";
          break;
        case "fill":
          right = (raw.answers as string[][]).map((a) => a[0]);
          wrong = (raw.answers as string[][]).map(() => "zzqx");
          break;
        case "select":
          right = ((raw.wrong as number[]) ?? []).map((i) => ROMAN[i]).join(", ");
          break;
        case "code-verilog":
          if (verilog++ < 4) {
            right = raw.reference;
            wrong = raw.starter;
          }
          break;
      }
      if (right === undefined) continue;
      counts[it.kind] = (counts[it.kind] ?? 0) + 1;
      if (it.kind === "select" && right === "") continue; // "no wrong statements" can't be typed
      const ok = vet(it, right);
      if (ok.status !== "correct") fail(`${course} ${it.id} (${it.kind}): own answer key graded ${ok.status} ${ok.detail ?? ""}`);
      if (wrong !== undefined) {
        const bad = vet(it, wrong);
        if (bad.status === "correct") fail(`${course} ${it.id} (${it.kind}): wrong answer graded correct`);
      }
    }
  }
  console.log(`Graders: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  // Typed MCQ letters resolve too.
  const q = [...itemsOf("sc1004").values()].find((x) => x.kind === "mcq")!;
  if (vet(q, String.fromCharCode(65 + (q.raw as { answer: number }).answer)).status !== "correct") fail("MCQ answer typed as a letter not accepted");
}

const SPOT: [string, Course, RegExp][] = [
  ["eigenvalues of a triangular matrix", "sc1004", /eigen/i],
  ["normal equations for the least squares solution", "sc1004", /least/i],
  ["grouping ones in a Karnaugh map", "sc1005", /k-?map|karnaugh/i],
  ["D flip-flop clock edge", "sc1005", /sequential|flip|latch/i],
  ["classical conditioning unconditioned stimulus", "hp1000", /learning|conditioning/i],
  ["base case of a recursive function", "sc1001", /recursi/i],
  ["GDP deflator", "he1002", /income|gdp/i],
  ["money multiplier and the reserve ratio", "he1002", /money/i],
  ["chain rule", "he1004", /differentiat|derivative/i],
  ["Lagrange multiplier", "he1004", /constrain|lagrange/i],
];

async function checkSearch() {
  for (const [q, course, want] of SPOT) {
    const r = await searchNotes(q, { course, k: 3 });
    const titles = r.passages.map((p) => p.title);
    if (r.mode !== "hybrid") fail(`search "${q}": ran in ${r.mode} mode (${r.note})`);
    if (!titles.some((t) => want.test(t))) fail(`search "${q}" (${course}): top 3 = ${titles.join(" | ") || "(none)"}`);
    else console.log(`✓ "${q}" → ${titles[0]}`);
  }
}

async function checkTools() {
  const url = process.env.DATABASE_URL;
  if (!url) return fail("DATABASE_URL not set: skipped tool checks");
  const [u] = await neon(url)`select user_id from current_view order by updated_at desc limit 1`;
  if (!u) return fail("No user in current_view: sign in on the site once, then rerun");
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await createStudyServer(u.user_id).connect(st);
  const client = new Client({ name: "check", version: "1" });
  await client.connect(ct);
  const tools = (await client.listTools()).tools.map((t) => t.name);
  console.log(`Tools: ${tools.join(", ")}`);
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args });
    const text = (r.content as { type: string; text: string }[])[0]?.text ?? "";
    console.log(`\n— ${name} ${JSON.stringify(args)}${r.isError ? " (tool error)" : ""}\n${text.slice(0, 700)}${text.length > 700 ? " …" : ""}`);
    return { text, isError: !!r.isError };
  };
  const view = await call("get_current_view");
  if (view.isError && !/No page reported/.test(view.text)) fail("get_current_view errored");
  await call("list_attempts", { limit: 5 });
  await call("get_attempt", { attempt: "latest", only: "wrong_or_unmarked" });
  const q = await call("get_question", { course: "sc1005", id: "C3-1", include_solution: true });
  if (q.isError) fail("get_question C3-1 failed");
  const v = await call("vet_answer", { course: "sc1004", question_id: "VEC-C1", answer: "A" });
  if (v.isError) fail("vet_answer failed");
  const h = await call("get_hint", { course: "he1002", question_id: [...itemsOf("he1002").values()].find((x) => x.kind === "exam")!.id, level: 2 });
  if (h.isError) fail("get_hint failed");
  const s = await call("search_notes", { query: "row reduction to echelon form", course: "sc1004", k: 2 });
  if (s.isError) fail("search_notes failed");
  await client.close();
}

async function main() {
  checkGraders();
  await checkSearch();
  await checkTools();
  console.log(failures ? `\n${failures} problem(s).` : "\nAll MCP checks passed.");
  process.exit(failures ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
