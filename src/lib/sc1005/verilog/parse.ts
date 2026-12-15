// Lexer and parser for the synthesisable Verilog subset taught in SC1005: modules with ANSI or
// non-ANSI ports, parameters, wire/reg/integer, assign, gate primitives, module instances (named or
// positional, with #(...) overrides), always @*/@(list)/@(posedge …), begin/end, if/else, case,
// for, blocking and non-blocking assignment, and the usual operators. 2-state (no x/z) and unsigned.

export interface Loc {
  line: number;
  col: number;
  /** Column just past the token (for editor squiggles). */
  end: number;
}

export class VError extends Error {
  constructor(
    message: string,
    public loc: Loc,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------------------------
// Lexer

type TokKind = "id" | "num" | "op" | "sys" | "str" | "eof";

export interface Tok extends Loc {
  k: TokKind;
  v: string;
  num?: { width: number | null; value: bigint };
}

const OPS = [
  "<<<", ">>>", "===", "!==",
  "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "~&", "~|", "~^", "^~", "**", "+:", "-:",
  "+", "-", "*", "/", "%", "<", ">", "!", "~", "&", "|", "^", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}", "#", "@", "=",
];

const BASE_DIGITS: Record<string, RegExp> = { b: /^[01]+$/, o: /^[0-7]+$/, d: /^[0-9]+$/, h: /^[0-9a-f]+$/ };
const RADIX: Record<string, bigint> = { b: 2n, o: 8n, d: 10n, h: 16n };

function parseDigits(digits: string, base: string): bigint {
  let v = 0n;
  const r = RADIX[base];
  for (const ch of digits) v = v * r + BigInt(parseInt(ch, 16));
  return v;
}

export function lex(src: string): { toks: Tok[]; warnings: { msg: string; loc: Loc }[] } {
  const toks: Tok[] = [];
  const warnings: { msg: string; loc: Loc }[] = [];
  let i = 0;
  let line = 1;
  let lineStart = 0;
  const loc = (start: number): Loc => ({ line, col: start - lineStart + 1, end: i - lineStart + 1 });
  const err = (msg: string, start: number): never => {
    throw new VError(msg, { line, col: start - lineStart + 1, end: Math.max(i, start + 1) - lineStart + 1 });
  };

  while (i < src.length) {
    const c = src[i];
    if (c === "\n") {
      i++;
      line++;
      lineStart = i;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r") {
      i++;
      continue;
    }
    if (src.startsWith("//", i)) {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (src.startsWith("/*", i)) {
      const start = i;
      i += 2;
      while (i < src.length && !src.startsWith("*/", i)) {
        if (src[i] === "\n") {
          line++;
          lineStart = i + 1;
        }
        i++;
      }
      if (i >= src.length) err("Unclosed /* comment", start);
      i += 2;
      continue;
    }
    // Compiler directives such as `timescale: ignored.
    if (c === "`") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    const start = i;
    if (/[A-Za-z_]/.test(c)) {
      while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) i++;
      toks.push({ k: "id", v: src.slice(start, i), ...loc(start) });
      continue;
    }
    if (c === "$") {
      i++;
      while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) i++;
      toks.push({ k: "sys", v: src.slice(start, i), ...loc(start) });
      continue;
    }
    if (c === '"') {
      i++;
      while (i < src.length && src[i] !== '"' && src[i] !== "\n") i++;
      if (src[i] !== '"') err("Unclosed string", start);
      i++;
      toks.push({ k: "str", v: src.slice(start + 1, i - 1), ...loc(start) });
      continue;
    }
    if (/[0-9]/.test(c) || (c === "'" && /[sSbBoOdDhH]/.test(src[i + 1] ?? ""))) {
      let size: number | null = null;
      if (c !== "'") {
        while (i < src.length && /[0-9_]/.test(src[i])) i++;
        const dec = src.slice(start, i).replace(/_/g, "");
        // Look past spaces for a base: 4 'b1010 is legal.
        let j = i;
        while (src[j] === " " || src[j] === "\t") j++;
        if (src[j] !== "'") {
          toks.push({ k: "num", v: src.slice(start, i), num: { width: null, value: BigInt(dec) }, ...loc(start) });
          continue;
        }
        size = Number(dec);
        if (size < 1) err("A sized number needs a width of at least 1", start);
        i = j;
      }
      i++; // '
      if (src[i] === "s" || src[i] === "S") err("Signed numbers ('s) aren't used in this course's Verilog", start);
      const base = (src[i] ?? "").toLowerCase();
      if (!BASE_DIGITS[base]) err("Expected a base (b, o, d or h) after the ' in a sized number", start);
      i++;
      while (src[i] === " " || src[i] === "\t") i++;
      const dStart = i;
      while (i < src.length && /[0-9a-zA-Z_?]/.test(src[i])) i++;
      const digits = src.slice(dStart, i).replace(/_/g, "").toLowerCase();
      const text = src.slice(start, i);
      if (!digits) err(`Expected digits after \`${src.slice(start, dStart).trim()}\``, start);
      if (/[xz?]/.test(digits)) err(`\`${text}\`: x and z digits aren't supported in this simulator`, start);
      if (!BASE_DIGITS[base].test(digits)) err(`\`${text}\`: "${digits}" isn't a valid ${base === "b" ? "binary" : base === "o" ? "octal" : base === "d" ? "decimal" : "hex"} number`, start);
      let value = parseDigits(digits, base);
      const width = size;
      if (width !== null && value >> BigInt(width) !== 0n) {
        warnings.push({ msg: `\`${text}\` doesn't fit in ${width} bit${width === 1 ? "" : "s"}; the extra high bits are dropped`, loc: loc(start) });
        value &= (1n << BigInt(width)) - 1n;
      }
      toks.push({ k: "num", v: text, num: { width: width ?? 32, value }, ...loc(start) });
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) err(`Unexpected character '${c}'`, start);
    i += op!.length;
    toks.push({ k: "op", v: op!, ...loc(start) });
  }
  toks.push({ k: "eof", v: "end of file", line, col: i - lineStart + 1, end: i - lineStart + 2 });
  return { toks, warnings };
}

// ---------------------------------------------------------------------------------------------
// AST

export type Expr =
  | { t: "num"; value: bigint; width: number | null; loc: Loc }
  | { t: "id"; name: string; loc: Loc }
  | { t: "index"; name: string; index: Expr; loc: Loc }
  | { t: "part"; name: string; msb: Expr; lsb: Expr; loc: Loc }
  | { t: "unary"; op: string; arg: Expr; loc: Loc }
  | { t: "binary"; op: string; l: Expr; r: Expr; loc: Loc }
  | { t: "ternary"; c: Expr; a: Expr; b: Expr; loc: Loc }
  | { t: "concat"; parts: Expr[]; loc: Loc }
  | { t: "repl"; count: Expr; parts: Expr[]; loc: Loc };

export interface Range {
  msb: Expr;
  lsb: Expr;
}

export type Stmt =
  | { t: "block"; stmts: Stmt[]; loc: Loc }
  | { t: "if"; c: Expr; then: Stmt; else?: Stmt; loc: Loc }
  | { t: "case"; e: Expr; items: { labels: Expr[] | null; body: Stmt }[]; loc: Loc }
  | { t: "assign"; lhs: Expr; rhs: Expr; nb: boolean; loc: Loc }
  | { t: "for"; init: Stmt; c: Expr; step: Stmt; body: Stmt; loc: Loc }
  | { t: "null"; loc: Loc };

export interface Sens {
  edge: "posedge" | "negedge" | null;
  name: string;
  loc: Loc;
}

export interface PortDecl {
  name: string;
  dir: "input" | "output" | "inout";
  isReg: boolean;
  range?: Range;
  loc: Loc;
}

export type Item =
  | { t: "decl"; kind: "wire" | "reg" | "integer"; range?: Range; names: { name: string; init?: Expr; loc: Loc }[]; loc: Loc }
  | { t: "param"; local: boolean; range?: Range; name: string; value: Expr; loc: Loc }
  | { t: "assign"; lhs: Expr; rhs: Expr; loc: Loc }
  | { t: "gate"; gate: string; name?: string; terms: Expr[]; loc: Loc }
  | { t: "inst"; module: string; name: string; params: { name?: string; value: Expr; loc: Loc }[]; conns: { port?: string; expr?: Expr; loc: Loc }[]; named: boolean; loc: Loc }
  | { t: "always"; sens: Sens[] | "star"; body: Stmt; loc: Loc }
  | { t: "initial"; body: Stmt; loc: Loc };

export interface Module {
  name: string;
  loc: Loc;
  /** Ports in declaration order (filled from the body for non-ANSI headers). */
  ports: PortDecl[];
  items: Item[];
}

export const GATES = new Set(["and", "or", "nand", "nor", "xor", "xnor", "not", "buf"]);
const KEYWORDS = new Set([
  "module", "endmodule", "input", "output", "inout", "wire", "reg", "integer", "parameter", "localparam", "assign", "always", "initial", "begin", "end",
  "if", "else", "case", "casez", "casex", "endcase", "default", "posedge", "negedge", "or", "for", "while", "repeat", "forever", "function", "endfunction",
  "task", "endtask", "generate", "endgenerate", "genvar", "signed", "supply0", "supply1", "tri", "always_ff", "always_comb", "logic",
  ...GATES,
]);

// ---------------------------------------------------------------------------------------------
// Parser

const BIN_PREC: Record<string, number> = {
  "||": 1,
  "&&": 2,
  "|": 3,
  "^": 4,
  "^~": 4,
  "~^": 4,
  "&": 5,
  "==": 6,
  "!=": 6,
  "===": 6,
  "!==": 6,
  "<": 7,
  "<=": 7,
  ">": 7,
  ">=": 7,
  "<<": 8,
  ">>": 8,
  "<<<": 8,
  ">>>": 8,
  "+": 9,
  "-": 9,
  "*": 10,
  "/": 10,
  "%": 10,
  "**": 11,
};
const UNARY = new Set(["+", "-", "!", "~", "&", "|", "^", "~&", "~|", "~^", "^~"]);

class Parser {
  i = 0;
  constructor(private toks: Tok[]) {}

  get tok() {
    return this.toks[this.i];
  }
  peek(n = 1) {
    return this.toks[Math.min(this.i + n, this.toks.length - 1)];
  }
  is(v: string) {
    const t = this.tok;
    return (t.k === "op" || t.k === "id") && t.v === v;
  }
  accept(v: string) {
    if (this.is(v)) {
      this.i++;
      return true;
    }
    return false;
  }
  fail(msg: string, t: Tok = this.tok): never {
    throw new VError(msg, t);
  }
  expect(v: string, hint?: string): Tok {
    if (this.is(v)) return this.toks[this.i++];
    const prev = this.toks[this.i - 1];
    // A missing ';' is reported at the end of the previous token, like most compilers.
    if (v === ";" && prev) this.fail(`Missing ';' after \`${prev.v}\`${hint ? ` (${hint})` : ""}`, { ...prev, col: prev.end, end: prev.end + 1 });
    this.fail(`Expected '${v}' but found \`${this.tok.v}\`${hint ? ` (${hint})` : ""}`);
  }
  ident(what = "a name"): Tok {
    const t = this.tok;
    if (t.k !== "id") this.fail(`Expected ${what} but found \`${t.v}\``);
    if (KEYWORDS.has(t.v)) this.fail(`\`${t.v}\` is a Verilog keyword and can't be used as ${what}`);
    this.i++;
    return t;
  }

  // ---- source ----
  source(): Module[] {
    const mods: Module[] = [];
    while (this.tok.k !== "eof") {
      if (this.is("module")) mods.push(this.module());
      else if (this.is("endmodule")) this.fail("`endmodule` without a matching `module`");
      else this.fail(`Expected \`module\` but found \`${this.tok.v}\` (everything must be inside a module)`);
    }
    return mods;
  }

  module(): Module {
    const kw = this.toks[this.i++];
    const nameTok = this.ident("a module name");
    const mod: Module = { name: nameTok.v, loc: nameTok, ports: [], items: [] };
    if (this.accept("#")) {
      this.expect("(");
      if (!this.is(")")) {
        let first = true;
        do {
          if (this.is("parameter")) this.i++;
          else if (first) this.fail("Expected `parameter` inside #( … )");
          first = false;
          const range = this.optRange();
          const p = this.ident("a parameter name");
          this.expect("=");
          mod.items.push({ t: "param", local: false, range, name: p.v, value: this.expr(), loc: p });
        } while (this.accept(","));
      }
      this.expect(")");
    }
    let ansi = false;
    const plainNames: Tok[] = [];
    if (this.accept("(")) {
      if (!this.is(")")) {
        if (this.is("input") || this.is("output") || this.is("inout")) {
          ansi = true;
          let cur: Omit<PortDecl, "name" | "loc"> | null = null;
          do {
            if (this.is("input") || this.is("output") || this.is("inout")) {
              const dir = this.toks[this.i++].v as PortDecl["dir"];
              let isReg = false;
              if (this.accept("reg")) isReg = true;
              else this.accept("wire");
              if (this.is("signed")) this.fail("`signed` isn't used in this course's Verilog; all values are unsigned here");
              if (isReg && dir === "input") this.fail("An input can't be declared `reg`; only outputs assigned in an always block are reg");
              cur = { dir, isReg, range: this.optRange() };
            } else if (this.is("reg") || this.is("wire")) {
              this.fail(`\`${this.tok.v}\` must come after input/output, e.g. \`output reg [3:0] q\``);
            }
            const p = this.ident("a port name");
            mod.ports.push({ ...cur!, name: p.v, loc: p });
          } while (this.accept(","));
        } else {
          do plainNames.push(this.ident("a port name"));
          while (this.accept(","));
        }
      }
      this.expect(")", "end of the port list");
    }
    this.expect(";", "after the module header");
    while (!this.is("endmodule")) {
      if (this.tok.k === "eof") this.fail(`Missing \`endmodule\` for module ${mod.name}`, kw);
      if (this.is("module")) this.fail(`Missing \`endmodule\` before this module (module ${mod.name} isn't closed)`);
      this.item(mod, ansi);
    }
    const end = this.toks[this.i++];
    if (this.is(";")) this.fail("`endmodule` isn't followed by a semicolon", { ...this.tok, line: end.line });
    if (!ansi) {
      // Non-ANSI: directions come from body declarations.
      const decls = new Map(mod.ports.map((p) => [p.name, p]));
      mod.ports = plainNames.map((n) => {
        const d = decls.get(n.v);
        if (!d) throw new VError(`Port \`${n.v}\` has no input/output declaration in the module body`, n);
        return d;
      });
      for (const p of decls.values()) if (!plainNames.some((n) => n.v === p.name)) throw new VError(`\`${p.name}\` is declared ${p.dir} but isn't in the module's port list`, p.loc);
    }
    return mod;
  }

  optRange(): Range | undefined {
    if (!this.accept("[")) return undefined;
    const msb = this.expr();
    this.expect(":", "a range is written [msb:lsb]");
    const lsb = this.expr();
    this.expect("]");
    return { msb, lsb };
  }

  item(mod: Module, ansi: boolean) {
    const t = this.tok;
    if (t.k !== "id") {
      if (t.v === "@") this.fail("An event control `@(...)` must follow `always`");
      this.fail(`Unexpected \`${t.v}\` in module body`);
    }
    switch (t.v) {
      case "input":
      case "output":
      case "inout": {
        if (ansi) this.fail(`Port \`${this.peek().v}\` is declared in the header already; don't redeclare ports in the body when the header uses input/output`);
        this.i++;
        let isReg = false;
        if (this.accept("reg")) isReg = true;
        else this.accept("wire");
        const range = this.optRange();
        do {
          const n = this.ident("a port name");
          const existing = mod.ports.find((p) => p.name === n.v);
          if (existing) this.fail(`Port \`${n.v}\` is declared twice`, n);
          mod.ports.push({ name: n.v, dir: t.v as PortDecl["dir"], isReg, range, loc: n });
        } while (this.accept(","));
        this.expect(";");
        return;
      }
      case "wire":
      case "reg":
      case "integer": {
        this.i++;
        if (this.is("signed")) this.fail("`signed` isn't used in this course's Verilog; all values are unsigned here");
        const range = t.v === "integer" ? undefined : this.optRange();
        const names: { name: string; init?: Expr; loc: Loc }[] = [];
        do {
          const n = this.ident(`a ${t.v} name`);
          if (this.is("[")) this.fail("Arrays (memories) aren't supported in this simulator");
          const init = this.accept("=") ? this.expr() : undefined;
          names.push({ name: n.v, init, loc: n });
        } while (this.accept(","));
        this.expect(";");
        // `reg q;` completing a non-ANSI `output q;` makes the port a reg.
        if (t.v === "reg" && !ansi) {
          const rest = names.filter((n) => {
            const p = mod.ports.find((pp) => pp.name === n.name);
            if (p) p.isReg = true;
            return !p;
          });
          if (rest.length) mod.items.push({ t: "decl", kind: "reg", range, names: rest, loc: t });
          return;
        }
        if (t.v === "wire" && !ansi) names.splice(0, names.length, ...names.filter((n) => !mod.ports.some((p) => p.name === n.name)));
        if (names.length) mod.items.push({ t: "decl", kind: t.v, range, names, loc: t });
        return;
      }
      case "parameter":
      case "localparam": {
        this.i++;
        const range = this.optRange();
        do {
          const n = this.ident("a parameter name");
          this.expect("=");
          mod.items.push({ t: "param", local: t.v === "localparam", range, name: n.v, value: this.expr(), loc: n });
        } while (this.accept(","));
        this.expect(";");
        return;
      }
      case "assign": {
        this.i++;
        do {
          const lhs = this.lvalue();
          if (this.is("<=")) this.fail("Continuous assignments use `=`, not `<=`");
          this.expect("=");
          mod.items.push({ t: "assign", lhs, rhs: this.expr(), loc: t });
        } while (this.accept(","));
        this.expect(";");
        return;
      }
      case "always":
      case "always_ff":
      case "always_comb": {
        if (t.v !== "always") this.fail(`\`${t.v}\` is SystemVerilog; use \`always @(...)\``);
        this.i++;
        if (!this.accept("@")) this.fail("`always` needs an event control, e.g. `always @*` or `always @(posedge clk)`");
        let sens: Sens[] | "star";
        if (this.accept("*")) sens = "star";
        else {
          this.expect("(");
          if (this.accept("*")) {
            sens = "star";
          } else {
            sens = [];
            do {
              let edge: Sens["edge"] = null;
              if (this.is("posedge") || this.is("negedge")) edge = this.toks[this.i++].v as Sens["edge"];
              const n = this.ident("a signal name");
              if (this.is("[")) this.fail("Use whole signals in a sensitivity list (or `@*`)");
              sens.push({ edge, name: n.v, loc: n });
            } while (this.accept(",") || this.accept("or"));
          }
          this.expect(")", "end of the sensitivity list");
        }
        mod.items.push({ t: "always", sens, body: this.stmt(), loc: t });
        return;
      }
      case "initial":
        this.i++;
        mod.items.push({ t: "initial", body: this.stmt(), loc: t });
        return;
      case "function":
      case "task":
      case "generate":
      case "genvar":
        this.fail(`\`${t.v}\` isn't supported in this simulator`);
    }
    if (GATES.has(t.v)) {
      this.i++;
      if (this.accept("#")) this.primary(); // delay, ignored
      do {
        const name = this.tok.k === "id" && !KEYWORDS.has(this.tok.v) ? this.ident().v : undefined;
        const open = this.expect("(", `gate primitives are written \`${t.v} g1 (out, in1, in2);\``);
        const terms: Expr[] = [];
        do terms.push(this.expr());
        while (this.accept(","));
        this.expect(")");
        if (terms.length < 2) this.fail(`\`${t.v}\` needs an output and at least one input`, open);
        if ((t.v === "not" || t.v === "buf") && terms.length !== 2) this.fail(`\`${t.v}\` takes exactly (out, in)`, open);
        mod.items.push({ t: "gate", gate: t.v, name, terms, loc: t });
      } while (this.accept(","));
      this.expect(";");
      return;
    }
    if (KEYWORDS.has(t.v)) {
      if (t.v === "if" || t.v === "case" || t.v === "begin" || t.v === "for") this.fail(`\`${t.v}\` can only be used inside an always block`);
      this.fail(`Unexpected \`${t.v}\` in module body`);
    }
    // Module instance, or a stray assignment.
    const next = this.peek();
    if (next.k === "op" && (next.v === "=" || next.v === "<=" || next.v === "[")) this.fail(`Assignments outside an always block need \`assign\`: \`assign ${t.v} = …;\``);
    this.inst();
    mod.items.push(...this.pendingInst.splice(0));
  }

  private pendingInst: Item[] = [];

  inst() {
    const m = this.ident("a module name");
    const params: { name?: string; value: Expr; loc: Loc }[] = [];
    if (this.accept("#")) {
      this.expect("(");
      if (!this.is(")")) {
        do {
          if (this.accept(".")) {
            const n = this.ident("a parameter name");
            this.expect("(");
            params.push({ name: n.v, value: this.expr(), loc: n });
            this.expect(")");
          } else params.push({ value: this.expr(), loc: this.tok });
        } while (this.accept(","));
      }
      this.expect(")");
    }
    do {
      const nameTok = this.tok;
      if (nameTok.k !== "id" || KEYWORDS.has(nameTok.v)) this.fail(`Expected an instance name after \`${m.v}\`, e.g. \`${m.v} U1 (…);\``);
      this.i++;
      this.expect("(");
      const conns: { port?: string; expr?: Expr; loc: Loc }[] = [];
      let named = false;
      if (!this.is(")")) {
        named = this.is(".");
        do {
          if (named) {
            if (!this.is(".")) this.fail("Don't mix named (.port(sig)) and positional connections");
            this.i++;
            const p = this.ident("a port name");
            this.expect("(");
            const expr = this.is(")") ? undefined : this.expr();
            this.expect(")");
            conns.push({ port: p.v, expr, loc: p });
          } else {
            if (this.is(".")) this.fail("Don't mix named (.port(sig)) and positional connections");
            const at = this.tok;
            conns.push({ expr: this.expr(), loc: at });
          }
        } while (this.accept(","));
      }
      this.expect(")");
      this.pendingInst.push({ t: "inst", module: m.v, name: nameTok.v, params, conns, named, loc: m });
    } while (this.accept(","));
    this.expect(";");
  }

  // ---- statements ----
  stmt(): Stmt {
    const t = this.tok;
    if (this.accept(";")) return { t: "null", loc: t };
    if (this.accept("begin")) {
      if (this.accept(":")) this.ident("a block name");
      const stmts: Stmt[] = [];
      while (!this.is("end")) {
        if (this.tok.k === "eof" || this.is("endmodule")) this.fail("Missing `end` for this `begin`", t);
        stmts.push(this.stmt());
      }
      this.i++;
      return { t: "block", stmts, loc: t };
    }
    if (this.accept("if")) {
      this.expect("(");
      const c = this.expr();
      this.expect(")");
      const then = this.stmt();
      const els = this.accept("else") ? this.stmt() : undefined;
      return { t: "if", c, then, else: els, loc: t };
    }
    if (this.is("case") || this.is("casez") || this.is("casex")) {
      if (!this.is("case")) this.fail(`\`${t.v}\` isn't supported here; use \`case\``);
      this.i++;
      this.expect("(");
      const e = this.expr();
      this.expect(")");
      const items: { labels: Expr[] | null; body: Stmt }[] = [];
      while (!this.accept("endcase")) {
        if (this.tok.k === "eof" || this.is("endmodule") || this.is("end")) this.fail("Missing `endcase`", t);
        if (this.accept("default")) {
          this.accept(":");
          items.push({ labels: null, body: this.stmt() });
          continue;
        }
        const labels: Expr[] = [];
        do labels.push(this.expr());
        while (this.accept(","));
        this.expect(":", "case items are written `value: statement;`");
        items.push({ labels, body: this.stmt() });
      }
      return { t: "case", e, items, loc: t };
    }
    if (this.accept("for")) {
      this.expect("(");
      const init = this.simpleAssign();
      this.expect(";");
      const c = this.expr();
      this.expect(";");
      const step = this.simpleAssign();
      this.expect(")");
      return { t: "for", init, c, step, body: this.stmt(), loc: t };
    }
    if (t.k === "sys") {
      // $display / $monitor etc. are ignored.
      this.i++;
      if (this.accept("(")) {
        let depth = 1;
        while (depth > 0 && this.tok.k !== "eof") {
          if (this.is("(")) depth++;
          if (this.is(")")) depth--;
          this.i++;
        }
      }
      this.expect(";");
      return { t: "null", loc: t };
    }
    if (this.is("assign")) this.fail("`assign` can't be used inside an always block; write `name = value;` (or `<=` in a clocked block)");
    if (this.is("#")) this.fail("Delays (#) aren't synthesisable and aren't supported here");
    if (this.is("always") || this.is("initial")) this.fail("An always block can't be nested inside another; check for a missing `end`");
    if (this.is("else")) this.fail("`else` without a matching `if` (check for a stray ';' or a missing begin/end)");
    if (this.is("wire") || this.is("reg")) this.fail(`Declare \`${this.peek().v}\` at module level, not inside an always block`);
    if (GATES.has(t.v) || (t.k === "id" && this.peek().k === "id" && !KEYWORDS.has(this.peek().v))) this.fail("Modules and gate primitives can't be instantiated inside an always block; place them at module level");
    if (this.is("end") || this.is("endcase") || this.is("endmodule")) this.fail(`Unexpected \`${t.v}\``);
    const s = this.simpleAssign();
    this.expect(";");
    return s;
  }

  simpleAssign(): Stmt {
    const t = this.tok;
    const lhs = this.lvalue();
    if (this.is("==")) this.fail("`==` compares; use `=` (or `<=`) to assign");
    let nb = false;
    if (this.accept("<=")) nb = true;
    else this.expect("=", `expected an assignment to \`${t.v}\``);
    return { t: "assign", lhs, rhs: this.expr(), nb, loc: t };
  }

  lvalue(): Expr {
    const t = this.tok;
    if (this.is("{")) {
      this.i++;
      const parts: Expr[] = [];
      do parts.push(this.lvalue());
      while (this.accept(","));
      this.expect("}");
      return { t: "concat", parts, loc: t };
    }
    if (t.k !== "id") this.fail(`Expected a signal name to assign to but found \`${t.v}\``);
    const p = this.primary();
    if (p.t !== "id" && p.t !== "index" && p.t !== "part") this.fail("Only a signal, a bit/part select or a { } of them can be assigned", t);
    return p;
  }

  // ---- expressions ----
  expr(): Expr {
    const c = this.binary(1);
    if (this.is("?")) {
      const loc = this.tok;
      this.i++;
      const a = this.expr();
      this.expect(":", "the conditional operator is `cond ? a : b`");
      const b = this.expr();
      return { t: "ternary", c, a, b, loc };
    }
    return c;
  }

  binary(min: number): Expr {
    let l = this.unary();
    for (;;) {
      const t = this.tok;
      const p = t.k === "op" ? BIN_PREC[t.v] : undefined;
      if (p === undefined || p < min) return l;
      this.i++;
      const r = this.binary(p + 1);
      l = { t: "binary", op: t.v, l, r, loc: t };
    }
  }

  unary(): Expr {
    const t = this.tok;
    if (t.k === "op" && UNARY.has(t.v)) {
      this.i++;
      return { t: "unary", op: t.v, arg: this.unary(), loc: t };
    }
    return this.primary();
  }

  primary(): Expr {
    const t = this.tok;
    if (t.k === "num") {
      this.i++;
      return { t: "num", value: t.num!.value, width: t.v.includes("'") ? t.num!.width : null, loc: t };
    }
    if (t.k === "sys") this.fail(`System function \`${t.v}\` isn't supported here`);
    if (this.accept("(")) {
      const e = this.expr();
      this.expect(")");
      return e;
    }
    if (this.accept("{")) {
      const first = this.expr();
      if (this.is("{")) {
        // Replication {n{…}}
        this.i++;
        const parts: Expr[] = [];
        do parts.push(this.expr());
        while (this.accept(","));
        this.expect("}");
        if (!this.is("}")) this.fail("A replication must be wrapped in its own braces: write `{{3{a}}, b}`, not `{3{a}, b}`");
        this.i++;
        return { t: "repl", count: first, parts, loc: t };
      }
      const parts = [first];
      while (this.accept(",")) parts.push(this.expr());
      this.expect("}");
      return { t: "concat", parts, loc: t };
    }
    if (t.k === "id") {
      if (KEYWORDS.has(t.v)) this.fail(`Unexpected keyword \`${t.v}\` in an expression`);
      this.i++;
      if (this.accept("[")) {
        const a = this.expr();
        if (this.is("+:") || this.is("-:")) this.fail("Indexed part selects (+: / -:) aren't supported here");
        if (this.accept(":")) {
          const b = this.expr();
          this.expect("]");
          if (this.is("[")) this.fail("Arrays (memories) aren't supported in this simulator");
          return { t: "part", name: t.v, msb: a, lsb: b, loc: t };
        }
        this.expect("]");
        if (this.is("[")) this.fail("Arrays (memories) aren't supported in this simulator");
        return { t: "index", name: t.v, index: a, loc: t };
      }
      return { t: "id", name: t.v, loc: t };
    }
    if (t.k === "eof") this.fail("Unexpected end of file (missing `endmodule`?)");
    this.fail(`Unexpected \`${t.v}\` in an expression`);
  }
}

export function parseVerilog(src: string): { modules: Module[]; warnings: { msg: string; loc: Loc }[] } {
  const { toks, warnings } = lex(src);
  return { modules: new Parser(toks).source(), warnings };
}
