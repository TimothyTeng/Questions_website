// Checks the SC1005 Verilog coding problems (npm run check:sc1005-code):
//  - every model answer compiles cleanly (no warnings) and passes its own tests,
//  - every problem has sample tests, a starter that isn't already a full answer,
//  - alternative correct answers pass, and typical wrong answers fail at least one test.
import { VERILOG_PROBLEMS, problemBySlug } from "../src/data/sc1005/code";
import { judge } from "../src/lib/sc1005/verilog/testbench";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`✗ ${msg}`);
};

const score = (slug: string, src: string) => {
  const p = problemBySlug(slug)!;
  const j = judge(p, src, "all");
  const passed = j.results.filter((r) => r.pass).length + j.structure.filter((s) => s.ok).length;
  const total = p.tests.length + j.structure.length;
  return { j, passed, total, full: j.ok && passed === total };
};

for (const p of VERILOG_PROBLEMS) {
  const r = score(p.slug, p.reference);
  const warn = r.j.diags.filter((d) => d.severity === "warning");
  if (!r.full) fail(`${p.slug}: model answer scores ${r.passed}/${r.total} ${JSON.stringify(r.j.diags)}`);
  if (warn.length) fail(`${p.slug}: model answer has warnings: ${warn.map((d) => `${d.line}: ${d.message}`).join("; ")}`);
  if (!p.tests.some((t) => t.sample)) fail(`${p.slug}: no sample test`);
  if (score(p.slug, p.starter).full) fail(`${p.slug}: the starter code already passes`);
  if (new Set(VERILOG_PROBLEMS.map((x) => x.slug)).size !== VERILOG_PROBLEMS.length) fail("duplicate slugs");
}

// Alternative correct answers: must get full marks.
const RIGHT: [string, string][] = [
  [
    "z-gates",
    `module zfunc (input A, B, C, output Z);
  wire bc;
  and (bc, B, C);
  nor (Z, A, bc);
endmodule`,
  ],
  [
    "blink-assign",
    `module blink (input p, q, r, s, output u, v);
  assign u = (q & r) ^ ~((p | ~q) & s);
  assign v = ~p & q & ~r;
endmodule`,
  ],
  [
    "levelmon",
    `module levelmon (level, low, high, fill, drain, ok);
  parameter W = 10;
  input [W-1:0] level, low, high;
  output fill, drain, ok;
  assign fill = level < low;
  assign drain = high < level;
  assign ok = !fill && !drain;
endmodule`,
  ],
  [
    "pick3-fix",
    `module pick3 (input [7:0] p, q, r, input [1:0] s, output reg [7:0] out);
  always @(p or q or r or s)
    case (s)
      2'b00: out = p;
      2'b01: out = q;
      2'b10: out = r;
      default: out = 8'h00;
    endcase
endmodule`,
  ],
  [
    "cmp5-ge",
    `module cmp5 (input [4:0] X, Y, output W);
  wire ge;
  wire [3:0] data;
  assign data = {ge, 1'b0, 1'b1, ge};
  umc4 comp (.B(Y[3:0]), .A(X[3:0]), .U(ge));
  mux41 mux (.S({X[4], Y[4]}), .D(data), .W(W));
endmodule`,
  ],
  [
    "updown6",
    `module updown (clk, rst, U, CNT);
  parameter WIDTH = 6;
  input clk, rst, U;
  output reg [WIDTH-1:0] CNT;
  always @(posedge clk)
    if (rst) CNT <= 0;
    else if (U) CNT <= (CNT[5:4] != 2'b00 || CNT == 6'b001111) ? 6'd0 : CNT + 1;
    else CNT <= CNT - 1;
endmodule`,
  ],
  [
    "shuttle-fsm",
    `module shuttle (input MOVE, RESET, CLK, output reg [1:0] LOC);
  // state = output, written in one clocked block
  always @(posedge CLK)
    if (RESET) LOC <= 2'b00;
    else case (LOC)
      2'b00: LOC <= MOVE ? 2'b11 : 2'b01;
      2'b01: LOC <= MOVE ? 2'b10 : 2'b01;
      2'b10: LOC <= MOVE ? 2'b11 : 2'b00;
      2'b11: LOC <= MOVE ? 2'b00 : 2'b11;
    endcase
endmodule`,
  ],
  [
    "snack-fsm",
    `module snack (input clk, rst_n, fifty, dollar, output reg insert_coin, dispense, reject_money);
  parameter READY = 4'b0001, FIFTY = 4'b0010, DISP = 4'b0100, REJ = 4'b1000;   // one-hot
  reg [3:0] st, nst;
  always @(posedge clk or negedge rst_n)
    if (!rst_n) st <= READY; else st <= nst;
  always @* begin
    nst = st;
    case (st)
      READY: if (dollar) nst = DISP; else if (fifty) nst = FIFTY;
      FIFTY: if (dollar) nst = REJ; else if (fifty) nst = DISP;
      default: nst = READY;
    endcase
  end
  always @* begin
    insert_coin = (st == READY) || (st == FIFTY);
    dispense = (st == DISP);
    reject_money = (st == REJ);
  end
endmodule`,
  ],
  [
    "on2off3-fsm",
    `module on2off3 (input clk, rst, x, output z);
  parameter A = 3'b000, B = 3'b001, C = 3'b100, D = 3'b101, E = 3'b110;
  reg [2:0] st, nst;
  always @(posedge clk) if (rst) st <= A; else st <= nst;
  always @* case (st)
    A: nst = x ? B : A;
    B: nst = x ? C : A;
    C: nst = x ? C : D;
    D: nst = x ? C : E;
    E: nst = x ? C : A;
    default: nst = A;
  endcase
  assign z = st[2];
endmodule`,
  ],
];

// Typical wrong answers: must lose at least one mark.
const WRONG: [string, string, string][] = [
  ["z-gates", "uses assign", `module zfunc (input A, B, C, output Z); assign Z = ~(A | (B & C)); endmodule`],
  ["z-gates", "wrong function", `module zfunc (input A, B, C, output Z); wire w; and (w, B, C); or (Z, A, w); endmodule`],
  [
    "pick3-fix",
    "incomplete sensitivity list",
    `module pick3 (input [7:0] p, q, r, input [1:0] s, output reg [7:0] out);
  always @(p, q) if (s == 0) out = p; else if (s == 1) out = q; else if (s == 2) out = r; else out = 0;
endmodule`,
  ],
  [
    "pick3-fix",
    "latch (no else)",
    `module pick3 (input [7:0] p, q, r, input [1:0] s, output reg [7:0] out);
  always @* if (s == 0) out = p; else if (s == 1) out = q; else if (s == 2) out = r;
endmodule`,
  ],
  [
    "selector-fix",
    "zero from the wrong value",
    `module selector (input [3:0] p, q, r, input [1:0] s, output reg [3:0] out, output zero);
  always @* case (s) 0: out = p; 1: out = q; 2: out = r; default: out = 0; endcase
  assign zero = (p == 0);
endmodule`,
  ],
  [
    "levelmon",
    "hard-coded width",
    `module levelmon #(parameter W = 10) (input [9:0] level, low, high, output fill, drain, ok);
  assign fill = level < low; assign drain = level > high; assign ok = ~(fill | drain);
endmodule`,
  ],
  [
    "cmp5-ge",
    "data inputs swapped",
    `module cmp5 (input [4:0] X, Y, output W);
  wire U;
  umc4 C1 (.A(X[3:0]), .B(Y[3:0]), .U(U));
  mux41 M1 (.D({U, 1'b1, 1'b0, U}), .S({X[4], Y[4]}), .W(W));
endmodule`,
  ],
  ["cmp5-ge", "no modules used", `module cmp5 (input [4:0] X, Y, output W); assign W = (X[4] != Y[4]) ? Y[4] : (X[3:0] >= Y[3:0]); endmodule`],
  [
    "lt5",
    "select bits reversed",
    `module lt5 (input [4:0] X, Y, output L);
  wire U;
  umc4 C1 (.A(X[3:0]), .B(Y[3:0]), .U(U));
  mux41 M1 (.D({~U, 1'b1, 1'b0, ~U}), .S({Y[4], X[4]}), .W(L));
endmodule`,
  ],
  [
    "gt5",
    "comparator inputs not swapped (gives X < Y)",
    `module gt5 (input [4:0] X, Y, output G);
  wire L;
  ult4 U1 (.A(X[3:0]), .B(Y[3:0]), .L(L));
  mux41 U2 (.D({L, 1'b0, 1'b1, L}), .S({X[4], Y[4]}), .W(G));
endmodule`,
  ],
  [
    "updown6",
    "wraps only at 15 (out of range keeps counting)",
    `module updown #(parameter WIDTH = 6) (input clk, rst, U, output reg [WIDTH-1:0] CNT);
  always @(posedge clk) if (rst) CNT <= 0; else if (U) CNT <= (CNT == 15) ? 0 : CNT + 1; else CNT <= CNT - 1;
endmodule`,
  ],
  [
    "updown5-down-range",
    "wraps below 4 instead of at 4",
    `module updown #(parameter WIDTH = 5) (input clk, rst, D, output reg [WIDTH-1:0] CNT);
  always @(posedge clk) if (rst) CNT <= 0; else if (D) CNT <= (CNT < 4 || CNT > 20) ? 20 : CNT - 1; else CNT <= CNT + 1;
endmodule`,
  ],
  [
    "updown-enable",
    "enable ignored when counting down",
    `module updown #(parameter WIDTH = 5, MAXV = 19) (input clk, rst, EN, D, output reg [WIDTH-1:0] CNT);
  always @(posedge clk) if (rst) CNT <= 0; else if (D) CNT <= (CNT == 0 || CNT > MAXV) ? MAXV : CNT - 1; else if (EN) CNT <= CNT + 1;
endmodule`,
  ],
  [
    "cnt10-fix",
    "tc registered (one cycle late)",
    `module cnt10 #(parameter MOD = 10) (input clk, rst, en, output reg [3:0] count, output reg tc);
  always @(posedge clk) begin
    if (rst) count <= 0; else if (en) count <= (count == MOD - 1) ? 0 : count + 1;
    tc <= (count == MOD - 1);
  end
endmodule`,
  ],
  [
    "errmon",
    "halt is a register",
    `module errmon (input clk, clr, err, input [7:0] limit, output reg [7:0] cnt, output reg halt);
  always @(posedge clk) if (clr) begin cnt <= 0; halt <= 0; end
    else begin if (err && !halt) cnt <= cnt + 1; halt <= (cnt + err >= limit); end
endmodule`,
  ],
  [
    "errmon",
    "keeps counting after halt",
    `module errmon (input clk, clr, err, input [7:0] limit, output reg [7:0] cnt, output halt);
  assign halt = cnt >= limit;
  always @(posedge clk) if (clr) cnt <= 0; else if (err) cnt <= cnt + 1;
endmodule`,
  ],
  [
    "calc-pipeline",
    "blocking assignments (one stage)",
    `module calc_r (input clk, rst, input [7:0] a, b, c, output reg [17:0] y);
  reg [8:0] s; reg [16:0] p;
  always @(posedge clk) if (rst) begin s = 0; p = 0; y = 0; end else begin s = a + b; p = s * c; y = p + 5; end
endmodule`,
  ],
  [
    "calc-pipeline",
    "sum truncated to 8 bits",
    `module calc_r (input clk, rst, input [7:0] a, b, c, output reg [17:0] y);
  reg [7:0] s; reg [16:0] p;
  always @(posedge clk) if (rst) begin s <= 0; p <= 0; y <= 0; end else begin s <= a + b; p <= s * c; y <= p + 5; end
endmodule`,
  ],
  [
    "shuttle-fsm",
    "GYM on MOVE = 0 stays",
    `module shuttle (input MOVE, RESET, CLK, output reg [1:0] LOC);
  always @(posedge CLK)
    if (RESET) LOC <= 0;
    else case (LOC) 0: LOC <= MOVE ? 3 : 1; 1: LOC <= MOVE ? 2 : 1; 2: LOC <= MOVE ? 3 : 2; 3: LOC <= MOVE ? 0 : 3; endcase
endmodule`,
  ],
  [
    "snack-fsm",
    "synchronous reset",
    `module snack (input clk, rst_n, fifty, dollar, output reg insert_coin, dispense, reject_money);
  parameter READY = 0, FIFTY = 1, DISP = 2, REJ = 3;
  reg [1:0] st, nst;
  always @(posedge clk) if (!rst_n) st <= READY; else st <= nst;
  always @* begin nst = st; case (st) READY: if (dollar) nst = DISP; else if (fifty) nst = FIFTY;
    FIFTY: if (dollar) nst = REJ; else if (fifty) nst = DISP; default: nst = READY; endcase end
  always @* begin insert_coin = st < 2; dispense = st == DISP; reject_money = st == REJ; end
endmodule`,
  ],
  [
    "on2off3-fsm",
    "turns off after two 0s",
    `module on2off3 (input clk, rst, x, output z);
  reg [1:0] st;
  always @(posedge clk) if (rst) st <= 0; else case (st)
    0: st <= x ? 1 : 0; 1: st <= x ? 2 : 0; 2: st <= x ? 2 : 3; 3: st <= x ? 2 : 0; endcase
  assign z = st[1];
endmodule`,
  ],
  [
    "ride-decoder",
    "ERR lit while stopped",
    `module ride (input [2:0] G, input STOP, output [5:0] L, output ERR);
  wire [7:0] d;
  dec3to8 U1 (.i(G), .en(~STOP), .d(d));
  assign L = d[5:0];
  assign ERR = (G > 5);
endmodule`,
  ],
];

for (const [slug, src] of RIGHT) {
  const r = score(slug, src);
  if (!r.full) fail(`${slug}: alternative correct answer scores ${r.passed}/${r.total} ${JSON.stringify(r.j.diags.filter((d) => d.severity === "error"))} ${r.j.results.filter((x) => !x.pass).map((x) => x.name + (x.error ? `: ${x.error}` : ""))}`);
}
for (const [slug, why, src] of WRONG) {
  const r = score(slug, src);
  if (!r.j.ok) fail(`${slug} (${why}): wrong answer doesn't even compile: ${JSON.stringify(r.j.diags)}`);
  else if (r.full) fail(`${slug} (${why}): wrong answer gets full marks`);
}

console.log(`${VERILOG_PROBLEMS.length} problems, ${RIGHT.length} alternative answers, ${WRONG.length} wrong answers checked.`);
if (failures) {
  console.log(`${failures} problem${failures === 1 ? "" : "s"} found.`);
  process.exit(1);
}
console.log("All good.");
