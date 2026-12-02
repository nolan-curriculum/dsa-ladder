import { linkedListTopic } from "./linkedList";
import { PROBLEM_SPECS } from "./problemSpecs";
import { STATEMENT_ONLY } from "./problemStatements";
import { TREE_GRAPH_SPECS } from "./treeGraphSpecs";
import { EXTRA_TESTS } from "./extraTests";
import { EXTRA_TESTS_LL } from "./extraTestsLL";
import { STRESS_TESTS } from "./stressTests";
import { LC75_PLAN } from "./leetcode75";
import { EXPLANATIONS } from "./explanations";
import type { Check } from "../lib/spec";
export type Difficulty = "Easy" | "Medium" | "Hard";
export interface ProblemSpec {
  fn: string;                       // Python function name (JavaScript uses the camelCase form)
  params: string;                   // Python parameter list, e.g. "head, k"
  pdesc?: Record<string, string>;   // what each parameter means
  rdesc?: string;                   // what the function returns
  check?: Check;                    // "head": compare the list head after an in-place call; "unordered"/"unordered2": ignore result order; "design": class-based problem
  starter?: { py: string; js: string }; // class skeleton shown for design problems
  ptypes?: Record<string, string>;  // force a parameter type, e.g. { values: "[float]" } (int, float, str, bool, [T] for arrays)
  rtype?: string;                   // force the return type the same way
  explain?: string[];               // one plain-English explanation per example, in order (shown under each example)
  tests: { args: unknown[]; expected: unknown; perf?: boolean }[];   // perf: a large generated test that catches slow solutions (Time Limit Exceeded)
}
export interface Problem {
  slug: string; title: string; diff: Difficulty; why: string; starter?: string;
  id: string; step: number; topic: string;
  lc?: string;                      // exact LeetCode slug (also used by Sync)
  relatedLc?: string;               // a related-but-not-identical LeetCode problem
  premium?: boolean;
  url?: string; relatedUrl?: string;
  section?: string; statement?: string; constraints?: string[]; spec?: ProblemSpec;
  examples?: { input: string; output: string; note?: string }[];   // text examples for problems without a runnable spec
}
export interface Topic {
  id: string; title: string; blurb: string; theory: string; template: string; problems: Problem[]; custom?: boolean;
}
// Curriculum: topics in learning order. Each topic = theory (read first) + a ladder of problems.
// Every problem has `why`: how it builds on the previous rung (or which concept it reuses).
// LeetCode URL = https://leetcode.com/problems/<slug>/
const LC = (slug: string) => `https://leetcode.com/problems/${slug}/`;

export const TOPICS: Topic[] = [
  {
    id: "arrays-hashing",
    title: "Arrays & Hashing",
    blurb: "Trade memory for time: remember what you've seen in O(1).",
    theory: `
      <h3>The idea</h3>
      <p>A hash map/set gives O(1) average lookup. Whenever you catch yourself writing a nested loop that asks
      <em>"have I seen X before?"</em>, replace the inner loop with a hash lookup. This turns most O(n²) brute force into O(n).</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>You need to find a pair/complement, a duplicate, or a frequency.</li>
        <li>Order doesn't matter, or you can encode order in a key (sorted string, tuple of counts).</li>
        <li>The brute force re-scans the array for each element.</li>
      </ul>
      <h3>Toolbox</h3>
      <ul>
        <li><b>Set</b> – membership / duplicate detection.</li>
        <li><b>Map value→index</b> – complement lookup (Two Sum).</li>
        <li><b>Counter</b> – frequencies (anagrams, top-K).</li>
        <li><b>Canonical key</b> – turn equivalent items into the same key (group anagrams).</li>
        <li><b>Prefix / suffix arrays</b> – precompute running info (product except self).</li>
      </ul>
      <p><b>Complexity:</b> usually O(n) time, O(n) extra space.</p>`,
    template: `# Pattern: complement lookup with a hash map
def two_sum(nums, target):
    seen = {}                      # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []

print(two_sum([2, 7, 11, 15], 9))`,
    problems: ([
      { slug: "contains-duplicate", title: "Contains Duplicate", diff: "Easy", why: "Warm-up: the simplest 'have I seen this?' check with a set." },
      { slug: "valid-anagram", title: "Valid Anagram", diff: "Easy", why: "Same hash idea, but you now count frequencies instead of just presence." },
      { slug: "two-sum", title: "Two Sum", diff: "Easy", why: "Store value→index so the 'seen' check returns the partner, not just yes/no.",
        starter: `def two_sum(nums, target):
    # TODO: one pass, hash map value -> index
    pass

print(two_sum([2, 7, 11, 15], 9))   # expect [0, 1]
` },
      { slug: "group-anagrams", title: "Group Anagrams", diff: "Medium", why: "Valid Anagram, scaled up: build a canonical key (sorted word / count tuple) and group by it." },
      { slug: "top-k-frequent-elements", title: "Top K Frequent Elements", diff: "Medium", why: "Counter from Valid Anagram + a way to pick the biggest counts (bucket sort / heap)." },
      { slug: "product-of-array-except-self", title: "Product of Array Except Self", diff: "Medium", why: "Not a hash problem, but the same 'precompute what you need' mindset: prefix and suffix passes." },
      { slug: "longest-consecutive-sequence", title: "Longest Consecutive Sequence", diff: "Medium", why: "Set membership from Contains Duplicate, plus the trick of only starting at sequence beginnings." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "two-pointers",
    title: "Two Pointers",
    blurb: "Shrink the search space from both ends instead of checking every pair.",
    theory: `
      <h3>The idea</h3>
      <p>Keep two indices and move them based on a decision rule so that each step <em>provably</em> discards possibilities.
      That converts O(n²) pair checks into one O(n) sweep.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>The array/string is <b>sorted</b> (or can be sorted) and you look for a pair/triple with a property.</li>
        <li>You compare the two ends (palindromes, container, reverse).</li>
        <li>You need to partition or de-duplicate in place.</li>
      </ul>
      <h3>Variants</h3>
      <ul>
        <li><b>Opposite ends</b> – left=0, right=n-1, move inward.</li>
        <li><b>Same direction (fast/slow)</b> – in-place compaction, remove duplicates.</li>
        <li><b>Fixed + two pointers</b> – 3Sum: fix one element, two-pointer the rest.</li>
      </ul>
      <p><b>Complexity:</b> O(n) after sort (O(n log n) total if sorting needed), O(1) space.</p>`,
    template: `# Pattern: opposite-end pointers on a sorted array
def two_sum_sorted(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:
            return [l, r]
        if s < target:
            l += 1          # need a bigger sum
        else:
            r -= 1          # need a smaller sum
    return []

print(two_sum_sorted([1, 3, 4, 6, 9], 10))`,
    problems: ([
      { slug: "valid-palindrome", title: "Valid Palindrome", diff: "Easy", why: "Cleanest use of opposite-end pointers: compare and move inward." },
      { slug: "two-sum-ii-input-array-is-sorted", title: "Two Sum II - Input Array Is Sorted", diff: "Medium", why: "Two Sum from the last topic, but sortedness lets pointers replace the hash map (O(1) space)." },
      { slug: "3sum", title: "3Sum", diff: "Medium", why: "Fix one number, then run Two Sum II on the rest. Adds duplicate-skipping." },
      { slug: "container-with-most-water", title: "Container With Most Water", diff: "Medium", why: "Same inward movement, but the rule is greedy: always move the shorter wall." },
      { slug: "trapping-rain-water", title: "Trapping Rain Water", diff: "Hard", why: "Container idea + tracking left/right max. Classic interview capstone for this pattern." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "sliding-window",
    title: "Sliding Window",
    blurb: "Maintain a moving range and update its state in O(1) per step.",
    theory: `
      <h3>The idea</h3>
      <p>For problems about a <b>contiguous</b> subarray/substring, keep a window [l, r]. Expand r to take in new data,
      and shrink l when the window becomes invalid. Each element enters and leaves once → O(n).</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>"Longest/shortest/count of subarray/substring such that …"</li>
        <li>The condition can be checked incrementally (count map, sum, distinct chars).</li>
      </ul>
      <h3>Two shapes</h3>
      <ul>
        <li><b>Fixed size k</b> – slide by adding right, removing left.</li>
        <li><b>Variable size</b> – <code>for r in ...: add; while invalid: remove l; l++; update answer</code>.</li>
      </ul>
      <p><b>Complexity:</b> O(n) time, O(k) or O(alphabet) space.</p>`,
    template: `# Pattern: variable window - longest substring without repeats
def longest_unique(s):
    seen = set()
    l = 0
    best = 0
    for r in range(len(s)):
        while s[r] in seen:         # window invalid -> shrink
            seen.remove(s[l])
            l += 1
        seen.add(s[r])
        best = max(best, r - l + 1)
    return best

print(longest_unique("abcabcbb"))`,
    problems: ([
      { slug: "best-time-to-buy-and-sell-stock", title: "Best Time to Buy and Sell Stock", diff: "Easy", why: "Gentle intro: a window whose left edge is 'best buy so far'." },
      { slug: "longest-substring-without-repeating-characters", title: "Longest Substring Without Repeating Characters", diff: "Medium", why: "The canonical variable window: set from Hashing + shrink-until-valid loop." },
      { slug: "longest-repeating-character-replacement", title: "Longest Repeating Character Replacement", diff: "Medium", why: "Same window, but validity depends on a count map: (len - maxFreq) <= k." },
      { slug: "permutation-in-string", title: "Permutation in String", diff: "Medium", why: "Fixed-size window + frequency compare (Valid Anagram idea applied per window)." },
      { slug: "minimum-window-substring", title: "Minimum Window Substring", diff: "Hard", why: "Everything combined: count maps, expand to satisfy, shrink to minimise." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "stack",
    title: "Stack",
    blurb: "Last-in-first-out: remember unresolved items and resolve them in reverse.",
    theory: `
      <h3>The idea</h3>
      <p>A stack holds things that are <em>waiting for something</em> (a closing bracket, a taller bar, a warmer day).
      When that something arrives, you pop and resolve. Nested structure ⇒ stack.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>Matching/nesting (parentheses, tags, expression parsing).</li>
        <li>"Next greater/smaller element" – use a <b>monotonic stack</b>.</li>
        <li>You need undo / backtrack to the most recent state.</li>
      </ul>
      <h3>Monotonic stack template</h3>
      <p>Keep the stack sorted. For each new x, pop while the top violates the order; popped items just found their answer (x).</p>
      <p><b>Complexity:</b> O(n) – every element is pushed and popped at most once.</p>`,
    template: `# Pattern: monotonic stack - next warmer day
def daily_temperatures(t):
    ans = [0] * len(t)
    stack = []                       # indices waiting for a warmer day
    for i, x in enumerate(t):
        while stack and t[stack[-1]] < x:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans

print(daily_temperatures([73, 74, 75, 71, 69, 72, 76, 73]))`,
    problems: ([
      { slug: "valid-parentheses", title: "Valid Parentheses", diff: "Easy", why: "Pure matching: push openers, pop on closer." },
      { slug: "min-stack", title: "Min Stack", diff: "Medium", why: "Stack design: carry extra info (current min) alongside each element." },
      { slug: "daily-temperatures", title: "Daily Temperatures", diff: "Medium", why: "Intro to the monotonic stack: store indices waiting for a greater value." },
      { slug: "largest-rectangle-in-histogram", title: "Largest Rectangle in Histogram", diff: "Hard", why: "Monotonic stack again, now popping to compute areas. The hardest standard stack question." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    blurb: "Halve the search space whenever you can answer 'which side?'.",
    theory: `
      <h3>The idea</h3>
      <p>If you can look at the middle and decide which half can be thrown away, you get O(log n).
      It works on sorted arrays <b>and</b> on any monotonic yes/no condition ("binary search on the answer").</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>Sorted or rotated-sorted input.</li>
        <li>"Minimum value such that X is possible" (speed, capacity, days) → search the answer range.</li>
      </ul>
      <h3>Safe template</h3>
      <p>Pick one invariant and stick to it. Below: search the smallest index where <code>ok(i)</code> is true.</p>
      <p><b>Complexity:</b> O(log n) iterations × cost of the check.</p>`,
    template: `# Pattern: first index where condition is true (lower bound)
def lower_bound(nums, target):
    l, r = 0, len(nums)             # answer lies in [l, r]
    while l < r:
        m = (l + r) // 2
        if nums[m] >= target:
            r = m                   # m could be the answer
        else:
            l = m + 1
    return l

print(lower_bound([1, 3, 5, 5, 8], 5))`,
    problems: ([
      { slug: "binary-search", title: "Binary Search", diff: "Easy", why: "Master the loop and the boundaries (l, r, mid) first." },
      { slug: "search-a-2d-matrix", title: "Search a 2D Matrix", diff: "Medium", why: "Same search; flatten the matrix with index math (row = m // cols)." },
      { slug: "koko-eating-bananas", title: "Koko Eating Bananas", diff: "Medium", why: "Binary search on the ANSWER (speed) instead of an array index." },
      { slug: "find-minimum-in-rotated-sorted-array", title: "Find Minimum in Rotated Sorted Array", diff: "Medium", why: "Decide the side by comparing mid with the right end; the minimum is the pivot." },
      { slug: "search-in-rotated-sorted-array", title: "Search in Rotated Sorted Array", diff: "Medium", why: "Previous problem + 'which half is sorted?' check to locate the target." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "linked-list",
    title: "Linked List",
    blurb: "Rewire pointers carefully; fast/slow pointers solve most of it.",
    theory: `
      <h3>The idea</h3>
      <p>No random access, so work by pointer manipulation. Draw boxes and arrows before coding. Use a <b>dummy head</b>
      to avoid special-casing the first node.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>Reverse / merge / reorder / remove nodes in place.</li>
        <li>Cycle detection or finding the middle → <b>fast & slow pointers</b>.</li>
        <li>"Nth from the end" → two pointers with a gap of n.</li>
      </ul>
      <p><b>Complexity:</b> O(n) time, O(1) space for the iterative solutions.</p>`,
    template: `# Pattern: reverse a linked list iteratively
class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next

def build(arr):
    head = None
    for x in reversed(arr):
        head = Node(x, head)
    return head

def to_list(h):
    out = []
    while h:
        out.append(h.val)
        h = h.next
    return out

def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next      # save
        cur.next = prev     # flip
        prev = cur          # advance
        cur = nxt
    return prev

print(to_list(reverse(build([1, 2, 3, 4]))))`,
    problems: ([
      { slug: "reverse-linked-list", title: "Reverse Linked List", diff: "Easy", why: "The core pointer-flip. Almost every later problem uses it." },
      { slug: "merge-two-sorted-lists", title: "Merge Two Sorted Lists", diff: "Easy", why: "Introduces the dummy head and walking two lists together." },
      { slug: "linked-list-cycle", title: "Linked List Cycle", diff: "Easy", why: "Fast/slow pointers (Floyd). Unlocks middle-finding next." },
      { slug: "remove-nth-node-from-end-of-list", title: "Remove Nth Node From End of List", diff: "Medium", why: "Two pointers with a fixed gap + dummy head for edge cases." },
      { slug: "reorder-list", title: "Reorder List", diff: "Medium", why: "Combo: fast/slow to find middle + reverse second half + merge." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "trees",
    title: "Trees (DFS & BFS)",
    blurb: "Solve for a node by trusting the answers from its children.",
    theory: `
      <h3>The idea</h3>
      <p>Most tree problems are recursion: <em>"assume the function works for the left and right subtree; combine."</em>
      Decide what each call <b>returns</b> and what (if anything) it <b>passes down</b>.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>Depth, height, diameter, balance → return height from children (post-order).</li>
        <li>Validity with ranges (BST) → pass bounds down (pre-order).</li>
        <li>Level by level → <b>BFS</b> with a queue.</li>
      </ul>
      <p><b>Complexity:</b> O(n) time, O(h) stack space (h = height).</p>`,
    template: `# Pattern: recursion returns a value computed from children
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))

t = TreeNode(3, TreeNode(9), TreeNode(20, TreeNode(15), TreeNode(7)))
print(max_depth(t))`,
    problems: ([
      { slug: "invert-binary-tree", title: "Invert Binary Tree", diff: "Easy", why: "Simplest recursion: swap children, recurse on both." },
      { slug: "maximum-depth-of-binary-tree", title: "Maximum Depth of Binary Tree", diff: "Easy", why: "First time a call RETURNS a value built from its children." },
      { slug: "diameter-of-binary-tree", title: "Diameter of Binary Tree", diff: "Easy", why: "Max Depth + update a global best at each node (return one thing, record another)." },
      { slug: "balanced-binary-tree", title: "Balanced Binary Tree", diff: "Easy", why: "Height again, now using a sentinel (-1) to short-circuit when unbalanced." },
      { slug: "binary-tree-level-order-traversal", title: "Binary Tree Level Order Traversal", diff: "Medium", why: "Switch from DFS to BFS with a queue; process one level per loop." },
      { slug: "lowest-common-ancestor-of-a-binary-search-tree", title: "Lowest Common Ancestor of a BST", diff: "Medium", why: "Use the BST ordering to decide which side to go – no need to visit everything." },
      { slug: "validate-binary-search-tree", title: "Validate Binary Search Tree", diff: "Medium", why: "Pass (low, high) bounds down. Contrast with the 'return up' style above." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "backtracking",
    title: "Backtracking",
    blurb: "Build a solution step by step; undo the step when it fails.",
    theory: `
      <h3>The idea</h3>
      <p>Explore a decision tree: <b>choose → explore → un-choose</b>. Prune branches as soon as they can't lead to a valid answer.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>"Generate all subsets / permutations / combinations / paths".</li>
        <li>Constraints are small (n ≤ ~15–20).</li>
      </ul>
      <h3>Template</h3>
      <p>A recursive <code>dfs(start, path)</code>: record the answer when complete, loop over choices, append, recurse, pop.</p>
      <p><b>Complexity:</b> exponential (e.g. O(2ⁿ) subsets, O(n!) permutations).</p>`,
    template: `# Pattern: choose / explore / un-choose  (all subsets)
def subsets(nums):
    res, path = [], []
    def dfs(i):
        if i == len(nums):
            res.append(path[:])
            return
        path.append(nums[i])    # choose
        dfs(i + 1)              # explore
        path.pop()              # un-choose
        dfs(i + 1)              # skip
    dfs(0)
    return res

print(subsets([1, 2, 3]))`,
    problems: ([
      { slug: "subsets", title: "Subsets", diff: "Medium", why: "Cleanest include/exclude decision tree. Learn choose/explore/un-choose here." },
      { slug: "combination-sum", title: "Combination Sum", diff: "Medium", why: "Subsets + reuse allowed + prune when the running sum exceeds target." },
      { slug: "permutations", title: "Permutations", diff: "Medium", why: "Order matters now: track a 'used' set instead of a start index." },
      { slug: "word-search", title: "Word Search", diff: "Medium", why: "Backtracking on a grid: mark visited, recurse in 4 directions, unmark." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "graphs",
    title: "Graphs (BFS / DFS)",
    blurb: "Trees with cycles: always remember what you've visited.",
    theory: `
      <h3>The idea</h3>
      <p>A tree traversal plus a <code>visited</code> set. Grids are graphs too (neighbors = 4 directions).</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>Connected components / islands → DFS or BFS flood fill.</li>
        <li>Shortest path in unweighted graph → <b>BFS</b>.</li>
        <li>Dependencies / ordering → cycle detection or topological sort.</li>
      </ul>
      <p><b>Complexity:</b> O(V + E) time and space.</p>`,
    template: `# Pattern: grid flood fill with DFS (count islands)
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    def dfs(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"                # mark visited
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
            dfs(r + dr, c + dc)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                dfs(r, c)
                count += 1
    return count

print(num_islands([list("110"), list("010"), list("001")]))`,
    problems: ([
      { slug: "number-of-islands", title: "Number of Islands", diff: "Medium", why: "Flood fill: DFS from Trees/Backtracking, now with a visited mark." },
      { slug: "max-area-of-island", title: "Max Area of Island", diff: "Medium", why: "Same flood fill, but DFS returns the area it covered." },
      { slug: "clone-graph", title: "Clone Graph", diff: "Medium", why: "Graph traversal + a hash map old→new (Hashing returns!)." },
      { slug: "rotting-oranges", title: "Rotting Oranges", diff: "Medium", why: "Multi-source BFS: the level count is the answer (BFS from Trees)." },
      { slug: "course-schedule", title: "Course Schedule", diff: "Medium", why: "Detect a cycle in a directed graph (DFS states or Kahn's topological sort)." },
    ] as Partial<Problem>[]) as Problem[],
  },
  {
    id: "dp",
    title: "Dynamic Programming",
    blurb: "Recursion + memory: never solve the same subproblem twice.",
    theory: `
      <h3>The idea</h3>
      <p>If a recursive solution re-computes the same inputs, cache them (memoization) or fill a table bottom-up (tabulation).
      Define: <b>state</b> (what changes), <b>transition</b> (how states relate), <b>base case</b>.</p>
      <h3>Recognise it when</h3>
      <ul>
        <li>"Count the ways", "min/max cost", "is it possible" with choices at each step.</li>
        <li>Overlapping subproblems and optimal substructure.</li>
      </ul>
      <h3>Process</h3>
      <ol>
        <li>Write the brute-force recursion.</li>
        <li>Add memo → top-down DP.</li>
        <li>Convert to a table; shrink space if only the last few states matter.</li>
      </ol>`,
    template: `# Pattern: 1-D DP - climbing stairs (dp[i] = dp[i-1] + dp[i-2])
def climb(n):
    if n <= 2:
        return n
    a, b = 1, 2
    for i in range(3, n + 1):
        a, b = b, a + b
    return b

print(climb(6))`,
    problems: ([
      { slug: "climbing-stairs", title: "Climbing Stairs", diff: "Easy", why: "Smallest DP: state = step, transition = sum of previous two." },
      { slug: "house-robber", title: "House Robber", diff: "Medium", why: "Same 1-D shape, but each state is a take/skip decision (max)." },
      { slug: "coin-change", title: "Coin Change", diff: "Medium", why: "Min over many transitions per state: dp[a] = 1 + min(dp[a - coin])." },
      { slug: "longest-increasing-subsequence", title: "Longest Increasing Subsequence", diff: "Medium", why: "State depends on ALL earlier indices (O(n²)); later optimise with binary search." },
      { slug: "unique-paths", title: "Unique Paths", diff: "Medium", why: "First 2-D DP: dp[r][c] = dp[r-1][c] + dp[r][c-1]." },
      { slug: "longest-common-subsequence", title: "Longest Common Subsequence", diff: "Medium", why: "2-D DP on two strings: match → diagonal + 1, else best of up/left." },
    ] as Partial<Problem>[]) as Problem[],
  },
];

// The hands-on Linked List track replaces the short placeholder topic.
TOPICS[TOPICS.findIndex((t) => t.id === "linked-list")] = linkedListTopic;

// Give every problem a stable id + url.
TOPICS.forEach((t: Topic) => {
  t.problems.forEach((p: Problem, i: number) => {
    if (!t.custom) p.lc = p.slug;
    if (!p.statement) Object.assign(p, PROBLEM_SPECS[p.slug] ?? TREE_GRAPH_SPECS[p.slug] ?? STATEMENT_ONLY[p.slug] ?? {});
    const more = [...(EXTRA_TESTS[p.slug] ?? []), ...(t.id === "linked-list" ? EXTRA_TESTS_LL[p.slug] ?? [] : [])];
    if (p.spec && more.length) p.spec = { ...p.spec, tests: [...p.spec.tests, ...more] };
    if (p.spec && STRESS_TESTS[p.slug]) p.spec = { ...p.spec, tests: [...p.spec.tests, ...STRESS_TESTS[p.slug]] };   // the large speed tests always come last
    if (p.spec && !p.spec.explain && EXPLANATIONS[p.slug]) p.spec = { ...p.spec, explain: EXPLANATIONS[p.slug] };
    p.id = `${t.id}/${p.slug}`;
    p.url = p.lc ? LC(p.lc) : undefined;
    p.relatedUrl = p.relatedLc ? LC(p.relatedLc) : undefined;
    p.step = i + 1;
    p.topic = t.id;
  });
});

// ───────── LeetCode 75: a plan that reuses problems that already exist in other topics and adds the missing ones.
// An existing problem keeps its own id, so its status, notes and saved code are shared between both places.
const BY_ID = new Map(TOPICS.flatMap((t) => t.problems).map((p) => [p.id, p] as const));
const lc75: Topic = {
  id: "leetcode-75",
  title: "LeetCode 75",
  blurb: "The classic 75-problem interview plan, in the official order, grouped by pattern.",
  theory: `
      <h3>How to use this plan</h3>
      <p>These 75 problems cover almost every pattern that shows up in coding interviews. They are grouped by pattern, and each group builds on the one before, so work through them in order.</p>
      <h3>A routine that works for every problem</h3>
      <ol>
        <li><b>Read slowly.</b> Restate the problem in your own words, then check the examples and constraints.</li>
        <li><b>Write the obvious solution first</b> (brute force). Say its time complexity out loud.</li>
        <li><b>Find the repeated work</b> and name the pattern that removes it: hash map, two pointers, sliding window, prefix sum, stack, heap, binary search, BFS/DFS, or DP.</li>
        <li><b>Test on the built-in cases</b>, then add your own edge cases (empty, single item, duplicates, extremes).</li>
        <li><b>Stuck?</b> Open one hint at a time. Each hint gives a little more, and none gives the code.</li>
      </ol>
      <h3>Good to know</h3>
      <ul>
        <li>Problems that also appear in another topic (for example Reverse Linked List) are the same problem: your progress is shared.</li>
        <li>Problems that start with a class (Trie, Recent Counter, and so on) are tested by calling the methods in order, like on LeetCode.</li>
        <li>Every problem has a LeetCode link, so you can also submit there.</li>
      </ul>`,
  template: `# A fixed-size sliding window: the shape many "subarray of length k" problems share
def best_window(nums, k):
    window = sum(nums[:k])          # sum of the first k items
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]   # slide: add the new item, drop the old one
        best = max(best, window)
    return best

print(best_window([1, 12, -5, -6, 50, 3], 4))   # 51`,
  custom: true,
  problems: LC75_PLAN.map((e, i): Problem => {
    if (e.ref) {
      const orig = BY_ID.get(e.ref);
      if (!orig) throw new Error("LeetCode 75: unknown problem " + e.ref);
      return { ...orig, section: e.section, step: i + 1 };   // same id as the original, so progress is shared
    }
    const d = e.problem!;
    const big = STRESS_TESTS[d.slug];
    return { ...(d as Problem), spec: big && d.spec ? { ...d.spec, tests: [...d.spec.tests, ...big] } : d.spec, id: `leetcode-75/${d.slug}`, lc: d.slug, url: LC(d.slug), relatedUrl: undefined, topic: "leetcode-75", section: e.section, step: i + 1 };
  }),
};
TOPICS.push(lc75);

// A problem that is listed in two topics counts once (the first, original entry wins).
const seenIds = new Set<string>();
export const ALL_PROBLEMS: Problem[] = TOPICS.flatMap((t) => t.problems).filter((p) => (seenIds.has(p.id) ? false : (seenIds.add(p.id), true)));
export const getTopic = (id?: string) => TOPICS.find((t) => t.id === id);
export const getProblem = (id?: string) => ALL_PROBLEMS.find((p) => p.id === id);
