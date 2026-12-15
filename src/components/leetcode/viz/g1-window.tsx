"use client";

// Part 1 visuals: sliding window, hashing and prefix sums.

import { useMemo, useState, type ComponentType } from "react";
import { ArrayRow, BoxList, Cell, InputPicker, Label, StepViz, Svg, Var, parseNums, repr, type Frame, type Tone } from "./kit";

// ───────────── Longest substring without repeating characters (variable window) ─────────────

const LONGEST_CODE = `def lengthOfLongestSubstring(s):
    seen = set()
    l = best = 0
    for r in range(len(s)):
        while s[r] in seen:      # window invalid → shrink
            seen.remove(s[l])
            l += 1
        seen.add(s[r])           # expand: s[l..r] valid
        best = max(best, r - l + 1)
    return best`;

interface WinFrame extends Frame {
  l: number;
  r: number;
  seen: string[];
  best: number;
  bestLR?: [number, number];
  clash?: boolean;
}

function longestFrames(s: string): WinFrame[] {
  const f: WinFrame[] = [];
  const seen = new Set<string>();
  let l = 0;
  let best = 0;
  let bestLR: [number, number] | undefined;
  f.push({ l: 0, r: -1, seen: [], best, line: [2, 3], msg: "Window `s[l..r]` starts empty. Invariant: the window never contains a repeated character." });
  for (let r = 0; r < s.length; r++) {
    const clash = seen.has(s[r]);
    f.push({ l, r, seen: [...seen], best, bestLR, clash, line: [4, 5], msg: `Try to add **'${s[r]}'** at r=${r}.${clash ? " It's already in the window → invalid." : ""}` });
    while (seen.has(s[r])) {
      seen.delete(s[l]);
      f.push({ l: l + 1, r, seen: [...seen], best, bestLR, clash: seen.has(s[r]), line: [6, 7], msg: `Shrink: drop '${s[l]}' from the left (l=${l} → ${l + 1}).` });
      l++;
    }
    seen.add(s[r]);
    const len = r - l + 1;
    if (len > best) {
      best = len;
      bestLR = [l, r];
    }
    f.push({ l, r, seen: [...seen], best, bestLR, line: [8, 9], msg: `Window '${s.slice(l, r + 1)}' is valid, length ${len}. best = **${best}**.` });
  }
  f.push({ l, r: s.length - 1, seen: [...seen], best, bestLR, line: 10, msg: `Each index enters once and leaves at most once: $O(n)$ even with the inner \`while\`. Answer **${best}**.` });
  return f;
}

export function LongestSubstringViz() {
  const [input, setInput] = useState("abcabcbb");
  const s = (input.replace(/[^a-zA-Z0-9]/g, "").slice(0, 14) || "abcabcbb").toLowerCase();
  const frames = useMemo(() => longestFrames(s), [s]);
  const cw = Math.min(38, (540 - 3 * s.length) / s.length);
  return (
    <StepViz
      title="Variable window: longest substring without repeats"
      frames={frames}
      code={LONGEST_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "abcabcbb", value: "abcabcbb" },
            { label: "pwwkew", value: "pwwkew" },
            { label: "dvdfabcda", value: "dvdfabcda" },
          ]}
          placeholder="a string"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone =>
          i === f.r ? (f.clash ? "bad" : "cur") : i >= f.l && i < f.r ? "win" : f.bestLR && i >= f.bestLR[0] && i <= f.bestLR[1] ? "good" : "none";
        return (
          <Svg w={560} h={170}>
            <ArrayRow values={s.split("")} x={10} y={30} cw={cw} gap={3} tone={tone} pointers={[{ i: f.l, label: "l", tone: "alt" }, ...(f.r >= 0 ? [{ i: f.r, label: "r" }] : [])]} />
            <BoxList x={10} y={125} items={f.seen} label="seen (window contents)" cw={30} ch={28} />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="window" value={f.r >= f.l ? `'${s.slice(f.l, f.r + 1)}'` : "''"} />
          <Var name="best" value={f.best} tone="good" />
        </>
      )}
      tasks={[
        "On **dvdfabcda**, predict where `l` lands when the second `d` arrives. Why not jump all the way to `r`?",
        "Count total moves of `l` across the run. Why is it at most $n$?",
        "Optimisation: store each char's last index and jump `l = max(l, last[c] + 1)` directly.",
      ]}
    />
  );
}

// ───────────── Minimum window substring (shrink while valid) ─────────────

const MINWIN_CODE = `def minWindow(s, t):
    need = Counter(t)
    missing = len(t)
    l, best = 0, (inf, 0, 0)
    for r, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1        # ch was still required
        need[ch] -= 1
        while missing == 0:     # valid → shrink for minimum
            if r - l + 1 < best[0]:
                best = (r - l + 1, l, r)
            need[s[l]] += 1
            if need[s[l]] > 0:
                missing += 1    # dropped a required char
            l += 1
    return "" if best[0] == inf else s[best[1]:best[2] + 1]`;

interface MinWinFrame extends Frame {
  l: number;
  r: number;
  need: [string, number][];
  missing: number;
  best?: [number, number];
}

function minWinFrames(s: string, t: string): MinWinFrame[] {
  const f: MinWinFrame[] = [];
  const need = new Map<string, number>();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  const tChars = [...new Set(t)];
  const snap = () => tChars.map((c) => [c, need.get(c) ?? 0] as [string, number]);
  let missing = t.length;
  let l = 0;
  let best: [number, number] | undefined;
  f.push({ l: 0, r: -1, need: snap(), missing, line: [2, 3, 4], msg: `\`need\` counts how many of each char of t='${t}' the window still lacks; \`missing\` = ${missing} = total still lacking.` });
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    const was = need.get(ch) ?? 0;
    if (was > 0) missing--;
    need.set(ch, was - 1);
    f.push({
      l,
      r,
      need: snap(),
      missing,
      best,
      line: was > 0 ? [5, 6, 7, 8] : [5, 8],
      msg: was > 0 ? `'${ch}' was required → missing = ${missing}.` : `'${ch}' isn't needed (its count goes to ${was - 1}; negative = surplus).`,
    });
    while (missing === 0) {
      if (!best || r - l + 1 < best[1] - best[0] + 1) {
        best = [l, r];
        f.push({ l, r, need: snap(), missing, best, line: [9, 10, 11], msg: `Window '${s.slice(l, r + 1)}' covers t. New best, length **${r - l + 1}**.` });
      } else f.push({ l, r, need: snap(), missing, best, line: [9, 10], msg: `Window '${s.slice(l, r + 1)}' is valid but not shorter than the best.` });
      const c = s[l];
      need.set(c, (need.get(c) ?? 0) + 1);
      const lost = (need.get(c) ?? 0) > 0;
      if (lost) missing++;
      f.push({
        l: l + 1,
        r,
        need: snap(),
        missing,
        best,
        line: lost ? [12, 13, 14, 15] : [12, 15],
        msg: lost ? `Dropping '${c}' loses a required char → window invalid again, resume expanding.` : `Dropping surplus '${c}' keeps it valid; keep shrinking.`,
      });
      l++;
    }
  }
  f.push({ l, r: s.length - 1, need: snap(), missing, best, line: 16, msg: best ? `Minimum window: **'${s.slice(best[0], best[1] + 1)}'**. $O(|s| + |t|)$.` : "No window covers t → return ''." });
  return f;
}

export function MinWindowViz() {
  const [preset, setPreset] = useState("ADOBECODEBANC|ABC");
  const [s, t] = preset.split("|");
  const frames = useMemo(() => minWinFrames(s, t), [s, t]);
  const cw = Math.min(38, (540 - 3 * s.length) / s.length);
  return (
    <StepViz
      title="Minimum Window Substring (Hard)"
      frames={frames}
      code={MINWIN_CODE}
      inputs={
        <InputPicker
          value={preset}
          onChange={(v) => {
            const [a, b] = v.toUpperCase().replace(/[^A-Z|]/g, "").split("|");
            if (a && b) setPreset(`${a.slice(0, 14)}|${b.slice(0, 5)}`);
          }}
          presets={[
            { label: "ADOBECODEBANC / ABC", value: "ADOBECODEBANC|ABC" },
            { label: "AABXBAC / AAB", value: "AABXBAC|AAB" },
          ]}
          placeholder="s|t e.g. ABCAB|BA"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone =>
          i === f.r
            ? "cur"
            : f.r >= 0 && i >= f.l && i < f.r
              ? f.missing === 0
                ? "good"
                : "win"
              : f.best && i >= f.best[0] && i <= f.best[1]
                ? "done"
                : t.includes(s[i])
                  ? "none"
                  : "dim";
        return (
          <Svg w={560} h={175}>
            <ArrayRow values={s.split("")} x={10} y={30} cw={cw} gap={3} tone={tone} pointers={[{ i: f.l, label: "l", tone: "alt" }, ...(f.r >= 0 ? [{ i: f.r, label: "r" }] : [])]} />
            <Label x={10} y={127} bold>
              need
            </Label>
            {f.need.map(([c, k], j) => (
              <Cell key={c} x={50 + j * 62} y={108} w={56} h={28} text={`${c}:${k}`} tone={k > 0 ? "bad" : k < 0 ? "warn" : "good"} fontSize={13} />
            ))}
            <Label x={10} y={162}>
              red = still lacking · green = exactly met · amber = surplus
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="missing" value={f.missing} tone={f.missing === 0 ? "good" : undefined} />
          <Var name="best" value={f.best ? `'${s.slice(f.best[0], f.best[1] + 1)}'` : "none yet"} tone="good" />
        </>
      )}
      tasks={[
        "Why track a single `missing` counter instead of comparing two whole Counters each step?",
        "Predict how many times the window becomes valid on the classic input.",
        "The rule: for **minimum** windows, expand `r` until valid then shrink `l` **while valid**; for **maximum** windows, shrink **while invalid**.",
      ]}
    />
  );
}

// ───────────── Subarray Sum Equals K (prefix sum + hash map) ─────────────

const PREFIX_CODE = `def subarraySum(nums, k):
    count = {0: 1}          # prefix sum -> times seen
    pre = ans = 0
    for x in nums:
        pre += x
        ans += count.get(pre - k, 0)
        count[pre] = count.get(pre, 0) + 1
    return ans`;

interface PrefixFrame extends Frame {
  i: number;
  pre: number;
  ans: number;
  count: [number, number][];
  matches: number[];
}

function prefixFrames(nums: number[], k: number): PrefixFrame[] {
  const f: PrefixFrame[] = [];
  const count = new Map<number, number>([[0, 1]]);
  const P = [0];
  let pre = 0;
  let ans = 0;
  const snap = () => [...count.entries()];
  f.push({ i: -1, pre, ans, count: snap(), matches: [], line: [2, 3], msg: "Seed `{0: 1}`: the empty prefix, so a subarray starting at index 0 can be counted." });
  nums.forEach((x, i) => {
    pre += x;
    const matches = P.flatMap((v, j) => (v === pre - k ? [j] : []));
    P.push(pre);
    f.push({ i, pre, ans, count: snap(), matches: [], line: [4, 5], msg: `pre = sum(nums[0..${i}]) = **${pre}**.` });
    ans += count.get(pre - k) ?? 0;
    f.push({
      i,
      pre,
      ans,
      count: snap(),
      matches,
      line: 6,
      msg: matches.length
        ? `sum(nums[j..${i}]) = pre − P[j] = ${k} ⇔ P[j] = pre − k = ${pre - k}. Seen ${matches.length}× → **${matches.length}** subarray${matches.length > 1 ? "s" : ""} end here. ans = ${ans}.`
        : `Need an earlier prefix equal to pre − k = ${pre - k}: none seen, ans stays ${ans}.`,
    });
    count.set(pre, (count.get(pre) ?? 0) + 1);
    f.push({ i, pre, ans, count: snap(), matches: [], line: 7, msg: `Record prefix ${pre} for later right ends.` });
  });
  f.push({ i: nums.length - 1, pre, ans, count: snap(), matches: [], line: 8, msg: `**${ans}** subarrays sum to ${k}. One pass, $O(n)$ — works with negatives, where a sliding window fails.` });
  return f;
}

export function PrefixSumKViz() {
  const [input, setInput] = useState("1, 2, 3, -2, 2, 1 ; k = 3");
  const { nums, k } = useMemo(() => {
    const [a, b] = input.split(";");
    const n = parseNums(a, 10);
    const kk = parseNums(b ?? "", 1)[0];
    return n.length ? { nums: n, k: kk ?? 3 } : { nums: [1, 2, 3, -2, 2, 1], k: 3 };
  }, [input]);
  const frames = useMemo(() => prefixFrames(nums, k), [nums, k]);
  const cw = 44;
  const P = nums.reduce<number[]>((acc, x) => [...acc, acc[acc.length - 1] + x], [0]);
  return (
    <StepViz
      title="Subarray Sum Equals K"
      frames={frames}
      code={PREFIX_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "with negatives", value: "1, 2, 3, -2, 2, 1 ; k = 3" },
            { label: "zeros", value: "0, 0, 1, 0 ; k = 1" },
            { label: "1,1,1 k=2", value: "1, 1, 1 ; k = 2" },
          ]}
          placeholder="nums ; k = …"
        />
      }
      draw={(f) => {
        const xOf = (j: number) => 10 + j * (cw + 4);
        return (
          <Svg w={560} h={250}>
            <Label x={10} y={20} bold>
              nums (between prefix boundaries)
            </Label>
            <ArrayRow
              values={nums}
              x={10 + (cw + 4) / 2}
              y={32}
              cw={cw}
              tone={(i) => (i === f.i ? "cur" : f.matches.some((j) => i >= j && i <= f.i) ? "good" : i < f.i ? "none" : "dim")}
              showIndex={false}
            />
            <Label x={10} y={104} bold>
              prefix P (P[j] = sum of the first j numbers)
            </Label>
            <ArrayRow
              values={P.map((v, j) => (j <= f.i + 1 ? v : null))}
              x={10}
              y={114}
              cw={cw}
              tone={(j) => (j === f.i + 1 ? "cur" : f.matches.includes(j) ? "good" : "none")}
              showIndex={false}
            />
            {f.matches.map((j) => (
              <path key={j} d={`M ${xOf(j) + cw / 2} 158 Q ${(xOf(j) + xOf(f.i + 1)) / 2 + cw / 2} 190 ${xOf(f.i + 1) + cw / 2} 158`} fill="none" stroke="var(--good)" strokeWidth={2} />
            ))}
            <Label x={10} y={222} bold>
              count
            </Label>
            {f.count.map(([key, v], j) => (
              <Cell key={key} x={58 + j * 64} y={206} w={58} h={26} text={`${key}:${v}`} tone={key === f.pre - k && f.matches.length ? "good" : "none"} fontSize={12} />
            ))}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="pre" value={f.pre} />
          <Var name="pre − k" value={f.pre - k} />
          <Var name="ans" value={f.ans} tone="good" />
        </>
      )}
      tasks={[
        "Predict the answer for **zeros** before playing. Why does the `{0: 1}` seed matter there?",
        "Why can't a sliding window solve this when `nums` has negatives?",
        "Variant: longest subarray with sum k → store the **first** index of each prefix instead of a count.",
      ]}
    />
  );
}

// ───────────── Longest Consecutive Sequence (hash set, only start at sequence heads) ─────────────

const CONSEC_CODE = `def longestConsecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 in s:
            continue            # not a sequence start
        y = x
        while y + 1 in s:
            y += 1
        best = max(best, y - x + 1)
    return best`;

interface ConsecFrame extends Frame {
  x?: number;
  y?: number;
  skip?: number;
  best: number;
  heads: number[];
  bestRun?: [number, number];
}

function consecFrames(nums: number[]): ConsecFrame[] {
  const s = new Set(nums);
  const f: ConsecFrame[] = [];
  let best = 0;
  let bestRun: [number, number] | undefined;
  const heads: number[] = [];
  f.push({ best, heads: [], line: 2, msg: "Put everything in a set: $O(1)$ membership." });
  for (const x of s) {
    if (s.has(x - 1)) {
      f.push({ skip: x, best, heads: [...heads], bestRun, line: [4, 5, 6], msg: `${x - 1} is present, so ${x} is in the middle of a run. Skip — the run's head will count it.` });
      continue;
    }
    heads.push(x);
    let y = x;
    f.push({ x, y, best, heads: [...heads], bestRun, line: [4, 5, 7], msg: `${x - 1} is absent → **${x}** starts a run. Walk right.` });
    while (s.has(y + 1)) {
      y++;
      f.push({ x, y, best, heads: [...heads], bestRun, line: [8, 9], msg: `${y} present, extend to [${x}..${y}].` });
    }
    if (y - x + 1 > best) {
      best = y - x + 1;
      bestRun = [x, y];
    }
    f.push({ x, y, best, heads: [...heads], bestRun, line: 10, msg: `Run [${x}..${y}] has length ${y - x + 1}. best = **${best}**.` });
  }
  f.push({ best, heads, bestRun, line: 11, msg: "Each number is walked over once (only from its run's head): $O(n)$ without sorting." });
  return f;
}

export function LongestConsecutiveViz() {
  const [input, setInput] = useState("100, 4, 200, 1, 3, 2, 7, 8");
  const nums = useMemo(() => {
    const a = parseNums(input, 12).map((v) => Math.max(-50, Math.min(250, v)));
    return a.length ? a : [100, 4, 200, 1, 3, 2];
  }, [input]);
  const frames = useMemo(() => consecFrames(nums), [nums]);
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  const cw = Math.min(46, (540 - 4 * sorted.length) / sorted.length);
  return (
    <StepViz
      title="Longest Consecutive Sequence"
      frames={frames}
      code={CONSEC_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "100, 4, 200, 1, 3, 2, 7, 8" },
            { label: "one long run", value: "5, 4, 3, 2, 1, 6, 9" },
          ]}
          placeholder="numbers"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone => {
          const v = sorted[i];
          if (f.x !== undefined && f.y !== undefined && v >= f.x && v <= f.y) return v === f.y ? "cur" : "win";
          if (f.skip === v) return "warn";
          if (f.bestRun && v >= f.bestRun[0] && v <= f.bestRun[1]) return "good";
          return "none";
        };
        return (
          <Svg w={560} h={130}>
            <Label x={10} y={16}>
              the set, drawn sorted for clarity (the algorithm never sorts)
            </Label>
            <ArrayRow values={sorted} x={10} y={40} cw={cw} tone={tone} showIndex={false} pointers={f.heads.map((h) => ({ i: sorted.indexOf(h), label: "head", tone: "alt" as const }))} />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="best" value={f.best} tone="good" />
          <Var name="heads" value={repr(f.heads)} />
        </>
      )}
      tasks={["Why is the nested `while` still $O(n)$ overall?", "What happens to the complexity if you drop the `x - 1 in s` check?"]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "sliding-longest": LongestSubstringViz,
  "min-window": MinWindowViz,
  "prefix-sum-k": PrefixSumKViz,
  "longest-consecutive": LongestConsecutiveViz,
};
