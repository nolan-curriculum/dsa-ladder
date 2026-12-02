import type { Problem } from "./curriculum";

// Problems whose inputs are trees / graphs / class designs. The in-browser runner has no tree or graph
// values yet, so these show the full question and examples but are practised in the editor / on LeetCode.
export const STATEMENT_ONLY: Record<string, Partial<Problem>> = {
  "invert-binary-tree": {
    statement: "Given the root of a binary tree, invert it (swap the left and right child of every node) and return its root.",
    constraints: ["0 <= number of nodes <= 100", "-100 <= Node.val <= 100"],
    examples: [
      { input: "root = [4,2,7,1,3,6,9]", output: "[4,7,2,9,6,3,1]" },
      { input: "root = [2,1,3]", output: "[2,3,1]" },
      { input: "root = []", output: "[]" },
    ],
  },
  "maximum-depth-of-binary-tree": {
    statement: "Given the root of a binary tree, return its maximum depth: the number of nodes along the longest path from the root down to the farthest leaf.",
    constraints: ["0 <= number of nodes <= 10^4", "-100 <= Node.val <= 100"],
    examples: [
      { input: "root = [3,9,20,null,null,15,7]", output: "3" },
      { input: "root = [1,null,2]", output: "2" },
      { input: "root = []", output: "0" },
    ],
  },
  "diameter-of-binary-tree": {
    statement: "Given the root of a binary tree, return the length of its diameter: the number of edges on the longest path between any two nodes. The path may or may not pass through the root.",
    constraints: ["1 <= number of nodes <= 10^4", "-100 <= Node.val <= 100"],
    examples: [
      { input: "root = [1,2,3,4,5]", output: "3", note: "The path 4 → 2 → 1 → 3 (or 5 → 2 → 1 → 3) has 3 edges." },
      { input: "root = [1,2]", output: "1" },
      { input: "root = [1]", output: "0" },
    ],
  },
  "balanced-binary-tree": {
    statement: "Given the root of a binary tree, return true if it is height-balanced: for every node, the heights of its left and right subtrees differ by at most 1.",
    constraints: ["0 <= number of nodes <= 5000", "-10^4 <= Node.val <= 10^4"],
    examples: [
      { input: "root = [3,9,20,null,null,15,7]", output: "true" },
      { input: "root = [1,2,2,3,3,null,null,4,4]", output: "false" },
      { input: "root = []", output: "true" },
    ],
  },
  "binary-tree-level-order-traversal": {
    statement: "Given the root of a binary tree, return the level order traversal of its values: left to right, one list per level, from the root downward.",
    constraints: ["0 <= number of nodes <= 2000", "-1000 <= Node.val <= 1000"],
    examples: [
      { input: "root = [3,9,20,null,null,15,7]", output: "[[3],[9,20],[15,7]]" },
      { input: "root = [1]", output: "[[1]]" },
      { input: "root = []", output: "[]" },
    ],
  },
  "lowest-common-ancestor-of-a-binary-search-tree": {
    statement: "Given a binary search tree and two nodes p and q that are in it, return their lowest common ancestor: the deepest node that has both p and q as descendants (a node counts as a descendant of itself).",
    constraints: ["2 <= number of nodes <= 10^5", "-10^9 <= Node.val <= 10^9", "All Node.val are unique", "p != q, and both exist in the BST"],
    examples: [
      { input: "root = [6,2,8,0,4,7,9,null,null,3,5], p = 2, q = 8", output: "6" },
      { input: "root = [6,2,8,0,4,7,9,null,null,3,5], p = 2, q = 4", output: "2", note: "A node can be its own ancestor." },
      { input: "root = [2,1], p = 2, q = 1", output: "2" },
    ],
  },
  "validate-binary-search-tree": {
    statement: "Given the root of a binary tree, return true if it is a valid binary search tree: every node's left subtree holds only smaller values, its right subtree only larger values, and both subtrees are valid BSTs too.",
    constraints: ["1 <= number of nodes <= 10^4", "-2^31 <= Node.val <= 2^31 - 1"],
    examples: [
      { input: "root = [2,1,3]", output: "true" },
      { input: "root = [5,1,4,null,null,3,6]", output: "false", note: "The root is 5 but its right child is 4." },
      { input: "root = [5,4,6,null,null,3,7]", output: "false", note: "3 sits in the right subtree of 5 but is smaller than 5." },
    ],
  },
  "min-stack": {
    statement: "Design a stack that supports push, pop, top and retrieving the minimum element, all in O(1) time. Implement the MinStack class: MinStack() creates the stack; push(val) pushes val; pop() removes the top element; top() returns the top element; getMin() returns the minimum element currently in the stack.",
    constraints: ["-2^31 <= val <= 2^31 - 1", "pop, top and getMin are only called on a non-empty stack", "At most 3 * 10^4 calls in total"],
    examples: [
      { input: '["MinStack","push","push","push","getMin","pop","top","getMin"]\n[[],[-2],[0],[-3],[],[],[],[]]', output: "[null,null,null,null,-3,null,0,-2]" },
    ],
  },
  "clone-graph": {
    statement: "Given a reference to a node in a connected undirected graph, return a deep copy (clone) of the graph. Each node has an integer val and a list neighbors of its adjacent nodes. No node of the copy may be shared with the original.",
    constraints: ["0 <= number of nodes <= 100", "1 <= Node.val <= 100", "Node.val is unique for each node", "No repeated edges and no self-loops", "The graph is connected"],
    examples: [
      { input: "adjList = [[2,4],[1,3],[2,4],[1,3]]", output: "[[2,4],[1,3],[2,4],[1,3]]", note: "4 nodes: 1 is linked to 2 and 4, 2 to 1 and 3, and so on. The copy has the same shape but brand-new nodes." },
      { input: "adjList = [[]]", output: "[[]]", note: "A single node with no neighbours." },
      { input: "adjList = []", output: "[]", note: "An empty graph." },
    ],
  },
};
