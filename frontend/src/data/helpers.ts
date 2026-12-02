import type { Lang } from "../lib/runner";

export interface Helper { sig: string; doc: string }
export const HELPERS: Record<Lang, Helper[]> = {
  python: [
    { sig: "ListNode(val, next=None)", doc: "singly linked node" },
    { sig: "DListNode(val, prev=None, next=None)", doc: "doubly linked node" },
    { sig: "RandomNode(val, next, random)", doc: "node with a random pointer" },
    { sig: "FlatNode(val, next, bottom)", doc: "node with a bottom pointer" },
    { sig: "build_list([1, 2, 3])", doc: "array to singly list, returns head" },
    { sig: "to_list(head)", doc: "list to array of values" },
    { sig: "print_list(head)", doc: "prints 1 -> 2 -> None" },
    { sig: "build_dlist([1, 2, 3])", doc: "array to doubly list" },
    { sig: "to_dlist(head) / print_dlist(head)", doc: "doubly list to array / print" },
    { sig: "node_at(head, i)", doc: "node at index i (0-based)" },
  ],
  javascript: [
    { sig: "new ListNode(val, next = null)", doc: "singly linked node" },
    { sig: "new DListNode(val, prev, next)", doc: "doubly linked node" },
    { sig: "new RandomNode(val, next, random)", doc: "node with a random pointer" },
    { sig: "new FlatNode(val, next, bottom)", doc: "node with a bottom pointer" },
    { sig: "buildList([1, 2, 3])", doc: "array to singly list, returns head" },
    { sig: "toList(head)", doc: "list to array of values" },
    { sig: "printList(head)", doc: "logs 1 -> 2 -> null" },
    { sig: "buildDList([1, 2, 3])", doc: "array to doubly list" },
    { sig: "toDList(head) / printDList(head)", doc: "doubly list to array / print" },
    { sig: "nodeAt(head, i)", doc: "node at index i (0-based)" },
  ],
};

const TREE: Record<Lang, Helper[]> = {
  python: [
    { sig: "TreeNode(val, left=None, right=None)", doc: "binary tree node" },
    { sig: "build_tree([3, 9, 20, None, None, 15, 7])", doc: "level-order list to tree, returns root" },
    { sig: "tree_to_list(root)", doc: "tree to level-order list" },
    { sig: "print_tree(root)", doc: "prints the level-order list" },
  ],
  javascript: [
    { sig: "new TreeNode(val, left = null, right = null)", doc: "binary tree node" },
    { sig: "buildTree([3, 9, 20, null, null, 15, 7])", doc: "level-order array to tree, returns root" },
    { sig: "treeToList(root)", doc: "tree to level-order array" },
    { sig: "printTree(root)", doc: "logs the level-order array" },
  ],
};
const GRAPH: Record<Lang, Helper[]> = {
  python: [
    { sig: "Node(val, neighbors=None)", doc: "graph node" },
    { sig: "build_graph([[2, 4], [1, 3], [2, 4], [1, 3]])", doc: "adjacency list to graph, returns node 1" },
    { sig: "graph_to_adj(node)", doc: "graph to adjacency list" },
  ],
  javascript: [
    { sig: "new Node(val, neighbors = [])", doc: "graph node" },
    { sig: "buildGraph([[2, 4], [1, 3], [2, 4], [1, 3]])", doc: "adjacency list to graph, returns node 1" },
    { sig: "graphToAdj(node)", doc: "graph to adjacency list" },
  ],
};
/** Helpers worth listing for a topic: linked lists for the Linked List track, trees for Trees, and so on. Other topics only use plain values. */
export const helpersFor = (topic: string, lang: Lang, slug?: string): Helper[] =>
  topic === "linked-list" ? HELPERS[lang] : topic === "trees" ? TREE[lang] : topic === "graphs" && slug === "clone-graph" ? GRAPH[lang] : [];
