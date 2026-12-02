import type { Difficulty, Problem, Topic } from "./curriculum";

// ── tagged test values (decoded into real nodes by public/prelude.py and src/lib/prelude.js) ──
const ll = (a: number[]) => ({ ll: a });
const dl = (a: number[]) => ({ dl: a });
const node = (vals: number[], idx: number) => ({ node: { vals, idx } });
const dlnode = (vals: number[], idx: number) => ({ dlnode: { vals, idx } });
const cyc = (vals: number[], pos: number) => ({ cyc: { vals, pos } });
const nv = (v: number | null) => ({ nodeval: v });

type Test = { args: unknown[]; expected: unknown };
const t = (args: unknown[], expected: unknown): Test => ({ args, expected });

interface Opts { lc?: string; relatedLc?: string; premium?: boolean; check?: "head"; cons?: string[] }
const S = {
  single: "Fundamentals (Single LL)",
  doubly: "Fundamentals (Doubly LL)",
  logic: "Logic Building",
  medium: "FAQs (Medium)",
  hard: "FAQs (Hard)",
  bonus: "More practice",
};


// What each parameter means (shown under "Function" and in the starter's docstring).
const PD: Record<string, Record<string, string>> = {
  array_to_ll: { arr: "the values, in order" },
  delete_first_occurrence: { x: "delete the first node holding this value" },
  insert_after_value: { x: "insert after the first node holding this value", val: "the value of the new node" },
  delete_node: { node: "the node to delete (you are not given the head)" },
  delete_kth: { k: "1-based position of the node to delete" },
  delete_value: { x: "delete every node whose value equals x" },
  insert_at_head: { val: "the value of the new node" },
  insert_at_tail: { val: "the value of the new node" },
  insert_at_kth: { k: "1-based position the new node must end up at", val: "the value of the new node" },
  insert_before_value: { x: "insert before the first node holding this value", val: "the value of the new node" },
  search: { x: "the value to look for" },
  delete_value_dll: { x: "delete the first node holding this value" },
  insert_at_tail_dll: { val: "the value of the new node" },
  array_to_dll: { arr: "the values, in order" },
  delete_kth_dll: { k: "1-based position of the node to delete" },
  remove_node: { node: "the node to remove (it belongs to the list)" },
  insert_before_head: { val: "the value of the new node" },
  insert_before_tail: { val: "the value of the new node" },
  insert_before_kth: { k: "1-based position the new node must end up at", val: "the value of the new node" },
  insert_before_node: { node: "insert the new node directly before this node", val: "the value of the new node" },
  add_two_numbers: { l1: "first number, one digit per node, least significant digit first", l2: "second number, same format" },
  sort_012: { head: "head of a list that only contains 0, 1 and 2" },
  remove_nth_from_end: { n: "remove the nth node counted from the END (n = 1 is the last node)" },
  add_one: { head: "the number, one digit per node, most significant digit first" },
  get_intersection_node: { head_a: "head of list A", head_b: "head of list B" },
  reverse_k_group: { k: "group size" },
  rotate_right: { k: "how many places to rotate to the right" },
  merge_two_lists: { list1: "head of the first sorted list", list2: "head of the second sorted list" },
};

const RD: Record<string, string> = {
  array_to_ll: "head of the new list (None / null for an empty array)",
  array_to_dll: "head of the new list (None / null for an empty array)",
  traverse: "the values in list order",
  traverse_backward: "the values from the tail back to the head",
  length: "the number of nodes",
  search: "True if x is in the list, otherwise False",
  is_palindrome: "True if the list reads the same both ways",
  has_cycle: "True if the list contains a cycle",
  count_nodes_in_loop: "the number of nodes inside the cycle (0 if there is none)",
  middle_node: "the middle node itself (the example shows the list that starts at that node)",
  detect_cycle: "the node where the cycle begins, the node itself (None / null if no cycle)",
  get_intersection_node: "the first shared node, the node itself (None / null if the lists never meet)",
  flatten_list: "head of the single sorted list, linked through bottom",
  copy_random_list: "head of the deep copy (all new nodes)",
};

const problems: Partial<Problem>[] = [];
function P(section: string, slug: string, title: string, diff: Difficulty, why: string, statement: string,
  fn: string, params: string, tests: Test[], o: Opts = {}) {
  problems.push({
    slug: o.lc ?? slug, title, diff, why, statement, section,
    lc: o.lc, relatedLc: o.relatedLc, premium: o.premium, constraints: o.cons,
    spec: { fn, params, check: o.check, tests, pdesc: PD[fn], rdesc: RD[fn] },
  });
}

// ───────────────────────── Fundamentals (Single LL) ─────────────────────────
P(S.single, "intro-singly-linked-list", "Introduction to Singly LinkedList", "Easy",
  "Everything starts here: a node holds a value and a pointer, and a list is just its head.",
  "Build a singly linked list from an array using ListNode(val, next) and return its head. Do it by hand (don't call build_list). An empty array gives None.",
  "array_to_ll", "arr", [t([[1, 2, 3, 4]], ll([1, 2, 3, 4])), t([[7]], ll([7])), t([[]], ll([]))]);

P(S.single, "traversal-in-linked-list", "Traversal in Linked List", "Easy",
  "Now that you can build a list, learn the one loop you'll reuse everywhere: walk with a pointer until it's None.",
  "Return all values of the list, in order, as an array.",
  "traverse", "head", [t([ll([3, 1, 4])], [3, 1, 4]), t([ll([9])], [9]), t([ll([])], [])]);

P(S.single, "deletion-in-linked-list", "Deletion in Linked List", "Easy",
  "The core idea of deletion: you must stand on the node BEFORE the one to remove, then skip over it.",
  "Delete the first node whose value equals x and return the head. If x does not appear, return the list unchanged.",
  "delete_first_occurrence", "head, x",
  [t([ll([1, 2, 3, 2]), 2], ll([1, 3, 2])), t([ll([4, 5, 1, 9]), 5], ll([4, 1, 9])), t([ll([1]), 1], ll([])), t([ll([1, 2]), 7], ll([1, 2])), t([ll([]), 3], ll([])), t([ll([5, 5]), 5], ll([5]))]);

P(S.single, "insertion-in-linked-list", "Insertion in Linked List", "Easy",
  "The mirror of deletion: find the node, then rewire two pointers in the right order (new.next first, then node.next).",
  "Insert a new node holding val directly after the first node whose value equals x, and return the head. If x does not appear, return the list unchanged.",
  "insert_after_value", "head, x, val",
  [t([ll([1, 2, 3]), 2, 9], ll([1, 2, 9, 3])), t([ll([1, 2, 3]), 3, 9], ll([1, 2, 3, 9])), t([ll([1]), 1, 5], ll([1, 5])), t([ll([1, 2]), 7, 9], ll([1, 2])), t([ll([]), 1, 9], ll([]))]);

P(S.single, "deletion-of-the-head-of-ll", "Deletion of the head of LL", "Easy",
  "The head is the special case: there is no previous node, so the answer is simply head.next.",
  "Delete the first node and return the new head. An empty list stays empty.",
  "delete_head", "head", [t([ll([1, 2, 3])], ll([2, 3])), t([ll([1])], ll([])), t([ll([])], ll([]))]);

P(S.single, "deletion-of-the-tail-of-linked-list", "Deletion of the tail of Linked List", "Easy",
  "Stop one node early: you need the node BEFORE the tail to cut it off. Watch the single-node case.",
  "Delete the last node and return the head.",
  "delete_tail", "head", [t([ll([1, 2, 3])], ll([1, 2])), t([ll([4, 5])], ll([4])), t([ll([1])], ll([])), t([ll([])], ll([]))]);

P(S.single, "deletion-of-the-kth-element-of-linked-list", "Deletion of the Kth element of Linked List", "Easy",
  "Head and tail deletion generalised: walk to the (k-1)th node and skip over the kth.",
  "Delete the kth node (1-indexed) and return the head. If k is larger than the length, return the list unchanged.",
  "delete_kth", "head, k",
  [t([ll([1, 2, 3, 4]), 3], ll([1, 2, 4])), t([ll([1, 2, 3, 4]), 1], ll([2, 3, 4])), t([ll([1, 2, 3]), 4], ll([1, 2, 3])), t([ll([1]), 1], ll([]))],
  { cons: ["0 <= number of nodes <= 10^4", "k >= 1 (k can exceed the length)"] });

P(S.single, "delete-the-element-with-value-x", "Delete the element with value X", "Easy",
  "Same walk, but you stop on a value instead of a position. Removing the head repeatedly is the trap: a dummy node fixes it.",
  "Delete every node whose value equals x and return the head.",
  "delete_value", "head, x",
  [t([ll([1, 2, 6, 3, 4, 5, 6]), 6], ll([1, 2, 3, 4, 5])), t([ll([]), 1], ll([])), t([ll([7, 7, 7, 7]), 7], ll([])), t([ll([1, 2, 3]), 9], ll([1, 2, 3]))],
  { lc: "remove-linked-list-elements", cons: ["0 <= number of nodes <= 10^4", "1 <= Node.val <= 50", "0 <= x <= 50"] });

P(S.single, "insertion-at-the-head-of-linked-list", "Insertion at the head of Linked List", "Easy",
  "The cheapest insert: the new node points at the old head and becomes the head.",
  "Insert val at the front and return the new head.",
  "insert_at_head", "head, val", [t([ll([1, 2]), 0], ll([0, 1, 2])), t([ll([]), 5], ll([5]))]);

P(S.single, "insertion-at-the-tail-of-linked-list", "Insertion at the tail of Linked List", "Easy",
  "Walk to the last node and attach. The empty list is the edge case.",
  "Insert val at the end and return the head.",
  "insert_at_tail", "head, val", [t([ll([1, 2]), 3], ll([1, 2, 3])), t([ll([]), 5], ll([5])), t([ll([4]), 5], ll([4, 5]))]);

P(S.single, "insertion-at-the-kth-position-of-linked-list", "Insertion at the Kth position of Linked List", "Easy",
  "Head and tail inserts are special cases of this: stop at the (k-1)th node and splice in.",
  "Insert val so it becomes the kth node (1-indexed) and return the head. k may equal length + 1 (append). If k is beyond that, leave the list unchanged.",
  "insert_at_kth", "head, k, val",
  [t([ll([1, 2, 4]), 3, 3], ll([1, 2, 3, 4])), t([ll([1, 2]), 1, 0], ll([0, 1, 2])), t([ll([1, 2]), 3, 9], ll([1, 2, 9])), t([ll([1, 2]), 5, 9], ll([1, 2])), t([ll([]), 1, 7], ll([7]))],
  { cons: ["0 <= number of nodes <= 10^4", "k >= 1", "k > length + 1 means no change"] });

P(S.single, "insertion-before-the-value-x-in-linked-list", "Insertion before the value X in Linked List", "Easy",
  "Same splice, but you find the position by value. Stop one node BEFORE the match.",
  "Insert val before the first node whose value is x and return the head. If x is not present, leave the list unchanged.",
  "insert_before_value", "head, x, val",
  [t([ll([1, 2, 3]), 2, 9], ll([1, 9, 2, 3])), t([ll([1, 2]), 1, 0], ll([0, 1, 2])), t([ll([1, 2]), 5, 9], ll([1, 2])), t([ll([]), 1, 9], ll([]))]);

P(S.single, "find-the-length-of-the-linked-list", "Find the length of the Linked List", "Easy",
  "A plain traversal that counts. You'll need the length later (rotate, remove nth from end).",
  "Return the number of nodes.",
  "length", "head", [t([ll([1, 2, 3])], 3), t([ll([])], 0), t([ll([5])], 1)]);

P(S.single, "search-in-linked-list", "Search in Linked List", "Easy",
  "Traversal with an early exit. Linked lists have no random access, so search is always O(n).",
  "Return True if x appears in the list, otherwise False.",
  "search", "head, x", [t([ll([1, 2, 3]), 3], true), t([ll([1, 2, 3]), 5], false), t([ll([]), 1], false)]);

// ───────────────────────── Fundamentals (Doubly LL) ─────────────────────────
P(S.doubly, "introduction-to-doubly-ll", "Introduction to Doubly LL", "Easy",
  "Same node idea as before, plus a prev pointer so you can walk backwards.",
  "You get the head of a doubly linked list. Return the values from the tail back to the head. (Walk to the tail first, then follow prev.)",
  "traverse_backward", "head", [t([dl([1, 2, 3])], [3, 2, 1]), t([dl([5])], [5]), t([dl([])], [])]);

P(S.doubly, "deletion-in-doubly-ll", "Deletion in Doubly LL", "Easy",
  "Deleting in a DLL means fixing TWO links: the previous node's next and the next node's prev.",
  "Delete the first node whose value is x and return the head. If x is not present, leave the list unchanged.",
  "delete_value_dll", "head, x",
  [t([dl([1, 2, 3]), 2], dl([1, 3])), t([dl([1, 2]), 1], dl([2])), t([dl([1]), 1], dl([])), t([dl([1, 2]), 5], dl([1, 2]))]);

P(S.doubly, "insertion-in-dll", "Insertion in DLL", "Easy",
  "Inserting also touches two links. Set the new node's own pointers first, then the neighbours'.",
  "Append a node with value val at the end and return the head.",
  "insert_at_tail_dll", "head, val", [t([dl([1, 2]), 3], dl([1, 2, 3])), t([dl([]), 4], dl([4]))]);

P(S.doubly, "convert-array-to-doubly-linked-list", "Convert Array to Doubly Linked List", "Easy",
  "Build a DLL: keep a tail pointer and link each new node both ways.",
  "Build a doubly linked list from an array using DListNode(val, prev, next) and return the head. Don't call build_dlist.",
  "array_to_dll", "arr", [t([[1, 2, 3]], dl([1, 2, 3])), t([[9]], dl([9])), t([[]], dl([]))]);

P(S.doubly, "delete-tail-of-doubly-linked-list", "Delete Tail of Doubly Linked List", "Easy",
  "Because every node knows its prev, you can reach the new tail from the old one.",
  "Delete the last node and return the head.",
  "delete_tail_dll", "head", [t([dl([1, 2, 3])], dl([1, 2])), t([dl([1])], dl([])), t([dl([])], dl([]))]);

P(S.doubly, "delete-kth-element-of-doubly-linked-list", "Delete Kth Element of Doubly Linked List", "Easy",
  "Head, tail and middle deletion in one function. Branch on whether prev / next exist.",
  "Delete the kth node (1-indexed) and return the head. If k is out of range, return the list unchanged.",
  "delete_kth_dll", "head, k",
  [t([dl([1, 2, 3, 4]), 2], dl([1, 3, 4])), t([dl([1, 2, 3]), 1], dl([2, 3])), t([dl([1, 2, 3]), 3], dl([1, 2])), t([dl([1, 2]), 5], dl([1, 2]))]);

P(S.doubly, "removing-given-node-in-doubly-linked-list", "Removing given node in Doubly Linked List", "Easy",
  "With a prev pointer you don't have to search for the predecessor: you already hold the node, so unlink it directly.",
  "You get the head and a node that is in the list. Remove that node and return the head.",
  "remove_node", "head, node",
  [t([dlnode([1, 2, 3, 4], 2)], dl([1, 2, 4])), t([dlnode([1, 2, 3, 4], 0)], dl([2, 3, 4])), t([dlnode([1, 2, 3, 4], 3)], dl([1, 2, 3])), t([dlnode([9], 0)], dl([]))]);

P(S.doubly, "insert-node-before-head-in-doubly-linked-list", "Insert node before head in Doubly Linked List", "Easy",
  "The new head's next is the old head, and the old head's prev must point back at it.",
  "Insert val before the head and return the new head.",
  "insert_before_head", "head, val", [t([dl([2, 3]), 1], dl([1, 2, 3])), t([dl([]), 5], dl([5]))]);

P(S.doubly, "insert-node-before-tail-in-doubly-linked-list", "Insert node before tail in Doubly Linked List", "Easy",
  "Insert between the tail's prev and the tail. A one-node list means the new node becomes the head.",
  "Insert val immediately before the tail and return the head. For a one-node list the new node becomes the head. For an empty list it becomes the only node.",
  "insert_before_tail", "head, val", [t([dl([1, 2, 3]), 9], dl([1, 2, 9, 3])), t([dl([1]), 9], dl([9, 1])), t([dl([]), 9], dl([9]))]);

P(S.doubly, "insert-node-before-kth-node-in-doubly-linked-list", "Insert node before (kth node) in Doubly Linked List", "Easy",
  "Generalises the last two: find the kth node, then insert between it and its prev.",
  "Insert val so it sits before the kth node (1-indexed), i.e. it becomes the new kth node. Return the head. If k is out of range, leave the list unchanged.",
  "insert_before_kth", "head, k, val",
  [t([dl([1, 2, 3]), 2, 9], dl([1, 9, 2, 3])), t([dl([1, 2, 3]), 1, 9], dl([9, 1, 2, 3])), t([dl([1, 2, 3]), 4, 9], dl([1, 2, 3]))]);

P(S.doubly, "insert-before-given-node-in-doubly-linked-list", "Insert before given node in Doubly Linked List", "Easy",
  "When you already hold the node, the insert is O(1) because prev gives you the left neighbour.",
  "You get the head and a node in the list. Insert val directly before that node and return the head.",
  "insert_before_node", "head, node, val",
  [t([dlnode([1, 2, 3], 1), 9], dl([1, 9, 2, 3])), t([dlnode([1, 2, 3], 0), 9], dl([9, 1, 2, 3])), t([dlnode([1, 2, 3], 2), 9], dl([1, 2, 9, 3]))]);

P(S.doubly, "delete-head-of-doubly-linked-list", "Delete head of Doubly Linked List", "Easy",
  "Remember to clear the new head's prev, or it keeps pointing at a deleted node.",
  "Delete the head and return the new head.",
  "delete_head_dll", "head", [t([dl([1, 2, 3])], dl([2, 3])), t([dl([1])], dl([])), t([dl([])], dl([]))]);

P(S.doubly, "reverse-a-doubly-linked-list", "Reverse a Doubly Linked List", "Easy",
  "Reversal in a DLL is a swap of prev and next on every node. Your first taste of in-place reversal.",
  "Reverse the list in place and return the new head. prev and next pointers must both be correct afterwards.",
  "reverse_dll", "head", [t([dl([1, 2, 3])], dl([3, 2, 1])), t([dl([1, 2])], dl([2, 1])), t([dl([1])], dl([1])), t([dl([])], dl([]))]);

// ───────────────────────── Logic Building ─────────────────────────
P(S.logic, "add-two-numbers", "Add two numbers in Linked List", "Medium",
  "Traversal with state: walk two lists at once, carrying the overflow, and build a new list as you go.",
  "Two non-empty lists hold two non-negative integers, digits stored in reverse order (one digit per node). Return their sum as a list in the same format.",
  "add_two_numbers", "l1, l2",
  [t([ll([2, 4, 3]), ll([5, 6, 4])], ll([7, 0, 8])), t([ll([0]), ll([0])], ll([0])), t([ll([9, 9, 9, 9, 9, 9, 9]), ll([9, 9, 9, 9])], ll([8, 9, 9, 9, 0, 0, 0, 1]))],
  { lc: "add-two-numbers", cons: ["1 <= number of nodes in each list <= 100", "0 <= Node.val <= 9", "No leading zeros, except the number 0 itself."] });

P(S.logic, "odd-even-linked-list", "Segregate odd and even nodes in Linked List", "Medium",
  "Pointer rewiring without extra memory: keep two chains and stitch them together at the end.",
  "Group all nodes at odd positions (1st, 3rd, ...) followed by those at even positions, keeping the relative order inside each group. Positions, not values. O(1) extra space.",
  "odd_even_list", "head",
  [t([ll([1, 2, 3, 4, 5])], ll([1, 3, 5, 2, 4])), t([ll([2, 1, 3, 5, 6, 4, 7])], ll([2, 3, 6, 7, 1, 5, 4])), t([ll([1, 2])], ll([1, 2])), t([ll([1])], ll([1])), t([ll([])], ll([]))],
  { lc: "odd-even-linked-list", cons: ["0 <= number of nodes <= 10^4", "-10^6 <= Node.val <= 10^6", "Use O(1) extra space and O(n) time."] });

P(S.logic, "sort-a-linked-list-of-0s-1s-and-2s", "Sort a Linked List of 0's 1's and 2's", "Medium",
  "When values come from a tiny set you don't need a real sort: count them, or do three-way bucketing.",
  "The list contains only 0s, 1s and 2s. Sort it in ascending order and return the head.",
  "sort_012", "head",
  [t([ll([1, 0, 2, 1, 0])], ll([0, 0, 1, 1, 2])), t([ll([2, 2, 0])], ll([0, 2, 2])), t([ll([1])], ll([1])), t([ll([])], ll([]))],
  { cons: ["0 <= number of nodes <= 10^4", "Node.val is 0, 1 or 2"] });

P(S.logic, "remove-nth-node-from-end-of-list", "Remove Nth node from the back of the LL", "Medium",
  "Two pointers with a fixed gap. Advance the fast pointer n steps, then move both until fast reaches the end.",
  "Remove the nth node from the END of the list and return the head. One pass.",
  "remove_nth_from_end", "head, n",
  [t([ll([1, 2, 3, 4, 5]), 2], ll([1, 2, 3, 5])), t([ll([1]), 1], ll([])), t([ll([1, 2]), 1], ll([1])), t([ll([1, 2]), 2], ll([2]))],
  { lc: "remove-nth-node-from-end-of-list", cons: ["1 <= number of nodes <= 30", "1 <= n <= number of nodes"] });

P(S.logic, "reverse-linked-list", "Reverse a LL", "Easy",
  "You practised reversal on a DLL. On a singly list you keep three pointers: prev, cur, next. This is the building block for palindrome, k-group and reorder.",
  "Reverse the singly linked list and return the new head.",
  "reverse_list", "head",
  [t([ll([1, 2, 3, 4, 5])], ll([5, 4, 3, 2, 1])), t([ll([1, 2])], ll([2, 1])), t([ll([1])], ll([1])), t([ll([])], ll([]))],
  { lc: "reverse-linked-list" });

// ───────────────────────── FAQs (Medium) ─────────────────────────
P(S.medium, "add-one-to-a-number-represented-by-ll", "Add one to a number represented by LL", "Medium",
  "Reverse + carry, then reverse back. Combines the last two sections. (The other way is recursion.)",
  "The list holds a non-negative integer, most significant digit first. Add one to it and return the head. 9 -> 9 -> 9 becomes 1 -> 0 -> 0 -> 0.",
  "add_one", "head",
  [t([ll([1, 2, 3])], ll([1, 2, 4])), t([ll([9, 9, 9])], ll([1, 0, 0, 0])), t([ll([0])], ll([1])), t([ll([1, 9])], ll([2, 0]))],
  { lc: "plus-one-linked-list", premium: true, cons: ["1 <= number of nodes <= 100", "0 <= Node.val <= 9", "The number has no leading zero except 0 itself."] });

P(S.medium, "middle-of-the-linked-list", "Find Middle of Linked List", "Easy",
  "First use of slow/fast pointers: when fast reaches the end, slow is in the middle. You'll reuse this constantly.",
  "Return the middle node. If there are two middle nodes, return the second one. (The result is checked by the list that starts at your returned node.)",
  "middle_node", "head",
  [t([ll([1, 2, 3, 4, 5])], ll([3, 4, 5])), t([ll([1, 2, 3, 4, 5, 6])], ll([4, 5, 6])), t([ll([1])], ll([1])), t([ll([1, 2])], ll([2]))],
  { lc: "middle-of-the-linked-list", cons: ["1 <= number of nodes <= 100", "1 <= Node.val <= 100"] });

P(S.medium, "delete-the-middle-node-of-a-linked-list", "Delete the middle node in LL", "Medium",
  "Find-the-middle again, but now you must stop one step before it so you can unlink it.",
  "Delete the middle node (the one at index floor(n / 2), 0-indexed) and return the head.",
  "delete_middle", "head",
  [t([ll([1, 3, 4, 7, 1, 2, 6])], ll([1, 3, 4, 1, 2, 6])), t([ll([1, 2, 3, 4])], ll([1, 2, 4])), t([ll([2, 1])], ll([2])), t([ll([1])], ll([]))],
  { lc: "delete-the-middle-node-of-a-linked-list", cons: ["1 <= number of nodes <= 10^5", "1 <= Node.val <= 10^5"] });

P(S.medium, "palindrome-linked-list", "Check if LL is palindrome or not", "Easy",
  "Three earlier ideas in one: find the middle, reverse the second half, compare. Restore the list if you can.",
  "Return True if the list reads the same forwards and backwards. Aim for O(n) time and O(1) space.",
  "is_palindrome", "head",
  [t([ll([1, 2, 2, 1])], true), t([ll([1, 2])], false), t([ll([1])], true), t([ll([1, 2, 3, 2, 1])], true), t([ll([1, 2, 3, 4])], false)],
  { lc: "palindrome-linked-list", cons: ["1 <= number of nodes <= 10^5", "0 <= Node.val <= 9", "Follow-up: O(n) time and O(1) space."] });

P(S.medium, "intersection-of-two-linked-lists", "Find the intersection point of Y LL", "Easy",
  "Two pointers again: switch each pointer to the other list's head when it ends, so both travel the same total distance and meet at the intersection.",
  "Two lists may merge into one shared tail (a 'Y' shape). Return the first shared node (the node itself, not a copy), or None if they never meet.",
  "get_intersection_node", "head_a, head_b",
  [t([{ y: { a: [4, 1], b: [5, 6, 1], c: [8, 4, 5] } }], nv(8)), t([{ y: { a: [1, 2], b: [3], c: [] } }], nv(null)), t([{ y: { a: [], b: [], c: [7] } }], nv(7))],
  { lc: "intersection-of-two-linked-lists", cons: ["Neither list contains a cycle.", "The lists must keep their original structure after your function returns.", "Return the shared node itself, not a copy."] });

P(S.medium, "linked-list-cycle", "Detect a loop in LL", "Easy",
  "Slow and fast pointers on a loop: if there is a cycle the fast one eventually laps the slow one.",
  "Return True if the list has a cycle (the last node links back to an earlier node).",
  "has_cycle", "head",
  [t([cyc([3, 2, 0, -4], 1)], true), t([cyc([1, 2], 0)], true), t([cyc([1], -1)], false), t([cyc([], -1)], false)],
  { lc: "linked-list-cycle", cons: ["0 <= number of nodes <= 10^4", "The cycle, if any, starts at some valid node.", "Follow-up: O(1) memory."] });

P(S.medium, "linked-list-cycle-ii", "Find the starting point in LL", "Medium",
  "After slow and fast meet, restart one pointer at the head and move both one step at a time: they meet at the start of the loop.",
  "Return the node where the cycle begins (the node itself), or None if there is no cycle.",
  "detect_cycle", "head",
  [t([cyc([3, 2, 0, -4], 1)], nv(2)), t([cyc([1, 2], 0)], nv(1)), t([cyc([1], -1)], nv(null))],
  { lc: "linked-list-cycle-ii", cons: ["0 <= number of nodes <= 10^4", "Do not modify the list.", "Follow-up: O(1) memory."] });

P(S.medium, "length-of-loop-in-linked-list", "Length of loop in LL", "Medium",
  "Detection gives you a node inside the loop. Count how many steps it takes to come back to it.",
  "Return the number of nodes in the cycle, or 0 if there is no cycle.",
  "count_nodes_in_loop", "head",
  [t([cyc([3, 2, 0, -4], 1)], 3), t([cyc([1, 2, 3, 4, 5], 0)], 5), t([cyc([1, 2], -1)], 0)],
  { cons: ["0 <= number of nodes <= 10^4", "A list without a cycle must give 0."] });

// ───────────────────────── FAQs (Hard) ─────────────────────────
P(S.hard, "reverse-nodes-in-k-group", "Reverse LL in group of given size K", "Hard",
  "Reverse a list (done) but only a window at a time: check k nodes exist, reverse them, reconnect, repeat.",
  "Reverse the nodes of the list k at a time and return the head. A final group with fewer than k nodes stays as it is. Only nodes may be rearranged, not values.",
  "reverse_k_group", "head, k",
  [t([ll([1, 2, 3, 4, 5]), 2], ll([2, 1, 4, 3, 5])), t([ll([1, 2, 3, 4, 5]), 3], ll([3, 2, 1, 4, 5])), t([ll([1, 2, 3, 4]), 4], ll([4, 3, 2, 1])), t([ll([1]), 1], ll([1]))],
  { lc: "reverse-nodes-in-k-group", cons: ["1 <= k <= number of nodes <= 5000", "Only the nodes may be rearranged, not their values.", "Follow-up: O(1) extra memory."] });

P(S.hard, "rotate-list", "Rotate a LL", "Medium",
  "Needs the length (earlier) and a loop trick: join tail to head, then cut at the new tail.",
  "Rotate the list to the right by k places and return the head. k can be larger than the length.",
  "rotate_right", "head, k",
  [t([ll([1, 2, 3, 4, 5]), 2], ll([4, 5, 1, 2, 3])), t([ll([0, 1, 2]), 4], ll([2, 0, 1])), t([ll([]), 3], ll([])), t([ll([1]), 99], ll([1]))],
  { lc: "rotate-list", cons: ["0 <= number of nodes <= 500", "0 <= k <= 2 * 10^9"] });

P(S.hard, "merge-two-sorted-lists", "Merge two Sorted Lists", "Easy",
  "A dummy head and two pointers. This merge step is exactly what merge sort on a list needs.",
  "Merge two sorted lists into one sorted list by splicing the existing nodes together. Return the head.",
  "merge_two_lists", "list1, list2",
  [t([ll([1, 2, 4]), ll([1, 3, 4])], ll([1, 1, 2, 3, 4, 4])), t([ll([]), ll([])], ll([])), t([ll([]), ll([0])], ll([0]))],
  { lc: "merge-two-sorted-lists", cons: ["0 <= number of nodes in each list <= 50", "-100 <= Node.val <= 100", "Both lists are sorted in non-decreasing order."] });

P(S.hard, "flattening-of-linked-list", "Flattening of LL", "Hard",
  "Merge two sorted lists, applied repeatedly: fold the columns together, merging along the bottom pointer.",
  "Every node has a next pointer to the next column head and a bottom pointer to a sorted chain below it (FlatNode). Flatten everything into ONE sorted list linked through bottom, and return its head.",
  "flatten_list", "head",
  [t([{ fl: [[5, 7, 8, 30], [10, 20], [19, 22, 50], [28, 35, 40, 45]] }], { bottomlist: [5, 7, 8, 10, 19, 20, 22, 28, 30, 35, 40, 45, 50] }),
    t([{ fl: [[1], [2]] }], { bottomlist: [1, 2] }), t([{ fl: [[3, 4]] }], { bottomlist: [3, 4] })],
  { cons: ["Each column (bottom chain) is sorted ascending.", "Return the head of the merged chain, linked only through bottom.", "0 <= total number of nodes <= 10^4"] });

P(S.hard, "sort-list", "Sort LL", "Medium",
  "Merge sort on a list: find the middle (fast/slow), split, sort both halves, merge. O(n log n) with no extra array.",
  "Sort the list in ascending order and return the head. O(n log n) time.",
  "sort_list", "head",
  [t([ll([4, 2, 1, 3])], ll([1, 2, 3, 4])), t([ll([-1, 5, 3, 4, 0])], ll([-1, 0, 3, 4, 5])), t([ll([])], ll([])), t([ll([1])], ll([1]))],
  { lc: "sort-list", cons: ["0 <= number of nodes <= 5 * 10^4", "-10^5 <= Node.val <= 10^5", "Follow-up: O(n log n) time and O(1) memory."] });

P(S.hard, "copy-list-with-random-pointer", "Clone a LL with random and next pointer", "Medium",
  "Hashing meets linked lists: map every old node to its copy, then wire next and random from the map. (The O(1) space trick interleaves copies.)",
  "Each RandomNode has next and random (any node in the list, or None). Return a deep copy: brand-new nodes with the same structure. The copy must not point into the original list.",
  "copy_random_list", "head",
  [t([{ rl: [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]] }], { rl: [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]] }),
    t([{ rl: [[1, 1], [2, 1]] }], { rl: [[1, 1], [2, 1]] }), t([{ rl: [] }], { rl: [] })],
  { lc: "copy-list-with-random-pointer", cons: ["0 <= number of nodes <= 1000", "-10^4 <= Node.val <= 10^4", "random is None or points to a node of the same list."] });

// ───────────────────────── More practice ─────────────────────────
P(S.bonus, "delete-node-in-a-linked-list", "Delete Node in a Linked List", "Medium",
  "A trick question: you are handed ONLY the node to delete, so you can't reach the node before it. Make this node become the next one instead.",
  "You are handed one node of a singly linked list, and that node is the one to delete: it is the target, so no value is passed to your function. You cannot access the head, and the node is never the tail.",
  "delete_node", "node",
  [t([node([4, 5, 1, 9], 1)], ll([4, 1, 9])), t([node([4, 5, 1, 9], 2)], ll([4, 5, 9])), t([node([1, 2], 0)], ll([2]))],
  { lc: "delete-node-in-a-linked-list", check: "head", cons: ["The list has at least 2 nodes.", "The given node is in the list and is not the tail.", "You are not given the head."] });

P(S.bonus, "reorder-list", "Reorder List", "Medium",
  "A capstone that reuses three tools: find the middle, reverse the second half, then merge the two halves alternately.",
  "Reorder L0 -> L1 -> ... -> Ln into L0 -> Ln -> L1 -> Ln-1 -> L2 -> ... in place. Return nothing: the list headed by the original head is checked.",
  "reorder_list", "head",
  [t([ll([1, 2, 3, 4])], ll([1, 4, 2, 3])), t([ll([1, 2, 3, 4, 5])], ll([1, 5, 2, 4, 3])), t([ll([1])], ll([1]))],
  { lc: "reorder-list", check: "head", cons: ["1 <= number of nodes <= 5 * 10^4", "You may not change node values, only the links."] });

export const linkedListTopic: Topic = {
  id: "linked-list",
  custom: true,
  title: "Linked List",
  blurb: "Rewire pointers carefully. Singly and doubly lists, then fast/slow pointers, reversal and merging.",
  theory: `
      <h3>The idea</h3>
      <p>A linked list has no random access: every node holds a value and a pointer to the next node, and you only keep the <b>head</b>.
      Everything is pointer manipulation. <b>Draw boxes and arrows before you code</b>, and decide the order of your assignments so you never lose a reference.</p>
      <h3>Singly vs doubly</h3>
      <ul>
        <li><b>Singly:</b> <code>node.next</code> only. To delete a node you need its <em>previous</em> node.</li>
        <li><b>Doubly:</b> also <code>node.prev</code>. You can unlink a node you already hold, but every change touches <b>two</b> links.</li>
      </ul>
      <h3>Habits that remove most bugs</h3>
      <ul>
        <li>Use a <b>dummy head</b> so the first node is not a special case.</li>
        <li>Always test: empty list, one node, two nodes, operation at head, operation at tail.</li>
        <li><b>Slow &amp; fast pointers</b> find the middle and detect cycles. A <b>gap of n</b> between two pointers finds the nth node from the end.</li>
        <li>Reversal needs three pointers: <code>prev</code>, <code>cur</code>, <code>next</code>. Save <code>next</code> before you flip.</li>
      </ul>
      <h3>Inbuilt helpers on this platform</h3>
      <p>Open any problem to see them: <code>ListNode</code>, <code>DListNode</code>, <code>build_list</code>, <code>to_list</code>, <code>print_list</code> and more are available in every program.
      Each problem has test cases: press <b>Run tests</b>, or <b>Dry run</b> a single case to watch your pointers move line by line.</p>
      <p><b>Complexity:</b> O(n) time and O(1) space for the iterative solutions.</p>`,
  template: `# Pattern: reverse a linked list iteratively
# (ListNode, build_list, to_list are inbuilt helpers, no import needed)
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next      # save
        cur.next = prev     # flip
        prev = cur          # advance
        cur = nxt
    return prev

print(to_list(reverse(build_list([1, 2, 3, 4]))))`,
  problems: problems as Problem[],
};
