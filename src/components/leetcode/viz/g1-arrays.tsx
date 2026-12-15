"use client";

// Part 1 visuals: two pointers.

import { useMemo, useState, type ComponentType } from "react";
import { ArrayRow, Bars, InputPicker, Label, StepViz, Svg, Var, parseNums, repr, type Frame, type Tone } from "./kit";

// ───────────── Container With Most Water (opposite-end pointers) ─────────────

const CONTAINER_CODE = `def maxArea(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        area = (r - l) * min(h[l], h[r])
        best = max(best, area)
        if h[l] < h[r]:
            l += 1      # the shorter wall limits us
        else:
            r -= 1
    return best`;

interface ContainerFrame extends Frame {
  l: number;
  r: number;
  best: number;
  area?: number;
  bestLR?: [number, number];
}

function containerFrames(h: number[]): ContainerFrame[] {
  const f: ContainerFrame[] = [];
  let l = 0;
  let r = h.length - 1;
  let best = 0;
  let bestLR: [number, number] | undefined;
  f.push({ l, r, best, line: [2, 3], msg: "Start with the **widest** container: `l` at the left wall, `r` at the right wall." });
  while (l < r) {
    const area = (r - l) * Math.min(h[l], h[r]);
    f.push({ l, r, best, area, bestLR, line: 5, msg: `Width ${r - l} × height min(${h[l]}, ${h[r]}) = **${area}**.` });
    if (area > best) {
      best = area;
      bestLR = [l, r];
      f.push({ l, r, best, area, bestLR, line: 6, msg: `New best = **${best}**.` });
    } else f.push({ l, r, best, area, bestLR, line: 6, msg: `${area} ≤ best ${best}, keep best.` });
    if (h[l] < h[r]) {
      f.push({ l, r, best, bestLR, line: [7, 8], msg: `h[l]=${h[l]} is the shorter wall. Any container that keeps \`l\` and moves \`r\` inward is narrower **and** still capped at ${h[l]}, so \`l\` can never do better: discard it, \`l += 1\`.` });
      l++;
    } else {
      f.push({ l, r, best, bestLR, line: [9, 10], msg: `h[r]=${h[r]} ≤ h[l]=${h[l]}: every pair using \`r\` with a closer left wall is worse, so discard \`r\`, \`r -= 1\`.` });
      r--;
    }
  }
  f.push({ l, r, best, bestLR, line: 11, msg: `Pointers met. We checked only ${h.length - 1} pairs instead of ${(h.length * (h.length - 1)) / 2}, and the answer is **${best}**.` });
  return f;
}

export function ContainerViz() {
  const [input, setInput] = useState("1, 8, 6, 2, 5, 4, 8, 3, 7");
  const h = useMemo(() => {
    const a = parseNums(input, 12).map((x) => Math.max(0, Math.min(x, 20)));
    return a.length >= 2 ? a : [1, 8, 6, 2, 5, 4, 8, 3, 7];
  }, [input]);
  const frames = useMemo(() => containerFrames(h), [h]);
  const W = 560;
  const H = 230;
  const gap = 6;
  const bw = (W - 20 - gap * (h.length - 1)) / h.length;
  const bx = (i: number) => 10 + i * (bw + gap);
  const m = Math.max(...h);
  const yOf = (v: number) => 10 + 200 - (v / m) * (200 - 16);
  return (
    <StepViz
      title="Container With Most Water"
      frames={frames}
      code={CONTAINER_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1, 8, 6, 2, 5, 4, 8, 3, 7" },
            { label: "valley", value: "6, 2, 1, 3, 1, 2, 6" },
            { label: "staircase", value: "1, 2, 3, 4, 5, 6, 7, 8" },
          ]}
          placeholder="heights e.g. 3,1,4"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone => (i === f.l || i === f.r ? "cur" : i < f.l || i > f.r ? "dim" : "none");
        return (
          <Svg w={W} h={H + 40}>
            {f.area !== undefined && (
              <rect x={bx(f.l) + bw / 2} y={yOf(Math.min(h[f.l], h[f.r]))} width={bx(f.r) - bx(f.l)} height={210 - yOf(Math.min(h[f.l], h[f.r]))} fill="var(--t-vec)" opacity={0.18} />
            )}
            {f.bestLR && (
              <rect
                x={bx(f.bestLR[0]) + bw / 2}
                y={yOf(Math.min(h[f.bestLR[0]], h[f.bestLR[1]]))}
                width={bx(f.bestLR[1]) - bx(f.bestLR[0])}
                height={210 - yOf(Math.min(h[f.bestLR[0]], h[f.bestLR[1]]))}
                fill="none"
                stroke="var(--good)"
                strokeDasharray="5 4"
                strokeWidth={2}
              />
            )}
            <Bars values={h} x={10} y={10} w={W - 20} h={200} gap={gap} tone={tone} />
            {h.map((_, i) => (
              <Label key={i} x={bx(i) + bw / 2} y={228} anchor="middle" size={11}>
                {i}
              </Label>
            ))}
            {f.l < h.length && (
              <Label x={bx(f.l) + bw / 2} y={250} anchor="middle" bold color="var(--accent)" size={13}>
                l
              </Label>
            )}
            {f.r >= 0 && (
              <Label x={bx(f.r) + bw / 2} y={f.r === f.l ? 264 : 250} anchor="middle" bold color="var(--accent)" size={13}>
                r
              </Label>
            )}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="l, r" value={`${f.l}, ${f.r}`} />
          {f.area !== undefined && <Var name="area" value={f.area} />}
          <Var name="best" value={f.best} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on the **staircase** input, which pointer moves every time? Check by playing it.",
        "Why is it safe to throw away the shorter wall? Say the argument in one sentence before reading the step text.",
        "Enter `5, 5, 5, 5` — with equal walls either move is safe. Why?",
      ]}
    />
  );
}

// ───────────── 3Sum (sort + fix one + two pointers) ─────────────

const THREESUM_CODE = `def threeSum(nums):
    nums.sort()
    res = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue            # same anchor → same triples
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                res.append([nums[i], nums[l], nums[r]])
                l += 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1      # skip duplicate second values
    return res`;

interface TSFrame extends Frame {
  i: number;
  l: number;
  r: number;
  s?: number;
  res: number[][];
}

function threeSumFrames(input: number[]): TSFrame[] {
  const nums = [...input].sort((a, b) => a - b);
  const f: TSFrame[] = [];
  const res: number[][] = [];
  f.push({ i: -1, l: -1, r: -1, res: [], line: 2, msg: `Sort first: ${repr(nums)}. Sorting is what lets the sum move predictably when a pointer moves.` });
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) {
      f.push({ i, l: -1, r: -1, res: res.map((x) => [...x]), line: [5, 6], msg: `nums[${i}] = ${nums[i]} equals the previous anchor, so it would find the same triples. Skip.` });
      continue;
    }
    if (nums[i] > 0) {
      f.push({ i, l: -1, r: -1, res: res.map((x) => [...x]), line: 4, msg: `Anchor ${nums[i]} > 0: every remaining number is ≥ it, so no triple can sum to 0. (Optional early exit.)` });
      break;
    }
    let l = i + 1;
    let r = nums.length - 1;
    f.push({ i, l, r, res: res.map((x) => [...x]), line: 7, msg: `Fix anchor **nums[${i}] = ${nums[i]}**; now solve two-sum = ${-nums[i]} on the part to its right.` });
    while (l < r) {
      const s = nums[i] + nums[l] + nums[r];
      if (s < 0) {
        f.push({ i, l, r, s, res: res.map((x) => [...x]), line: [9, 10, 11], msg: `${nums[i]} + ${nums[l]} + ${nums[r]} = ${s} < 0 → need bigger, move \`l\` right.` });
        l++;
      } else if (s > 0) {
        f.push({ i, l, r, s, res: res.map((x) => [...x]), line: [9, 12, 13], msg: `${nums[i]} + ${nums[l]} + ${nums[r]} = ${s} > 0 → need smaller, move \`r\` left.` });
        r--;
      } else {
        res.push([nums[i], nums[l], nums[r]]);
        f.push({ i, l, r, s, res: res.map((x) => [...x]), line: [15], msg: `Sum is 0 → record **[${nums[i]}, ${nums[l]}, ${nums[r]}]**.` });
        l++;
        while (l < r && nums[l] === nums[l - 1]) {
          f.push({ i, l, r, res: res.map((x) => [...x]), line: [17, 18], msg: `nums[${l}] = ${nums[l]} repeats the value just used: skip it to avoid a duplicate triple.` });
          l++;
        }
      }
    }
  }
  f.push({ i: -1, l: -1, r: -1, res: res.map((x) => [...x]), line: 19, msg: `Done: ${res.length} unique triple${res.length === 1 ? "" : "s"}. $O(n^2)$ total — $n$ anchors × $O(n)$ two-pointer scan.` });
  return f;
}

export function ThreeSumViz() {
  const [input, setInput] = useState("-1, 0, 1, 2, -1, -4");
  const nums = useMemo(() => {
    const a = parseNums(input, 12);
    return a.length >= 3 ? a : [-1, 0, 1, 2, -1, -4];
  }, [input]);
  const frames = useMemo(() => threeSumFrames(nums), [nums]);
  const sorted = [...nums].sort((a, b) => a - b);
  return (
    <StepViz
      title="3Sum: fix one, two-pointer the rest"
      frames={frames}
      code={THREESUM_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "-1, 0, 1, 2, -1, -4" },
            { label: "duplicates", value: "-2, 0, 0, 2, 2, -2, 0" },
            { label: "none", value: "1, 2, -5, 9, 4" },
          ]}
          placeholder="numbers"
        />
      }
      draw={(f) => {
        const tone = (k: number): Tone => (k === f.i ? "alt" : k === f.l || k === f.r ? (f.s === 0 ? "good" : "cur") : f.i >= 0 && f.l >= 0 && k > f.l && k < f.r ? "win" : "none");
        return (
          <Svg w={560} h={130}>
            <ArrayRow
              values={sorted}
              x={10}
              y={30}
              cw={Math.min(44, (540 - 4 * sorted.length) / sorted.length)}
              tone={tone}
              pointers={[
                ...(f.i >= 0 ? [{ i: f.i, label: "i", tone: "alt" as const }] : []),
                ...(f.l >= 0 ? [{ i: f.l, label: "l" }, { i: f.r, label: "r" }] : []),
              ]}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.s !== undefined && <Var name="sum" value={f.s} tone={f.s === 0 ? "good" : undefined} />}
          <Var name="res" value={repr(f.res)} tone="good" />
        </>
      )}
      tasks={[
        "Run **duplicates**: count how many times a skip line (6 or 18) fires. Without them, how many duplicate triples would appear?",
        "Why must we sort before using two pointers? What breaks on an unsorted array?",
        "Generalise: how would 4Sum use this? (Hint: two nested anchors, $O(n^3)$.)",
      ]}
    />
  );
}

// ───────────── Sort Colors / Dutch national flag (three pointers, one pass) ─────────────

const DUTCH_CODE = `def sortColors(a):
    lo, mid, hi = 0, 0, len(a) - 1
    while mid <= hi:
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]
            lo += 1; mid += 1
        elif a[mid] == 1:
            mid += 1
        else:  # 2
            a[mid], a[hi] = a[hi], a[mid]
            hi -= 1     # don't advance mid: new a[mid] unseen`;

interface DutchFrame extends Frame {
  a: number[];
  lo: number;
  mid: number;
  hi: number;
}

function dutchFrames(input: number[]): DutchFrame[] {
  const a = [...input];
  const f: DutchFrame[] = [];
  let lo = 0;
  let mid = 0;
  let hi = a.length - 1;
  f.push({ a: [...a], lo, mid, hi, line: 2, msg: "Invariant: `a[:lo]` are 0s, `a[lo:mid]` are 1s, `a[mid:hi+1]` unknown, `a[hi+1:]` are 2s." });
  while (mid <= hi) {
    if (a[mid] === 0) {
      [a[lo], a[mid]] = [a[mid], a[lo]];
      f.push({ a: [...a], lo, mid, hi, line: [4, 5], msg: `a[mid] = 0 → swap it to the 0-zone at \`lo\`.` });
      lo++;
      mid++;
      f.push({ a: [...a], lo, mid, hi, line: 6, msg: "Both grow: the swapped-in value at `mid` was a 1 (or mid == lo), already classified." });
    } else if (a[mid] === 1) {
      mid++;
      f.push({ a: [...a], lo, mid, hi, line: [7, 8], msg: "a[mid] = 1 is already in the right zone; just advance `mid`." });
    } else {
      [a[mid], a[hi]] = [a[hi], a[mid]];
      hi--;
      f.push({ a: [...a], lo, mid, hi, line: [10, 11], msg: "a[mid] = 2 → swap to the 2-zone at `hi` and shrink it. `mid` stays: the value we pulled in hasn't been examined." });
    }
  }
  f.push({ a: [...a], lo, mid, hi, line: 3, msg: "`mid > hi`: the unknown zone is empty, so the array is sorted in one pass with $O(1)$ extra space." });
  return f;
}

export function DutchFlagViz() {
  const [input, setInput] = useState("2, 0, 2, 1, 1, 0, 1, 2, 0");
  const a = useMemo(() => {
    const x = parseNums(input, 14).map((v) => Math.max(0, Math.min(2, v)));
    return x.length ? x : [2, 0, 1];
  }, [input]);
  const frames = useMemo(() => dutchFrames(a), [a]);
  return (
    <StepViz
      title="Sort Colors (Dutch national flag)"
      frames={frames}
      code={DUTCH_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mixed", value: "2, 0, 2, 1, 1, 0, 1, 2, 0" },
            { label: "all 2s first", value: "2, 2, 2, 0, 0, 1" },
          ]}
          placeholder="0/1/2 values"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone => (i < f.lo ? "bad" : i < f.mid ? "warn" : i > f.hi ? "good" : i === f.mid ? "cur" : "none");
        const cw = Math.min(44, (540 - 4 * f.a.length) / f.a.length);
        return (
          <Svg w={560} h={140}>
            <ArrayRow
              values={f.a}
              x={10}
              y={30}
              cw={cw}
              tone={tone}
              pointers={[
                { i: f.lo, label: "lo", tone: "bad" },
                { i: f.mid, label: "mid" },
                { i: f.hi, label: "hi", tone: "good", above: true },
              ]}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="zones" value={`0s [0,${f.lo})  1s [${f.lo},${f.mid})  ? [${f.mid},${f.hi}]  2s (${f.hi},end]`} />
        </>
      )}
      tasks={[
        "Predict: on **all 2s first**, how many steps leave `mid` where it is?",
        "Why can `mid` advance after swapping with `lo`, but not after swapping with `hi`?",
        "This same partition is the heart of 3-way quicksort. Where else could “three zones + unknown middle” help?",
      ]}
    />
  );
}


export const VIZ: Record<string, ComponentType> = {
  "container-water": ContainerViz,
  "three-sum": ThreeSumViz,
  "dutch-flag": DutchFlagViz,
};
