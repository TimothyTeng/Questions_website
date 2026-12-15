import type { VerilogProblem } from "@/lib/sc1005/types";
import { allVectors, comb, DEC3TO8, MUX41, randomVectors, ULT4, UMC4, type Vec } from "./helpers";

// Combinational problems: gate primitives, assign, always @*, and building circuits from given modules.

const signs = (all: Vec[], xs: number, ys: number) => all.filter((v) => v.X >> 4 === xs && v.Y >> 4 === ys);
const cmpVectors = allVectors({ X: 5, Y: 5 });
const cmpCases = (sample: Vec[]) => [
  comb("Examples from the question", sample, true),
  comb("X ≥ 0, Y ≥ 0 (all 256 pairs)", signs(cmpVectors, 0, 0)),
  comb("X ≥ 0, Y < 0 (all 256 pairs)", signs(cmpVectors, 0, 1)),
  comb("X < 0, Y ≥ 0 (all 256 pairs)", signs(cmpVectors, 1, 0)),
  comb("X < 0, Y < 0 (all 256 pairs)", signs(cmpVectors, 1, 1)),
];

export const COMB_PROBLEMS: VerilogProblem[] = [
  {
    slug: "z-gates",
    title: "Z = (A + BC)' with gate primitives",
    topic: "verilog-comb",
    difficulty: "easy",
    source: "PYP 2021-22 S1 Q2 (structural Verilog as in Tut 6 Q2)",
    statement: `Implement the Boolean expression $Z = (A + BC)'$ using basic logic gates.
Write module \`zfunc\` using **gate primitives only** (\`and\`, \`or\`, \`not\`, …): no \`assign\` and no always block. Name any internal wires you need.`,
    top: "zfunc",
    starter: `module zfunc (input A, B, C,
              output Z);

endmodule
`,
    reference: `module zfunc (input A, B, C,
              output Z);
  wire w1, w2;
  and g1 (w1, B, C);
  or  g2 (w2, A, w1);
  not g3 (Z, w2);
endmodule
`,
    explanation: `AND forms $BC$, OR adds $A$, and the inverter gives the complement. In a primitive the **first terminal is the output**. A single \`nor g2 (Z, A, w1);\` after the AND also works (two gates instead of three).`,
    tests: [comb("A, B, C = 000 and 011", [{ A: 0, B: 0, C: 0 }, { A: 0, B: 1, C: 1 }], true), comb("All 8 input rows", allVectors({ A: 1, B: 1, C: 1 }))],
    requires: { gatesOnly: true },
  },
  {
    slug: "blink-assign",
    title: "Gate-level module to assign statements",
    topic: "verilog-comb",
    difficulty: "easy",
    source: "Style: Tut 6 Q2 and Q4",
    statement: `The module below is written with gate primitives. Rewrite it as module \`blink\` using a single \`assign\` statement for each output (no gates, no always block).
\`\`\`
module blink (input p, q, r, s,
              output u, v);
  not  n1  (nq, q);
  or   o1  (w1, p, nq);
  and  a1  (w2, q, r);
  nand na1 (w3, w1, s);
  xor  x1  (u, w2, w3);
  nor  no1 (v, w1, w2);
endmodule
\`\`\``,
    top: "blink",
    starter: `module blink (input p, q, r, s,
              output u, v);

endmodule
`,
    reference: `module blink (input p, q, r, s,
              output u, v);
  assign u = (q & r) ^ ~((p | ~q) & s);
  assign v = ~((p | ~q) | (q & r));
endmodule
`,
    explanation: `Trace each wire: $nq = q'$, $w1 = p + q'$, $w2 = qr$, $w3 = (w1 \\cdot s)'$. Then $u = w2 \\oplus w3$ and $v = (w1 + w2)'$, which simplifies to $p'qr'$, so \`assign v = ~p & q & ~r;\` is also correct.`,
    tests: [comb("p q r s = 0000, 0110, 1011", [{ p: 0, q: 0, r: 0, s: 0 }, { p: 0, q: 1, r: 1, s: 0 }, { p: 1, q: 0, r: 1, s: 1 }], true), comb("All 16 input rows", allVectors({ p: 1, q: 1, r: 1, s: 1 }))],
    requires: { assignOnly: true },
  },
  {
    slug: "levelmon",
    title: "Parameterised level monitor",
    topic: "verilog-comb",
    difficulty: "medium",
    source: "Style: Tut 7 Q2",
    statement: `A water tank controller compares the measured level with two thresholds, all unsigned binary numbers of the same width.
Write a Verilog module \`levelmon\` with inputs \`level\`, \`low\` and \`high\`, and 1-bit outputs \`fill\` (1 when the level is below \`low\`), \`drain\` (1 when the level is above \`high\`) and \`ok\` (1 when neither is true).
Use a parameter \`W\` with default value 10 for the width, and continuous assignments. One hidden test instantiates your module with \`W = 16\`.`,
    top: "levelmon",
    starter: `// Write module levelmon here (remember the parameter W).
`,
    reference: `module levelmon #(parameter W = 10)
                (input  [W-1:0] level, low, high,
                 output fill, drain, ok);
  assign fill  = (level < low);
  assign drain = (level > high);
  assign ok    = ~(fill | drain);
endmodule
`,
    explanation: `The relational operators give 1-bit true/false results, so no \`if\` is needed. The ports use \`[W-1:0]\` so that every width follows the parameter, and \`#(.W(16))\` in an instantiation changes it.`,
    tests: [
      comb("Below, inside and above the band", [
        { level: 100, low: 200, high: 800 },
        { level: 500, low: 200, high: 800 },
        { level: 900, low: 200, high: 800 },
      ], true),
      comb("Level exactly on a threshold", [
        { level: 200, low: 200, high: 800 },
        { level: 800, low: 200, high: 800 },
        { level: 0, low: 0, high: 0 },
        { level: 1023, low: 0, high: 1022 },
      ]),
      comb("Random 10-bit values", randomVectors({ level: 10, low: 10, high: 10 }, 60, 11)),
      { name: "Instantiated with W = 16", params: { W: 16 }, steps: [
        { set: { level: 40000, low: 1000, high: 50000 } },
        { set: { level: 60000, low: 1000, high: 50000 } },
        { set: { level: 999, low: 1000, high: 50000 } },
        ...randomVectors({ level: 16, low: 16, high: 16 }, 20, 12).map((set) => ({ set })),
      ] },
    ],
    requires: { params: ["W"], assignOnly: true },
    radix: { level: "d", low: "d", high: "d" },
  },
  {
    slug: "pick3-fix",
    title: "Fix the 3-way selector",
    topic: "verilog-recap",
    difficulty: "medium",
    source: "Style: Tut 7 Q3, PYP 2016-17 S2 Q3(a)",
    statement: `The module in the editor is meant to be a combinational 3-way selector: \`out = p\` when \`s = 00\`, \`q\` when \`s = 01\`, \`r\` when \`s = 10\`, and \`8'h00\` when \`s = 11\`.
Find every mistake and correct the module, keeping an always block. Compile it first: the compiler finds some mistakes, but others only show up as warnings or failing tests.`,
    top: "pick3",
    starter: `module pick3 (input [7:0] p, q, r,
              input [1:0] s,
              output [7:0] out)
  always @ (p, q)
  begin
    if (s == 2'b00) out <= p;
    else if (s == 2'b01) assign out = q;
    else if (s == 2'b10) out = r;
  end
endmodule;
`,
    reference: `module pick3 (input [7:0] p, q, r,
              input [1:0] s,
              output reg [7:0] out);
  always @*
  begin
    if (s == 2'b00)      out = p;
    else if (s == 2'b01) out = q;
    else if (s == 2'b10) out = r;
    else                 out = 8'h00;
  end
endmodule
`,
    explanation: `- Missing \`;\` after the port list.
- \`out\` is assigned inside an always block, so it must be \`output reg [7:0] out\`.
- Incomplete sensitivity list (\`r\` and \`s\` missing): use \`always @*\`.
- \`<=\` in a combinational block: use \`=\`.
- \`assign\` must never appear inside an always block.
- No assignment when \`s = 11\` infers a latch: add a final \`else\`.
- \`endmodule\` takes no semicolon.`,
    tests: [
      comb("Each value of s", [{ p: 0x12, q: 0x34, r: 0x56, s: 0 }, { s: 1 }, { s: 2 }, { s: 3 }], true),
      comb("Only s changes", [{ p: 0xa1, q: 0xb2, r: 0xc3, s: 2 }, { s: 0 }, { s: 3 }, { s: 1 }, { s: 2 }]),
      comb("Only r changes while s = 10", [{ p: 1, q: 2, r: 3, s: 2 }, { r: 0x77 }, { r: 0xff }, { s: 3 }, { r: 0x10 }]),
      comb("Random inputs", randomVectors({ p: 8, q: 8, r: 8, s: 2 }, 40, 21)),
    ],
    radix: { p: "h", q: "h", r: "h", out: "h" },
  },
  {
    slug: "selector-fix",
    title: "Fix the selector with a zero flag",
    topic: "verilog-recap",
    difficulty: "medium",
    source: "Style: Tutorial 7 Q3",
    statement: `The module in the editor should output \`p\`, \`q\` or \`r\` for \`s = 00, 01, 10\` respectively and \`0000\` for \`s = 11\`, and \`zero\` should be 1 whenever \`out\` is \`0000\`. It contains several errors that would make it fail to compile or synthesise incorrectly. Correct it.`,
    top: "selector",
    starter: `module selector (input [3:0] p, q, r,
                 input [1:0] s,
                 output [3:0] out,
                 output zero);
  always @ (p, q)
  begin
    case (s)
      2'b00 : out = p;
      2'b01 : out = q;
      2'b10 : out <= r;
      2'b11 : zero = 1'b1;
    endcase
  end
  assign zero = (out == 4'd0);
endmodule;
`,
    reference: `module selector (input [3:0] p, q, r,
                 input [1:0] s,
                 output reg [3:0] out,
                 output zero);
  always @* begin
    case (s)
      2'b00  : out = p;
      2'b01  : out = q;
      2'b10  : out = r;
      default: out = 4'b0000;
    endcase
  end
  assign zero = (out == 4'd0);
endmodule
`,
    explanation: `- \`out\` is assigned in an always block → \`output reg [3:0] out\`.
- Sensitivity list \`(p, q)\` misses \`r\` and \`s\` → \`always @*\`.
- \`out <= r\` is non-blocking in a combinational block → \`out = r\`.
- \`out\` isn't assigned when \`s = 11\` → latch; assign \`4'b0000\` there (or use \`default\`).
- \`zero\` is driven twice (in the case and by the \`assign\`) → keep only the \`assign\`.
- \`endmodule;\` → \`endmodule\`.`,
    tests: [
      comb("Each value of s", [{ p: 5, q: 9, r: 12, s: 0 }, { s: 1 }, { s: 2 }, { s: 3 }], true),
      comb("zero flag", [{ p: 0, q: 3, r: 0, s: 0 }, { s: 1 }, { s: 2 }, { s: 3 }, { q: 0, s: 1 }]),
      comb("Only s or r changes", [{ p: 1, q: 2, r: 3, s: 2 }, { r: 0 }, { r: 15 }, { s: 0 }, { s: 3 }, { s: 2 }]),
      comb("Random inputs", randomVectors({ p: 4, q: 4, r: 4, s: 2 }, 40, 31)),
    ],
    radix: { p: "b", q: "b", r: "b", out: "b" },
  },
  {
    slug: "ride-decoder",
    title: "Boarding gates with a 3-to-8 decoder",
    topic: "comb-blocks",
    difficulty: "medium",
    source: "Style: Tut 6 Q3",
    statement: `A theme-park ride directs riders to one of **six** boarding gates using a 3-bit gate number $G$ (0–5) and a 1-bit signal $STOP$ that is 1 when boarding is suspended. Each gate has a green lamp $L[5{:}0]$, of which at most one is on. If $G$ is 6 or 7 (an invalid code) and boarding is not suspended, an error lamp $ERR$ must light instead. When $STOP = 1$, every lamp is off.
Write a Verilog module \`ride\` that uses a single instance of the provided 3-to-8 decoder (active-high enable) with **named** instantiation, plus any extra logic you need.`,
    top: "ride",
    provided: DEC3TO8,
    starter: `module ride (input [2:0] G,
             input STOP,
             output [5:0] L,
             output ERR);

endmodule
`,
    reference: `module ride (input [2:0] G,
             input STOP,
             output [5:0] L,
             output ERR);
  wire [7:0] d;
  dec3to8 U1 (.i(G), .en(~STOP), .d(d));
  assign L   = d[5:0];
  assign ERR = d[6] | d[7];
endmodule
`,
    explanation: `Connect $G$ to the decoder input and $STOP'$ to the enable, so every output is 0 when $STOP = 1$. Outputs $d_0 \\dots d_5$ drive the lamps directly; $d_6$ and $d_7$ are ORed to give $ERR$. Because the decoder output is one-hot (or all zero when disabled), at most one lamp is ever on.`,
    tests: [comb("Gates 0, 5, 6 while boarding; gate 2 stopped", [{ G: 0, STOP: 0 }, { G: 5, STOP: 0 }, { G: 6, STOP: 0 }, { G: 2, STOP: 1 }], true), comb("Every G with STOP = 0 and 1", allVectors({ STOP: 1, G: 3 }))],
    requires: { instances: { dec3to8: 1 } },
    radix: { G: "d", L: "b" },
  },
  {
    slug: "cmp5-ge",
    title: "5-bit signed X ≥ Y from a MUX and a comparator",
    topic: "comb-blocks",
    difficulty: "hard",
    source: "PYP 2021-22 S1 Q4(b)",
    statement: `Design a logic circuit that compares two 5-bit two's complement numbers ($X$ and $Y$) and produces an output $W$ which is 1 if the numerical value represented by $X$ is greater than or equal to that represented by $Y$. Otherwise $W$ is 0.
Write module \`cmp5\` using exactly **one** instance of the provided 4-to-1 multiplexer (\`W = D[S]\`) and **one** instance of the 4-bit unsigned magnitude comparator (\`U = 1\` when $A \\ge B$), with **named** instantiation.`,
    figures: [
      {
        kind: "table",
        caption: "Table Q2: examples of the 5-bit circuit's behaviour",
        head: ["X[4:0]", "Y[4:0]", "Comparison", "W"],
        rows: [
          ["01010", "01010", "X = Y", 1],
          ["00111", "11000", "X > Y", 1],
          ["10100", "11001", "X < Y", 0],
        ],
      },
    ],
    top: "cmp5",
    provided: MUX41 + UMC4,
    starter: `module cmp5 (input [4:0] X, Y,
             output W);

endmodule
`,
    reference: `module cmp5 (input [4:0] X, Y,
             output W);
  wire U;
  umc4  C1 (.A(X[3:0]), .B(Y[3:0]), .U(U));
  mux41 M1 (.D({U, 1'b0, 1'b1, U}),
            .S({X[4], Y[4]}),
            .W(W));
endmodule
`,
    explanation: `Use the sign bits as the MUX select, $S = \\{X[4], Y[4]\\}$, and compare the lower 4 bits unsigned.
- $S = 00$ (both $\\ge 0$): the lower bits decide, $D[0] = U$.
- $S = 01$ ($X \\ge 0 > Y$): always true, $D[1] = 1$.
- $S = 10$ ($X < 0 \\le Y$): never true, $D[2] = 0$.
- $S = 11$ (both negative, both carry the $-16$ weight): the lower bits decide, $D[3] = U$.`,
    tests: cmpCases([
      { X: 0b01010, Y: 0b01010 },
      { X: 0b00111, Y: 0b11000 },
      { X: 0b10100, Y: 0b11001 },
    ]),
    requires: { instances: { mux41: 1, umc4: 1 } },
    radix: { X: "b", Y: "b" },
  },
  {
    slug: "lt5",
    title: "5-bit signed X < Y with at most one inverter",
    topic: "comb-blocks",
    difficulty: "hard",
    source: "Style: PYP 2021-22 S1 Q4",
    statement: `Design a circuit that compares two **5-bit two's complement** numbers $X$ and $Y$ and outputs $L = 1$ when $X < Y$ (otherwise $L = 0$).
Write module \`lt5\` using exactly one instance of each provided module, with **named** instantiation, plus at most one inverter:
- the 4-to-1 multiplexer \`mux41\` ($W = D[S]$)
- the 4-bit unsigned magnitude comparator \`umc4\` ($U = 1$ when $A \\ge B$)`,
    top: "lt5",
    provided: MUX41 + UMC4,
    starter: `module lt5 (input [4:0] X, Y,
            output L);

endmodule
`,
    reference: `module lt5 (input [4:0] X, Y,
            output L);
  wire U;
  umc4  C1 (.A(X[3:0]), .B(Y[3:0]), .U(U));
  mux41 M1 (.D({~U, 1'b1, 1'b0, ~U}),
            .S({X[4], Y[4]}),
            .W(L));
endmodule
`,
    explanation: `With $S = \\{X[4], Y[4]\\}$: $S = 00$ and $11$ (same sign) give $X < Y$ exactly when the lower bits are **not** $\\ge$, so $D[0] = D[3] = U'$; $S = 01$ ($X \\ge 0 > Y$) gives $D[1] = 0$; $S = 10$ ($X < 0 \\le Y$) gives $D[2] = 1$. One inverter makes $U'$.
Check: $X = 10110$ ($-10$), $Y = 01001$ ($+9$): $S = 10$, $L = D[2] = 1$ ✓.`,
    tests: cmpCases([
      { X: 0b10110, Y: 0b01001 },
      { X: 0b11100, Y: 0b11010 },
      { X: 0b00011, Y: 0b00101 },
    ]),
    requires: { instances: { mux41: 1, umc4: 1 } },
    radix: { X: "b", Y: "b" },
  },
  {
    slug: "gt5",
    title: "5-bit signed X > Y with a less-than comparator",
    topic: "comb-blocks",
    difficulty: "hard",
    source: "Style: PYP 2021-22 S1 Q4",
    statement: `Design a circuit \`gt5\` that compares two 5-bit two's complement numbers X[4:0] and Y[4:0] and outputs G = 1 when **X > Y** (strictly greater), otherwise G = 0. You must use exactly one instance of each of these modules, with **named** instantiation:
- the 4-to-1 multiplexer \`mux41\` (W = D[S])
- the 4-bit unsigned comparator \`ult4\` (L = 1 when A < B, unsigned)`,
    top: "gt5",
    provided: MUX41 + ULT4,
    starter: `module gt5 (input [4:0] X, Y,
            output G);

endmodule
`,
    reference: `module gt5 (input [4:0] X, Y,
            output G);
  wire L;
  ult4  U1 (.A(Y[3:0]), .B(X[3:0]), .L(L));
  mux41 U2 (.D({L, 1'b0, 1'b1, L}),
            .S({X[4], Y[4]}),
            .W(G));
endmodule
`,
    explanation: `With $S = \\{X[4], Y[4]\\}$: $S = 01$ means $X \\ge 0 > Y$, always greater ($D[1] = 1$); $S = 10$ never ($D[2] = 0$). With the same sign, $X > Y$ exactly when $Y[3{:}0] < X[3{:}0]$ unsigned, so connect the comparator with $A = Y[3{:}0]$, $B = X[3{:}0]$ and use its output for $D[0]$ and $D[3]$.`,
    tests: cmpCases([
      { X: 0b00101, Y: 0b00011 },
      { X: 0b01010, Y: 0b01010 },
      { X: 0b11110, Y: 0b11100 },
    ]),
    requires: { instances: { mux41: 1, ult4: 1 } },
    radix: { X: "b", Y: "b" },
  },
];
