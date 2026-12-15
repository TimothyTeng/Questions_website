import type { VerilogProblem } from "@/lib/sc1005/types";
import { clocked, randomClocked, rng, seq, series, tick, ticks } from "./helpers";

/** At most one coin per cycle: none, fifty or dollar. */
function randomCoins(n: number, seed: number) {
  const r = rng(seed);
  return Array.from({ length: n }, () => {
    const c = Math.floor(r(3));
    return tick({ fifty: c === 1 ? 1 : 0, dollar: c === 2 ? 1 : 0 });
  });
}

// Sequential problems: counters, registers and FSMs. Every test starts by resetting the design.

export const SEQ_PROBLEMS: VerilogProblem[] = [
  {
    slug: "updown6",
    title: "6-bit up/down counter (count-up range 0–15)",
    topic: "seq-verilog",
    difficulty: "hard",
    source: "PYP 2021-22 S1 Q3",
    statement: `Write the Verilog code for a 6-bit up/down counter with output \`CNT\`. The count direction is controlled by a 1-bit input \`U\`. When \`U\` is asserted (\`U = 1\`) the counter counts up, and when \`U\` is negated it counts down.
If the counter is counting up, the count output should be restricted to the range \`000000\` to \`001111\`. If the counter output is outside this range when \`U\` is asserted, the output should move to \`000000\` on the next count cycle. There is no restriction on the count range when \`U\` is negated.
Use a parameter statement to define the counter width (\`WIDTH = 6\`). Name the module \`updown\`, with clock \`clk\` and a synchronous active-high reset \`rst\` that sets \`CNT\` to 0.`,
    top: "updown",
    clock: "clk",
    starter: `// Write module updown here: inputs clk, rst, U; output CNT (WIDTH bits).
`,
    reference: `module updown #(parameter WIDTH = 6) (
    input clk, rst, U,
    output reg [WIDTH-1:0] CNT);

  always @(posedge clk) begin
    if (rst)
      CNT <= 0;
    else if (U) begin
      if (CNT >= 15) CNT <= 0;       // at 001111, or outside the range -> 000000
      else           CNT <= CNT + 1'b1;
    end
    else
      CNT <= CNT - 1'b1;             // no restriction counting down
  end
endmodule
`,
    explanation: `\`CNT\` is a \`reg\` because it is assigned in a clocked always block, and the width comes from the parameter. Counting up from \`001111\` the next value \`010000\` would be outside the range, so \`CNT >= 15\` covers both the wrap and the out-of-range case. Counting down wraps naturally from 0 to 63.`,
    tests: [
      seq("Reset, then count up past 15", [tick({ rst: 1, U: 1 }), ...ticks(18, { rst: 0 })], true),
      seq("Count down from 0 (wraps to 63)", [tick({ rst: 1, U: 0 }), ...ticks(6, { rst: 0 })], true),
      seq("Down out of range, then up returns to 0", [tick({ rst: 1, U: 0 }), ...ticks(10, { rst: 0 }), ...ticks(4, { U: 1 })]),
      seq("Up then down then up", [tick({ rst: 1, U: 1 }), ...ticks(6, { rst: 0 }), ...ticks(9, { U: 0 }), ...ticks(3, { U: 1 })]),
      seq("Reset in the middle of counting", [tick({ rst: 1, U: 1 }), ...ticks(5, { rst: 0 }), tick({ rst: 1 }), ...ticks(3, { rst: 0 })]),
      seq("Random directions", [tick({ rst: 1, U: 0 }), tick({ rst: 0 }), ...randomClocked(50, 61, { U: (r) => (r(1) < 0.55 ? 0 : 1) })]),
    ],
    requires: { params: ["WIDTH"] },
    radix: { CNT: "d" },
  },
  {
    slug: "updown5-down-range",
    title: "Up/down counter (count-down range 4–20)",
    topic: "seq-verilog",
    difficulty: "hard",
    source: "Style: PYP 2021-22 S1 Q3",
    statement: `Write the Verilog code for an up/down counter \`updown\` with output \`CNT\`. Use a parameter statement to define the counter width (\`WIDTH = 5\`). The counter has a synchronous active-high reset \`rst\` (CNT = 0) and a 1-bit direction input \`D\`:
- when \`D = 0\` the counter counts up with no restriction;
- when \`D = 1\` it counts **down** and must stay in the range 4 to 20 (decimal). When counting down from 4 it wraps to 20, and if CNT is outside 4 … 20 when D = 1, it should move to 20 on the next count.`,
    top: "updown",
    clock: "clk",
    starter: `// Write module updown here: inputs clk, rst, D; output CNT (WIDTH bits).
`,
    reference: `module updown #(parameter WIDTH = 5)
    (input clk, rst, D,
     output reg [WIDTH-1:0] CNT);

always @(posedge clk)
begin
    if (rst)
        CNT <= {WIDTH{1'b0}};
    else if (D) begin                       // count down, keep in 4..20
        if (CNT <= 4 || CNT > 20)
            CNT <= 20;                      // wrap at 4, or pull back into range
        else
            CNT <= CNT - 1'b1;
    end
    else
        CNT <= CNT + 1'b1;                  // unrestricted up-count
end

endmodule
`,
    explanation: `\`CNT <= 4\` inside the \`if\` is a comparison. At exactly 4 the next value is 20 (wrap); below 4 or above 20 it is also 20. The up-count wraps from 31 to 0 automatically because CNT is WIDTH bits.`,
    tests: [
      seq("Reset, then count down (0 → 20 → … → 4 → 20)", [tick({ rst: 1, D: 1 }), ...ticks(20, { rst: 0 })], true),
      seq("Count up past 31", [tick({ rst: 1, D: 0 }), ...ticks(35, { rst: 0 })]),
      seq("Up above 20, then down", [tick({ rst: 1, D: 0 }), ...ticks(24, { rst: 0 }), ...ticks(4, { D: 1 })]),
      seq("Reset in the middle", [tick({ rst: 1, D: 1 }), ...ticks(3, { rst: 0 }), tick({ rst: 1 }), ...ticks(3, { rst: 0, D: 0 })]),
      seq("Random directions", [tick({ rst: 1, D: 0 }), tick({ rst: 0 }), ...randomClocked(60, 71, { D: 1 })]),
    ],
    requires: { params: ["WIDTH"] },
    radix: { CNT: "d" },
  },
  {
    slug: "updown-enable",
    title: "Up/down counter with enable (count-down range 0–MAXV)",
    topic: "verilog-recap",
    difficulty: "hard",
    source: "Style: PYP 2021-22 S1 Q3",
    statement: `Write the Verilog code for a WIDTH-bit up/down counter \`updown\` with output \`CNT\`. Inputs: \`clk\`; a synchronous active-high reset \`rst\` (CNT → 0); an enable \`EN\` (when EN = 0 the count holds); and a direction input \`D\`.
- When D = 1 the counter counts **down** and is restricted to the range 0 to MAXV: from 0 it wraps to MAXV, and if CNT is above MAXV when D = 1 it must move to MAXV on the next count.
- When D = 0 the counter counts **up** with no restriction (wrapping naturally from all 1s to 0).
Use a parameter statement with WIDTH = 5 and MAXV = 19.`,
    top: "updown",
    clock: "clk",
    starter: `// Write module updown here: inputs clk, rst, EN, D; output CNT (WIDTH bits).
`,
    reference: `module updown #(parameter WIDTH = 5, MAXV = 19) (
    input clk, rst, EN, D,
    output reg [WIDTH-1:0] CNT);

  always @(posedge clk) begin
    if (rst)
      CNT <= 0;
    else if (EN) begin
      if (D) begin                          // count down in 0..MAXV
        if (CNT > MAXV || CNT == 0)
          CNT <= MAXV;
        else
          CNT <= CNT - 1'b1;
      end
      else
        CNT <= CNT + 1'b1;                  // count up, natural wrap
    end
  end
endmodule
`,
    explanation: `With EN = 0 no branch assigns CNT, which in a clocked block simply holds the value (no latch). Counting up runs 0 … 31 → 0; counting down runs 19, 18, … 0, 19, …, and a value such as 25 jumps to 19.`,
    tests: [
      seq("Reset, count down from 0", [tick({ rst: 1, EN: 1, D: 1 }), ...ticks(22, { rst: 0 })], true),
      seq("Enable low holds the count", [tick({ rst: 1, EN: 1, D: 0 }), ...ticks(4, { rst: 0 }), ...ticks(4, { EN: 0 }), ...ticks(2, { EN: 1 }), ...ticks(3, { EN: 0, D: 1 })]),
      seq("Count up past 31", [tick({ rst: 1, EN: 1, D: 0 }), ...ticks(34, { rst: 0 })]),
      seq("Above MAXV when counting down", [tick({ rst: 1, EN: 1, D: 0 }), ...ticks(25, { rst: 0 }), ...ticks(4, { D: 1 })]),
      seq("Random EN and D", [tick({ rst: 1, EN: 0, D: 0 }), tick({ rst: 0 }), ...randomClocked(60, 81, { EN: (r) => (r(1) < 0.75 ? 1 : 0), D: 1 })]),
    ],
    requires: { params: ["WIDTH", "MAXV"] },
    radix: { CNT: "d" },
  },
  {
    slug: "cnt10-fix",
    title: "Fix the decade counter",
    topic: "verilog-recap",
    difficulty: "medium",
    source: "Style: Tutorial 9 Q1(a)",
    statement: `The module in the editor is meant to be a decade (0–9) counter with a **synchronous** active-high reset \`rst\`, a count enable \`en\`, and a terminal-count output \`tc\` that is 1 while the count is 9.
Correct everything that is wrong with it, using a parameter \`MOD = 10\` for the modulus.`,
    top: "cnt10",
    clock: "clk",
    starter: `module cnt10 (input clk, rst, en,
              output [3:0] count, output tc);
  always @(posedge clk or rst)
  begin
    if (rst) count = 4'd0;
    else if (en)
      if (count == 4'd9) count <= 4'd0;
      else count <= count + 1;
    assign tc = (count == 4'd9);
  end
endmodule
`,
    reference: `module cnt10 #(parameter MOD = 10) (
    input clk, rst, en,
    output reg [3:0] count,
    output tc);
  always @(posedge clk) begin
    if (rst)
      count <= 4'd0;
    else if (en) begin
      if (count == MOD - 1) count <= 4'd0;
      else                  count <= count + 1'b1;
    end
  end
  assign tc = (count == MOD - 1);
endmodule
`,
    explanation: `- \`count\` is assigned in an always block → \`output reg [3:0] count\`.
- Listing the reset in the sensitivity list is how an **asynchronous** reset is written; a synchronous reset is only tested at the clock edge, so the list is just \`posedge clk\`.
- \`count = 4'd0\` is a blocking assignment in a clocked block → use \`<=\`.
- \`assign tc = …\` is inside the always block: continuous assignments belong at module level.`,
    tests: [
      seq("Reset, then count 0–9 and wrap", [tick({ rst: 1, en: 1 }), ...ticks(12, { rst: 0 })], true),
      seq("Enable low holds", [tick({ rst: 1, en: 1 }), ...ticks(3, { rst: 0 }), ...ticks(3, { en: 0 }), ...ticks(8, { en: 1 })]),
      seq("Reset while counting", [tick({ rst: 1, en: 1 }), ...ticks(6, { rst: 0 }), tick({ rst: 1 }), ...ticks(4, { rst: 0 })]),
      seq("Random enable", [tick({ rst: 1, en: 0 }), tick({ rst: 0 }), ...randomClocked(40, 91, { en: 1 })]),
    ],
    requires: { params: ["MOD"] },
    radix: { count: "d" },
  },
  {
    slug: "errmon",
    title: "Error-cycle counter with halt",
    topic: "seq-verilog",
    difficulty: "hard",
    source: "Style: Tut 9 Q2",
    statement: `A monitoring circuit has an input \`err\` that is high in every clock cycle in which an error is detected. It counts, in an 8-bit register \`cnt\` (also an output), the number of cycles in which \`err\` is high. When \`cnt\` **reaches** the 8-bit input \`limit\`, the output \`halt\` is asserted and the counter stops counting. The operator clears everything with the synchronous input \`clr\`.
Write module \`errmon\` that implements this circuit; \`halt\` should be combinational.`,
    top: "errmon",
    clock: "clk",
    starter: `module errmon (input clk, clr, err,
               input [7:0] limit,
               output reg [7:0] cnt,
               output halt);

endmodule
`,
    reference: `module errmon (input clk, clr, err,
               input [7:0] limit,
               output reg [7:0] cnt,
               output halt);

assign halt = (cnt >= limit);          // combinational

always @(posedge clk)
begin
    if (clr)
        cnt <= 8'd0;
    else if (err && !halt)              // count only until halt
        cnt <= cnt + 1'b1;
end

endmodule
`,
    explanation: `'Reaches' means halt when cnt = limit (\`==\` or \`>=\`). \`halt\` is an \`assign\`, so it rises in the same cycle the count gets there and immediately stops the next increment. One hidden test changes \`limit\` without a clock edge, so \`halt\` must not be a register.`,
    tests: [
      seq("limit = 5, err high every cycle", [tick({ clr: 1, err: 0, limit: 5 }), ...ticks(8, { clr: 0, err: 1 })], true),
      seq("err only in some cycles", [tick({ clr: 1, err: 0, limit: 4 }), ...clocked([{ clr: 0, err: 1 }, { err: 0 }, { err: 1 }, { err: 0 }, { err: 0 }, { err: 1 }, { err: 1 }, { err: 1 }, { err: 1 }])]),
      seq("Raising limit releases halt (no clock edge)", [tick({ clr: 1, err: 1, limit: 3 }), ...ticks(4, { clr: 0 }), { set: { limit: 6 } }, ...ticks(4), { set: { limit: 2 } }]),
      seq("clr restarts the count", [tick({ clr: 1, err: 1, limit: 3 }), ...ticks(5, { clr: 0 }), tick({ clr: 1 }), ...ticks(2, { clr: 0 })]),
      seq("limit = 0 halts at once", [tick({ clr: 1, err: 1, limit: 0 }), ...ticks(3, { clr: 0 })]),
      seq("Random err with limit 20", [tick({ clr: 1, err: 0, limit: 20 }), tick({ clr: 0 }), ...randomClocked(50, 101, { err: 1 })]),
    ],
    radix: { cnt: "d", limit: "d" },
  },
  {
    slug: "calc-pipeline",
    title: "Register each stage of a datapath",
    topic: "seq-verilog",
    difficulty: "medium",
    source: "Style: Tut 9 Q1(b)",
    statement: `The combinational module below is to be converted into a synchronous module \`calc_r\`. Add a register after each combinational stage by rewriting the module using only a **single synchronous always block**, with a synchronous active-high reset \`rst\` that clears every register.
\`\`\`
module calc (input [7:0] a, b, c,
             output reg [17:0] y);
reg [8:0]  s;
reg [16:0] p;
always @*
begin
    s = a + b;
    p = s * c;
    y = p + 18'd5;
end
endmodule
\`\`\``,
    top: "calc_r",
    clock: "clk",
    starter: `module calc_r (input clk, rst,
               input [7:0] a, b, c,
               output reg [17:0] y);

endmodule
`,
    reference: `module calc_r (input clk, rst,
               input [7:0] a, b, c,
               output reg [17:0] y);
reg [8:0]  s;
reg [16:0] p;
always @(posedge clk)
begin
    if (rst) begin
        s <= 9'd0;  p <= 17'd0;  y <= 18'd0;
    end
    else begin
        s <= a + b;       // register after stage 1
        p <= s * c;       // register after stage 2
        y <= p + 18'd5;   // register after stage 3
    end
end
endmodule
`,
    explanation: `Every non-blocking assignment in the synchronous block becomes a register, so s, p and y are each one register apart: an a, b pair reaches y after 3 edges. p uses the previous s (the value just before the edge), so it combines the sum from one edge earlier with the current c. Using \`=\` instead would collapse the stages into one register.`,
    tests: [
      seq("Constant inputs fill the pipeline", [tick({ rst: 1, a: 3, b: 4, c: 2 }), ...ticks(5, { rst: 0 })], true),
      seq("New inputs every cycle", [tick({ rst: 1, a: 0, b: 0, c: 0 }), tick({ rst: 0 }), ...randomClocked(16, 111, { a: 8, b: 8, c: 8 })]),
      seq("Largest values (no overflow)", [tick({ rst: 1, a: 255, b: 255, c: 255 }), ...ticks(5, { rst: 0 })]),
      seq("Reset clears every stage", [tick({ rst: 1, a: 10, b: 20, c: 3 }), ...ticks(4, { rst: 0 }), tick({ rst: 1 }), ...ticks(4, { rst: 0, a: 1, b: 1, c: 1 })]),
    ],
    radix: { a: "d", b: "d", c: "d", y: "d" },
  },
  {
    slug: "shuttle-fsm",
    title: "Campus shuttle FSM",
    topic: "fsm-verilog",
    difficulty: "medium",
    source: "Style: PYP 2016-17 S2 Q4(a)",
    statement: `A campus shuttle visits four stops. A 1-bit input \`MOVE\`, sent from the control room, chooses the next stop at each clock edge according to Table Q. The 2-bit output \`LOC\` shows the current stop (HALL = 00, LAB = 01, GYM = 10, CAFE = 11). The shuttle starts at HALL.
Write a Verilog module \`shuttle\` with inputs \`MOVE\`, \`RESET\`, \`CLK\` and output \`LOC\`; \`RESET\` (synchronous, active-high) returns the shuttle to HALL.`,
    figures: [
      {
        kind: "table",
        caption: "Table Q: next stop",
        head: ["Current stop", "MOVE = 0", "MOVE = 1"],
        rows: [
          ["HALL", "LAB", "CAFE"],
          ["LAB", "LAB", "GYM"],
          ["GYM", "HALL", "CAFE"],
          ["CAFE", "CAFE", "HALL"],
        ],
      },
    ],
    top: "shuttle",
    clock: "CLK",
    starter: `module shuttle (input MOVE, RESET, CLK,
                output [1:0] LOC);

endmodule
`,
    reference: `module shuttle (input MOVE, RESET, CLK, output [1:0] LOC);
  parameter HALL = 2'b00, LAB = 2'b01, GYM = 2'b10, CAFE = 2'b11;
  reg [1:0] st, nst;

  always @(posedge CLK)
    if (RESET) st <= HALL;
    else       st <= nst;

  always @* begin
    nst = st;
    case (st)
      HALL: nst = MOVE ? CAFE : LAB;
      LAB:  if (MOVE) nst = GYM;
      GYM:  nst = MOVE ? CAFE : HALL;
      CAFE: if (MOVE) nst = HALL;
      default: nst = HALL;
    endcase
  end

  assign LOC = st;
endmodule
`,
    explanation: `A Moore machine whose output is the state code: one clocked block for the state register, one combinational block for the next state (with \`nst = st;\` first so every path assigns it), and an \`assign\` for the output. The sequence 0, 1, 1, 1 visits LAB, GYM, CAFE and returns to HALL.`,
    tests: [
      seq("Reset, then MOVE = 0, 1, 1, 1", [tick({ RESET: 1, MOVE: 0 }), ...clocked([{ RESET: 0, MOVE: 0 }, { MOVE: 1 }, { MOVE: 1 }, { MOVE: 1 }])], true),
      seq("Self-loops at LAB and CAFE", [tick({ RESET: 1, MOVE: 0 }), ...clocked([{ RESET: 0 }, { MOVE: 0 }, { MOVE: 1 }, { MOVE: 1 }, { MOVE: 0 }, { MOVE: 0 }, { MOVE: 1 }])]),
      seq("GYM → HALL and HALL → CAFE", [tick({ RESET: 1, MOVE: 0 }), ...clocked([{ RESET: 0, MOVE: 0 }, { MOVE: 1 }, { MOVE: 0 }, { MOVE: 1 }, { MOVE: 1 }])]),
      seq("Reset from another stop", [tick({ RESET: 1, MOVE: 1 }), ...clocked([{ RESET: 0 }, { RESET: 1 }, { RESET: 0, MOVE: 0 }, { MOVE: 1 }])]),
      seq("Random MOVE", [tick({ RESET: 1, MOVE: 0 }), tick({ RESET: 0 }), ...randomClocked(40, 121, { MOVE: 1 })]),
    ],
  },
  {
    slug: "snack-fsm",
    title: "Vending machine FSM with asynchronous reset",
    topic: "fsm-verilog",
    difficulty: "hard",
    source: "Style: PYP 2018-19 S1 Q4(b)",
    statement: `A vending machine sells a snack costing 100 cents and accepts only 50-cent (input \`fifty\`) and 100-cent (input \`dollar\`) coins, at most one per clock cycle. If 50 cents is followed by a 100-cent coin, the transaction is rejected and all money returned. Outputs: \`insert_coin\`, \`dispense\`, \`reject_money\`.
Use a Moore machine with states READY, FIFTY, DISPENSE and REJECT:
- READY \{1, 0, 0\}: dollar → DISPENSE, fifty → FIFTY, no coin → stay.
- FIFTY \{1, 0, 0\}: fifty → DISPENSE, dollar → REJECT, no coin → stay.
- DISPENSE \{0, 1, 0\} → READY. REJECT \{0, 0, 1\} → READY.
(Outputs listed as \{insert_coin, dispense, reject_money\}.)
Write module \`snack\` with an **active-low asynchronous** reset \`rst_n\` that puts the FSM in READY, using separate always blocks for the state register, the next-state logic and the output logic.`,
    top: "snack",
    clock: "clk",
    starter: `module snack (input clk, rst_n, fifty, dollar,
              output reg insert_coin, dispense, reject_money);

endmodule
`,
    reference: `module snack (input clk, rst_n, fifty, dollar,
              output reg insert_coin, dispense, reject_money);
  parameter READY = 2'd0, FIFTY = 2'd1, DISP = 2'd2, REJ = 2'd3;
  reg [1:0] st, nst;

  always @(posedge clk or negedge rst_n)      // state register
    if (!rst_n) st <= READY;
    else        st <= nst;

  always @* begin                              // next state
    nst = st;
    case (st)
      READY: if (dollar) nst = DISP; else if (fifty) nst = FIFTY;
      FIFTY: if (dollar) nst = REJ;  else if (fifty) nst = DISP;
      DISP:  nst = READY;
      REJ:   nst = READY;
      default: nst = READY;
    endcase
  end

  always @* begin                              // Moore outputs
    insert_coin = 1'b0; dispense = 1'b0; reject_money = 1'b0;
    case (st)
      READY, FIFTY: insert_coin  = 1'b1;
      DISP:         dispense     = 1'b1;
      REJ:          reject_money = 1'b1;
    endcase
  end
endmodule
`,
    explanation: `\`negedge rst_n\` in the sensitivity list makes the reset asynchronous: the state register resets as soon as \`rst_n\` falls, without waiting for a clock edge. The hidden tests pull \`rst_n\` low between clock edges, so a synchronous reset fails them. Outputs depend only on the state (Moore), each assigned a default first so no latch is inferred.`,
    tests: [
      seq("A dollar dispenses", [{ set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false }, { set: { rst_n: 0 } }, { set: { rst_n: 1 } }, ...clocked([{ dollar: 1 }, { dollar: 0 }, {}])], true),
      seq("Two fifties dispense", [{ set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false }, { set: { rst_n: 0 } }, { set: { rst_n: 1 } }, ...clocked([{ fifty: 1 }, { fifty: 0 }, { fifty: 1 }, { fifty: 0 }, {}])], true),
      seq("Fifty then a dollar is rejected", [{ set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false }, { set: { rst_n: 0 } }, { set: { rst_n: 1 } }, ...clocked([{ fifty: 1 }, { fifty: 0, dollar: 1 }, { dollar: 0 }, {}])]),
      seq("Waiting with no coin", [{ set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false }, { set: { rst_n: 0 } }, { set: { rst_n: 1 } }, ...ticks(2), tick({ fifty: 1 }), ...ticks(3, { fifty: 0 }), tick({ fifty: 1 }), tick({ fifty: 0 })]),
      seq("Asynchronous reset between clock edges", [
        { set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false },
        { set: { rst_n: 0 } },
        { set: { rst_n: 1 } },
        tick({ fifty: 1 }),
        { set: { fifty: 0, rst_n: 0 } },
        { set: { rst_n: 1 } },
        tick({ dollar: 1 }),
        { set: { dollar: 0, rst_n: 0 } },
        { set: { rst_n: 1 } },
        tick(),
      ]),
      seq("Random coins", [
        { set: { rst_n: 1, fifty: 0, dollar: 0 }, check: false },
        { set: { rst_n: 0 } },
        { set: { rst_n: 1 } },
        ...randomCoins(50, 131),
      ]),
    ],
  },
  {
    slug: "on2off3-fsm",
    title: "On after two 1s, off after three 0s",
    topic: "fsm-verilog",
    difficulty: "medium",
    source: "Style: Tutorial 10 Q1",
    statement: `A variant of Tutorial 10: output \`z\` becomes 1 from the **second** consecutive 1 input on \`x\`, and returns to 0 only after **three** consecutive 0 inputs.
Write the Moore FSM as module \`on2off3\` with a synchronous active-high reset \`rst\`, a combinational always block with a case statement for the next state, and an \`assign\` for \`z\`.`,
    top: "on2off3",
    clock: "clk",
    starter: `module on2off3 (input clk, rst, x,
                output z);

endmodule
`,
    reference: `module on2off3 (input clk, rst, x, output z);
  parameter A = 3'd0, B = 3'd1, C = 3'd2, D = 3'd3, E = 3'd4;
  reg [2:0] st, nst;

  always @(posedge clk)
    if (rst) st <= A;
    else     st <= nst;

  always @* begin
    nst = st;
    case (st)
      A: if (x) nst = B;
      B: nst = x ? C : A;
      C: if (!x) nst = D;
      D: nst = x ? C : E;
      E: nst = x ? C : A;
      default: nst = A;
    endcase
  end

  assign z = (st == C) | (st == D) | (st == E);
endmodule
`,
    explanation: `Five states: A (off, last input 0), B (off, one 1), C (on), D (on, one 0), E (on, two 0s); z = 1 in C, D and E. A: 1→B, 0→A. B: 1→C, 0→A. C: 1→C, 0→D. D: 1→C, 0→E. E: 1→C, 0→A.
For x = 1, 1, 0, 0, 1, 0, 0, 0, 1, 1 the states are B, C, D, E, C, D, E, A, B, C, so z = 0, 1, 1, 1, 1, 1, 1, 0, 0, 1.`,
    tests: [
      seq("x = 1, 1, 0, 0, 1, 0, 0, 0, 1, 1", [tick({ rst: 1, x: 0 }), ...series("x", [1, 1, 0, 0, 1, 0, 0, 0, 1, 1], { rst: 0 })], true),
      seq("A single 1 doesn't turn it on", [tick({ rst: 1, x: 0 }), ...series("x", [0, 1, 0, 1, 0, 0, 1, 0], { rst: 0 })]),
      seq("Long run of 1s, then 0s", [tick({ rst: 1, x: 0 }), ...series("x", [1, 1, 1, 1, 1, 0, 0, 0, 0, 0], { rst: 0 })]),
      seq("Reset while on", [tick({ rst: 1, x: 1 }), ...clocked([{ rst: 0 }, {}, {}, { rst: 1 }, { rst: 0 }, {}])]),
      seq("Random x", [tick({ rst: 1, x: 0 }), tick({ rst: 0 }), ...randomClocked(50, 141, { x: 1 })]),
    ],
  },
];
