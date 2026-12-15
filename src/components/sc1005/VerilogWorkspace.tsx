"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { loadDraft, recordSubmission, saveDraft, usePref } from "@/lib/sc1005/codeStore";
import { codeReport, useAttemptSync } from "@/lib/sync/attempts";
import { useViewContext } from "@/lib/sync/view";
import { topicById } from "@/lib/sc1005/topics";
import type { VerilogProblem } from "@/lib/sc1005/types";
import { compileDesign, SimError, type Design, type Diag, type PortInfo } from "@/lib/sc1005/verilog/sim";
import { expectedRows, fmtValue, judge, requirementCount, type Judgement, type Row, type TestResult } from "@/lib/sc1005/verilog/testbench";
import { Figures } from "./figures/Figure";
import { Txt } from "./Text";
import type { EditorApi } from "./VerilogEditor";

const VerilogEditor = dynamic(() => import("./VerilogEditor").then((m) => m.VerilogEditor), {
  ssr: false,
  loading: () => <div className="muted small" style={{ padding: 12 }}>Loading editor…</div>,
});

type Out = { kind: "idle" } | { kind: "busy"; label: string } | { kind: "run"; j: Judgement } | { kind: "submit"; j: Judgement; passed: number; total: number } | { kind: "crash"; msg: string };

const DIFF = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Module headers of the provided modules (their bodies stay hidden). */
const headers = (src: string) => [...src.matchAll(/module\s+[^;]*;/g)].map((m) => m[0].replace(/\s+/g, " ").replace("( ", "("));

function useSystemDark() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-color-scheme: dark)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );
}

export function VerilogWorkspace({ problem: p }: { problem: VerilogProblem }) {
  const systemDark = useSystemDark();
  const [theme, setTheme] = usePref("editor-theme", "auto");
  const dark = theme === "dark" || (theme === "auto" && systemDark);
  const [fontStr, setFont] = usePref("editor-font", "14");
  const fontSize = Number(fontStr) || 14;
  const [code, setCodeState] = useState(() => loadDraft(p.slug) ?? p.starter);
  const [diags, setDiags] = useState<Diag[]>([]);
  const [out, setOut] = useState<Out>({ kind: "idle" });
  const [tab, setTab] = useState<"results" | "try">("results");
  const [split, setSplit] = useState(42);
  const [showRef, setShowRef] = useState(false);
  const [openCase, setOpenCase] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const editorApi = useRef<EditorApi | null>(null);

  const ports = useMemo(() => compileDesign(p.reference, p.top, p.provided).design?.ports ?? [], [p]);
  const samples = useMemo(() => p.tests.filter((t) => t.sample).map((t) => ({ t, rows: expectedRows(p, t) })), [p]);
  const busy = out.kind === "busy";
  useViewContext({ mode: "code", slug: p.slug, attemptId: `sc1005-code-${p.slug}` });
  useAttemptSync(
    codeReport(
      "sc1005",
      p.slug,
      p.title,
      code,
      p.starter,
      out.kind === "submit"
        ? { summary: `Submitted: ${out.passed}/${out.total} checks passed.`, passed: out.passed, total: out.total }
        : out.kind === "run"
          ? { summary: `Ran sample tests: ${out.j.results.filter((r) => r.pass).length}/${out.j.results.length} passed${out.j.diags.length ? `; ${out.j.diags.length} compiler message(s)` : ""}.` }
          : out.kind === "crash"
            ? { summary: `Crashed: ${out.msg}` }
            : null,
    ),
  );

  const setCode = (v: string) => {
    setCodeState(v);
    saveDraft(p.slug, v === p.starter ? null : v);
  };

  const go = (which: "samples" | "all") => {
    setTab("results");
    setOpenCase(null);
    setOut({ kind: "busy", label: which === "all" ? "Running all test cases…" : "Compiling and running the sample tests…" });
    // Let the "running" state paint before the (synchronous) simulation.
    setTimeout(() => {
      try {
        const j = judge(p, code, which);
        setDiags(j.diags);
        if (which === "samples") setOut({ kind: "run", j });
        else {
          const passed = j.results.filter((r) => r.pass).length + j.structure.filter((s) => s.ok).length;
          const total = p.tests.length + requirementCount(p);
          recordSubmission(p.slug, j.ok ? passed : 0, total);
          setOut({ kind: "submit", j, passed: j.ok ? passed : 0, total });
        }
      } catch (e) {
        setOut({ kind: "crash", msg: String((e as Error)?.message ?? e) });
      }
    }, 20);
  };

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const box = wrap.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => setSplit(Math.min(70, Math.max(25, ((ev.clientX - box.left) / box.width) * 100)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const topic = topicById(p.topic);
  const ins = ports.filter((x) => x.dir === "input");
  const outs = ports.filter((x) => x.dir === "output");

  return (
    <div className="vide" ref={wrap} style={{ "--split": `${split}%` } as React.CSSProperties}>
      <section className="vide-problem">
        <div className="small" style={{ marginBottom: 6 }}>
          <Link href="/sc1005/code">← All Verilog problems</Link>
        </div>
        <div className="row" style={{ marginBottom: 6 }}>
          <h2 style={{ margin: 0 }}>{p.title}</h2>
          <span className={`badge diff-${p.difficulty}`}>{DIFF[p.difficulty]}</span>
        </div>
        <div className="small muted" style={{ marginBottom: 10 }}>
          <span className="dot" style={{ background: topic.color }} /> Ch {topic.ch} · {topic.name} · {p.source}
        </div>
        <Txt text={p.statement} />
        <Figures figs={p.figures} />

        <h4>Ports of module {p.top}</h4>
        <table className="sc5-table">
          <thead>
            <tr>
              <th>Port</th>
              <th>Direction</th>
              <th>Width</th>
            </tr>
          </thead>
          <tbody>
            {[...ins, ...outs].map((x) => (
              <tr key={x.name}>
                <td>
                  <code>{x.name}</code>
                </td>
                <td>{x.dir}</td>
                <td>{x.width === 1 ? "1 bit" : `${x.width} bits [${x.width - 1}:0]`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {p.clock && (
          <p className="small muted">
            <code>{p.clock}</code> is the clock: the tests change inputs while it is low, then pulse it, and check your outputs just after the rising edge.
          </p>
        )}

        {p.provided && (
          <>
            <h4>Provided modules</h4>
            <p className="small muted" style={{ marginTop: 0 }}>
              Already defined: instantiate them, don&apos;t write them.
            </p>
            <pre className="code">{headers(p.provided).join("\n")}</pre>
          </>
        )}
        {p.requires && (
          <>
            <h4>Design requirements (checked on submit)</h4>
            <ul className="small">
              {Object.entries(p.requires.instances ?? {}).map(([m, n]) => (
                <li key={m}>
                  Exactly {n === 1 ? "one" : n} instance{n === 1 ? "" : "s"} of <code>{m}</code>
                </li>
              ))}
              {p.requires.params?.map((n) => (
                <li key={n}>
                  A parameter named <code>{n}</code>
                </li>
              ))}
              {p.requires.assignOnly && <li>Only continuous assignments (assign)</li>}
              {p.requires.gatesOnly && <li>Only gate primitives</li>}
            </ul>
          </>
        )}

        <h4>Sample test{samples.length > 1 ? "s" : ""}</h4>
        {samples.map(({ t, rows }) => (
          <div key={t.name} style={{ marginBottom: 10 }}>
            <div className="sample-label">{t.name}</div>
            <StepTable rows={rows} ports={ports} clock={p.clock} radix={p.radix} />
          </div>
        ))}
        <p className="small muted">
          Submit runs {p.tests.length} test case{p.tests.length === 1 ? "" : "s"} (1 mark each{p.requires ? ", plus 1 per design requirement" : ""}). Your outputs are compared with the model answer&apos;s after every step, so any correct design passes,
          whatever state encoding or internal names you use.
        </p>
      </section>

      <div className="vide-divider" onPointerDown={startDrag} role="separator" aria-orientation="vertical" />

      <section className="vide-right">
        <div className="vide-toolbar">
          <span className="badge">Verilog · {p.top}.v</span>
          <span className="spacer" />
          <button className="btn sm" onClick={() => setFont(String(Math.max(11, fontSize - 1)))} aria-label="Smaller font">
            A−
          </button>
          <button className="btn sm" onClick={() => setFont(String(Math.min(22, fontSize + 1)))} aria-label="Larger font">
            A+
          </button>
          <button className="btn sm" onClick={() => setTheme(dark ? "light" : "dark")}>
            {dark ? "☀ Light" : "☾ Dark"}
          </button>
          <button
            className="btn sm"
            onClick={() => {
              if (confirm("Reset the editor to the starter code? Your code will be lost.")) {
                setCode(p.starter);
                setDiags([]);
              }
            }}
          >
            Reset
          </button>
        </div>
        <div className="vide-editor">
          <VerilogEditor value={code} onChange={setCode} dark={dark} fontSize={fontSize} diags={diags} apiRef={editorApi} />
        </div>
        <div className="vide-tabs">
          <button className={`vide-tab ${tab === "results" ? "on" : ""}`} onClick={() => setTab("results")}>
            Results
          </button>
          <button className={`vide-tab ${tab === "try" ? "on" : ""}`} onClick={() => setTab("try")}>
            Try your own inputs
          </button>
        </div>
        <div className="vide-console">
          {tab === "results" ? (
            <>
              <DiagList diags={diags} onPick={(d) => editorApi.current?.reveal(d.line, d.col)} />
              <ResultsView out={out} ports={ports} p={p} openCase={openCase} setOpenCase={setOpenCase} />
              {out.kind === "submit" && (
                <div className="stack" style={{ marginTop: 10 }}>
                  <div className="row">
                    <button className="btn sm" onClick={() => setShowRef((v) => !v)}>
                      {showRef ? "Hide" : "Show"} model answer
                    </button>
                  </div>
                  {showRef && (
                    <div>
                      <pre className="code">{p.reference}</pre>
                      {p.explanation && <Txt text={p.explanation} className="small" />}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <Playground key={p.slug} p={p} code={code} onDiags={setDiags} />
          )}
        </div>
        <div className="vide-actions">
          <span className="small muted vide-hint">Ctrl+Space: snippets (module, alwaysff, case…)</span>
          <span className="spacer" />
          <button className="btn" disabled={busy} onClick={() => go("samples")}>
            Compile &amp; run samples
          </button>
          <button className="btn primary" disabled={busy} onClick={() => go("all")}>
            Submit
          </button>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function DiagList({ diags, onPick }: { diags: Diag[]; onPick: (d: Diag) => void }) {
  if (!diags.length) return null;
  const errors = diags.filter((d) => d.severity === "error");
  return (
    <div className={`console-box ${errors.length ? "bad" : "warn"}`}>
      <div className="small" style={{ marginBottom: 4 }}>
        <strong>{errors.length ? "Compile error" : `${diags.length} warning${diags.length === 1 ? "" : "s"}`}</strong>
        {!errors.length && <span className="muted"> · it compiles, but check these</span>}
      </div>
      <ul className="diag-list">
        {diags.map((d, i) => (
          <li key={i}>
            <button className="link-btn" onClick={() => onPick(d)}>
              Line {d.line}
            </button>
            <span className={d.severity === "error" ? "diag-error" : "diag-warn"}>{d.severity === "error" ? "error" : "warning"}</span> <InlineCode text={d.message} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** `backticked` fragments in messages as code. */
function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((s, i) => (s.startsWith("`") && s.endsWith("`") && s.length > 2 ? <code key={i}>{s.slice(1, -1)}</code> : <span key={i}>{s}</span>))}
    </>
  );
}

function ResultsView({ out, ports, p, openCase, setOpenCase }: { out: Out; ports: PortInfo[]; p: VerilogProblem; openCase: number | null; setOpenCase: (n: number | null) => void }) {
  if (out.kind === "idle")
    return (
      <div className="console-box muted small">
        <strong>Compile &amp; run samples</strong> compiles your module and runs the sample tests shown on the left. <strong>Submit</strong> runs every hidden test case. Use the <em>Try your own inputs</em> tab to drive
        the inputs and clock yourself.
      </div>
    );
  if (out.kind === "busy") return <div className="console-box small">⏳ {out.label}</div>;
  if (out.kind === "crash") return <div className="console-box bad small">Something went wrong running the tests: {out.msg}</div>;
  if (!out.j.ok) return null;
  if (out.kind === "run")
    return (
      <div className="stack">
        {out.j.results.map((r) => (
          <div key={r.name} className="console-box">
            <div className="row small" style={{ marginBottom: 6 }}>
              <strong>Sample: {r.name}</strong>
              <Pill ok={r.pass} />
            </div>
            <CaseDetail r={r} ports={ports} p={p} />
          </div>
        ))}
      </div>
    );
  const all = out.passed === out.total;
  return (
    <div className="console-box">
      <div className="row" style={{ marginBottom: 8 }}>
        <strong>
          Score: {out.passed} / {out.total}
        </strong>
        <span className={`vpill ${all ? "ok" : "bad"}`}>{all ? "All test cases passed" : out.passed ? "Partially correct" : "No test cases passed"}</span>
      </div>
      <table className="tc-table">
        <thead>
          <tr>
            <th>Test case</th>
            <th>Status</th>
            <th>Mark</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {out.j.results.map((r, i) => (
            <tr key={r.name}>
              <td>
                {r.name}
                {r.sample && <span className="muted small"> (sample)</span>}
              </td>
              <td>
                <Pill ok={r.pass} />
              </td>
              <td>{r.pass ? 1 : 0}</td>
              <td>
                <button className="link-btn" onClick={() => setOpenCase(openCase === i ? null : i)}>
                  {openCase === i ? "Hide" : r.pass ? "Show steps" : "Show where it fails"}
                </button>
              </td>
            </tr>
          ))}
          {out.j.structure.map((s) => (
            <tr key={s.label}>
              <td>
                <InlineCode text={s.label} />
                {s.detail && <span className="muted small"> ({s.detail})</span>}
              </td>
              <td>
                <Pill ok={s.ok} />
              </td>
              <td>{s.ok ? 1 : 0}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      {openCase !== null && out.j.results[openCase] && (
        <div style={{ marginTop: 10 }}>
          <div className="sample-label">{out.j.results[openCase].name}</div>
          <CaseDetail r={out.j.results[openCase]} ports={ports} p={p} />
        </div>
      )}
    </div>
  );
}

function Pill({ ok }: { ok: boolean }) {
  return <span className={`vpill ${ok ? "ok" : "bad"}`}>{ok ? "Passed" : "Failed"}</span>;
}

const WINDOW = 12;

function CaseDetail({ r, ports, p }: { r: TestResult; ports: PortInfo[]; p: VerilogProblem }) {
  const [all, setAll] = useState(false);
  if (r.error) return <div className="small diag-error-box">{r.error}</div>;
  const n = r.rows.length;
  let from = 0;
  let to = n;
  if (!all && n > WINDOW * 2) {
    if (r.firstBad >= 0) {
      from = Math.max(0, r.firstBad - 6);
      to = Math.min(n, r.firstBad + 6);
    } else to = WINDOW * 2;
  }
  return (
    <div>
      {r.firstBad >= 0 && (
        <p className="small" style={{ margin: "0 0 6px" }}>
          First wrong output at step {r.firstBad + 1}: <InlineCode text={r.rows[r.firstBad].bad.map((b) => `\`${b}\``).join(", ")} />.
        </p>
      )}
      <StepTable rows={r.rows} ports={ports} clock={p.clock} radix={p.radix} compare from={from} to={to} highlight={r.firstBad} />
      {(from > 0 || to < n) && (
        <button className="link-btn" onClick={() => setAll(true)}>
          Showing steps {from + 1}–{to} of {n}. Show all
        </button>
      )}
    </div>
  );
}

function StepTable({
  rows,
  ports,
  clock,
  radix,
  compare,
  from = 0,
  to = rows.length,
  highlight = -1,
}: {
  rows: Row[];
  ports: PortInfo[];
  clock?: string;
  radix?: Record<string, "b" | "d" | "h">;
  compare?: boolean;
  from?: number;
  to?: number;
  highlight?: number;
}) {
  const ins = ports.filter((x) => x.dir === "input" && x.name !== clock);
  const outs = ports.filter((x) => x.dir === "output");
  const f = (name: string, v: bigint | undefined) => {
    const port = ports.find((x) => x.name === name)!;
    return v === undefined ? "" : fmtValue(v, port.width, radix?.[name]);
  };
  return (
    <div className="step-wrap">
      <table className="sc5-table step-table">
        <thead>
          <tr>
            <th>Step</th>
            {clock && <th>{clock}</th>}
            {ins.map((x) => (
              <th key={x.name}>{x.name}</th>
            ))}
            {outs.map((x) =>
              compare ? (
                <th key={x.name} colSpan={2} className="out-head">
                  {x.name}
                  <div className="sub">expected · yours</div>
                </th>
              ) : (
                <th key={x.name} className="out-head">
                  {x.name}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.slice(from, to).map((row, k) => {
            const i = from + k;
            const prev = rows[i - 1];
            return (
              <tr key={i} className={i === highlight ? "hl" : undefined}>
                <td className="muted">{i + 1}</td>
                {clock && <td title={row.tick ? "rising edge" : "no clock edge"}>{row.tick ? "↑" : ""}</td>}
                {ins.map((x) => (
                  <td key={x.name} className={prev && prev.inputs[x.name] !== row.inputs[x.name] ? "chg" : undefined}>
                    {f(x.name, row.inputs[x.name])}
                  </td>
                ))}
                {outs.map((x) =>
                  compare ? (
                    [
                      <td key={`${x.name}e`} className="out-cell">
                        {row.skip ? <span className="muted">–</span> : f(x.name, row.exp[x.name])}
                      </td>,
                      <td key={`${x.name}g`} className={row.bad.includes(x.name) ? "cell-bad" : row.skip ? "muted" : "cell-ok"}>
                        {row.skip ? "–" : f(x.name, row.got[x.name])}
                      </td>,
                    ]
                  ) : (
                    <td key={x.name} className="out-cell">
                      {row.skip ? <span className="muted">–</span> : f(x.name, row.exp[x.name])}
                    </td>
                  ),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Playground: drive the inputs and the clock by hand.

function parseNum(s: string): bigint | null {
  const t = s.trim().replace(/_/g, "");
  if (!t) return 0n;
  const v = /^\d*'([bdh])([0-9a-f]+)$/i.exec(t);
  try {
    if (v) return BigInt((v[1].toLowerCase() === "b" ? "0b" : v[1].toLowerCase() === "h" ? "0x" : "") + v[2]);
    if (/^0[bx][0-9a-f]+$/i.test(t) || /^\d+$/.test(t)) return BigInt(t);
  } catch {
    /* fallthrough */
  }
  return null;
}

interface PlayRow {
  tick: boolean;
  vals: Record<string, bigint>;
}

function Playground({ p, code, onDiags }: { p: VerilogProblem; code: string; onDiags: (d: Diag[]) => void }) {
  const [design, setDesign] = useState<Design | null>(null);
  const [compiledCode, setCompiledCode] = useState("");
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [hist, setHist] = useState<PlayRow[]>([]);
  const [err, setErr] = useState("");
  const ins = design?.ports.filter((x) => x.dir === "input" && x.name !== p.clock) ?? [];

  const start = () => {
    setErr("");
    const r = compileDesign(code, p.top, p.provided);
    onDiags(r.diags);
    setCompiledCode(code);
    setHist([]);
    if (!r.design) {
      setDesign(null);
      setErr("Fix the compile errors first (see the Results tab or the red squiggles).");
      return;
    }
    setDesign(r.design);
    setHist([{ tick: false, vals: Object.fromEntries(r.design.ports.map((x) => [x.name, r.design!.get(x.name)])) }]);
  };

  const step = (tick: boolean) => {
    if (!design) return;
    setErr("");
    try {
      for (const x of ins) {
        const v = parseNum(inputs[x.name] ?? "0");
        if (v === null) {
          setErr(`Can't read the value for ${x.name}: use decimal (10), 0b1010, 0xA or 4'b1010.`);
          return;
        }
        design.setInput(x.name, v);
      }
      design.sim.settle();
      if (tick && p.clock) {
        design.setInput(p.clock, 1n);
        design.sim.settle();
      }
      const vals = Object.fromEntries(design.ports.map((x) => [x.name, design.get(x.name)]));
      if (tick && p.clock) {
        design.setInput(p.clock, 0n);
        design.sim.settle();
      }
      setHist((h) => [...h, { tick, vals }].slice(-200));
    } catch (e) {
      if (e instanceof SimError) setErr(e.message);
      else throw e;
    }
  };

  if (!design)
    return (
      <div className="console-box small">
        <p style={{ marginTop: 0 }}>Compile your current code, then set the inputs yourself and {p.clock ? "pulse the clock" : "watch the outputs"}, like a hand-written testbench. Registers start at 0.</p>
        <button className="btn sm primary" onClick={start}>
          Compile &amp; start
        </button>
        {err && <p style={{ color: "var(--bad)", marginBottom: 0 }}>{err}</p>}
      </div>
    );

  const ports = design.ports;
  const outs = ports.filter((x) => x.dir === "output");
  const f = (x: PortInfo, v: bigint) => fmtValue(v, x.width, p.radix?.[x.name]);
  return (
    <div className="stack">
      {compiledCode !== code && (
        <div className="console-box warn small">
          You&apos;ve edited the code since compiling.{" "}
          <button className="link-btn" onClick={start}>
            Recompile
          </button>
        </div>
      )}
      <div className="console-box">
        <div className="play-inputs">
          {ins.map((x) => (
            <label key={x.name} className="play-input">
              <span>
                {x.name}
                <span className="muted"> [{x.width}]</span>
              </span>
              <input
                className="answer-input"
                value={inputs[x.name] ?? "0"}
                onChange={(e) => setInputs((s) => ({ ...s, [x.name]: e.target.value }))}
                onKeyDown={(e) => e.key === "Enter" && step(false)}
                spellCheck={false}
              />
            </label>
          ))}
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn sm" onClick={() => step(false)}>
            Apply inputs
          </button>
          {p.clock && (
            <button className="btn sm primary" onClick={() => step(true)}>
              Apply + clock ↑
            </button>
          )}
          <button className="btn sm" onClick={start}>
            Restart
          </button>
          <span className="small muted">Values: decimal, 0b1010, 0xA or 4&apos;b1010</span>
        </div>
        {err && <p className="small" style={{ color: "var(--bad)", marginBottom: 0 }}>{err}</p>}
      </div>
      <div className="step-wrap">
        <table className="sc5-table step-table">
          <thead>
            <tr>
              <th>Step</th>
              {p.clock && <th>{p.clock}</th>}
              {ins.map((x) => (
                <th key={x.name}>{x.name}</th>
              ))}
              {outs.map((x) => (
                <th key={x.name} className="out-head">
                  {x.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hist.map((h, i) => (
              <tr key={i} className={i === hist.length - 1 ? "hl" : undefined}>
                <td className="muted">{i === 0 ? "start" : i}</td>
                {p.clock && <td>{h.tick ? "↑" : ""}</td>}
                {ins.map((x) => (
                  <td key={x.name}>{f(x, h.vals[x.name])}</td>
                ))}
                {outs.map((x) => (
                  <td key={x.name} className="out-cell">
                    {f(x, h.vals[x.name])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
