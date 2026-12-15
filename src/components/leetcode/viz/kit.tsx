"use client";

// Building blocks for the LeetCode step-through visuals.
//
// A visual is: an algorithm run on a small input that records a list of frames (each frame = the state
// after one step, the code line being executed and a one-line explanation), plus a draw(frame) that
// renders that state as SVG. StepViz supplies the transport (prev / play / next / scrub), the code
// panel with the active line highlighted, a readout and "Try this" tasks.

import { useEffect, useState, type ReactNode } from "react";
import { RichInline } from "@/components/Rich";
import { TxtInline } from "@/components/sc1005/Text";
import { CodePanel } from "../Code";

export { TxtInline };

export interface Frame {
  /** 1-based line(s) of the code panel being executed. */
  line?: number | number[];
  /** What just happened (markup: `code`, $math$, **bold**). */
  msg: string;
}

export type Tone = "cur" | "good" | "bad" | "warn" | "dim" | "win" | "done" | "alt" | "none";

export const TONES: Record<Tone, { fill: string; stroke: string; text: string }> = {
  none: { fill: "var(--surface)", stroke: "var(--border)", text: "var(--text)" },
  cur: { fill: "var(--accent)", stroke: "var(--accent)", text: "#fff" },
  win: { fill: "var(--accent-soft)", stroke: "var(--accent)", text: "var(--text)" },
  good: { fill: "var(--good-soft)", stroke: "var(--good)", text: "var(--text)" },
  done: { fill: "var(--good)", stroke: "var(--good)", text: "#fff" },
  bad: { fill: "var(--bad-soft)", stroke: "var(--bad)", text: "var(--text)" },
  warn: { fill: "var(--warn-soft)", stroke: "var(--warn)", text: "var(--text)" },
  alt: { fill: "color-mix(in srgb, var(--t-cx) 20%, var(--surface))", stroke: "var(--t-cx)", text: "var(--text)" },
  dim: { fill: "var(--surface-2)", stroke: "var(--border)", text: "var(--muted)" },
};

/** Stepper state that resets to step 0 whenever `frames` changes identity (memoise frames!). */
export function useStepper(n: number, key: unknown) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(700);
  const [prevKey, setPrevKey] = useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setI(0);
    setPlaying(false);
  }
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setI((x) => {
        if (x >= n - 1) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, speed);
    return () => clearInterval(t);
  }, [playing, n, speed]);
  return { i: Math.min(i, n - 1), setI, playing, setPlaying, speed, setSpeed };
}

export function StepViz<F extends Frame>({
  title,
  hint = "Step through with ◀ ▶ or press Play. The highlighted code line is the one that just ran.",
  frames,
  draw,
  code,
  readout,
  inputs,
  tasks,
}: {
  title: string;
  hint?: string;
  frames: F[];
  draw: (f: F, i: number) => ReactNode;
  /** Python shown beside the figure; each frame's `line` is highlighted. */
  code?: string;
  /** Extra state shown under the code (variables, answer so far). */
  readout?: (f: F, i: number) => ReactNode;
  /** Input pickers (presets / editable input). */
  inputs?: ReactNode;
  tasks?: string[];
}) {
  const n = Math.max(frames.length, 1);
  const st = useStepper(n, frames);
  const f = frames[st.i];
  const [done, setDone] = useState<Record<number, boolean>>({});
  if (!f) return null;
  const go = (k: number) => {
    st.setPlaying(false);
    st.setI(Math.max(0, Math.min(n - 1, k)));
  };
  return (
    <div className="viz lc-step">
      <div className="viz-head">
        <span className="callout-title" style={{ margin: 0 }}>
          See it · {title}
        </span>
      </div>
      <div className="viz-body">
        <div className="viz-fig">
          {inputs && <div className="lc-inputs">{inputs}</div>}
          {draw(f, st.i)}
          <div className="lc-msg">
            <span className="lc-msg-step">
              {st.i + 1}/{n}
            </span>
            <TxtInline text={f.msg} />
          </div>
          <div className="lc-transport">
            <button className="btn small" onClick={() => go(0)} title="First step" aria-label="First step">
              ⏮
            </button>
            <button className="btn small" onClick={() => go(st.i - 1)} disabled={st.i === 0} aria-label="Previous step">
              ◀
            </button>
            <button
              className="btn small primary"
              onClick={() => {
                if (st.i >= n - 1) st.setI(0);
                st.setPlaying(!st.playing);
              }}
            >
              {st.playing ? "⏸ Pause" : "▶ Play"}
            </button>
            <button className="btn small" onClick={() => go(st.i + 1)} disabled={st.i >= n - 1} aria-label="Next step">
              ▶
            </button>
            <button className="btn small" onClick={() => go(n - 1)} title="Last step" aria-label="Last step">
              ⏭
            </button>
            <input type="range" min={0} max={n - 1} value={st.i} onChange={(e) => go(Number(e.target.value))} aria-label="Step" className="lc-scrub" />
            <select value={st.speed} onChange={(e) => st.setSpeed(Number(e.target.value))} aria-label="Speed" className="lc-speed">
              <option value={1200}>slow</option>
              <option value={700}>normal</option>
              <option value={300}>fast</option>
            </select>
          </div>
          <div className="small muted viz-hint">{hint}</div>
        </div>
        <div className="viz-side">
          {code && <CodePanel code={code} active={f.line} />}
          {readout && <div className="viz-readout">{readout(f, st.i)}</div>}
          {tasks && tasks.length > 0 && (
            <div className="viz-tasks">
              <div className="callout-title">Try this</div>
              {tasks.map((t, k) => (
                <label key={k} className={`viz-task ${done[k] ? "done" : ""}`}>
                  <input type="checkbox" checked={!!done[k]} onChange={(e) => setDone({ ...done, [k]: e.target.checked })} />
                  <span>
                    <RichInline text={t} />
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A plain (non-stepping) interactive visual in the same frame. */
export function PlainViz({ title, hint, figure, side, tasks }: { title: string; hint: string; figure: ReactNode; side?: ReactNode; tasks?: string[] }) {
  const [done, setDone] = useState<Record<number, boolean>>({});
  return (
    <div className="viz lc-step">
      <div className="viz-head">
        <span className="callout-title" style={{ margin: 0 }}>
          See it · {title}
        </span>
      </div>
      <div className="viz-body">
        <div className="viz-fig">
          {figure}
          <div className="small muted viz-hint">{hint}</div>
        </div>
        <div className="viz-side">
          {side}
          {tasks && tasks.length > 0 && (
            <div className="viz-tasks">
              <div className="callout-title">Try this</div>
              {tasks.map((t, k) => (
                <label key={k} className={`viz-task ${done[k] ? "done" : ""}`}>
                  <input type="checkbox" checked={!!done[k]} onChange={(e) => setDone({ ...done, [k]: e.target.checked })} />
                  <span>
                    <RichInline text={t} />
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Preset input chips plus an optional free-text input that is parsed by the visual. */
export function InputPicker({
  presets,
  value,
  onChange,
  placeholder,
}: {
  presets: { label: string; value: string }[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setDraft(value);
  }
  return (
    <div className="row" style={{ gap: 6 }}>
      {presets.map((p) => (
        <button key={p.label} className={`chip ${p.value === value ? "on" : ""}`} onClick={() => onChange(p.value)}>
          {p.label}
        </button>
      ))}
      <input
        className="lc-input"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onChange(draft)}
        onBlur={() => draft !== value && onChange(draft)}
        aria-label="Custom input"
      />
    </div>
  );
}

/** "3, 1, 4" / "[3,1,4]" → [3, 1, 4], dropping junk and capping the length. */
export function parseNums(s: string, max = 14): number[] {
  return (s.match(/-?\d+/g) ?? []).slice(0, max).map(Number);
}

/** A variable line in the readout: name = value. */
export function Var({ name, value, tone }: { name: string; value: ReactNode; tone?: "good" | "bad" | "warn" }) {
  return (
    <div className={`viz-read ${tone ?? ""}`}>
      <span className="viz-read-label">{name}</span>
      <code className="lc-var">{value}</code>
    </div>
  );
}

// ───────────────────────── SVG primitives ─────────────────────────

export function Svg({ w, h, children, label }: { w: number; h: number; children: ReactNode; label?: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="viz-svg lc-svg" role="img" aria-label={label}>
      <defs>
        <marker id="lc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--muted)" />
        </marker>
        <marker id="lc-arrow-acc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
        </marker>
        <marker id="lc-arrow-good" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--good)" />
        </marker>
        <marker id="lc-arrow-bad" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--bad)" />
        </marker>
      </defs>
      {children}
    </svg>
  );
}

/** One labelled box. */
export function Cell({
  x,
  y,
  w = 40,
  h = 40,
  text,
  tone = "none",
  sub,
  r = 6,
  fontSize = 15,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  text?: ReactNode;
  tone?: Tone;
  sub?: ReactNode;
  r?: number;
  fontSize?: number;
}) {
  const t = TONES[tone];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={t.fill} stroke={t.stroke} strokeWidth={tone === "none" || tone === "dim" ? 1 : 2} />
      {text !== undefined && (
        <text x={x + w / 2} y={y + h / 2 + fontSize * 0.35} textAnchor="middle" fontSize={fontSize} fontWeight={600} fill={t.text} className="lc-mono">
          {text}
        </text>
      )}
      {sub !== undefined && (
        <text x={x + w / 2} y={y + h + 13} textAnchor="middle" fontSize={11} fill="var(--muted)" className="lc-mono">
          {sub}
        </text>
      )}
    </g>
  );
}

export interface Ptr {
  i: number;
  label: string;
  tone?: "accent" | "good" | "bad" | "warn" | "alt";
  /** Draw above the row instead of below. */
  above?: boolean;
}

const PTR_COLOR = { accent: "var(--accent)", good: "var(--good)", bad: "var(--bad)", warn: "var(--warn)", alt: "var(--t-cx)" };

/** A row of array cells with index labels and pointer arrows. */
export function ArrayRow({
  values,
  x = 10,
  y = 30,
  cw = 40,
  ch = 40,
  gap = 4,
  tone,
  pointers = [],
  showIndex = true,
  fontSize,
}: {
  values: (number | string | null)[];
  x?: number;
  y?: number;
  cw?: number;
  ch?: number;
  gap?: number;
  tone?: (i: number) => Tone;
  pointers?: Ptr[];
  showIndex?: boolean;
  fontSize?: number;
}) {
  const cx = (i: number) => x + i * (cw + gap) + cw / 2;
  // Stack pointers that share an index.
  const seenBelow: Record<number, number> = {};
  const seenAbove: Record<number, number> = {};
  return (
    <g>
      {values.map((v, i) => (
        <Cell key={i} x={x + i * (cw + gap)} y={y} w={cw} h={ch} text={v === null ? "" : v} tone={tone?.(i) ?? "none"} fontSize={fontSize} />
      ))}
      {showIndex &&
        values.map((_, i) => (
          <text key={`i${i}`} x={cx(i)} y={y - 6} textAnchor="middle" fontSize={10} fill="var(--muted)" className="lc-mono">
            {i}
          </text>
        ))}
      {pointers
        .filter((p) => p.i >= 0 && p.i <= values.length)
        .map((p, k) => {
          const col = PTR_COLOR[p.tone ?? "accent"];
          if (p.above) {
            const lvl = (seenAbove[p.i] = (seenAbove[p.i] ?? -1) + 1);
            const top = y - 18 - lvl * 14;
            return (
              <g key={k}>
                <text x={cx(p.i)} y={top - 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={col}>
                  {p.label}
                </text>
                <line x1={cx(p.i)} y1={top} x2={cx(p.i)} y2={y - 12 + lvl * 0} stroke={col} strokeWidth={1.5} />
              </g>
            );
          }
          const lvl = (seenBelow[p.i] = (seenBelow[p.i] ?? -1) + 1);
          const top = y + ch + 4;
          return (
            <g key={k}>
              {lvl === 0 && <path d={`M ${cx(p.i)} ${top} l -5 9 l 10 0 z`} fill={col} />}
              <text x={cx(p.i)} y={top + 22 + lvl * 14} textAnchor="middle" fontSize={12} fontWeight={700} fill={col}>
                {p.label}
              </text>
            </g>
          );
        })}
    </g>
  );
}

/** Vertical bars (heights ∝ value) with optional value labels and per-bar tones. */
export function Bars({
  values,
  x = 10,
  y = 10,
  w,
  h,
  tone,
  showValues = true,
  max,
  gap = 4,
}: {
  values: number[];
  x?: number;
  y?: number;
  w: number;
  h: number;
  tone?: (i: number) => Tone;
  showValues?: boolean;
  max?: number;
  gap?: number;
}) {
  const m = max ?? Math.max(1, ...values);
  const bw = (w - gap * (values.length - 1)) / Math.max(1, values.length);
  return (
    <g>
      {values.map((v, i) => {
        const bh = (Math.max(0, v) / m) * (h - 16);
        const t = TONES[tone?.(i) ?? "none"];
        const bx = x + i * (bw + gap);
        return (
          <g key={i}>
            <rect x={bx} y={y + h - bh} width={bw} height={Math.max(bh, 1)} rx={3} fill={t.fill} stroke={t.stroke} strokeWidth={1.5} />
            {showValues && (
              <text x={bx + bw / 2} y={y + h - bh - 4} textAnchor="middle" fontSize={11} fill="var(--muted)" className="lc-mono">
                {v}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Horizontal list of boxes with a caption (stack bottom→top left→right, queue front at left). */
export function BoxList({
  x,
  y,
  items,
  label,
  cw = 36,
  ch = 30,
  tone,
  empty = "empty",
  fontSize = 13,
}: {
  x: number;
  y: number;
  items: (string | number)[];
  label: string;
  cw?: number;
  ch?: number;
  tone?: (i: number) => Tone;
  empty?: string;
  fontSize?: number;
}) {
  return (
    <g>
      <text x={x} y={y - 6} fontSize={11} fontWeight={700} fill="var(--muted)">
        {label}
      </text>
      {items.length === 0 && (
        <text x={x} y={y + ch / 2 + 4} fontSize={12} fill="var(--muted)" fontStyle="italic">
          {empty}
        </text>
      )}
      {items.map((v, i) => (
        <Cell key={i} x={x + i * (cw + 3)} y={y} w={cw} h={ch} text={v} tone={tone?.(i) ?? "win"} fontSize={fontSize} r={4} />
      ))}
    </g>
  );
}

export interface GNode {
  id: string | number;
  x: number;
  y: number;
  label?: string;
}
export interface GEdge {
  u: string | number;
  v: string | number;
  w?: number | string;
  directed?: boolean;
}

/** Node-link graph. Tones per node and per edge (edge key = `${u}-${v}`). */
export function GraphView({
  nodes,
  edges,
  nodeTone,
  edgeTone,
  nodeSub,
  r = 18,
}: {
  nodes: GNode[];
  edges: GEdge[];
  nodeTone?: (id: string | number) => Tone;
  edgeTone?: (e: GEdge) => Tone;
  nodeSub?: (id: string | number) => ReactNode;
  r?: number;
}) {
  const pos = new Map(nodes.map((n) => [n.id, n]));
  return (
    <g>
      {edges.map((e, k) => {
        const a = pos.get(e.u)!;
        const b = pos.get(e.v)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const tone = edgeTone?.(e) ?? "none";
        const col = tone === "none" ? "var(--muted)" : tone === "dim" ? "var(--border)" : TONES[tone].stroke;
        const marker = e.directed ? (tone === "good" || tone === "done" ? "url(#lc-arrow-good)" : tone === "cur" || tone === "win" ? "url(#lc-arrow-acc)" : tone === "bad" ? "url(#lc-arrow-bad)" : "url(#lc-arrow)") : undefined;
        const mx = (a.x + b.x) / 2 - uy * 10;
        const my = (a.y + b.y) / 2 + ux * 10;
        return (
          <g key={k}>
            <line
              x1={a.x + ux * r}
              y1={a.y + uy * r}
              x2={b.x - ux * (r + (e.directed ? 3 : 0))}
              y2={b.y - uy * (r + (e.directed ? 3 : 0))}
              stroke={col}
              strokeWidth={tone === "none" || tone === "dim" ? 1.5 : 3}
              markerEnd={marker}
            />
            {e.w !== undefined && (
              <text x={mx} y={my + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={tone === "none" || tone === "dim" ? "var(--muted)" : col} className="lc-halo">
                {e.w}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map((n) => {
        const t = TONES[nodeTone?.(n.id) ?? "none"];
        const sub = nodeSub?.(n.id);
        return (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={r} fill={t.fill} stroke={t.stroke} strokeWidth={2} />
            <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={t.text}>
              {n.label ?? n.id}
            </text>
            {sub !== undefined && sub !== null && (
              <text x={n.x} y={n.y - r - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--accent)" className="lc-halo lc-mono">
                {sub}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/**
 * Binary tree from a heap-indexed array (children of i at 2i+1, 2i+2; null = no node), laid out by depth.
 * Returns positions too, so callers can overlay extras.
 */
export function treeLayout(n: number, w: number, top = 30, levelH = 62) {
  const pos: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const d = Math.floor(Math.log2(i + 1));
    const k = i + 1 - (1 << d);
    const slots = 1 << d;
    pos.push({ x: ((k + 0.5) / slots) * w, y: top + d * levelH });
  }
  return pos;
}

export function TreeView({
  values,
  w,
  top = 30,
  levelH = 62,
  tone,
  sub,
  r = 17,
  edgeTone,
}: {
  values: (number | string | null)[];
  w: number;
  top?: number;
  levelH?: number;
  tone?: (i: number) => Tone;
  sub?: (i: number) => ReactNode;
  r?: number;
  edgeTone?: (parent: number, child: number) => Tone;
}) {
  const pos = treeLayout(values.length, w, top, levelH);
  return (
    <g>
      {values.map((v, i) => {
        if (i === 0 || v === null) return null;
        const p = Math.floor((i - 1) / 2);
        if (values[p] === null) return null;
        const t = edgeTone?.(p, i) ?? "none";
        return (
          <line
            key={`e${i}`}
            x1={pos[p].x}
            y1={pos[p].y}
            x2={pos[i].x}
            y2={pos[i].y}
            stroke={t === "none" ? "var(--muted)" : TONES[t].stroke}
            strokeWidth={t === "none" ? 1.5 : 3}
          />
        );
      })}
      {values.map((v, i) => {
        if (v === null) return null;
        const t = TONES[tone?.(i) ?? "none"];
        const s = sub?.(i);
        return (
          <g key={i}>
            <circle cx={pos[i].x} cy={pos[i].y} r={r} fill={t.fill} stroke={t.stroke} strokeWidth={2} />
            <text x={pos[i].x} y={pos[i].y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={t.text}>
              {v}
            </text>
            {s !== undefined && s !== null && (
              <text x={pos[i].x + r + 3} y={pos[i].y - r + 4} fontSize={11} fontWeight={700} fill="var(--accent)" className="lc-halo lc-mono">
                {s}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** A 2-D grid of cells (DP tables, grids for BFS). Optional row/column headers. */
export function GridView({
  rows,
  cols,
  cell,
  x = 10,
  y = 10,
  cs = 34,
  rowHead,
  colHead,
  fontSize = 13,
}: {
  rows: number;
  cols: number;
  cell: (r: number, c: number) => { text?: ReactNode; tone?: Tone };
  x?: number;
  y?: number;
  cs?: number;
  rowHead?: (r: number) => ReactNode;
  colHead?: (c: number) => ReactNode;
  fontSize?: number;
}) {
  const ox = x + (rowHead ? cs : 0);
  const oy = y + (colHead ? cs * 0.8 : 0);
  const out: ReactNode[] = [];
  if (colHead)
    for (let c = 0; c < cols; c++)
      out.push(
        <text key={`ch${c}`} x={ox + c * cs + cs / 2} y={y + cs * 0.55} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--muted)" className="lc-mono">
          {colHead(c)}
        </text>,
      );
  for (let r = 0; r < rows; r++) {
    if (rowHead)
      out.push(
        <text key={`rh${r}`} x={x + cs / 2} y={oy + r * cs + cs / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--muted)" className="lc-mono">
          {rowHead(r)}
        </text>,
      );
    for (let c = 0; c < cols; c++) {
      const v = cell(r, c);
      out.push(<Cell key={`${r}-${c}`} x={ox + c * cs + 1} y={oy + r * cs + 1} w={cs - 2} h={cs - 2} text={v.text} tone={v.tone ?? "none"} r={3} fontSize={fontSize} />);
    }
  }
  return <g>{out}</g>;
}

/** Text label in the figure. */
export function Label({ x, y, children, anchor = "start", size = 12, color = "var(--muted)", bold = false }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; size?: number; color?: string; bold?: boolean }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={bold ? 700 : 400} className="lc-halo">
      {children}
    </text>
  );
}

/** Python-ish repr for readouts. */
export function repr(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(repr).join(", ")}]`;
  if (v instanceof Set) return v.size ? `{${[...v].map(repr).join(", ")}}` : "set()";
  if (v instanceof Map) return `{${[...v].map(([k, x]) => `${repr(k)}: ${repr(x)}`).join(", ")}}`;
  if (typeof v === "string") return `'${v}'`;
  if (v === Infinity) return "inf";
  if (v === -Infinity) return "-inf";
  if (v === null || v === undefined) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  return String(v);
}
