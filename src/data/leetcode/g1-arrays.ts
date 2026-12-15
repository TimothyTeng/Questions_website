import type { Topic } from "@/lib/leetcode/types";
import { BINARY_SEARCH, COMPLEXITY, HASHING, SLIDING_WINDOW } from "./g1-core";

const TWO_POINTERS: Topic = {
  id: "two-pointers",
  name: "Two pointers",
  part: 1,
  color: "var(--t-vec)",
  blurb: "Walk two indices through a sorted array or a sequence so each step rules out a whole row of candidate pairs.",
  bigPicture: `Brute force over pairs is $O(n^2)$. Two pointers gets $O(n)$ by proving, at each step, that **one pointer's current position can never be part of a better answer**, so it can move and never come back.
That proof almost always comes from **order**: the array is sorted, or a quantity (width, sum, count) changes monotonically when a pointer moves.
- **Opposite ends** (\`l = 0, r = n-1\`, move inward): pair sums on sorted arrays, palindromes, "container" problems.
- **Same direction** (a slow write pointer and a fast read pointer): in-place filtering, partitioning, removing duplicates, merging.
- **Fix one + two pointers**: $k$-Sum reduces to $(k-1)$ nested loops plus one $O(n)$ two-pointer scan.`,
  sections: [
    {
      title: "Opposite-end pointers",
      intuition: `Put \`l\` at the start and \`r\` at the end of a sorted array. If \`a[l] + a[r]\` is too small, pairing \`a[l]\` with anything left of \`r\` is even smaller, so \`a[l]\` is useless: move \`l\` right. If it is too big, \`a[r]\` is useless: move \`r\` left.
Each step discards one element for good, so the scan is $O(n)$. The same "discard the side that can't win" argument works whenever moving a pointer changes the objective in a known direction, as in Container With Most Water where the shorter wall caps every narrower container.`,
      visuals: ["container-water", "three-sum"],
      recognize: [
        "Input is **sorted** (or sorting it doesn't lose information) and you want a **pair / triple** meeting a sum condition.",
        "\"Find two lines / two indices that maximise something\" where width shrinks as pointers move inward.",
        "Palindrome checks, or comparing a sequence with its reverse.",
        "Brute force is $O(n^2)$ over pairs and $n$ is up to $10^5$.",
      ],
      keyIdeas: [
        "Write down **why the pointer you move can never be in a better answer** — that sentence is the whole correctness proof.",
        "For $k$-Sum: sort, fix the first $k-2$ elements with loops, two-pointer the last two: $O(n^{k-1})$.",
        "Skip duplicates **after** recording an answer (and for anchors, skip when `nums[i] == nums[i-1]`) to keep results unique.",
        "If you need original indices (Two Sum on an unsorted array), use a hash map instead — sorting loses indices.",
        "3Sum Closest / Smaller: same scan, but track `abs(target - s)` or count `r - l` pairs at once when `s < target`.",
      ],
      templates: [
        {
          title: "Pair sum on a sorted array",
          code: `def two_sum_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return [l, r]
        if s < target:
            l += 1          # a[l] too small with every remaining r
        else:
            r -= 1          # a[r] too big with every remaining l
    return [-1, -1]`,
        },
        {
          title: "Count pairs with sum < target (count r - l at once)",
          code: `def count_pairs_less(a, target):
    a.sort()
    l, r, cnt = 0, len(a) - 1, 0
    while l < r:
        if a[l] + a[r] < target:
            cnt += r - l    # a[l] pairs with every index in (l, r]
            l += 1
        else:
            r -= 1
    return cnt`,
        },
      ],
      complexity: "Time $O(n)$ per scan ($O(n \\log n)$ if you sort; $O(n^2)$ for 3Sum) · Space $O(1)$ extra",
      problems: [
        { n: 167, name: "Two Sum II - Input Array Is Sorted", diff: "Medium", insight: "Textbook opposite-end scan." },
        { n: 11, name: "Container With Most Water", diff: "Medium", insight: "Always move the **shorter** wall: it caps every narrower container." },
        { n: 15, name: "3Sum", diff: "Medium", insight: "Sort, fix `i`, two-pointer the rest, skip duplicate anchors and duplicate `l` values." },
        { n: 16, name: "3Sum Closest", diff: "Medium", insight: "3Sum scan (sort, fix one, two pointers); keep the sum with the smallest `abs(s - target)`." },
        { n: 18, name: "4Sum", diff: "Medium", insight: "Two nested anchors + two pointers, $O(n^3)$; generalise to recursive $k$-Sum." },
        { n: 611, name: "Valid Triangle Number", diff: "Medium", insight: "Sort; fix the largest side `k`, then if `a[l]+a[r] > a[k]` all of `l..r-1` work with `r`: add `r-l`." },
        { n: 42, name: "Trapping Rain Water", diff: "Hard", insight: "Move the side with the smaller max: its water level is already decided by that max." },
        { n: 881, name: "Boats to Save People", diff: "Medium", insight: "Sort; heaviest always boards; pair with the lightest if it fits." },
      ],
      pitfalls: [
        "Two pointers on an **unsorted** array gives wrong answers silently — sort first or use hashing.",
        "Forgetting to move a pointer after recording an answer → infinite loop.",
        "`while l <= r` vs `while l < r`: for pairs of distinct indices you need `l < r`.",
      ],
    },
    {
      title: "Same-direction pointers (read / write, partition)",
      intuition: `A **fast** pointer reads every element once; a **slow** pointer marks where the next kept element goes. Everything left of \`slow\` is the finished answer, so in-place filtering costs $O(n)$ time and $O(1)$ space.
With three zones (Dutch national flag) you keep two boundaries plus a scanning pointer, and an unknown region that shrinks by one every step.`,
      visuals: ["dutch-flag"],
      recognize: [
        "\"Do it **in place** with $O(1)$ extra memory\" — remove elements, dedupe, move zeros, partition.",
        "Merging two sorted arrays/lists, or comparing two sequences (is `s` a subsequence of `t`?).",
        "Partition by a predicate or around a pivot (quicksort, quickselect, sort colors).",
      ],
      keyIdeas: [
        "Invariant first: state what `a[:slow]` contains, then each step must preserve it.",
        "Allow at most $k$ duplicates: keep `x` if `slow < k or a[slow-k] != x`.",
        "Merge from the **back** when merging into the array that has spare space at the end (Merge Sorted Array).",
        "Subsequence check: advance the pointer in `s` only on a match; the pointer in `t` always advances.",
      ],
      templates: [
        {
          title: "In-place filter (keep elements satisfying keep(x))",
          code: `def compact(a, keep):
    slow = 0
    for fast in range(len(a)):
        if keep(a[fast]):
            a[slow] = a[fast]
            slow += 1
    return slow           # a[:slow] is the answer`,
        },
        {
          title: "Remove duplicates allowing at most k copies (sorted input)",
          code: `def remove_dups(a, k=2):
    slow = 0
    for x in a:
        if slow < k or a[slow - k] != x:
            a[slow] = x
            slow += 1
    return slow`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$",
      problems: [
        { n: 75, name: "Sort Colors", diff: "Medium", insight: "Dutch flag: `lo`, `mid`, `hi`; don't advance `mid` after swapping with `hi`." },
        { n: 80, name: "Remove Duplicates from Sorted Array II", diff: "Medium", insight: "Keep `x` unless it equals `a[slow-2]`." },
        { n: 283, name: "Move Zeroes", diff: "Easy", insight: "Compact non-zeros, then fill the tail with zeros (or swap as you go)." },
        { n: 88, name: "Merge Sorted Array", diff: "Easy", insight: "Fill from the back so you never overwrite unread values." },
        { n: 392, name: "Is Subsequence", diff: "Easy", insight: "Greedy match; follow-up with many `s`: precompute next-occurrence or binary-search position lists." },
        { n: 31, name: "Next Permutation", diff: "Medium", insight: "From the right find the first dip `i`, swap with the smallest larger value to its right, reverse the suffix." },
        { n: 287, name: "Find the Duplicate Number", diff: "Medium", insight: "Treat `i → nums[i]` as a linked list and run Floyd's cycle detection (see Linked lists)." },
      ],
      pitfalls: [
        "In Dutch flag, advancing `mid` after a swap with `hi` skips an unexamined value.",
        "Returning the array instead of the new length (LeetCode checks `a[:k]`).",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [COMPLEXITY, HASHING, TWO_POINTERS, SLIDING_WINDOW, BINARY_SEARCH];
