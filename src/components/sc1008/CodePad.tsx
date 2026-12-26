"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MdInline } from "@/components/sc1001/Md";
import { normalizeOutput, sameOutput } from "@/lib/sc1001/judge";
import { compile, preloadCompiler, run, useCompilerStatus } from "@/lib/sc1008/compiler";
import { loadDraft, saveDraft } from "@/lib/sc1008/store";
import { brokenRule, parseDiagnostics, type Diagnostic } from "@/lib/sc1008/toolchain";
import type { Exercise, Lang } from "@/lib/sc1008/types";
import type { RunResult } from "@/lib/sc1008/wasi";

const CppEditor = dynamic(() => import("./CppEditor").then((m) => m.CppEditor), {
  ssr: false,
  loading: () => <div className="muted small" style={{ padding: 12 }}>Loading editor…</div>,
});

function useDark() {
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

interface Checked {
  input: string;
  expected: string;
  r: RunResult;
  ok: boolean;
}

type Out =
  | { kind: "idle" }
  | { kind: "busy"; label: string }
  | { kind: "failed"; log: string }
  | { kind: "ran"; r: RunResult; log: string }
  | { kind: "checked"; cases: Checked[]; rule: string | null; log: string };

const NO_DIAGNOSTICS: Diagnostic[] = [];

interface PadProps {
  /** Saves the code in this browser under this key. */
  draftKey?: string;
  lang: Lang;
  starter: string;
  stdin?: string;
  exercise?: Exercise;
  /** Run once as soon as it opens. */
  autoRun?: boolean;
  fill?: boolean;
  onResult?: (passed: boolean) => void;
}

/**
 * An editor with Run, and Check when there are tests. Used for lesson examples, lesson tasks and
 * coding questions. `fill` makes it take its container's height.
 */
export function CodePad(props: PadProps) {
  // The saved draft is only in this browser, so the first render has to match the server's. Then start again with it.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return <Pad key={hydrated ? "client" : "server"} {...props} draftKey={hydrated ? props.draftKey : undefined} />;
}

function Pad({
  draftKey,
  lang,
  starter,
  stdin: firstStdin,
  exercise,
  autoRun,
  fill,
  onResult,
}: PadProps) {
  const cc = useCompilerStatus();
  const dark = useDark();
  const [code, setCodeState] = useState(() => (draftKey ? loadDraft(draftKey) : null) ?? starter);
  const [stdin, setStdin] = useState(firstStdin ?? exercise?.tests[0]?.[0] ?? "");
  const [out, setOut] = useState<Out>({ kind: "idle" });
  const [diagnostics, setDiagnostics] = useState(NO_DIAGNOSTICS);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const usesInput = /\b(scanf|fgets|getchar|cin|getline)\b/.test(code);
  const busy = out.kind === "busy";

  const setCode = (v: string) => {
    setCodeState(v);
    if (draftKey) saveDraft(draftKey, v === starter ? null : v);
  };

  const build = async () => {
    setOut({ kind: "busy", label: "Compiling…" });
    try {
      const c = await compile(lang, code);
      setDiagnostics(parseDiagnostics(c.log));
      if (!c.module) setOut({ kind: "failed", log: c.log });
      return c;
    } catch (e) {
      setOut({ kind: "failed", log: `The compiler could not be loaded. Check your internet connection and try again.\n${String((e as Error)?.message ?? e)}` });
      return null;
    }
  };

  const doRun = async () => {
    const c = await build();
    if (!c?.module) return;
    setOut({ kind: "busy", label: "Running…" });
    try {
      setOut({ kind: "ran", r: await run(c.module, stdin), log: c.log });
    } catch (e) {
      setOut({ kind: "failed", log: String((e as Error)?.message ?? e) });
    }
  };

  const doCheck = async () => {
    if (!exercise) return;
    const c = await build();
    if (!c) return;
    if (!c.module) {
      onResult?.(false);
      return;
    }
    const cases: Checked[] = [];
    try {
      for (const [input, expected] of exercise.tests) {
        setOut({ kind: "busy", label: `Test ${cases.length + 1} of ${exercise.tests.length}…` });
        const r = await run(c.module, input);
        cases.push({ input, expected, r, ok: !r.error && sameOutput(r.stdout, expected) });
        if (r.timedOut) break; // the rest would only time out as well
      }
    } catch (e) {
      setOut({ kind: "failed", log: String((e as Error)?.message ?? e) });
      return;
    }
    const rule = brokenRule(code, exercise.rules);
    setOut({ kind: "checked", cases, rule, log: c.log });
    onResult?.(!rule && cases.length === exercise.tests.length && cases.every((x) => x.ok));
  };

  // Load Clang as soon as an editor is on screen, and honour autoRun once.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (autoRun) queueMicrotask(doRun);
    else preloadCompiler().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lines = Math.max(code.split("\n").length, 8);
  return (
    <div className={`pad ${fill ? "fill" : ""}`}>
      <div className="pad-bar">
        <span className="badge">{lang === "c" ? "C" : "C++"}</span>
        <span className="small muted" role="status">
          {cc.state === "loading" ? `Loading compiler… ${Math.round((cc.progress ?? 0) * 100)}% (first time only)` : cc.state === "error" ? "Compiler failed to load" : ""}
        </span>
        <span className="spacer" />
        {code !== starter && (
          <button
            className="btn sm"
            disabled={busy}
            onClick={() => {
              if (confirm("Go back to the original code? Your changes will be lost.")) setCode(starter);
            }}
          >
            Reset
          </button>
        )}
        <button className={`btn sm ${exercise ? "" : "primary"}`} disabled={busy} onClick={doRun}>
          ▶ Run
        </button>
        {exercise && (
          <button className="btn sm primary" disabled={busy} onClick={doCheck}>
            ✓ Check
          </button>
        )}
      </div>
      <div className="pad-editor" style={fill ? undefined : { height: Math.min(lines * 19 + 24, 520) }}>
        <CppEditor value={code} onChange={setCode} lang={lang} dark={dark} diagnostics={diagnostics} />
      </div>
      <div className="pad-console">
        {usesInput && (
          <label className="pad-stdin">
            <span className="small muted">Input for Run</span>
            <textarea className="mono-input" rows={Math.min(Math.max(stdin.split("\n").length, 1), 6)} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
          </label>
        )}
        <div aria-live="polite">
          <Console out={out} />
        </div>
        {exercise && (
          <div className="pad-help">
            <div className="row">
              {hints < exercise.hints.length && (
                <button className="btn sm" onClick={() => setHints((h) => h + 1)}>
                  💡 {hints ? "Next hint" : "Hint"} ({hints}/{exercise.hints.length})
                </button>
              )}
              <button className="btn sm" onClick={() => setShowSolution((v) => !v)}>
                {showSolution ? "Hide solution" : "Show solution"}
              </button>
            </div>
            {exercise.hints.slice(0, hints).map((h, i) => (
              <div key={i} className="callout intuition small">
                <MdInline text={h} />
              </div>
            ))}
            {showSolution && <pre className="code">{exercise.solution}</pre>}
          </div>
        )}
      </div>
    </div>
  );
}

const clip = (s: string) => (s.length > 4000 ? `${s.slice(0, 4000)}\n… (cut)` : s);

function Io({ label, text, bad }: { label: string; text: string; bad?: boolean }) {
  return (
    <div>
      <div className="sample-label">{label}</div>
      <pre className={`code ${bad ? "bad" : ""}`}>{clip(text)}</pre>
    </div>
  );
}

function Console({ out }: { out: Out }) {
  if (out.kind === "idle") return null;
  if (out.kind === "busy") return <div className="small muted">⏳ {out.label}</div>;
  if (out.kind === "failed") return <Io label="It did not compile" text={out.log} bad />;
  const warnings = out.log.trim() ? <Io label="Compiler warnings" text={out.log} /> : null;
  if (out.kind === "ran")
    return (
      <>
        <Io label="Output" text={out.r.stdout || "(nothing printed)"} />
        {out.r.stderr && <Io label="Error output" text={out.r.stderr} bad />}
        {out.r.error && <div className="callout pitfall small">{out.r.error}</div>}
        {warnings}
      </>
    );
  const fail = out.cases.find((c) => !c.ok);
  const passed = out.cases.filter((c) => c.ok).length;
  return (
    <>
      <div className="row" style={{ marginBottom: 8 }}>
        {out.cases.map((c, i) => (
          <span key={i} className={`verdict-pill v-${c.ok ? "AC" : "WA"}`}>
            {c.ok ? "✓" : "✗"} Test {i + 1}
          </span>
        ))}
      </div>
      {!fail && !out.rule && <div className="callout pass">✓ {passed === 1 ? "The test" : `All ${passed} tests`} passed.</div>}
      {!fail && out.rule && (
        <div className="callout pitfall small">
          The output is right, but: <MdInline text={out.rule} />
        </div>
      )}
      {fail && (
        <>
          {fail.input && <Io label={`Input of test ${out.cases.indexOf(fail) + 1}`} text={fail.input} />}
          <div className="sample-io">
            <Io label="Expected" text={normalizeOutput(fail.expected)} />
            <Io label="Your output" text={normalizeOutput(fail.r.stdout) || "(nothing printed)"} bad />
          </div>
          {fail.r.error && <div className="callout pitfall small">{fail.r.error}</div>}
        </>
      )}
      {warnings}
    </>
  );
}

/** A read-only listing that turns into a runnable editor. */
export function Example({ lang, code, stdin, label = "Run and edit" }: { lang: Lang; code: string; stdin?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  if (open) return <CodePad lang={lang} starter={code} stdin={stdin} autoRun />;
  return (
    <div className="listing">
      <pre className="code">{code}</pre>
      <button className="btn sm primary" onClick={() => setOpen(true)}>
        ▶ {label}
      </button>
    </div>
  );
}
