// Validates SC1002 content with the same Pyodide build and harness the site uses:
//   npm run check:sc1002
import { loadPyodide } from "pyodide";
import { ALL_CARDS, ALL_QUESTIONS, DATA, PROBLEMS } from "../src/data/sc1002";
import { getProblems } from "../src/lib/sc1001/bank";
import { HARNESS } from "../src/lib/sc1001/harness";
import { sameOutput } from "../src/lib/sc1001/judge";
import { SOURCES } from "../src/lib/sc1002/sources";
import { TOPICS } from "../src/lib/sc1002/topics";

const errors: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
const dupes = (where: string, xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i).forEach((x) => fail(where, `duplicate "${x}"`));

async function main() {
  const py = await loadPyodide();
  py.runPython(HARNESS);
  const fn = py.globals.get("_sc_run");
  const run = (code: string, stdin = ""): { stdout: string; error: string | null; ms: number } => {
    const r = fn(code, stdin);
    const [stdout, , error, ms] = r.toJs();
    r.destroy();
    return { stdout, error: error ?? null, ms };
  };
  const last = (e: string) => e.trim().split("\n").pop();

  if (DATA.map((d) => d.id).join() !== TOPICS.map((t) => t.id).join()) fail("topics", "DATA and TOPICS are not in the same order");

  // ---- lesson cells: demos must run; exercises must start unsolved and have a working solution ----
  const cells = DATA.flatMap((d) => d.sections.flatMap((s) => s.cells ?? []));
  dupes("cells", cells.map((c) => c.id));
  for (const c of cells) {
    const r = run(c.code);
    if (c.expected === undefined) {
      if (r.error) fail(c.id, `demo crashes: ${last(r.error)}`);
      if (!r.stdout.trim()) fail(c.id, "demo prints nothing");
      if (process.argv.includes("--print")) console.log(`--- ${c.id}\n${r.stdout}`);
      if (r.ms > 1500) fail(c.id, `takes ${Math.round(r.ms)} ms (cells stop at 5000 ms)`);
      continue;
    }
    if (!c.solution || !c.hint) {
      fail(c.id, "exercise needs a hint and a solution");
      continue;
    }
    if (!r.error && sameOutput(r.stdout, c.expected)) fail(c.id, "starter code already gives the expected output");
    const s = run(c.solution);
    if (s.error) fail(c.id, `solution crashes: ${last(s.error)}`);
    else if (!sameOutput(s.stdout, c.expected)) fail(c.id, `solution prints ${JSON.stringify(s.stdout)}, expected ${JSON.stringify(c.expected)}`);
  }
  for (const d of DATA) for (const s of d.sections) for (const id of s.sources ?? []) if (!SOURCES[id]) fail(`${d.id} › ${s.title}`, `unknown source ${id}`);

  // ---- questions and cards ----
  dupes("questions", ALL_QUESTIONS.map((q) => q.prompt + (q.code ?? "")));
  dupes("cards", ALL_CARDS.map((c) => c.front));
  const positions = [0, 0, 0, 0];
  for (const q of ALL_QUESTIONS) {
    if (!q.explain.trim()) fail(q.id, "no explanation");
    if (q.kind === "mcq") {
      positions[q.answer]++;
      if (q.options.length !== 4 || new Set(q.options).size !== 4) fail(q.id, "needs 4 different options");
      continue;
    }
    const r = run(q.code);
    if (r.error) fail(q.id, `code crashes: ${last(r.error)}`);
    else if (!sameOutput(r.stdout, q.accept[0])) fail(q.id, `answer ${JSON.stringify(q.accept[0])} but it prints ${JSON.stringify(r.stdout)}`);
  }

  // ---- coding problems ----
  dupes("problem slugs", [...PROBLEMS, ...getProblems()].map((p) => p.slug)); // drafts and AI hints look slugs up across both courses
  for (const p of PROBLEMS) {
    if (p.tests.length < 5) fail(p.slug, "fewer than 5 hidden tests");
    for (const [i, c] of [...p.samples, ...p.tests].entries()) {
      const r = run(p.reference, c.input);
      if (r.error) fail(p.slug, `reference crashes on case ${i}: ${last(r.error)}`);
      else if (!sameOutput(r.stdout, c.output)) fail(p.slug, `case ${i}: reference prints ${JSON.stringify(r.stdout)}, expected ${JSON.stringify(c.output)}`);
    }
    if (p.tests.every((c) => { const r = run(p.starter, c.input); return !r.error && sameOutput(r.stdout, c.output); })) fail(p.slug, "starter already passes");
  }

  console.log(`${cells.length} cells (${cells.filter((c) => c.expected !== undefined).length} exercises), ${ALL_QUESTIONS.length} questions, ${ALL_CARDS.length} cards, ${PROBLEMS.length} problems. MCQ answers at A/B/C/D: ${positions.join("/")}.`);
  if (errors.length) {
    console.error(`\n${errors.length} problem(s):\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    process.exit(1);
  }
  console.log("OK");
}

main();
