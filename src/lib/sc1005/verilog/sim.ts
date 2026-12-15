// Elaborates parsed Verilog into a flat netlist of processes and simulates it event by event:
// continuous assignments, gates and port connections re-evaluate when an input changes; always
// blocks run when a signal in their sensitivity list changes (so an incomplete list behaves as it
// would in a real simulator); edge-triggered blocks run on posedge/negedge, and non-blocking
// assignments are applied together after the active processes finish. Values are unsigned 2-state.

import { parseVerilog, VError, type Expr, type Item, type Loc, type Module, type Stmt } from "./parse";

export interface Diag {
  severity: "error" | "warning";
  message: string;
  line: number;
  col: number;
  end: number;
}

export class SimError extends Error {}

const MASKS: bigint[] = [];
const mask = (w: number) => (MASKS[w] ??= (1n << BigInt(w)) - 1n);

interface Sig {
  id: number;
  name: string;
  width: number;
  lsb: number;
  kind: "wire" | "reg" | "integer";
  /** Where it was declared (for messages). */
  loc: Loc;
  /** Driven by assign / gate / instance output. */
  contDriven: number;
  /** Index of the always block that assigns it. */
  procBlock: number | null;
  isInput: boolean;
  init: bigint;
}

interface Param {
  value: bigint;
  width: number;
}

type Ev = () => bigint;

interface Proc {
  run: () => void;
  queued: boolean;
  procedural: boolean;
  label: string;
}

export interface PortInfo {
  name: string;
  dir: "input" | "output" | "inout";
  width: number;
  id: number;
}

/** A simulation instance of an elaborated design. */
export class Simulator {
  vals: bigint[] = [];
  sigs: Sig[] = [];
  procs: Proc[] = [];
  /** Level-sensitive fanout per signal. */
  fan: Proc[][] = [];
  /** Edge-sensitive fanout per signal. */
  edgeFan: { p: Proc; edge: "posedge" | "negedge" }[][] = [];
  initial: Proc[] = [];
  private active: Proc[] = [];
  nba: (() => void)[] = [];
  private running: Proc | null = null;
  private budget = 0;

  set(id: number, v: bigint) {
    const old = this.vals[id];
    if (old === v) return;
    this.vals[id] = v;
    for (const p of this.fan[id]) if (p !== this.running) this.schedule(p);
    for (const { p, edge } of this.edgeFan[id]) {
      const o = old & 1n;
      const n = v & 1n;
      if ((edge === "posedge" && o === 0n && n === 1n) || (edge === "negedge" && o === 1n && n === 0n)) if (p !== this.running) this.schedule(p);
    }
  }

  private schedule(p: Proc) {
    if (p.queued) return;
    p.queued = true;
    this.active.push(p);
  }

  /** Run until no process is pending. */
  settle() {
    this.budget = 0;
    for (;;) {
      while (this.active.length) {
        const p = this.active.shift()!;
        p.queued = false;
        if (++this.budget > 50000) {
          this.active = [];
          this.nba = [];
          throw new SimError(`The design never settles (it kept re-evaluating ${p.label}). Check for a combinational loop: a signal that depends on itself without a clock.`);
        }
        this.running = p.procedural ? p : null;
        try {
          p.run();
        } finally {
          this.running = null;
        }
      }
      if (!this.nba.length) return;
      const q = this.nba;
      this.nba = [];
      for (const f of q) f();
    }
  }

  /** Back to time 0: initial values, then evaluate every combinational process once. */
  reset() {
    this.active = [];
    this.nba = [];
    for (const s of this.sigs) this.vals[s.id] = s.init;
    for (const p of this.procs) p.queued = false;
    for (const p of this.initial) this.schedule(p);
    this.settle();
  }
}

export interface Design {
  sim: Simulator;
  top: string;
  ports: PortInfo[];
  /** Module instances inside the top module, by module name. */
  instCounts: Record<string, number>;
  gateCount: number;
  alwaysCount: number;
  assignCount: number;
  /** Parameter names declared by the top module (header or body, not localparam). */
  params: string[];
  get(name: string): bigint;
  setInput(name: string, v: bigint): void;
}

interface ElabCtx {
  sim: Simulator;
  modules: Map<string, { mod: Module; provided: boolean }>;
  diags: Diag[];
  alwaysCounter: number;
}

const locOf = (l: Loc) => ({ line: l.line, col: l.col, end: l.end });

/** Instance scope: names visible inside one module instance. */
class Scope {
  sigs = new Map<string, Sig>();
  params = new Map<string, Param>();
  constructor(
    public sim: Simulator,
    public prefix: string,
    /** Diagnostics only count in the student's own (non-provided) top-level text. */
    public quiet: boolean,
  ) {}
}

// ---------------------------------------------------------------------------------------------
// Expression sizing and compilation

function selfWidth(e: Expr, sc: Scope): number {
  switch (e.t) {
    case "num":
      return e.width ?? 32;
    case "id": {
      const s = sc.sigs.get(e.name);
      if (s) return s.width;
      const p = sc.params.get(e.name);
      if (p) return p.width;
      throw new VError(`\`${e.name}\` is not declared`, e.loc);
    }
    case "index":
      return 1;
    case "part": {
      const m = Number(constEval(e.msb, sc));
      const l = Number(constEval(e.lsb, sc));
      return Math.abs(m - l) + 1;
    }
    case "unary":
      return e.op === "~" || e.op === "-" || e.op === "+" ? selfWidth(e.arg, sc) : 1;
    case "binary":
      if (["+", "-", "*", "/", "%", "&", "|", "^", "~^", "^~"].includes(e.op)) return Math.max(selfWidth(e.l, sc), selfWidth(e.r, sc));
      if (["<<", ">>", "<<<", ">>>", "**"].includes(e.op)) return selfWidth(e.l, sc);
      return 1;
    case "ternary":
      return Math.max(selfWidth(e.a, sc), selfWidth(e.b, sc));
    case "concat":
      return e.parts.reduce((s, p) => s + concatPartWidth(p, sc), 0);
    case "repl":
      return Number(constEval(e.count, sc)) * e.parts.reduce((s, p) => s + concatPartWidth(p, sc), 0);
  }
}

function concatPartWidth(p: Expr, sc: Scope) {
  if (p.t === "num" && p.width === null) throw new VError(`Numbers inside { } need a size, e.g. 1'b0 instead of ${p.value}`, p.loc);
  return selfWidth(p, sc);
}

function constEval(e: Expr, sc: Scope): bigint {
  const ev = compileExpr(e, selfWidth(e, sc), sc, null, true);
  return ev();
}

function parity(v: bigint) {
  let p = 0n;
  while (v) {
    p ^= v & 1n;
    v >>= 1n;
  }
  return p;
}

function bitOf(sig: Sig, idx: number) {
  return idx - sig.lsb;
}

/**
 * Compile `e` evaluated in a context of width `w` (Verilog context-determined sizing: operands of
 * arithmetic/bitwise operators are extended to the context width before the operation).
 */
function compileExpr(e: Expr, w: number, sc: Scope, reads: Set<number> | null, constOnly = false): Ev {
  const S = sc.sim;
  const m = mask(w);
  const sub = (x: Expr, ww: number) => compileExpr(x, ww, sc, reads, constOnly);
  const sigRef = (name: string, loc: Loc): Sig | null => {
    const s = sc.sigs.get(name);
    if (s) {
      if (constOnly) throw new VError(`\`${name}\` is a signal; a constant (number or parameter) is needed here`, loc);
      reads?.add(s.id);
      return s;
    }
    if (sc.params.has(name)) return null;
    throw new VError(`\`${name}\` is not declared`, loc);
  };
  const vals = () => S.vals;
  switch (e.t) {
    case "num": {
      const v = e.value & m;
      return () => v;
    }
    case "id": {
      const s = sigRef(e.name, e.loc);
      if (!s) {
        const v = sc.params.get(e.name)!.value & m;
        return () => v;
      }
      const id = s.id;
      return () => vals()[id];
    }
    case "index": {
      const s = sigRef(e.name, e.loc);
      if (!s) {
        const p = sc.params.get(e.name)!;
        const i = Number(constEval(e.index, sc));
        const v = (p.value >> BigInt(i)) & 1n;
        return () => v;
      }
      if (s.width === 1 && s.kind !== "integer") throw new VError(`\`${e.name}\` is a single bit, so it can't be indexed`, e.loc);
      const iw = selfWidth(e.index, sc);
      let idx: Ev;
      try {
        const c = Number(constEval(e.index, sc));
        const b = bitOf(s, c);
        if (b < 0 || b >= s.width) throw new VError(`Bit ${c} is outside \`${e.name}\`[${s.width - 1 + s.lsb}:${s.lsb}]`, e.loc);
        const bb = BigInt(b);
        const id = s.id;
        return () => (vals()[id] >> bb) & 1n;
      } catch (err) {
        if (err instanceof VError && /outside/.test(err.message)) throw err;
        idx = sub(e.index, iw);
      }
      const id = s.id;
      const lsb = s.lsb;
      const width = s.width;
      return () => {
        const b = Number(idx()) - lsb;
        return b < 0 || b >= width ? 0n : (vals()[id] >> BigInt(b)) & 1n;
      };
    }
    case "part": {
      const ms = Number(constEval(e.msb, sc));
      const ls = Number(constEval(e.lsb, sc));
      if (ms < ls) throw new VError(`Part selects are written [msb:lsb] with msb ≥ lsb`, e.loc);
      const s = sigRef(e.name, e.loc);
      if (!s) {
        const v = (sc.params.get(e.name)!.value >> BigInt(ls)) & mask(ms - ls + 1);
        return () => v;
      }
      if (bitOf(s, ls) < 0 || bitOf(s, ms) >= s.width) throw new VError(`[${ms}:${ls}] is outside \`${e.name}\`[${s.width - 1 + s.lsb}:${s.lsb}]`, e.loc);
      const sh = BigInt(bitOf(s, ls));
      const pm = mask(ms - ls + 1);
      const id = s.id;
      return () => (vals()[id] >> sh) & pm;
    }
    case "unary": {
      switch (e.op) {
        case "~": {
          const a = sub(e.arg, w);
          return () => ~a() & m;
        }
        case "-": {
          const a = sub(e.arg, w);
          return () => -a() & m;
        }
        case "+":
          return sub(e.arg, w);
        case "!": {
          const a = sub(e.arg, selfWidth(e.arg, sc));
          return () => (a() === 0n ? 1n : 0n);
        }
      }
      const aw = selfWidth(e.arg, sc);
      const a = sub(e.arg, aw);
      const am = mask(aw);
      switch (e.op) {
        case "&":
          return () => (a() === am ? 1n : 0n);
        case "~&":
          return () => (a() === am ? 0n : 1n);
        case "|":
          return () => (a() !== 0n ? 1n : 0n);
        case "~|":
          return () => (a() !== 0n ? 0n : 1n);
        case "^":
          return () => parity(a());
        default:
          return () => parity(a()) ^ 1n;
      }
    }
    case "binary": {
      const op = e.op;
      if (["+", "-", "*", "/", "%", "&", "|", "^", "~^", "^~"].includes(op)) {
        const l = sub(e.l, w);
        const r = sub(e.r, w);
        switch (op) {
          case "+":
            return () => (l() + r()) & m;
          case "-":
            return () => (l() - r()) & m;
          case "*":
            return () => (l() * r()) & m;
          case "/":
            return () => {
              const d = r();
              return d === 0n ? 0n : l() / d;
            };
          case "%":
            return () => {
              const d = r();
              return d === 0n ? 0n : l() % d;
            };
          case "&":
            return () => l() & r();
          case "|":
            return () => l() | r();
          case "^":
            return () => l() ^ r();
          default:
            return () => ~(l() ^ r()) & m;
        }
      }
      if (["<<", ">>", "<<<", ">>>", "**"].includes(op)) {
        const l = sub(e.l, w);
        const r = sub(e.r, selfWidth(e.r, sc));
        if (op === "**")
          return () => {
            const x = r();
            return x > 256n ? 0n : l() ** x & m;
          };
        if (op === "<<" || op === "<<<")
          return () => {
            const x = r();
            return x >= BigInt(w) ? 0n : (l() << x) & m;
          };
        return () => l() >> r();
      }
      if (op === "&&" || op === "||") {
        const l = sub(e.l, selfWidth(e.l, sc));
        const r = sub(e.r, selfWidth(e.r, sc));
        return op === "&&" ? () => (l() !== 0n && r() !== 0n ? 1n : 0n) : () => (l() !== 0n || r() !== 0n ? 1n : 0n);
      }
      const ow = Math.max(selfWidth(e.l, sc), selfWidth(e.r, sc));
      const l = sub(e.l, ow);
      const r = sub(e.r, ow);
      switch (op) {
        case "==":
        case "===":
          return () => (l() === r() ? 1n : 0n);
        case "!=":
        case "!==":
          return () => (l() !== r() ? 1n : 0n);
        case "<":
          return () => (l() < r() ? 1n : 0n);
        case "<=":
          return () => (l() <= r() ? 1n : 0n);
        case ">":
          return () => (l() > r() ? 1n : 0n);
        default:
          return () => (l() >= r() ? 1n : 0n);
      }
    }
    case "ternary": {
      const c = sub(e.c, selfWidth(e.c, sc));
      const a = sub(e.a, w);
      const b = sub(e.b, w);
      return () => (c() !== 0n ? a() : b());
    }
    case "concat":
    case "repl": {
      const parts = e.parts.map((p) => ({ w: concatPartWidth(p, sc), f: sub(p, concatPartWidth(p, sc)) }));
      const n = e.t === "repl" ? Number(constEval(e.count, sc)) : 1;
      if (e.t === "repl" && n < 1) throw new VError("Replication count must be at least 1", e.loc);
      return () => {
        let one = 0n;
        for (const p of parts) one = (one << BigInt(p.w)) | p.f();
        if (n === 1) return one;
        const pw = BigInt(parts.reduce((s, p) => s + p.w, 0));
        let v = 0n;
        for (let k = 0; k < n; k++) v = (v << pw) | one;
        return v;
      };
    }
  }
}

// ---------------------------------------------------------------------------------------------
// L-values

interface LV {
  width: number;
  /** Signals written (whole or in part). */
  targets: Sig[];
  /** Assigns the whole of a signal (for latch analysis). */
  whole: Sig | null;
  /** Evaluate indices now; the returned writer applies a value (possibly later, for <=). */
  prep: () => (v: bigint) => void;
  loc: Loc;
}

function compileLValue(e: Expr, sc: Scope, reads: Set<number>): LV {
  const S = sc.sim;
  const sigOf = (name: string, loc: Loc) => {
    const s = sc.sigs.get(name);
    if (!s) {
      if (sc.params.has(name)) throw new VError(`\`${name}\` is a parameter (a constant) and can't be assigned`, loc);
      throw new VError(`\`${name}\` is not declared`, loc);
    }
    return s;
  };
  switch (e.t) {
    case "id": {
      const s = sigOf(e.name, e.loc);
      const id = s.id;
      const m = mask(s.width);
      return { width: s.width, targets: [s], whole: s, loc: e.loc, prep: () => (v) => S.set(id, v & m) };
    }
    case "index": {
      const s = sigOf(e.name, e.loc);
      const idx = compileExpr(e.index, selfWidth(e.index, sc), sc, reads);
      const id = s.id;
      const lsb = s.lsb;
      const width = s.width;
      return {
        width: 1,
        targets: [s],
        whole: s.width === 1 ? s : null,
        loc: e.loc,
        prep: () => {
          const b = Number(idx()) - lsb;
          return (v) => {
            if (b < 0 || b >= width) return;
            const bb = BigInt(b);
            S.set(id, (S.vals[id] & ~(1n << bb)) | ((v & 1n) << bb));
          };
        },
      };
    }
    case "part": {
      const s = sigOf(e.name, e.loc);
      const ms = Number(constEval(e.msb, sc));
      const ls = Number(constEval(e.lsb, sc));
      if (ms < ls) throw new VError(`Part selects are written [msb:lsb] with msb ≥ lsb`, e.loc);
      if (bitOf(s, ls) < 0 || bitOf(s, ms) >= s.width) throw new VError(`[${ms}:${ls}] is outside \`${e.name}\`[${s.width - 1 + s.lsb}:${s.lsb}]`, e.loc);
      const w = ms - ls + 1;
      const sh = BigInt(bitOf(s, ls));
      const pm = mask(w) << sh;
      const id = s.id;
      return { width: w, targets: [s], whole: w === s.width ? s : null, loc: e.loc, prep: () => (v) => S.set(id, (S.vals[id] & ~pm) | ((v << sh) & pm)) };
    }
    case "concat": {
      const parts = e.parts.map((p) => compileLValue(p, sc, reads));
      return {
        width: parts.reduce((s, p) => s + p.width, 0),
        targets: parts.flatMap((p) => p.targets),
        whole: null,
        loc: e.loc,
        prep: () => {
          const ws = parts.map((p) => p.prep());
          return (v) => {
            let sh = 0n;
            for (let k = parts.length - 1; k >= 0; k--) {
              ws[k]((v >> sh) & mask(parts[k].width));
              sh += BigInt(parts[k].width);
            }
          };
        },
      };
    }
    default:
      throw new VError("Only a signal, a bit/part select or a { } of them can be assigned", e.loc);
  }
}

// ---------------------------------------------------------------------------------------------
// Elaboration

function rangeWidth(r: { msb: Expr; lsb: Expr } | undefined, sc: Scope): { width: number; lsb: number } {
  if (!r) return { width: 1, lsb: 0 };
  const msb = Number(constEval(r.msb, sc));
  const lsb = Number(constEval(r.lsb, sc));
  if (msb < lsb) throw new VError(`Declare vectors as [msb:lsb] with msb ≥ lsb, e.g. [${lsb}:${msb}]`, r.msb.loc);
  if (msb - lsb + 1 > 256) throw new VError("Vectors wider than 256 bits aren't supported", r.msb.loc);
  return { width: msb - lsb + 1, lsb };
}

function newSig(ctx: ElabCtx, sc: Scope, name: string, width: number, lsb: number, kind: Sig["kind"], loc: Loc, isInput = false): Sig {
  if (sc.sigs.has(name) || sc.params.has(name)) throw new VError(`\`${name}\` is declared more than once`, loc);
  const S = ctx.sim;
  const s: Sig = { id: S.sigs.length, name: sc.prefix + name, width, lsb, kind, loc, contDriven: 0, procBlock: null, isInput, init: 0n };
  S.sigs.push(s);
  S.vals.push(0n);
  S.fan.push([]);
  S.edgeFan.push([]);
  sc.sigs.set(name, s);
  return s;
}

function addProc(ctx: ElabCtx, run: () => void, sens: Iterable<number>, procedural: boolean, label: string, initial = true): Proc {
  const p: Proc = { run, queued: false, procedural, label };
  ctx.sim.procs.push(p);
  for (const id of new Set(sens)) ctx.sim.fan[id].push(p);
  if (initial) ctx.sim.initial.push(p);
  return p;
}

function warn(ctx: ElabCtx, sc: Scope, message: string, loc: Loc) {
  if (!sc.quiet) ctx.diags.push({ severity: "warning", message, ...locOf(loc) });
}

/** Names used as bare identifiers in gate terminals / instance ports become implicit 1-bit wires. */
function implicitNames(items: Item[]): { name: string; loc: Loc }[] {
  const out: { name: string; loc: Loc }[] = [];
  for (const it of items) {
    if (it.t === "gate") for (const x of it.terms) if (x.t === "id") out.push({ name: x.name, loc: x.loc });
    if (it.t === "inst") for (const c of it.conns) if (c.expr?.t === "id") out.push({ name: c.expr.name, loc: c.expr.loc });
  }
  return out;
}

interface InstanceResult {
  scope: Scope;
  ports: { name: string; dir: "input" | "output" | "inout"; sig: Sig }[];
}

function elabModule(ctx: ElabCtx, name: string, prefix: string, overrides: { name?: string; value: Param; loc: Loc }[], quiet: boolean, depth: number, useLoc: Loc): InstanceResult {
  const entry = ctx.modules.get(name);
  if (!entry) throw new VError(`Module \`${name}\` is not defined`, useLoc);
  if (depth > 16) throw new VError(`Module \`${name}\` instantiates itself (recursion isn't allowed)`, useLoc);
  const { mod } = entry;
  const sc = new Scope(ctx.sim, prefix, quiet || entry.provided);

  // 1. Parameters (in order), applying overrides.
  const declared = mod.items.filter((i): i is Extract<Item, { t: "param" }> => i.t === "param");
  const overridable = declared.filter((p) => !p.local);
  const ov = new Map<string, Param>();
  overrides.forEach((o, k) => {
    if (o.name !== undefined) {
      if (!overridable.some((p) => p.name === o.name)) throw new VError(`Module \`${name}\` has no parameter \`${o.name}\``, o.loc);
      ov.set(o.name, o.value);
    } else {
      if (k >= overridable.length) throw new VError(`Module \`${name}\` has only ${overridable.length} parameter${overridable.length === 1 ? "" : "s"}`, o.loc);
      ov.set(overridable[k].name, o.value);
    }
  });
  for (const p of declared) {
    let val: Param;
    const o = !p.local ? ov.get(p.name) : undefined;
    if (o) val = o;
    else {
      const w = selfWidth(p.value, sc);
      val = { value: constEval(p.value, sc), width: p.value.t === "num" && p.value.width === null ? 32 : w };
    }
    if (p.range) {
      const { width } = rangeWidth(p.range, sc);
      val = { value: val.value & mask(width), width };
    }
    if (sc.params.has(p.name) || sc.sigs.has(p.name)) throw new VError(`\`${p.name}\` is declared more than once`, p.loc);
    sc.params.set(p.name, val);
  }

  // 2. Ports and declarations.
  const ports: InstanceResult["ports"] = [];
  for (const p of mod.ports) {
    const { width, lsb } = rangeWidth(p.range, sc);
    const s = newSig(ctx, sc, p.name, width, lsb, p.isReg ? "reg" : "wire", p.loc, p.dir === "input");
    ports.push({ name: p.name, dir: p.dir, sig: s });
  }
  const inits: { s: Sig; e: Expr; loc: Loc }[] = [];
  for (const it of mod.items) {
    if (it.t !== "decl") continue;
    const { width, lsb } = it.kind === "integer" ? { width: 32, lsb: 0 } : rangeWidth(it.range, sc);
    for (const n of it.names) {
      const s = newSig(ctx, sc, n.name, width, lsb, it.kind, n.loc);
      if (n.init) inits.push({ s, e: n.init, loc: n.loc });
    }
  }
  for (const n of implicitNames(mod.items)) if (!sc.sigs.has(n.name) && !sc.params.has(n.name)) newSig(ctx, sc, n.name, 1, 0, "wire", n.loc);

  // `wire w = expr;` is a continuous assignment; `reg r = v;` is an initial value.
  for (const { s, e, loc } of inits) {
    if (s.kind === "wire") contAssign(ctx, sc, { t: "id", name: s.name.slice(prefix.length), loc }, e, loc, `assignment to ${s.name}`);
    else s.init = constEval(e, sc) & mask(s.width);
  }

  // 3. Behaviour.
  for (const it of mod.items) {
    switch (it.t) {
      case "assign":
        contAssign(ctx, sc, it.lhs, it.rhs, it.loc, `assign on line ${it.loc.line}`);
        break;
      case "gate":
        gate(ctx, sc, it);
        break;
      case "inst":
        instance(ctx, sc, it, depth);
        break;
      case "always":
        always(ctx, sc, it);
        break;
      case "initial":
        warn(ctx, sc, "initial blocks belong in testbenches; this one is ignored (the tests drive the inputs)", it.loc);
        break;
    }
  }
  return { scope: sc, ports };
}

function markCont(ctx: ElabCtx, sc: Scope, lv: LV, what: string) {
  for (const s of lv.targets) {
    const short = s.name.slice(sc.prefix.length);
    if (s.isInput) throw new VError(`\`${short}\` is an input and can't be driven inside the module`, lv.loc);
    if (s.kind !== "wire") throw new VError(`\`${short}\` is declared reg, so it can't be driven by ${what}; declare it as a wire (or assign it inside an always block instead)`, lv.loc);
    if (s.procBlock !== null) throw new VError(`\`${short}\` is assigned in an always block and also driven by ${what}; a signal needs exactly one driver`, lv.loc);
    if (s.contDriven && lv.whole) throw new VError(`\`${short}\` has more than one driver (it's already driven by another assign, gate or instance output)`, lv.loc);
    s.contDriven++;
  }
}

function contAssign(ctx: ElabCtx, sc: Scope, lhs: Expr, rhs: Expr, loc: Loc, label: string) {
  const reads = new Set<number>();
  const lv = compileLValue(lhs, sc, reads);
  markCont(ctx, sc, lv, "assign");
  const rw = selfWidth(rhs, sc);
  const w = Math.max(lv.width, rw);
  const ev = compileExpr(rhs, w, sc, reads);
  addProc(ctx, () => lv.prep()(ev() & mask(lv.width)), reads, false, label);
  void loc;
}

function gate(ctx: ElabCtx, sc: Scope, it: Extract<Item, { t: "gate" }>) {
  const reads = new Set<number>();
  const lv = compileLValue(it.terms[0], sc, reads);
  if (lv.width !== 1) warn(ctx, sc, `Gate primitives work on single bits; only bit 0 of the output is driven`, it.terms[0].loc);
  markCont(ctx, sc, lv, `a ${it.gate} gate`);
  const ins = it.terms.slice(1).map((x) => compileExpr(x, 1, sc, reads));
  const g = it.gate;
  const red = (f: (a: bigint, b: bigint) => bigint) => () => ins.reduce((acc, x, k) => (k === 0 ? x() & 1n : f(acc, x() & 1n)), 0n);
  const base =
    g === "and" || g === "nand" ? red((a, b) => a & b) : g === "or" || g === "nor" ? red((a, b) => a | b) : g === "xor" || g === "xnor" ? red((a, b) => a ^ b) : () => ins[0]() & 1n;
  const inv = g === "nand" || g === "nor" || g === "xnor" || g === "not";
  addProc(ctx, () => lv.prep()(inv ? base() ^ 1n : base()), reads, false, `${g} gate ${it.name ?? ""}`.trim());
}

function instance(ctx: ElabCtx, sc: Scope, it: Extract<Item, { t: "inst" }>, depth: number) {
  if (!ctx.modules.has(it.module)) throw new VError(`Module \`${it.module}\` is not defined${GATE_TYPO[it.module] ? ` (did you mean the gate \`${GATE_TYPO[it.module]}\`?)` : ""}`, it.loc);
  const overrides = it.params.map((p) => ({ name: p.name, value: { value: constEval(p.value, sc), width: selfWidth(p.value, sc) }, loc: p.loc }));
  const child = elabModule(ctx, it.module, `${sc.prefix}${it.name}.`, overrides, sc.quiet, depth + 1, it.loc);
  if (sc.sigs.has(it.name)) throw new VError(`Instance name \`${it.name}\` clashes with a signal of the same name`, it.loc);
  const used = new Set<string>();
  const conns: { port: (typeof child.ports)[number]; expr?: Expr; loc: Loc }[] = [];
  if (it.named) {
    for (const c of it.conns) {
      const port = child.ports.find((p) => p.name === c.port);
      if (!port) throw new VError(`Module \`${it.module}\` has no port \`${c.port}\` (its ports are ${child.ports.map((p) => p.name).join(", ")})`, c.loc);
      if (used.has(port.name)) throw new VError(`Port \`${port.name}\` is connected twice`, c.loc);
      used.add(port.name);
      conns.push({ port, expr: c.expr, loc: c.loc });
    }
  } else {
    if (it.conns.length > child.ports.length) throw new VError(`Module \`${it.module}\` has ${child.ports.length} ports but ${it.conns.length} connections were given`, it.loc);
    it.conns.forEach((c, k) => {
      used.add(child.ports[k].name);
      conns.push({ port: child.ports[k], expr: c.expr, loc: c.loc });
    });
  }
  for (const p of child.ports) if (!used.has(p.name) && p.dir === "input") warn(ctx, sc, `Input \`${p.name}\` of ${it.name} is not connected (it reads as 0)`, it.loc);
  for (const c of conns) {
    if (!c.expr) continue;
    const ps = c.port.sig;
    if (c.port.dir === "input") {
      const reads = new Set<number>();
      const ew = selfWidth(c.expr, sc);
      if (ew !== ps.width && !(c.expr.t === "num" && c.expr.width === null))
        warn(ctx, sc, `Port \`${c.port.name}\` of ${it.name} is ${ps.width} bit${ps.width === 1 ? "" : "s"} but is connected to a ${ew}-bit value`, c.loc);
      const ev = compileExpr(c.expr, Math.max(ew, ps.width), sc, reads);
      const id = ps.id;
      const pm = mask(ps.width);
      ps.contDriven++;
      addProc(ctx, () => ctx.sim.set(id, ev() & pm), reads, false, `port ${it.name}.${c.port.name}`);
    } else {
      const reads = new Set<number>();
      if (!(c.expr.t === "id" || c.expr.t === "index" || c.expr.t === "part" || c.expr.t === "concat"))
        throw new VError(`Output port \`${c.port.name}\` must connect to a wire (or a bit/part of one), not an expression`, c.loc);
      const lv = compileLValue(c.expr, sc, reads);
      if (lv.width !== ps.width) warn(ctx, sc, `Port \`${c.port.name}\` of ${it.name} is ${ps.width} bit${ps.width === 1 ? "" : "s"} but is connected to a ${lv.width}-bit signal`, c.loc);
      markCont(ctx, sc, lv, `the output of ${it.name}`);
      const id = ps.id;
      const lm = mask(lv.width);
      addProc(ctx, () => lv.prep()(ctx.sim.vals[id] & lm), [ps.id, ...reads], false, `port ${it.name}.${c.port.name}`);
    }
  }
}

const GATE_TYPO: Record<string, string> = { AND: "and", OR: "or", NOT: "not", NAND: "nand", NOR: "nor", XOR: "xor", XNOR: "xnor", inv: "not" };

// ---- always blocks ----

interface StmtCtx {
  ctx: ElabCtx;
  sc: Scope;
  block: number;
  clocked: boolean;
  reads: Set<number>;
  assigned: Map<number, Sig>;
  sawBlocking: Loc | null;
  sawNb: Loc | null;
}

type Run = () => void;

function compileStmt(s: Stmt, st: StmtCtx): Run {
  const { sc } = st;
  switch (s.t) {
    case "null":
      return () => {};
    case "block": {
      const parts = s.stmts.map((x) => compileStmt(x, st));
      return () => {
        for (const p of parts) p();
      };
    }
    case "if": {
      const c = compileExpr(s.c, selfWidth(s.c, sc), sc, st.reads);
      const a = compileStmt(s.then, st);
      const b = s.else ? compileStmt(s.else, st) : null;
      return () => {
        if (c() !== 0n) a();
        else b?.();
      };
    }
    case "case": {
      const labels = s.items.flatMap((i) => i.labels ?? []);
      const w = Math.max(selfWidth(s.e, sc), ...labels.map((l) => selfWidth(l, sc)));
      const e = compileExpr(s.e, w, sc, st.reads);
      if (s.items.filter((i) => !i.labels).length > 1) throw new VError("A case statement can only have one default", s.loc);
      const items = s.items.map((i) => ({ labels: i.labels?.map((l) => compileExpr(l, w, sc, st.reads)) ?? null, body: compileStmt(i.body, st) }));
      const dflt = items.find((i) => !i.labels);
      return () => {
        const v = e();
        for (const it of items) if (it.labels && it.labels.some((l) => l() === v)) return it.body();
        dflt?.body();
      };
    }
    case "for": {
      const init = compileStmt(s.init, st);
      const c = compileExpr(s.c, selfWidth(s.c, sc), sc, st.reads);
      const step = compileStmt(s.step, st);
      const body = compileStmt(s.body, st);
      return () => {
        let n = 0;
        for (init(); c() !== 0n; step()) {
          if (++n > 10000) throw new SimError(`The for loop on line ${s.loc.line} ran more than 10000 times; check its condition`);
          body();
        }
      };
    }
    case "assign": {
      const lv = compileLValue(s.lhs, sc, st.reads);
      for (const t of lv.targets) {
        const short = t.name.slice(sc.prefix.length);
        if (t.isInput) throw new VError(`\`${short}\` is an input and can't be assigned inside the module`, lv.loc);
        if (t.kind === "wire") throw new VError(`\`${short}\` is assigned inside an always block, so it must be declared reg (e.g. \`output reg ${t.width > 1 ? `[${t.width - 1 + t.lsb}:${t.lsb}] ` : ""}${short}\` or \`reg ${short};\`)`, lv.loc);
        if (t.contDriven) throw new VError(`\`${short}\` is also driven by an assign or instance; a signal needs exactly one driver`, lv.loc);
        if (t.procBlock !== null && t.procBlock !== st.block) throw new VError(`\`${short}\` is assigned in more than one always block; assign each signal in only one block`, lv.loc);
        t.procBlock = st.block;
        st.assigned.set(t.id, t);
      }
      if (s.nb) st.sawNb ??= s.loc;
      else st.sawBlocking ??= s.loc;
      const w = Math.max(lv.width, selfWidth(s.rhs, sc));
      const ev = compileExpr(s.rhs, w, sc, st.reads);
      const lm = mask(lv.width);
      const S = st.ctx.sim;
      if (s.nb)
        return () => {
          const v = ev() & lm;
          const wr = lv.prep();
          S.nba.push(() => wr(v));
        };
      return () => lv.prep()(ev() & lm);
    }
  }
}

/** Signals assigned (as a whole) on every path through s. */
function definitelyAssigned(s: Stmt, sc: Scope): Set<string> {
  switch (s.t) {
    case "assign": {
      const out = new Set<string>();
      const add = (e: Expr) => {
        if (e.t === "id") out.add(e.name);
        if (e.t === "concat") e.parts.forEach(add);
      };
      add(s.lhs);
      return out;
    }
    case "block": {
      const out = new Set<string>();
      for (const x of s.stmts) for (const n of definitelyAssigned(x, sc)) out.add(n);
      return out;
    }
    case "if": {
      if (!s.else) return new Set();
      const a = definitelyAssigned(s.then, sc);
      const b = definitelyAssigned(s.else, sc);
      return new Set([...a].filter((n) => b.has(n)));
    }
    case "case": {
      let full = s.items.some((i) => !i.labels);
      if (!full) {
        // A case listing every value of its selector is complete too.
        try {
          const w = selfWidth(s.e, sc);
          if (w <= 8) {
            const seen = new Set<bigint>();
            for (const i of s.items) for (const l of i.labels ?? []) seen.add(constEval(l, sc) & mask(w));
            full = seen.size === 2 ** w;
          }
        } catch {
          /* labels aren't constants */
        }
      }
      if (!full || !s.items.length) return new Set();
      const sets = s.items.map((i) => definitelyAssigned(i.body, sc));
      return new Set([...sets[0]].filter((n) => sets.every((d) => d.has(n))));
    }
    default:
      return new Set();
  }
}

function always(ctx: ElabCtx, sc: Scope, it: Extract<Item, { t: "always" }>) {
  const block = ctx.alwaysCounter++;
  const edges = it.sens === "star" ? [] : it.sens.filter((x) => x.edge);
  const levels = it.sens === "star" ? [] : it.sens.filter((x) => !x.edge);
  if (edges.length && levels.length) throw new VError("Don't mix edge (posedge/negedge) and plain signals in one sensitivity list", levels[0].loc);
  const clocked = edges.length > 0;
  const st: StmtCtx = { ctx, sc, block, clocked, reads: new Set(), assigned: new Map(), sawBlocking: null, sawNb: null };
  const run = compileStmt(it.body, st);
  const sensIds = (list: { name: string; loc: Loc }[]) =>
    list.map((x) => {
      const s = sc.sigs.get(x.name);
      if (!s) throw new VError(sc.params.has(x.name) ? `\`${x.name}\` is a parameter, not a signal` : `\`${x.name}\` is not declared`, x.loc);
      return s;
    });

  if (clocked) {
    const sigs = sensIds(edges);
    const p = addProc(ctx, run, [], true, `always block on line ${it.loc.line}`, false);
    sigs.forEach((s, k) => ctx.sim.edgeFan[s.id].push({ p, edge: edges[k].edge! }));
    if (st.sawBlocking) warn(ctx, sc, "Blocking assignment (=) in a clocked always block; use non-blocking (<=) for registers", st.sawBlocking);
    // An async reset in the list should be tested first.
    if (edges.length > 1 && it.body) {
      const first = it.body.t === "block" ? it.body.stmts[0] : it.body;
      const resetNames = edges.slice(1).map((x) => x.name);
      const tests = first?.t === "if" ? JSON.stringify(first.c) : "";
      if (first?.t !== "if" || !resetNames.some((n) => tests.includes(`"name":"${n}"`)))
        warn(ctx, sc, `\`${resetNames.join(", ")}\` is in the sensitivity list (asynchronous), so the block should start with \`if\` on it`, it.loc);
    }
    return;
  }

  // Combinational.
  const listed = it.sens === "star" ? null : sensIds(levels);
  const sens = listed ? listed.map((s) => s.id) : [...st.reads];
  addProc(ctx, run, sens, true, `always block on line ${it.loc.line}`);
  if (listed) {
    const missing = [...st.reads].filter((id) => !listed.some((s) => s.id === id) && !st.assigned.has(id)).map((id) => ctx.sim.sigs[id].name.slice(sc.prefix.length));
    if (missing.length)
      warn(
        ctx,
        sc,
        `Incomplete sensitivity list: ${missing.map((n) => `\`${n}\``).join(", ")} ${missing.length === 1 ? "is" : "are"} read but not listed, so the block won't re-run when ${missing.length === 1 ? "it changes" : "they change"} (use \`always @*\`)`,
        it.loc,
      );
  }
  if (st.sawNb) warn(ctx, sc, "Non-blocking assignment (<=) in a combinational always block; use blocking (=)", st.sawNb);
  const full = definitelyAssigned(it.body, sc);
  const latches = [...st.assigned.values()].map((s) => s.name.slice(sc.prefix.length)).filter((n) => !full.has(n));
  if (latches.length)
    warn(
      ctx,
      sc,
      `${latches.map((n) => `\`${n}\``).join(", ")} ${latches.length === 1 ? "isn't" : "aren't"} assigned on every path through this combinational block (missing else / default?), so a latch is inferred`,
      it.loc,
    );
}

// ---------------------------------------------------------------------------------------------
// Public entry point

export interface CompileResult {
  design: Design | null;
  diags: Diag[];
}

const toDiag = (e: VError, severity: Diag["severity"] = "error"): Diag => ({ severity, message: e.message, ...locOf(e.loc) });

/**
 * Parse `src` (plus `library`, modules the problem provides), and elaborate `top`.
 * `params` overrides the top module's parameters (e.g. { W: 16 }).
 */
export function compileDesign(src: string, top: string, library = "", params: Record<string, number> = {}): CompileResult {
  const diags: Diag[] = [];
  const modules = new Map<string, { mod: Module; provided: boolean }>();
  let mine: Module[];
  try {
    const p = parseVerilog(src);
    mine = p.modules;
    diags.push(...p.warnings.map((w) => ({ severity: "warning" as const, message: w.msg, ...locOf(w.loc) })));
  } catch (e) {
    if (e instanceof VError) return { design: null, diags: [toDiag(e)] };
    throw e;
  }
  if (library) for (const m of parseVerilog(library).modules) modules.set(m.name, { mod: m, provided: true });
  for (const m of mine) {
    if (modules.get(m.name)?.provided) return { design: null, diags: [...diags, { severity: "error", message: `\`${m.name}\` is provided by the question; instantiate it rather than defining it again`, ...locOf(m.loc) }] };
    if (modules.has(m.name)) return { design: null, diags: [...diags, { severity: "error", message: `Module \`${m.name}\` is defined twice`, ...locOf(m.loc) }] };
    modules.set(m.name, { mod: m, provided: false });
  }
  const topMod = modules.get(top);
  if (!topMod || topMod.provided) {
    const names = mine.map((m) => `\`${m.name}\``).join(", ");
    return {
      design: null,
      diags: [...diags, { severity: "error", message: `Couldn't find \`module ${top}\`${names ? ` (found ${names})` : ""}; keep the module name from the question`, line: mine[0]?.loc.line ?? 1, col: mine[0]?.loc.col ?? 1, end: mine[0]?.loc.end ?? 2 }],
    };
  }
  const sim = new Simulator();
  const ctx: ElabCtx = { sim, modules, diags, alwaysCounter: 0 };
  let res: InstanceResult;
  try {
    const ov = Object.entries(params).map(([name, v]) => ({ name, value: { value: BigInt(v), width: 32 }, loc: topMod.mod.loc }));
    res = elabModule(ctx, top, "", ov, false, 0, topMod.mod.loc);
  } catch (e) {
    if (e instanceof VError) return { design: null, diags: [...diags, toDiag(e)] };
    throw e;
  }
  const items = topMod.mod.items;
  const instCounts: Record<string, number> = {};
  for (const i of items) if (i.t === "inst") instCounts[i.module] = (instCounts[i.module] ?? 0) + 1;
  const ports: PortInfo[] = res.ports.map((p) => ({ name: p.name, dir: p.dir, width: p.sig.width, id: p.sig.id }));
  for (const p of res.ports) {
    if (p.dir === "output" && !p.sig.contDriven && p.sig.procBlock === null) diags.push({ severity: "warning", message: `Output \`${p.name}\` is never assigned`, ...locOf(p.sig.loc) });
  }
  const byName = new Map(ports.map((p) => [p.name, p]));
  try {
    sim.reset();
  } catch (e) {
    if (e instanceof SimError) return { design: null, diags: [...diags, { severity: "error", message: e.message, line: topMod.mod.loc.line, col: 1, end: 2 }] };
    throw e;
  }
  const seen = new Set<string>();
  const uniq = diags.filter((d) => {
    const k = `${d.line}:${d.col}:${d.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  diags.splice(0, diags.length, ...uniq);
  const design: Design = {
    sim,
    top,
    ports,
    instCounts,
    gateCount: items.filter((i) => i.t === "gate").length,
    alwaysCount: items.filter((i) => i.t === "always").length,
    assignCount: items.filter((i) => i.t === "assign").length,
    params: items.filter((i): i is Extract<Item, { t: "param" }> => i.t === "param" && !i.local).map((i) => i.name),
    get: (n) => sim.vals[byName.get(n)!.id],
    setInput: (n, v) => {
      const p = byName.get(n)!;
      sim.set(p.id, v & mask(p.width));
    },
  };
  return { design, diags };
}
