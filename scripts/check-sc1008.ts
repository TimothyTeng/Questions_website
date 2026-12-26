// Checks SC1008 content with the same Clang build, flags and runner the site uses:
//   npm run check:sc1008               everything (split over several processes)
//   npm run check:sc1008 -- pointers   only topics whose id contains "pointers"
// Every solution must pass its tests, every starter must not, every "what is printed" answer must be
// the real output, and every "does not compile" answer must really fail to compile.
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import * as yowasp from "@yowasp/clang";
import { CONTENT } from "../src/data/sc1008";
import { CARDS, PROBLEMS, QUESTIONS } from "../src/lib/sc1008/bank";
import { fullProgram } from "../src/lib/sc1008/snippet";
import { brokenRule, clangArgs, CLANG_VERSION, sourceName } from "../src/lib/sc1008/toolchain";
import { TOPICS } from "../src/lib/sc1008/topics";
import type { Exercise, Lang } from "../src/lib/sc1008/types";
import { runWasm } from "../src/lib/sc1008/wasi";
import { sameOutput } from "../src/lib/sc1001/judge";

// The package exports runClang but its type file leaves it out.
const { runClang } = yowasp as unknown as { runClang: yowasp.Command };

type Fail = (where: string, msg: string) => void;
type Job = { where: string; run: (fail: Fail) => Promise<void> };

const filter = process.argv[2] ?? "";
const topics = TOPICS.filter((t) => t.id.includes(filter));

async function compile(lang: Lang, code: string): Promise<{ module: WebAssembly.Module | null; log: string }> {
  let log = "";
  const sink = (b: Uint8Array | null) => {
    if (b) log += new TextDecoder().decode(b);
  };
  try {
    const out = await runClang(clangArgs(lang), { [sourceName(lang)]: code }, { stdout: sink, stderr: sink });
    return { module: await WebAssembly.compile((out as Record<string, Uint8Array<ArrayBuffer>>)["a.wasm"]), log };
  } catch (e) {
    return { module: null, log: log || String(e) };
  }
}

function exerciseJob(where: string, lang: Lang, x: Exercise): Job {
  return {
    where,
    async run(fail) {
      if (!x.tests.length || !x.hints.length) fail(where, "needs tests and hints");
      const sol = await compile(lang, x.solution);
      if (!sol.module) return fail(where, `solution does not compile\n${sol.log}`);
      if (sol.log.trim()) fail(where, `solution has warnings\n${sol.log}`);
      const rule = brokenRule(x.solution, x.rules);
      if (rule) fail(where, `solution breaks its own rule: ${rule}`);
      for (const [input, output] of x.tests) {
        const r = runWasm(sol.module, input);
        if (r.error || !sameOutput(r.stdout, output)) fail(where, `solution fails on ${JSON.stringify(input)}\n  expected ${JSON.stringify(output)}\n  got      ${JSON.stringify(r.stdout)} ${r.error ?? ""}`);
      }
      const st = await compile(lang, x.starter);
      if (st.module && !brokenRule(x.starter, x.rules) && x.tests.every(([i, o]) => {
        const r = runWasm(st.module!, i);
        return !r.error && sameOutput(r.stdout, o);
      })) fail(where, "the starter code already passes every test");
    },
  };
}

function buildJobs(): Job[] {
  const jobs: Job[] = [];
  for (const t of topics) {
    CONTENT[t.id].steps.forEach((s, i) => {
      const where = `${t.id} step ${i + 1}`;
      if (s.example) {
        const { code, stdin } = s.example;
        jobs.push({
          where,
          async run(fail) {
            const c = await compile(t.lang, code);
            if (!c.module) return fail(where, `example does not compile\n${c.log}`);
            const r = runWasm(c.module, stdin ?? "");
            const meant = /crash|stops here/.test(code);
            if (!!r.error !== meant) fail(where, `example ${r.error ? `crashed: ${r.error}` : "was meant to crash"}`);
          },
        });
      }
      if (s.task) jobs.push(exerciseJob(`${where} task`, t.lang, s.task));
    });
  }
  const has = (id: string) => topics.some((t) => t.id === id);
  for (const p of PROBLEMS) if (has(p.topic)) jobs.push(exerciseJob(`problem ${p.slug}`, p.lang, p));
  for (const q of QUESTIONS) {
    if (!has(q.topic) || !q.code || (q.kind === "mcq" && !q.verify)) continue;
    jobs.push({
      where: q.id,
      async run(fail) {
        const c = await compile(q.lang, fullProgram(q.lang, q.code!));
        if (q.kind === "mcq" && q.verify === "error") {
          if (c.module) fail(q.id, "is meant not to compile, but it does");
          return;
        }
        if (!c.module) return fail(q.id, `does not compile\n${c.log}`);
        const r = runWasm(c.module, "");
        const want = q.kind === "output" ? q.answer : q.options[q.answer].replace(/^`|`$/g, "");
        if (r.error || !sameOutput(r.stdout, want)) fail(q.id, `prints ${JSON.stringify(r.stdout)} ${r.error ?? ""}, answer says ${JSON.stringify(want)}`);
      },
    });
  }
  return jobs;
}

function staticChecks(fail: Fail) {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  if (pkg.devDependencies["@yowasp/clang"] !== CLANG_VERSION) fail("package.json", "@yowasp/clang differs from CLANG_VERSION");
  const slugs = PROBLEMS.map((p) => p.slug);
  if (new Set(slugs).size !== slugs.length) fail("problems", "duplicate slug");
  for (const q of QUESTIONS) {
    if (!q.why.trim()) fail(q.id, "no explanation");
    if (q.kind === "mcq") {
      if (new Set(q.options).size !== 4) fail(q.id, "needs 4 different options");
      if (!q.options[q.answer]) fail(q.id, "answer out of range");
    }
  }
  const fronts = CARDS.map((c) => c.front);
  fronts.forEach((f, i) => fronts.indexOf(f) !== i && fail(CARDS[i].id, `duplicate card "${f}"`));
}

async function shard(i: number, n: number) {
  const errors: string[] = [];
  const jobs = buildJobs().filter((_, k) => k % n === i);
  for (const j of jobs) await j.run((w, m) => errors.push(`${w}: ${m}`));
  process.send!({ errors, count: jobs.length });
}

async function main() {
  if (process.env.SC1008_SHARD) {
    const [i, n] = process.env.SC1008_SHARD.split("/").map(Number);
    return shard(i, n);
  }
  const errors: string[] = [];
  staticChecks((w, m) => errors.push(`${w}: ${m}`));
  const jobs = buildJobs().length;
  const n = Math.max(1, Math.min(6, Math.floor(availableParallelism() / 2), Math.ceil(jobs / 8)));
  let done = 0;
  await Promise.all(
    Array.from({ length: n }, (_, i) =>
      new Promise<void>((resolve) => {
        const p = fork(process.argv[1], [filter], { env: { ...process.env, SC1008_SHARD: `${i}/${n}` }, stdio: ["ignore", "ignore", "pipe", "ipc"] });
        let err = "";
        let reported = false;
        p.stderr!.on("data", (d) => (err += d));
        p.on("message", (m: { errors: string[]; count: number }) => {
          reported = true;
          errors.push(...m.errors);
          done += m.count;
        });
        p.on("exit", (code) => {
          if (!reported) errors.push(`checker process ${i + 1} stopped early (exit ${code})\n${err.slice(-1500)}`);
          resolve();
        });
      }),
    ),
  );
  const tasks = topics.reduce((s, t) => s + CONTENT[t.id].steps.filter((x) => x.task).length, 0);
  const inScope = <T extends { topic: string }>(xs: T[]) => xs.filter((x) => topics.some((t) => t.id === x.topic)).length;
  console.log(`${topics.length} topics: ${topics.reduce((s, t) => s + CONTENT[t.id].steps.length, 0)} steps (${tasks} coding tasks), ${inScope(QUESTIONS)} questions, ${inScope(PROBLEMS)} problems, ${inScope(CARDS)} cards`);
  console.log(`${done}/${jobs} programs checked with Clang ${CLANG_VERSION}`);
  if (errors.length || done !== jobs) {
    console.error(`\n${errors.length} problem(s):\n\n${errors.join("\n\n")}`);
    process.exit(1);
  }
  console.log("All good.");
}

main();
