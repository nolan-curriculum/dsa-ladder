import type { Lang } from "../lib/runner";
import { argSlots, describe, paramDocs, returnDoc, pySignature, jsSignature } from "../lib/spec";
import type { Problem, Topic } from "./curriculum";

export const JS_TEMPLATES: Record<string, string> = {
  "leetcode-75": `// A fixed-size sliding window: the shape many "subarray of length k" problems share
function bestWindow(nums, k) {
  let window = nums.slice(0, k).reduce((a, b) => a + b, 0); // sum of the first k items
  let best = window;
  for (let i = k; i < nums.length; i++) {
    window += nums[i] - nums[i - k]; // slide: add the new item, drop the old one
    best = Math.max(best, window);
  }
  return best;
}

console.log(bestWindow([1, 12, -5, -6, 50, 3], 4)); // 51
`,
  "arrays-hashing": `// Pattern: complement lookup with a hash map
function twoSum(nums, target) {
  const seen = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}

console.log(twoSum([2, 7, 11, 15], 9));`,
  "two-pointers": `// Pattern: opposite-end pointers on a sorted array
function twoSumSorted(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l < r) {
    const s = nums[l] + nums[r];
    if (s === target) return [l, r];
    if (s < target) l++; // need a bigger sum
    else r--;            // need a smaller sum
  }
  return [];
}

console.log(twoSumSorted([1, 3, 4, 6, 9], 10));`,
  "sliding-window": `// Pattern: variable window - longest substring without repeats
function longestUnique(s) {
  const seen = new Set();
  let l = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    while (seen.has(s[r])) { // window invalid -> shrink
      seen.delete(s[l]);
      l++;
    }
    seen.add(s[r]);
    best = Math.max(best, r - l + 1);
  }
  return best;
}

console.log(longestUnique("abcabcbb"));`,
  stack: `// Pattern: monotonic stack - next warmer day
function dailyTemperatures(t) {
  const ans = new Array(t.length).fill(0);
  const stack = []; // indices waiting for a warmer day
  for (let i = 0; i < t.length; i++) {
    while (stack.length && t[stack[stack.length - 1]] < t[i]) {
      const j = stack.pop();
      ans[j] = i - j;
    }
    stack.push(i);
  }
  return ans;
}

console.log(dailyTemperatures([73, 74, 75, 71, 69, 72, 76, 73]));`,
  "binary-search": `// Pattern: first index where condition is true (lower bound)
function lowerBound(nums, target) {
  let l = 0, r = nums.length; // answer lies in [l, r]
  while (l < r) {
    const m = Math.floor((l + r) / 2);
    if (nums[m] >= target) r = m; // m could be the answer
    else l = m + 1;
  }
  return l;
}

console.log(lowerBound([1, 3, 5, 5, 8], 5));`,
  "linked-list": `// Pattern: reverse a linked list iteratively
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (arr) => arr.reduceRight((next, v) => new ListNode(v, next), null);
const toArray = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

function reverse(head) {
  let prev = null, cur = head;
  while (cur) {
    const nxt = cur.next; // save
    cur.next = prev;      // flip
    prev = cur;           // advance
    cur = nxt;
  }
  return prev;
}

console.log(toArray(reverse(build([1, 2, 3, 4]))));`,
  trees: `// Pattern: recursion returns a value computed from children
class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
}

function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}

const t = new TreeNode(3, new TreeNode(9), new TreeNode(20, new TreeNode(15), new TreeNode(7)));
console.log(maxDepth(t));`,
  backtracking: `// Pattern: choose / explore / un-choose (all subsets)
function subsets(nums) {
  const res = [], path = [];
  function dfs(i) {
    if (i === nums.length) { res.push([...path]); return; }
    path.push(nums[i]); // choose
    dfs(i + 1);         // explore
    path.pop();         // un-choose
    dfs(i + 1);         // skip
  }
  dfs(0);
  return res;
}

console.log(subsets([1, 2, 3]));`,
  graphs: `// Pattern: grid flood fill with DFS (count islands)
function numIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0"; // mark visited
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dfs(r + dr, c + dc);
  }
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") { dfs(r, c); count++; }
  return count;
}

console.log(numIslands([["1","1","0"],["0","1","0"],["0","0","1"]]));`,
  dp: `// Pattern: 1-D DP - climbing stairs (dp[i] = dp[i-1] + dp[i-2])
function climb(n) {
  if (n <= 2) return n;
  let a = 1, b = 2;
  for (let i = 3; i <= n; i++) [a, b] = [b, a + b];
  return b;
}

console.log(climb(6));`,
};

export const FREE_PY = `# Free-form Python. Press "Dry run" to step through it.
nums = [3, 1, 2]
total = 0
for x in nums:
    total += x
print(total)
`;
export const FREE_JS = `// Free-form JavaScript. Press "Dry run" to step through it.
const nums = [3, 1, 2];
let total = 0;
for (const x of nums) {
  total += x;
}
console.log(total);
`;

export const templateFor = (t: Topic, lang: Lang) => (lang === "python" ? t.template : JS_TEMPLATES[t.id] ?? t.template);

const JS_STARTERS: Record<string, string> = {
  "two-sum": `function twoSum(nums, target) {
  // TODO: one pass, hash map value -> index
}

console.log(twoSum([2, 7, 11, 15], 9)); // expect [0, 1]
`,
};
export const starterFor = (p: Problem, lang: Lang) => {
  if (p.spec?.check === "design" && p.spec.starter) return lang === "python" ? p.spec.starter.py : p.spec.starter.js;
  if (p.spec) {
    const doc = p.statement ?? p.title;
    const js = lang === "javascript";
    const params = paramDocs(p.spec, js), ret = returnDoc(p.spec, js);
    // a worked example in the comment, so every input (including which node is given) is explicit
    const t0 = p.spec.tests[0], slots = argSlots(p.spec, js);
    const isF = (t?: string) => !!t?.includes("float");
    const exLines = [...t0.args.map((a, i) => `${slots[i].names.join(", ")} = ${describe(a, isF(p.spec!.ptypes?.[slots[i].names[0]?.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase())]))}`), `${p.spec.check === "head" ? "list after" : "output"} = ${describe(t0.expected, isF(p.spec.rtype))}`];
    if (!js) {
      const args = params.map((x) => `        ${x.name}: ${x.desc}`).join("\n");
      return `from typing import List, Optional\n\n\n${pySignature(p.spec.fn, p.spec)}\n    """\n    ${doc}\n\n    Args:\n${args}\n\n    Returns:\n        ${ret.desc}\n\n    Example:\n${exLines.map((l) => `        ${l}`).join("\n")}\n    """\n    pass\n`;
    }
    const tags = params.map((x) => ` * @param {${x.type}} ${x.name} - ${x.desc}`).join("\n");
    return `/**\n * ${doc}\n *\n${tags}\n * @return {${ret.type}} ${ret.desc}\n *\n * @example\n${exLines.map((l) => ` * ${l}`).join("\n")}\n */\n${jsSignature(p.spec.fn, p.spec)} {\n  \n}\n`;
  }
  return lang === "python"
    ? p.starter ?? `# ${p.title}\n# Write your solution, add a test call at the bottom, then press Dry run.\n\ndef solve():\n    pass\n\nprint(solve())\n`
    : JS_STARTERS[p.slug] ?? `// ${p.title}\n// Write your solution, add a test call at the bottom, then press Dry run.\n\nfunction solve() {\n\n}\n\nconsole.log(solve());\n`;
};
