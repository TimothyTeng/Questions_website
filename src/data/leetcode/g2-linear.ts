import type { Topic } from "@/lib/leetcode/types";

const STACKS: Topic = {
  id: "stacks-queues",
  name: "Stacks, queues & monotonic structures",
  part: 2,
  color: "var(--t-mat)",
  blurb: "Stacks for nesting and \"most recent unresolved thing\"; monotonic stacks and deques for next-greater, spans and window extremes in O(n).",
  bigPicture: `A stack answers **"what is the most recent thing still open?"** — the innermost bracket, the last operator, the nearest bar that hasn't been resolved. A queue answers **"what came first?"** — BFS order, a time window.
The power move is the **monotonic** version: keep the stack (or deque) sorted by throwing away elements that can **never matter again**. Each element is pushed and popped at most once, so a loop that looks $O(n^2)$ is really $O(n)$.
- **Plain stack**: matching brackets, parsing/evaluating expressions, undo, simulating recursion.
- **Monotonic stack**: next/previous greater or smaller element, "how far does this extend", histogram areas, contribution counting.
- **Monotonic deque**: max/min of every sliding window, DP transitions that take the best of the last $k$ states.`,
  sections: [
    {
      title: "Stack basics: matching, parsing, evaluating",
      intuition: `Nested structures close in the reverse order they open, which is exactly last-in-first-out. When you see \`[\` or \`(\`, push the **context you are leaving** (the string so far, the running sign, the pending count); when it closes, pop and combine.
For expressions, the stack holds terms waiting for lower-precedence operators: in \`3 + 2 * 4\`, push 3, then 2, and let \`*\` fold 2 with 4 immediately because it binds tighter.`,
      visuals: ["decode-string"],
      recognize: [
        "Brackets, nesting, `encode/decode` strings like `3[a2[c]]`, paths with `..`.",
        "Evaluate an expression: `+ - * /`, parentheses, unary minus.",
        "\"Undo the most recent action\", or a recursive solution you want to make iterative.",
      ],
      keyIdeas: [
        "Push **the state you need to restore** when a nested level closes: `(prev_string, k)` for Decode String, `(result, sign)` for Basic Calculator.",
        "Basic Calculator II (no parens): keep a stack of signed terms; `*` and `/` modify the top in place; answer = `sum(stack)`.",
        "Python integer division truncating toward zero: use `int(a / b)`, not `a // b`, for negative operands.",
        "Min Stack: push `(x, min_so_far)` pairs so `getMin` is $O(1)$.",
        "Longest Valid Parentheses: push indices; keep a sentinel index for the last unmatched `)` so lengths are `i - stack[-1]`.",
      ],
      templates: [
        {
          title: "Basic Calculator II: + - * / without parentheses",
          code: `def calculate(s):
    st, num, op = [], 0, "+"
    for i, ch in enumerate(s + "+"):     # sentinel op flushes the last number
        if ch.isdigit():
            num = num * 10 + int(ch)
        elif ch in "+-*/":
            if op == "+": st.append(num)
            elif op == "-": st.append(-num)
            elif op == "*": st.append(st.pop() * num)
            else: st.append(int(st.pop() / num))   # truncate toward 0
            op, num = ch, 0
    return sum(st)`,
        },
        {
          title: "Basic Calculator (+ - and parentheses)",
          code: `def calculate(s):
    res, num, sign, st = 0, 0, 1, []
    for ch in s:
        if ch.isdigit():
            num = num * 10 + int(ch)
        elif ch in "+-":
            res += sign * num
            num, sign = 0, (1 if ch == "+" else -1)
        elif ch == "(":
            st.append((res, sign))     # save the outer context
            res, sign = 0, 1
        elif ch == ")":
            res += sign * num
            num = 0
            prev, s0 = st.pop()
            res = prev + s0 * res
    return res + sign * num`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(n)$ for the stack (the nesting depth)",
      problems: [
        { n: 20, name: "Valid Parentheses", diff: "Easy", insight: "Push openers; a closer must match the top." },
        { n: 155, name: "Min Stack", diff: "Medium", insight: "Store `(value, min so far)` on each push." },
        { n: 150, name: "Evaluate Reverse Polish Notation", diff: "Medium", insight: "Numbers push; operators pop two (order: `b` then `a`) and push `a op b`." },
        { n: 394, name: "Decode String", diff: "Medium", insight: "Push `(string so far, k)` on `[`; on `]` pop and set `cur = prev + cur * k`." },
        { n: 71, name: "Simplify Path", diff: "Medium", insight: "Split on `/`; `..` pops, `.` and empty are skipped." },
        { n: 227, name: "Basic Calculator II", diff: "Medium", insight: "Stack of signed terms; apply `*` `/` to the top immediately." },
        { n: 224, name: "Basic Calculator", diff: "Hard", insight: "On `(` push `(result, sign)`; on `)` fold the inner result back." },
        { n: 32, name: "Longest Valid Parentheses", diff: "Hard", insight: "Stack of indices with a sentinel for the last unmatched `)`; or two passes with counters." },
      ],
      pitfalls: [
        "Forgetting the last number in calculators — append a sentinel operator or flush after the loop.",
        "Multi-digit numbers and counts (`12[a]`): build with `num = num * 10 + d`.",
        "Popping an empty stack on input like `)(` — check before popping.",
      ],
    },
    {
      title: "Monotonic stack: next greater, spans and areas",
      intuition: `Scan left to right keeping a stack of indices whose values are **still waiting** for something bigger. When a bigger value arrives, it is the answer for every smaller waiting element on top — pop them and record. Whatever remains is sorted, which is why the stack is "monotonic".
The pop moment also tells you **both boundaries** of an element: the element that popped it is its next smaller/greater on the right, and the element beneath it on the stack is its previous one on the left. That turns "how far does bar $i$ extend?" questions (histograms, subarray minimums) into $O(n)$.`,
      visuals: ["mono-stack-temps", "largest-rectangle"],
      recognize: [
        "\"Next greater / next smaller / previous greater element\", \"how many days until…\", stock span.",
        "\"Largest rectangle\", \"trapping water\" between bars, or \"for each element, how far left/right can it extend\".",
        "Sum over all subarrays of `min` or `max` → each element's **contribution** = value × (# subarrays where it is the min).",
        "\"Remove k digits / letters to get the smallest result\" — greedily pop bigger earlier characters.",
      ],
      keyIdeas: [
        "Decreasing stack (pop while `top < x`) → next **greater**. Increasing stack (pop while `top > x`) → next **smaller**.",
        "Store **indices**, not values: you need distances and widths.",
        "On pop of `j` by `i`: right boundary = `i`, left boundary = new stack top (or −1). Width = `i - left - 1`.",
        "Sentinels (`h + [0]`, or a leading −∞) flush the stack at the end so no special-case loop is needed.",
        "Contribution counting with duplicates: use `<` on one side and `<=` on the other so equal values are counted once.",
        "Circular arrays (Next Greater Element II): iterate `2n` times with `i % n`.",
      ],
      templates: [
        {
          title: "Next greater element (indices)",
          code: `def next_greater(a):
    res = [-1] * len(a)
    st = []                       # indices, values decreasing
    for i, x in enumerate(a):
        while st and a[st[-1]] < x:
            res[st.pop()] = i     # i is the next greater for it
        st.append(i)
    return res`,
        },
        {
          title: "Sum of Subarray Minimums (contribution technique)",
          code: `def sumSubarrayMins(a):
    MOD, n = 10**9 + 7, len(a)
    left, right, st = [0] * n, [0] * n, []
    for i in range(n):                       # previous strictly smaller
        while st and a[st[-1]] >= a[i]: st.pop()
        left[i] = i - (st[-1] if st else -1)
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):           # next smaller or equal
        while st and a[st[-1]] > a[i]: st.pop()
        right[i] = (st[-1] if st else n) - i
        st.append(i)
    return sum(a[i] * left[i] * right[i] for i in range(n)) % MOD`,
        },
        {
          title: "Remove K Digits (greedy increasing stack)",
          code: `def removeKdigits(num, k):
    st = []
    for d in num:
        while k and st and st[-1] > d:
            st.pop(); k -= 1           # a bigger digit earlier is worse
        st.append(d)
    st = st[:len(st) - k]              # still need removals: cut the tail
    return "".join(st).lstrip("0") or "0"`,
        },
      ],
      complexity: "Time $O(n)$ — every index is pushed and popped at most once · Space $O(n)$",
      problems: [
        { n: 739, name: "Daily Temperatures", diff: "Medium", insight: "Decreasing stack of indices; answer = `i - j` on pop." },
        { n: 503, name: "Next Greater Element II", diff: "Medium", insight: "Circular: loop `2n` times over `i % n`, push only in the first pass." },
        { n: 901, name: "Online Stock Span", diff: "Medium", insight: "Stack of `(price, span)`; merge spans of popped smaller-or-equal prices." },
        { n: 84, name: "Largest Rectangle in Histogram", diff: "Hard", insight: "Increasing stack; on pop, width = `i - newtop - 1`. Sentinel 0 at the end." },
        { n: 85, name: "Maximal Rectangle", diff: "Hard", insight: "Row by row, heights of consecutive 1s → run Largest Rectangle on each row." },
        { n: 42, name: "Trapping Rain Water", diff: "Hard", insight: "Stack version: on pop, water above the popped bar = `(min(left, right) - h) * width`." },
        { n: 907, name: "Sum of Subarray Minimums", diff: "Medium", insight: "Contribution: `a[i] * (#choices of left end) * (#choices of right end)`." },
        { n: 402, name: "Remove K Digits", diff: "Medium", insight: "Pop larger previous digits while you still have removals; strip leading zeros." },
        { n: 316, name: "Remove Duplicate Letters", diff: "Medium", insight: "Increasing stack; pop a bigger letter only if it appears again later; skip letters already in the stack." },
      ],
      pitfalls: [
        "Storing values instead of indices, then needing a distance or width.",
        "Wrong strictness with duplicates double-counts (or skips) subarrays in contribution problems.",
        "Forgetting to process what's left on the stack at the end — use a sentinel.",
      ],
    },
    {
      title: "Monotonic deque: sliding-window extremes",
      intuition: `A sliding window both **adds** at the back and **expires** at the front, so a stack isn't enough — use a deque. Keep it decreasing (for maxima): when a new value arrives, every older smaller value behind it is **dominated** (it leaves the window sooner and is no bigger), so pop it from the back. The front is then always the window's maximum; pop it from the front when it slides out.
The same structure speeds up DP of the form \`dp[i] = nums[i] + max(dp[i-k..i-1])\` from $O(nk)$ to $O(n)$.`,
      visuals: ["sliding-max-deque"],
      recognize: [
        "\"Maximum / minimum of every window of size $k$\".",
        "Longest subarray where `max - min ≤ limit` — two deques (one for max, one for min) plus a sliding window.",
        "DP where each state takes the best of the previous $k$ states (Jump Game VI, Constrained Subsequence Sum).",
        "Shortest subarray with sum ≥ K **with negative numbers** — monotonic deque over prefix sums.",
      ],
      keyIdeas: [
        "Store indices; pop the front when `dq[0] <= i - k`.",
        "For max: pop back while `nums[dq[-1]] <= x`. For min: pop back while `nums[dq[-1]] >= x`.",
        "Shortest Subarray with Sum ≥ K: over prefix sums `P`, pop the **front** while `P[i] - P[dq[0]] >= K` (record length), pop the **back** while `P[dq[-1]] >= P[i]` (a later, smaller prefix is a better start).",
        "A plain queue (`collections.deque`) is also the tool for BFS and for \"requests in the last 3000 ms\".",
      ],
      templates: [
        {
          title: "Sliding window maximum",
          code: `from collections import deque
def maxSlidingWindow(nums, k):
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`,
        },
        {
          title: "Shortest Subarray with Sum at Least K (negatives allowed)",
          code: `from collections import deque
def shortestSubarray(nums, K):
    P = [0]
    for x in nums: P.append(P[-1] + x)
    dq, best = deque(), float("inf")
    for i, p in enumerate(P):
        while dq and p - P[dq[0]] >= K:
            best = min(best, i - dq.popleft())   # shortest for that start
        while dq and P[dq[-1]] >= p:
            dq.pop()                             # worse start: later and not smaller
        dq.append(i)
    return best if best < float("inf") else -1`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(k)$",
      problems: [
        { n: 239, name: "Sliding Window Maximum", diff: "Hard", insight: "Decreasing deque of indices; front is the max." },
        { n: 1438, name: "Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit", diff: "Medium", insight: "Sliding window + max-deque + min-deque; shrink while `max - min > limit`." },
        { n: 1696, name: "Jump Game VI", diff: "Medium", insight: "`dp[i] = nums[i] + max(dp[i-k..i-1])` with a max-deque over `dp`." },
        { n: 1425, name: "Constrained Subsequence Sum", diff: "Hard", insight: "Like Jump Game VI but `dp[i] = nums[i] + max(0, best in window)`." },
        { n: 862, name: "Shortest Subarray with Sum at Least K", diff: "Hard", insight: "Increasing deque over prefix sums; pop front when it satisfies K, pop back when dominated." },
        { n: 933, name: "Number of Recent Calls", diff: "Easy", insight: "Queue of timestamps; pop the front while it's older than `t - 3000`." },
      ],
      pitfalls: [
        "Checking expiry with values instead of indices.",
        "Using `<` instead of `<=` when popping for max keeps equal duplicates — still correct, just slower in degenerate cases; be consistent.",
        "Using a sliding window (two pointers) for \"sum ≥ K\" with **negative** numbers — the window isn't monotone; use the prefix-sum deque.",
      ],
    },
  ],
};

const LINKED_LISTS: Topic = {
  id: "linked-lists",
  name: "Linked lists",
  part: 2,
  color: "var(--t-sys)",
  blurb: "Pointer surgery done safely: dummy heads, in-place reversal, fast/slow runners, and the hash map + doubly linked list combo behind LRU caches.",
  bigPicture: `Linked-list problems are rarely about clever algorithms; they are about **not losing a pointer**. Three habits solve most of them:
- **Dummy head**: \`dummy = ListNode(0, head)\` so deleting or inserting at the head is not a special case. Return \`dummy.next\`.
- **Save before you cut**: before changing \`cur.next\`, store \`nxt = cur.next\`.
- **Draw it**: three boxes and arrows on paper, then write the assignments in the order you redraw arrows.
On top of those, two techniques carry the medium/hard problems: **in-place reversal** (of the whole list or a segment) and **fast/slow pointers** (middle, cycle, k-th from the end). Design problems (LRU, LFU) combine a hash map for $O(1)$ lookup with a doubly linked list for $O(1)$ reordering.`,
  sections: [
    {
      title: "Dummy node and in-place reversal",
      intuition: `Reversal flips one arrow per step. You need three names: \`prev\` (the already reversed part), \`cur\` (the node being flipped) and \`nxt\` (the rest of the list, saved before the flip). After the loop \`prev\` is the new head.
Reversing a **segment** (between positions, or in groups of $k$) is the same loop run a fixed number of times, plus reconnecting: the node before the segment must point to the segment's new head, and the segment's old head (now its tail) must point to whatever came after.`,
      visuals: ["reverse-list"],
      recognize: [
        "\"Reverse\" anything: whole list, between `left` and `right`, every $k$ nodes, pairs.",
        "Palindrome / reorder problems where you need to walk the second half backwards.",
        "Removing or inserting near the head (use a dummy).",
        "Adding numbers stored digit by digit.",
      ],
      keyIdeas: [
        "Order inside the loop: `nxt = cur.next; cur.next = prev; prev = cur; cur = nxt`.",
        "Segment reversal: keep `before` (node preceding the segment) and `tail` (the segment's first node, which becomes its last).",
        "Reorder List = find middle (fast/slow) + reverse second half + merge alternately.",
        "Remove Nth From End: move `fast` $n$ steps ahead from a dummy, then move both until `fast.next` is None.",
        "Recursive reversal uses $O(n)$ stack — fine in interviews, but the iterative version is $O(1)$ space.",
      ],
      templates: [
        {
          title: "Reverse Nodes in k-Group",
          code: `def reverseKGroup(head, k):
    dummy = ListNode(0, head)
    before = dummy
    while True:
        kth = before
        for _ in range(k):              # is there a full group?
            kth = kth.next
            if not kth: return dummy.next
        after = kth.next
        prev, cur = after, before.next  # reverse the group, tail → after
        for _ in range(k):
            nxt = cur.next
            cur.next = prev
            prev, cur = cur, nxt
        tail = before.next              # old first node is the new tail
        before.next = prev              # connect to the new group head
        before = tail`,
        },
        {
          title: "Reverse Linked List II (positions left..right, 1-based)",
          code: `def reverseBetween(head, left, right):
    dummy = ListNode(0, head)
    before = dummy
    for _ in range(left - 1):
        before = before.next
    cur = before.next
    for _ in range(right - left):       # move cur.next to the front
        nxt = cur.next
        cur.next = nxt.next
        nxt.next = before.next
        before.next = nxt
    return dummy.next`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$",
      problems: [
        { n: 206, name: "Reverse Linked List", diff: "Easy", insight: "prev / cur / nxt loop; return `prev`." },
        { n: 92, name: "Reverse Linked List II", diff: "Medium", insight: "Dummy + walk to `before`; repeatedly move `cur.next` to the front of the segment." },
        { n: 24, name: "Swap Nodes in Pairs", diff: "Medium", insight: "k-group reversal with $k = 2$, or rewire `a, b` with a dummy." },
        { n: 25, name: "Reverse Nodes in k-Group", diff: "Hard", insight: "Check a full group exists, reverse it with tail pointing to `after`, reconnect, advance `before`." },
        { n: 143, name: "Reorder List", diff: "Medium", insight: "Middle → reverse second half → interleave." },
        { n: 19, name: "Remove Nth Node From End of List", diff: "Medium", insight: "Gap of $n$ between two pointers from a dummy." },
        { n: 2, name: "Add Two Numbers", diff: "Medium", insight: "Walk both with a carry; dummy head for the result." },
        { n: 61, name: "Rotate List", diff: "Medium", insight: "Get length, close into a ring, cut at `n - k % n`." },
      ],
      pitfalls: [
        "Not saving `cur.next` before overwriting it — the rest of the list is lost.",
        "Returning `head` instead of `dummy.next` after the head changed.",
        "In k-group, reversing a final partial group (the problem says leave it).",
      ],
    },
    {
      title: "Fast and slow pointers",
      intuition: `Run two pointers at different speeds. When the fast one (2 steps) reaches the end, the slow one (1 step) is at the **middle**. If there is a cycle, the fast one can't reach an end — inside the loop it gains one node per step on the slow one, so they must **meet**.
Then the beautiful part: if the tail before the cycle has length $a$ and they met $b$ steps into the cycle of length $L$, slow walked $a+b$ and fast $2(a+b)$, so $a+b$ is a multiple of $L$. Walking $a$ more steps from the meeting point completes a whole number of loops and lands on the **entry**. So restart one pointer at the head and move both by 1: they meet at the entry.`,
      visuals: ["floyd-cycle"],
      recognize: [
        "\"Does the list have a cycle / where does it begin?\" with $O(1)$ memory.",
        "\"Find the middle\" (for splitting in merge sort, palindrome check, reorder).",
        "A function `f(x)` iterated from a start (Happy Number, `i → nums[i]` in Find the Duplicate) — it's an implicit linked list.",
        "\"k-th node from the end\" — a fixed gap instead of different speeds.",
      ],
      keyIdeas: [
        "Middle: `while fast and fast.next: slow, fast = slow.next, fast.next.next`. For even length this gives the **second** middle; start `fast = head.next` for the first.",
        "Cycle entry: after meeting, reset one pointer to `head`, step both by 1.",
        "Palindrome list in $O(1)$ space: find middle, reverse the second half, compare, (optionally) restore.",
        "Intersection of Two Lists: walk A then B and B then A; they meet at the intersection after at most `lenA + lenB` steps.",
      ],
      templates: [
        {
          title: "Middle node, cycle check and cycle entry",
          code: `def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow

def cycle_entry(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            slow = head
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow
    return None`,
        },
        {
          title: "Find the Duplicate Number as a cycle",
          code: `def findDuplicate(nums):
    slow = fast = nums[0]
    while True:
        slow, fast = nums[slow], nums[nums[fast]]
        if slow == fast: break
    slow = nums[0]
    while slow != fast:
        slow, fast = nums[slow], nums[fast]
    return slow   # the entry = the value two indices point to`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$",
      problems: [
        { n: 141, name: "Linked List Cycle", diff: "Easy", insight: "Fast/slow meet ⇔ cycle." },
        { n: 142, name: "Linked List Cycle II", diff: "Medium", insight: "After meeting, restart one at head; step both by 1 to the entry." },
        { n: 876, name: "Middle of the Linked List", diff: "Easy", insight: "Slow is at the middle when fast runs out." },
        { n: 234, name: "Palindrome Linked List", diff: "Easy", insight: "Middle + reverse second half + compare." },
        { n: 287, name: "Find the Duplicate Number", diff: "Medium", insight: "`i → nums[i]` is a linked list with a cycle; the entry is the duplicate." },
        { n: 202, name: "Happy Number", diff: "Easy", insight: "Iterate digit-square-sum with fast/slow; it either hits 1 or cycles." },
        { n: 160, name: "Intersection of Two Linked Lists", diff: "Easy", insight: "Switch heads at the end; both pointers travel `a + b + c`." },
      ],
      pitfalls: [
        "Checking `fast.next.next` without checking `fast.next` first → crash on even-length lists.",
        "Comparing values instead of node identity (`is`) when values repeat.",
        "Off-by-one on which middle you get for even lengths.",
      ],
    },
    {
      title: "Merging and design: k-way merge, LRU, deep copy",
      intuition: `Merging sorted lists is a two-pointer walk with a dummy tail. For $k$ lists, put each list's head in a **min-heap** and repeatedly attach the smallest — $O(N \\log k)$ — or merge pairs in rounds like merge sort.
Design problems combine structures so each operation is $O(1)$: a **hash map** finds the node, a **doubly linked list** moves or removes it without a scan. LRU keeps nodes in recency order; on overflow it evicts the node just before the tail (and needs the key stored in the node to delete it from the map).`,
      visuals: ["lru-cache"],
      recognize: [
        "\"Design a cache / data structure where get and put are $O(1)$\" with eviction by recency or frequency.",
        "\"Merge $k$ sorted lists / streams\".",
        "\"Deep copy a list with extra pointers\" (random, child).",
        "\"Sort a linked list in $O(n \\log n)$\" — merge sort (split with fast/slow).",
      ],
      keyIdeas: [
        "Dummy head **and** dummy tail in the DLL: insert/remove never check for None.",
        "Store `key` in the node so eviction can delete from the map.",
        "LFU: map key → node, map freq → DLL of nodes with that freq, and track `min_freq`.",
        "Copy List with Random Pointer: map old → new in one pass and wire pointers in a second, or interleave copies `A → A' → B → B'` for $O(1)$ extra space.",
        "Merge k lists with `heapq`: push `(val, i, node)` — the index `i` breaks ties so nodes are never compared.",
      ],
      templates: [
        {
          title: "Merge k Sorted Lists with a heap",
          code: `import heapq
def mergeKLists(lists):
    h = [(l.val, i, l) for i, l in enumerate(lists) if l]
    heapq.heapify(h)
    dummy = tail = ListNode()
    while h:
        _, i, node = heapq.heappop(h)
        tail.next = tail = node
        if node.next:
            heapq.heappush(h, (node.next.val, i, node.next))
    return dummy.next`,
        },
        {
          title: "LRU Cache with OrderedDict (know the DLL version too)",
          code: `from collections import OrderedDict
class LRUCache:
    def __init__(self, capacity):
        self.cap, self.d = capacity, OrderedDict()
    def get(self, key):
        if key not in self.d: return -1
        self.d.move_to_end(key)          # most recent at the end
        return self.d[key]
    def put(self, key, value):
        self.d[key] = value
        self.d.move_to_end(key)
        if len(self.d) > self.cap:
            self.d.popitem(last=False)   # least recent at the front`,
        },
      ],
      complexity: "Merge k: $O(N \\log k)$ · LRU: $O(1)$ per op · Copy with random: $O(n)$",
      problems: [
        { n: 21, name: "Merge Two Sorted Lists", diff: "Easy", insight: "Dummy tail; attach the smaller head each step." },
        { n: 23, name: "Merge k Sorted Lists", diff: "Hard", insight: "Min-heap of heads with an index tie-breaker, or pairwise merging in $\\log k$ rounds." },
        { n: 148, name: "Sort List", diff: "Medium", insight: "Merge sort: split at the middle (fast/slow), sort halves, merge." },
        { n: 146, name: "LRU Cache", diff: "Medium", insight: "Hash map → DLL node; move to front on access; evict before tail." },
        { n: 460, name: "LFU Cache", diff: "Hard", insight: "freq → DLL buckets plus `min_freq`; ties broken by recency inside a bucket." },
        { n: 138, name: "Copy List with Random Pointer", diff: "Medium", insight: "Old → new map, or interleave copies then split." },
      ],
      pitfalls: [
        "Pushing raw nodes into `heapq` with equal values → `TypeError` comparing ListNodes. Add a tie-breaker.",
        "Forgetting to delete the evicted key from the map (LRU grows forever).",
        "In LRU `put` on an existing key: update the value **and** move it to most-recent.",
      ],
    },
  ],
};

const HEAPS: Topic = {
  id: "heaps",
  name: "Heaps & priority queues",
  part: 2,
  color: "var(--t-eig)",
  blurb: "Get the min (or max) in O(1) and update in O(log n): top-K, k-way merges, running medians and greedy scheduling.",
  bigPicture: `A heap keeps just enough order to answer **"what's the smallest right now?"** cheaply while items keep arriving and leaving. It does **not** keep everything sorted — that's why push/pop are $O(\\log n)$ and building one from an array is $O(n)$.
Use one whenever the next decision depends on the current best among a changing set:
- **Top-K / Kth**: a size-$k$ heap acts as a bouncer, $O(n \\log k)$.
- **k-way merge**: a heap of the current front of each sorted source.
- **Two heaps**: split data into a lower and upper half to read the median from the tops.
- **Greedy scheduling**: sort by one key (time, capital, deadline), heap by another (profit, end time, duration).
Python's \`heapq\` is a **min**-heap on a list; for a max-heap push \`-x\`; push tuples \`(priority, tiebreak, item)\`.`,
  sections: [
    {
      title: "Heap mechanics: array as a tree",
      intuition: `A heap is a complete binary tree stored level by level in an array: children of \`i\` are \`2i+1\`, \`2i+2\`, the parent is \`(i-1)//2\`. The only rule is **parent ≤ children**, so the minimum is at index 0.
Push: append as the last leaf and **sift up** (swap with the parent while smaller). Pop: move the last leaf to the root and **sift down** (swap with the smaller child while bigger). Both travel one root-to-leaf path: $O(\\log n)$.`,
      visuals: ["heap-ops"],
      recognize: [
        "You repeatedly need the smallest/largest of a set that changes.",
        "\"Simulate\" a process: always take the two heaviest stones, the earliest finishing task, the cheapest edge.",
        "Interviewer asks you to implement a priority queue or heap sort.",
      ],
      keyIdeas: [
        "`heapq.heapify(list)` is $O(n)$: sift down from the last parent to the root; most nodes are near the bottom.",
        "Max-heap in Python: store negatives (`heappush(h, -x)`, `-h[0]`).",
        "Tuples compare lexicographically: `(priority, counter, item)` avoids comparing un-comparable items.",
        "Decrease-key isn't supported: push the new entry and **lazily skip** stale ones when popped (Dijkstra pattern).",
        "`heapq.nlargest(k, it)` / `nsmallest` are fine for one-shot top-K.",
      ],
      templates: [
        {
          title: "heapq idioms",
          code: `import heapq
h = [5, 1, 8, 3]
heapq.heapify(h)                 # O(n)
heapq.heappush(h, 2)             # O(log n)
smallest = heapq.heappop(h)      # O(log n)
peek = h[0]                      # O(1)
heapq.heappushpop(h, 7)          # push then pop, faster than both
# max-heap
mx = []
heapq.heappush(mx, -10); top = -mx[0]
# lazy deletion
while h and h[0] in removed:
    removed.discard(heapq.heappop(h))`,
        },
        {
          title: "Last Stone Weight (simulate with a max-heap)",
          code: `import heapq
def lastStoneWeight(stones):
    h = [-s for s in stones]
    heapq.heapify(h)
    while len(h) > 1:
        a, b = -heapq.heappop(h), -heapq.heappop(h)
        if a != b:
            heapq.heappush(h, -(a - b))
    return -h[0] if h else 0`,
        },
      ],
      complexity: "push/pop $O(\\log n)$ · peek $O(1)$ · heapify $O(n)$ · heap sort $O(n \\log n)$",
      problems: [
        { n: 1046, name: "Last Stone Weight", diff: "Easy", insight: "Max-heap simulation." },
        { n: 703, name: "Kth Largest Element in a Stream", diff: "Easy", insight: "Keep a size-k min-heap; the root is the answer." },
        { n: 912, name: "Sort an Array", diff: "Medium", insight: "Heap sort: heapify, then pop $n$ times (or implement sift-down in place)." },
        { n: 1642, name: "Furthest Building You Can Reach", diff: "Medium", insight: "Use ladders on the largest climbs: min-heap of climbs of size `ladders`, pay bricks for the popped smallest." },
        { n: 871, name: "Minimum Number of Refueling Stops", diff: "Hard", insight: "Drive as far as possible; when stuck, refuel retroactively from the biggest passed station (max-heap)." },
      ],
      pitfalls: [
        "Assuming the heap list is sorted — only `h[0]` is guaranteed.",
        "Forgetting to negate back when reading a max-heap.",
        "Comparing objects in tuples with equal priorities (add a counter).",
      ],
    },
    {
      title: "Top-K and k-way merge",
      intuition: `To keep the **$k$ largest**, use a **min**-heap of size $k$: its root is the weakest member, so a new value either beats it (replace) or is irrelevant. That's $O(n \\log k)$ and works on streams.
To merge $k$ sorted sources, the next output is the smallest among their current fronts — exactly what a heap of fronts gives you. Pop the smallest, then push that source's next element. The same idea solves "k smallest pairs", "kth smallest in a sorted matrix" and "smallest range covering all lists".`,
      visuals: ["topk-heap"],
      recognize: [
        "\"Top K\", \"K closest\", \"Kth largest/smallest\", \"K most frequent\".",
        "Several sorted lists/rows/streams and you need a global sorted order or the Kth element.",
        "\"Smallest range that includes at least one element from each list\".",
      ],
      keyIdeas: [
        "K largest → min-heap of size k. K smallest → max-heap (negate) of size k.",
        "Top K Frequent: count with `Counter`, then heap by count — or **bucket sort** by frequency for $O(n)$.",
        "Kth Smallest in a Sorted Matrix: heap of row fronts, pop $k$ times; or binary search on the value range.",
        "Smallest Range: heap of one element per list + track the current max; range = `max - heap[0]`; advance the min's list.",
        "Quickselect gives average $O(n)$ for a one-shot Kth (see Sorting & selection).",
      ],
      templates: [
        {
          title: "K closest points (max-heap of size k)",
          code: `import heapq
def kClosest(points, k):
    h = []
    for x, y in points:
        d = x * x + y * y
        heapq.heappush(h, (-d, x, y))
        if len(h) > k:
            heapq.heappop(h)          # drop the farthest
    return [[x, y] for _, x, y in h]`,
        },
        {
          title: "Smallest Range Covering Elements from K Lists",
          code: `import heapq
def smallestRange(nums):
    h = [(row[0], i, 0) for i, row in enumerate(nums)]
    heapq.heapify(h)
    hi = max(row[0] for row in nums)
    best = [-10**9, 10**9]
    while True:
        lo, i, j = heapq.heappop(h)
        if hi - lo < best[1] - best[0]:
            best = [lo, hi]
        if j + 1 == len(nums[i]):
            return best               # one list exhausted
        nxt = nums[i][j + 1]
        hi = max(hi, nxt)
        heapq.heappush(h, (nxt, i, j + 1))`,
        },
      ],
      complexity: "Top-K: $O(n \\log k)$ · k-way merge of $N$ items: $O(N \\log k)$",
      problems: [
        { n: 215, name: "Kth Largest Element in an Array", diff: "Medium", insight: "Size-k min-heap, or quickselect for average $O(n)$." },
        { n: 347, name: "Top K Frequent Elements", diff: "Medium", insight: "Counter + heap of `(count, x)`, or bucket by frequency." },
        { n: 692, name: "Top K Frequent Words", diff: "Medium", insight: "Ties broken alphabetically: heap of `(-count, word)`." },
        { n: 973, name: "K Closest Points to Origin", diff: "Medium", insight: "Max-heap of size k on squared distance." },
        { n: 378, name: "Kth Smallest Element in a Sorted Matrix", diff: "Medium", insight: "Heap of row fronts popped k times, or binary search on value + count." },
        { n: 373, name: "Find K Pairs with Smallest Sums", diff: "Medium", insight: "Start with `(nums1[i] + nums2[0])` for each i; on pop push `(i, j+1)`." },
        { n: 632, name: "Smallest Range Covering Elements from K Lists", diff: "Hard", insight: "Heap of one front per list + running max; advance the min." },
      ],
      pitfalls: [
        "Using a max-heap of all $n$ elements for top-K: $O(n \\log n)$ and $O(n)$ memory when $k$ is small.",
        "In k-pair problems, pushing both `(i+1, j)` and `(i, j+1)` without a visited set creates duplicates.",
      ],
    },
    {
      title: "Two heaps: the running median",
      intuition: `Split the numbers into a **lower half** (a max-heap, so you can see its largest) and an **upper half** (a min-heap, so you can see its smallest). Keep every lower value ≤ every upper value and the sizes equal or the lower one bigger by one. Then the median is the top of the lower heap, or the average of the two tops.
Inserting: push into the lower heap, move its max to the upper heap (this keeps the order invariant without comparisons), then move the upper's min back if the upper got bigger.`,
      visuals: ["two-heaps-median"],
      recognize: [
        "\"Median\" of a stream or of a sliding window.",
        "Any problem that needs the boundary between the smaller and larger half of a changing set.",
        "Balancing two groups by size or sum as items arrive.",
      ],
      keyIdeas: [
        "Invariant: `len(lo) == len(hi)` or `len(lo) == len(hi) + 1`; `max(lo) <= min(hi)`.",
        "Sliding Window Median: also remove the outgoing number — mark it in a `delayed` counter and lazily drop it when it reaches a top; track \"real\" sizes separately.",
        "Alternative for windows: a sorted list (`bisect.insort` + delete) is $O(k)$ per step but simpler; `sortedcontainers.SortedList` gives $O(\\log k)$.",
      ],
      templates: [
        {
          title: "MedianFinder",
          code: `import heapq
class MedianFinder:
    def __init__(self):
        self.lo, self.hi = [], []     # lo: max-heap (negated)
    def addNum(self, x):
        heapq.heappush(self.lo, -x)
        heapq.heappush(self.hi, -heapq.heappop(self.lo))
        if len(self.hi) > len(self.lo):
            heapq.heappush(self.lo, -heapq.heappop(self.hi))
    def findMedian(self):
        if len(self.lo) > len(self.hi):
            return -self.lo[0]
        return (-self.lo[0] + self.hi[0]) / 2`,
        },
      ],
      complexity: "addNum $O(\\log n)$ · findMedian $O(1)$",
      problems: [
        { n: 295, name: "Find Median from Data Stream", diff: "Hard", insight: "Max-heap lower half + min-heap upper half, sizes balanced." },
        { n: 480, name: "Sliding Window Median", diff: "Hard", insight: "Two heaps + lazy deletion with a counter of delayed removals." },
        { n: 502, name: "IPO", diff: "Hard", insight: "One sorted list (by capital) feeding a max-heap (by profit) — a two-structure split like two heaps." },
      ],
      pitfalls: [
        "Rebalancing only by size and forgetting the order invariant (a big number stuck in `lo`).",
        "Integer vs float median: return a float for even counts.",
      ],
    },
    {
      title: "Greedy scheduling with a heap",
      intuition: `Many scheduling problems are "sort by one thing, choose by another". Sort events by **when they become available** (start time, required capital, deadline), sweep through them, and keep the currently available ones in a heap keyed by **what you want to pick** (largest profit, earliest end, longest duration to drop).
The heap lets you change your mind cheaply: in Course Schedule III, take every course, and when you exceed a deadline drop the **longest** one taken so far — it frees the most time.`,
      visuals: ["ipo-heap"],
      recognize: [
        "Tasks/projects/courses with two attributes (time & value, capital & profit, duration & deadline).",
        "\"Minimum number of rooms / machines\", \"process tasks in order of availability then priority\".",
        "\"Rearrange so no two adjacent are equal\" — always place the most frequent remaining.",
      ],
      keyIdeas: [
        "Meeting Rooms II heap version: sort by start, min-heap of end times; pop if `h[0] <= start`; answer = heap size.",
        "Task Scheduler: formula `max(len(tasks), (maxf - 1) * (n + 1) + count_of_maxf)`, or simulate with a max-heap + cooldown queue.",
        "Reorganize String: max-heap by count; pop the top, append it, and push back the previously used char.",
        "Single-Threaded CPU: sort by enqueue time, heap by `(processing time, index)`, jump time forward when idle.",
        "Course Schedule III: sort by deadline; push duration; if total time > deadline, pop the largest duration.",
      ],
      templates: [
        {
          title: "Course Schedule III",
          code: `import heapq
def scheduleCourse(courses):
    courses.sort(key=lambda c: c[1])      # by deadline
    h, t = [], 0                          # max-heap of durations taken
    for dur, end in courses:
        heapq.heappush(h, -dur)
        t += dur
        if t > end:
            t += heapq.heappop(h)         # drop the longest (adds -dur)
    return len(h)`,
        },
        {
          title: "Reorganize String",
          code: `import heapq
from collections import Counter
def reorganizeString(s):
    h = [(-c, ch) for ch, c in Counter(s).items()]
    heapq.heapify(h)
    out, prev = [], None
    while h:
        c, ch = heapq.heappop(h)
        out.append(ch)
        if prev: heapq.heappush(h, prev)   # previous char is usable again
        prev = (c + 1, ch) if c + 1 < 0 else None
    return "".join(out) if len(out) == len(s) else ""`,
        },
      ],
      complexity: "Typically $O(n \\log n)$: one sort plus $O(\\log n)$ heap work per item",
      problems: [
        { n: 253, name: "Meeting Rooms II", diff: "Medium", insight: "Min-heap of end times; reuse a room when the earliest end ≤ start." },
        { n: 621, name: "Task Scheduler", diff: "Medium", insight: "The most frequent task forces `(maxf-1)` idle-separated blocks." },
        { n: 767, name: "Reorganize String", diff: "Medium", insight: "Always place the most frequent char that isn't the previous one." },
        { n: 1834, name: "Single-Threaded CPU", diff: "Medium", insight: "Sort by enqueue time; heap by (duration, index); fast-forward when idle." },
        { n: 502, name: "IPO", diff: "Hard", insight: "Unlock by capital (sorted), pick max profit (heap), $k$ rounds." },
        { n: 630, name: "Course Schedule III", diff: "Hard", insight: "Sort by deadline; drop the longest course when over time." },
        { n: 1353, name: "Maximum Number of Events That Can Be Attended", diff: "Medium", insight: "Each day, add events starting today; attend the one ending soonest (min-heap of ends)." },
      ],
      pitfalls: [
        "Sorting by the value you choose by, instead of by availability — you'd pick tasks that aren't available yet.",
        "Forgetting to drop expired items from the heap before choosing.",
      ],
    },
  ],
};

const INTERVALS: Topic = {
  id: "intervals",
  name: "Intervals & sweep line",
  part: 2,
  color: "var(--t-alg)",
  blurb: "Sort by start to merge, sweep events to count overlaps, sort by end to pick the most non-overlapping.",
  bigPicture: `Interval problems become easy once the intervals are **sorted** — the only question is by what:
- **By start** → overlaps become adjacent, so merging and inserting are one linear scan.
- **Events (start = +1, end = −1) sorted by time** → a sweep line tracks how many intervals are active at each moment: rooms needed, passengers in the car, max booking depth. A **difference array** is the same idea on a fixed small range.
- **By end** → greedy activity selection: keep the interval that finishes first; it leaves the most room. That maximises non-overlapping intervals (and minimises removals / arrows).
Always settle the boundary convention first: does \`[1,4]\` overlap \`[4,5]\`? Meetings: no. Merge Intervals: yes. Balloons: yes.`,
  sections: [
    {
      title: "Sort by start, then merge",
      intuition: `After sorting by start, an interval can only overlap the **block you are currently building** (the last one in the output): anything earlier ended before that block started. So one pass decides each interval: overlap → extend the block's end with \`max\`; gap → start a new block.
Insert Interval is the same with the sort already done: copy intervals that end before the new one, merge all that overlap it, then copy the rest.`,
      visuals: ["merge-intervals"],
      recognize: [
        "\"Merge overlapping intervals\", \"insert and merge\", \"total covered length\".",
        "\"Intersection of two interval lists\" — two pointers over both sorted lists.",
        "Free time common to everyone — merge all busy intervals, then read the gaps.",
      ],
      keyIdeas: [
        "Overlap test after sorting: `s <= out[-1][1]` (use `<` if touching intervals should stay separate).",
        "New end is `max(old_end, e)` — a later interval can be nested inside.",
        "Interval List Intersections: intersection = `[max(a0,b0), min(a1,b1)]` if valid; advance the one that ends first.",
        "Two general intervals overlap iff `a.start <= b.end and b.start <= a.end`.",
      ],
      templates: [
        {
          title: "Insert Interval in one pass",
          code: `def insert(intervals, new):
    out, i, n = [], 0, len(intervals)
    while i < n and intervals[i][1] < new[0]:     # ends before new
        out.append(intervals[i]); i += 1
    while i < n and intervals[i][0] <= new[1]:    # overlaps new
        new = [min(new[0], intervals[i][0]), max(new[1], intervals[i][1])]
        i += 1
    out.append(new)
    out.extend(intervals[i:])
    return out`,
        },
        {
          title: "Interval List Intersections",
          code: `def intervalIntersection(A, B):
    i = j = 0
    out = []
    while i < len(A) and j < len(B):
        lo = max(A[i][0], B[j][0])
        hi = min(A[i][1], B[j][1])
        if lo <= hi:
            out.append([lo, hi])
        if A[i][1] < B[j][1]: i += 1     # drop the one that ends first
        else: j += 1
    return out`,
        },
      ],
      complexity: "Time $O(n \\log n)$ (sort) · scan $O(n)$ · Space $O(n)$ output",
      problems: [
        { n: 56, name: "Merge Intervals", diff: "Medium", insight: "Sort by start; extend the last block or start a new one." },
        { n: 57, name: "Insert Interval", diff: "Medium", insight: "Copy before, merge overlapping, copy after — $O(n)$." },
        { n: 986, name: "Interval List Intersections", diff: "Medium", insight: "Two pointers; advance the interval that ends first." },
        { n: 228, name: "Summary Ranges", diff: "Easy", insight: "Group consecutive runs while `a[i] == a[i-1] + 1`." },
        { n: 1288, name: "Remove Covered Intervals", diff: "Medium", insight: "Sort by start asc, end desc; count intervals whose end exceeds the max end so far." },
        { n: 759, name: "Employee Free Time", diff: "Hard", insight: "Merge everyone's busy intervals (or heap of fronts); gaps between blocks are free." },
      ],
      pitfalls: [
        "Using `e` instead of `max(end, e)` when merging nested intervals.",
        "Mutating input lists that the caller reuses (copy if needed).",
        "Wrong touching convention (`<` vs `<=`).",
      ],
    },
    {
      title: "Sweep line and difference arrays",
      intuition: `Instead of comparing intervals with each other, turn each into two **events**: +1 when it starts, −1 when it ends. Sort the events and sweep left to right keeping a running count — that count is the number of intervals active at that instant, and its peak is the maximum overlap (rooms needed).
When coordinates are small integers, skip sorting: add at \`diff[start]\`, subtract at \`diff[end]\`, and prefix-sum the array. Car Pooling and Corporate Flight Bookings are exactly this.`,
      visuals: ["sweep-line-rooms"],
      recognize: [
        "\"Minimum rooms / platforms / machines\", \"maximum number of overlapping intervals\".",
        "Range updates on a fixed array (\"add `v` to every index in `[l, r]`\") followed by queries.",
        "Booking systems: can I add this interval without exceeding $k$ overlaps (My Calendar I/II/III)?",
        "Skyline / outline problems: events plus a heap of active heights.",
      ],
      keyIdeas: [
        "Tie-break: at the same time, process ends **before** starts if `[1,5]` and `[5,9]` don't conflict. With tuples `(t, -1) < (t, +1)` does this for free.",
        "Difference array: `diff[l] += v; diff[r+1] -= v`, then prefix sums give the final values ($r+1$ for inclusive ends, $r$ for half-open).",
        "My Calendar III: a sorted map of `time → delta` and a sweep per booking ($O(n)$ each), or a segment tree with lazy propagation.",
        "Skyline: events at starts (push height) and ends (lazy-remove), output whenever the current max height changes.",
      ],
      templates: [
        {
          title: "Car Pooling with a difference array",
          code: `def carPooling(trips, capacity):
    diff = [0] * 1001
    for p, a, b in trips:
        diff[a] += p          # get on at a
        diff[b] -= p          # get off at b (half-open)
    cur = 0
    for d in diff:
        cur += d
        if cur > capacity:
            return False
    return True`,
        },
        {
          title: "My Calendar II (allow double, forbid triple booking)",
          code: `class MyCalendarTwo:
    def __init__(self):
        self.booked, self.overlaps = [], []
    def book(self, s, e):
        for a, b in self.overlaps:
            if s < b and a < e:
                return False              # would be a triple booking
        for a, b in self.booked:
            if s < b and a < e:
                self.overlaps.append((max(s, a), min(e, b)))
        self.booked.append((s, e))
        return True`,
        },
      ],
      complexity: "Events: $O(n \\log n)$ · Difference array: $O(n + R)$ for coordinate range $R$",
      problems: [
        { n: 253, name: "Meeting Rooms II", diff: "Medium", insight: "Peak of the +1/−1 sweep (ends before starts at ties)." },
        { n: 1094, name: "Car Pooling", diff: "Medium", insight: "Difference array of passengers; check the running sum against capacity." },
        { n: 1109, name: "Corporate Flight Bookings", diff: "Medium", insight: "`diff[first-1] += seats; diff[last] -= seats`, then prefix-sum." },
        { n: 729, name: "My Calendar I", diff: "Medium", insight: "Reject if any booked `[a,b)` has `s < b and a < e`; bisect for $O(\\log n)$ lookups." },
        { n: 731, name: "My Calendar II", diff: "Medium", insight: "Keep double-booked overlaps; reject if the new event hits one." },
        { n: 732, name: "My Calendar III", diff: "Hard", insight: "Sweep a sorted `time → delta` map and return the peak." },
        { n: 218, name: "The Skyline Problem", diff: "Hard", insight: "Sweep x-events with a max-heap of active heights (lazy deletion); emit on max change." },
        { n: 2402, name: "Meeting Rooms III", diff: "Hard", insight: "Two heaps: free rooms by index, busy rooms by (end time, index); delay meetings when none is free." },
      ],
      pitfalls: [
        "Processing a start before an end at the same timestamp → one room too many.",
        "Off-by-one between inclusive `[l, r]` and half-open `[l, r)` ranges in the difference array.",
      ],
    },
    {
      title: "Greedy by end: keep the earliest finisher",
      intuition: `To keep the **most** mutually non-overlapping intervals, sort by **end** and keep an interval whenever it starts after the last kept one ends. Exchange argument: whatever an optimal solution picks first, swapping it for the earliest-ending interval can't create a conflict, because that interval ends no later. Repeat.
Removing the fewest intervals is the same problem (\`n - kept\`), and Minimum Arrows is its dual: one arrow at the current \`end\` bursts every balloon that started before it.`,
      visuals: ["non-overlap-greedy"],
      recognize: [
        "\"Maximum number of non-overlapping intervals / meetings you can attend\".",
        "\"Minimum number to remove so the rest don't overlap\".",
        "\"Minimum points / arrows / taps that hit every interval\".",
        "\"Longest chain of pairs where `b < c`\".",
      ],
      keyIdeas: [
        "Sort by **end**, not start: sorting by start keeps a long early interval that blocks many short ones.",
        "Non-overlapping (touching allowed): keep if `s >= end`. Arrows (touching shares an arrow): new arrow if `s > end`.",
        "Maximum Length of Pair Chain = activity selection with strict `<`.",
        "Weighted version (each interval has a value) is **not** greedy: sort by end + DP with binary search (Maximum Profit in Job Scheduling, 1235).",
      ],
      templates: [
        {
          title: "Minimum Number of Arrows to Burst Balloons",
          code: `def findMinArrowShots(points):
    points.sort(key=lambda p: p[1])
    arrows, end = 0, float("-inf")
    for s, e in points:
        if s > end:          # not hit by the last arrow
            arrows += 1
            end = e          # shoot at this balloon's end
    return arrows`,
        },
        {
          title: "Weighted intervals (not greedy): sort by end + DP + bisect",
          code: `from bisect import bisect_right
def jobScheduling(start, end, profit):
    jobs = sorted(zip(end, start, profit))
    ends, dp = [0], [0]                  # dp[i] = best using first i jobs
    for e, s, p in jobs:
        j = bisect_right(ends, s)        # jobs ending <= s
        dp.append(max(dp[-1], dp[j - 1] + p))
        ends.append(e)
    return dp[-1]`,
        },
      ],
      complexity: "Time $O(n \\log n)$ · Space $O(1)$ beyond sorting",
      problems: [
        { n: 435, name: "Non-overlapping Intervals", diff: "Medium", insight: "Sort by end, count kept; answer `n - kept`." },
        { n: 452, name: "Minimum Number of Arrows to Burst Balloons", diff: "Medium", insight: "Sort by end; new arrow when `s > end`." },
        { n: 646, name: "Maximum Length of Pair Chain", diff: "Medium", insight: "Activity selection with strict `<`." },
        { n: 1353, name: "Maximum Number of Events That Can Be Attended", diff: "Medium", insight: "Day by day, attend the available event that ends soonest (heap)." },
        { n: 1235, name: "Maximum Profit in Job Scheduling", diff: "Hard", insight: "Weighted → DP over jobs sorted by end with binary search for the last compatible job." },
      ],
      pitfalls: [
        "Sorting by start for activity selection.",
        "Mixing up `>=` (non-overlap, touching ok) and `>` (arrows, touching shares).",
        "Applying greedy to the weighted version.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [STACKS, LINKED_LISTS, HEAPS, INTERVALS];
