"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import { Md, MdInline } from "@/components/sc1001/Md";
import type { RunResult } from "@/lib/sc1001/harness";
import { sameOutput } from "@/lib/sc1001/judge";
import { runPython, usePyStatus } from "@/lib/sc1001/python";
import { exercises, saveCell, useCell } from "@/lib/sc1002/store";
import type { Cell } from "@/lib/sc1002/types";

const CodeEditor = dynamic(() => import("@/components/sc1001/CodeEditor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="muted small" style={{ padding: 12 }}>Loading editor…</div>,
});

const DARK = "(prefers-color-scheme: dark)";
const LINE = 19;

/** An editable Python cell in a lesson. Exercises are marked by comparing the printed output. */
export function CodeCell({ cell }: { cell: Cell }) {
  const py = usePyStatus();
  const draft = useCell(cell.id);
  const progress = exercises.useProgress();
  const dark = useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(DARK);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(DARK).matches,
    () => false,
  );
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const code = draft ?? cell.code;
  const exercise = cell.expected !== undefined;
  const solved = exercise && (progress[cell.id]?.correct ?? 0) > 0;
  const passed = exercise && !!result && !result.error && !result.timedOut && sameOutput(result.stdout, cell.expected!);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await runPython(code, "", 5000);
      setResult(r);
      if (exercise) exercises.recordAnswers([{ id: cell.id, correct: !r.error && !r.timedOut && sameOutput(r.stdout, cell.expected!) }]);
    } catch (e) {
      setResult({ stdout: "", stderr: "", error: `Python could not start: ${String((e as Error)?.message ?? e)}`, ms: 0 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`cell ${exercise ? "exercise" : ""}`}
      id={cell.id}
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          run();
        }
      }}
    >
      <div className="cell-head">
        <strong>
          {exercise ? "✏️" : "▶"} {cell.title}
        </strong>
        {solved && <span className="badge diff-easy">Solved</span>}
        <span className="spacer" />
        <span className="small muted">Python</span>
      </div>
      <div className="cell-intro">
        <Md text={cell.intro} />
      </div>
      <div className="cell-editor" style={{ height: Math.max(4, code.split("\n").length + 1) * LINE + 16 }}>
        <CodeEditor value={code} onChange={(v) => saveCell(cell.id, v === cell.code ? null : v)} dark={dark} fontSize={13} inline />
      </div>
      <div className="row cell-actions">
        <button className="btn sm primary" onClick={run} disabled={busy}>
          {busy ? (py.state === "ready" ? "Running…" : "Starting Python…") : exercise ? "Run & check" : "Run"}
        </button>
        <span className="small muted cell-key">Ctrl + Enter</span>
        <span className="spacer" />
        {cell.hint && (
          <button className="btn sm" onClick={() => setShowHint((v) => !v)}>
            {showHint ? "Hide hint" : "Hint"}
          </button>
        )}
        {cell.solution && (
          <button className="btn sm" onClick={() => setShowSolution((v) => !v)}>
            {showSolution ? "Hide solution" : "Solution"}
          </button>
        )}
        <button
          className="btn sm"
          disabled={draft === null && !result}
          onClick={() => {
            saveCell(cell.id, null);
            setResult(null);
          }}
        >
          Reset
        </button>
      </div>
      <div aria-live="polite">
        {result && (
          <div className="cell-out">
            {(result.stdout || (!result.error && !result.timedOut)) && <pre className="code">{result.stdout || "(nothing printed)"}</pre>}
            {result.timedOut && <pre className="code bad">Stopped after 5 seconds. Is there an endless loop?</pre>}
            {result.error && <pre className="code bad">{result.error}</pre>}
            {exercise && passed && <div className="verdict good">✓ Correct</div>}
            {exercise && !passed && (
              <>
                <div className="verdict bad">Not yet. Expected output:</div>
                <pre className="code">{cell.expected}</pre>
              </>
            )}
          </div>
        )}
      </div>
      {showHint && cell.hint && (
        <div className="callout intuition small cell-note">
          <Md text={cell.hint} />
        </div>
      )}
      {showSolution && cell.solution && (
        <div className="cell-note">
          <pre className="code">{cell.solution}</pre>
        </div>
      )}
      {cell.tryIt && (
        <div className="cell-try small">
          <strong>Try this</strong>
          <ul>
            {cell.tryIt.map((t) => (
              <li key={t}>
                <MdInline text={t} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
