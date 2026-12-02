// Level-wise hints. Hint 1 = which idea to think about, Hint 2 = the approach in words, Hint 3 = the tricky detail / edge case.
// None of them contains code or the full solution.
export type Hints = [string, string, string];

const L = (id: string) => `linked-list/${id}`;

import { HINTS_75 } from "./hints75";

export const HINTS: Record<string, Hints> = {
  // ───────── Arrays & Hashing ─────────
  "arrays-hashing/contains-duplicate": [
    "The brute force compares every pair. Ask: what would let you check 'have I seen this number before?' without re-scanning the array?",
    "Walk through the array once and keep a collection of the numbers you've already met. Look the current number up before you add it.",
    "A set gives O(1) average lookup. Stop as soon as a lookup succeeds. If you finish the loop, there were no duplicates.",
  ],
  "arrays-hashing/valid-anagram": [
    "Two strings are anagrams when they use exactly the same letters the same number of times. What can you compare besides the letters themselves?",
    "Count how often each character appears in the first string, then use the second string to cancel those counts out.",
    "Check the lengths first, because different lengths can never be anagrams. Afterwards every count must be exactly zero.",
  ],
  "arrays-hashing/two-sum": [
    "For each number x, the partner you need is already decided: target - x. How can you find a number quickly?",
    "Keep a map from value to index for the numbers you've passed. For each new number, check whether its partner is already in the map.",
    "Look up the partner before inserting the current number so you never pair an element with itself. The map's value is what lets you return indices.",
  ],
  "arrays-hashing/group-anagrams": [
    "Words that are anagrams of each other should end up in the same group. What do all of them have in common?",
    "Build a 'signature' for each word that is identical for all its anagrams, and group words in a map keyed by that signature.",
    "Sorting the letters gives a valid signature. A tuple of 26 letter counts gives a faster one, since it avoids the sort.",
  ],
  "arrays-hashing/top-k-frequent-elements": [
    "Start by counting how often each number appears. Once you have counts, the question changes to 'which k counts are biggest?'.",
    "Sorting the counts works. For O(n), notice that a count can never exceed n, so you can group numbers by their count.",
    "Make an array of buckets indexed by frequency, then read it from the highest index downwards until you have collected k numbers.",
  ],
  "arrays-hashing/product-of-array-except-self": [
    "Division is forbidden and zeros break it anyway. Think about the product of everything to the left of i and everything to the right of i.",
    "Compute a running product from the left into the output array, then multiply in a running product from the right.",
    "Keep a single variable for the right-side product and update it as you walk backwards, so no extra array is needed.",
  ],
  "arrays-hashing/longest-consecutive-sequence": [
    "Sorting works but costs O(n log n). A set lets you ask 'is x + 1 present?' instantly.",
    "Put all numbers in a set. Only start counting from a number whose predecessor (x - 1) is NOT in the set.",
    "Because you start only at sequence beginnings, each number is visited at most twice overall, which keeps the whole thing O(n).",
  ],

  // ───────── Two Pointers ─────────
  "two-pointers/valid-palindrome": [
    "A palindrome reads the same from both ends. Which two characters must be equal first?",
    "Put one pointer at each end and move them inward, comparing as you go.",
    "Skip anything that isn't a letter or digit, and compare in lower case. Stop when the pointers cross.",
  ],
  "two-pointers/two-sum-ii-input-array-is-sorted": [
    "The array is sorted. What does that let you decide when a sum is too big or too small?",
    "Start one pointer at each end. If the sum is too small, move the left pointer right; if too big, move the right pointer left.",
    "Each move permanently rules out an element, so one pass is enough. Remember the answer is 1-indexed.",
  ],
  "two-pointers/3sum": [
    "Reduce it to a problem you already know: fix one number and look for the other two.",
    "Sort the array. For each first number, run the sorted two-pointer search for a pair that sums to its negative.",
    "To avoid duplicate triplets, skip repeated values for the first number and also skip repeats after you find a valid pair.",
  ],
  "two-pointers/container-with-most-water": [
    "The area depends on the shorter wall and on the distance between the walls.",
    "Start with the widest container. Moving a pointer always shrinks the width, so decide which pointer could actually improve things.",
    "Move the pointer at the shorter wall. Moving the taller one can never help, because the shorter wall still limits the height.",
  ],
  "two-pointers/trapping-rain-water": [
    "How much water sits above one bar? It depends on the tallest bar to its left and the tallest to its right.",
    "Water above a bar is min(tallest left, tallest right) minus the bar's own height. You can track both maxima as you go.",
    "Use two pointers and track leftMax and rightMax. Always process the side whose max is smaller, since that side is the limiting one.",
  ],

  // ───────── Sliding Window ─────────
  "sliding-window/best-time-to-buy-and-sell-stock": [
    "For each day as the selling day, what is the best day to have bought?",
    "Walk forward while remembering the cheapest price seen so far. Compare today's price against it.",
    "Update the cheapest price and the best profit in the same pass. If prices only fall, the answer is 0.",
  ],
  "sliding-window/longest-substring-without-repeating-characters": [
    "You want the longest stretch with no repeated letter. Think of a window that you can stretch and squeeze.",
    "Grow the right edge one character at a time. When the new character already exists in the window, shrink from the left until it doesn't.",
    "A set tracks what's in the window. Record the window length after every valid extension.",
  ],
  "sliding-window/longest-repeating-character-replacement": [
    "In a valid window, how many characters do you need to change to make all letters equal?",
    "Changes needed = window length minus the count of the most frequent letter. The window is valid while that is at most k.",
    "You never need to shrink the max frequency down. The window only has to grow when a better max appears, so moving left one step is enough.",
  ],
  "sliding-window/permutation-in-string": [
    "A permutation uses exactly the same letters as the pattern. Which window size can you fix?",
    "Slide a window of the pattern's length across the text and compare its letter counts with the pattern's counts.",
    "Don't recount from scratch. When the window moves, add the new character and remove the one that left.",
  ],
  "sliding-window/minimum-window-substring": [
    "Two questions: when is a window 'good enough', and how can it be made as small as possible?",
    "Expand the right edge until the window contains every needed letter with enough copies. Then shrink from the left while it stays valid.",
    "Keep a counter of how many distinct requirements are satisfied, so you can check validity in O(1) instead of comparing whole maps.",
  ],

  // ───────── Stack ─────────
  "stack/valid-parentheses": [
    "The most recent opening bracket must be closed first. Which structure gives you the most recent item?",
    "Push every opener. For each closer, the top of the stack must be its matching opener, which you then pop.",
    "Fail if you meet a closer with an empty stack. At the end the stack must be empty too.",
  ],
  "stack/min-stack": [
    "Popping may remove the current minimum, so you need to know the minimum 'one step earlier'.",
    "Store extra information alongside each pushed value so the minimum is available at every height of the stack.",
    "Either keep a second stack of minimums, or store pairs of value and minimum-so-far. All operations stay O(1).",
  ],
  "stack/daily-temperatures": [
    "For each day you want the next day that is warmer. Days still waiting for an answer need somewhere to wait.",
    "Keep a stack of indices of days that haven't found a warmer day. A new day resolves every colder day on top of the stack.",
    "The stack stays ordered from warm to cold. Pop while the top is colder, and answer with the index difference.",
  ],
  "stack/largest-rectangle-in-histogram": [
    "For each bar, how far can a rectangle of that bar's height stretch left and right?",
    "A rectangle ends when a shorter bar appears. A stack of increasing heights tells you exactly when to compute areas.",
    "When you pop a bar, its width runs from the new stack top to the current index. Add a sentinel bar at the end to flush the stack.",
  ],

  // ───────── Binary Search ─────────
  "binary-search/binary-search": [
    "The array is sorted. Compare the middle element with the target: what does the answer tell you about both halves?",
    "Keep a left and right boundary, look at the middle, and discard the half that cannot contain the target.",
    "Decide whether your range is inclusive or exclusive and keep every update consistent with that choice. This is where off-by-one bugs come from.",
  ],
  "binary-search/search-a-2d-matrix": [
    "The rows and columns are sorted in a way that makes the whole matrix behave like one sorted list.",
    "Imagine the matrix flattened into a single array of rows times columns elements, and binary search over indexes.",
    "Convert a flat index to a cell with division and modulus by the number of columns.",
  ],
  "binary-search/koko-eating-bananas": [
    "You are searching for a speed, not for an element in the array.",
    "If a speed works, every faster speed works too. That monotonic property makes binary search on the answer possible.",
    "For each guess, the hours needed are the sum of ceil(pile / speed). The search range runs from 1 to the largest pile.",
  ],
  "binary-search/find-minimum-in-rotated-sorted-array": [
    "A rotated sorted array is two sorted pieces. Where does the smaller piece begin?",
    "Compare the middle element with the rightmost element to tell which side the minimum is on.",
    "If mid is greater than the right end, the minimum is to the right of mid. Otherwise it is at mid or to its left.",
  ],
  "binary-search/search-in-rotated-sorted-array": [
    "At any middle point, at least one half is perfectly sorted.",
    "Work out which half is sorted, then check whether the target falls inside that half's range.",
    "If the target lies in the sorted half, search there. Otherwise search the other half. Be careful with the equality comparisons.",
  ],

  // ───────── Trees ─────────
  "trees/invert-binary-tree": [
    "Inverting the whole tree means every node's children get swapped.",
    "Swap a node's two children, then do the same for each child's subtree.",
    "A missing node (null) is the base case. Recursion and an explicit queue both work.",
  ],
  "trees/maximum-depth-of-binary-tree": [
    "Think about the depth of a node in terms of the depths of its children.",
    "A node's depth is one more than the larger depth of its two subtrees.",
    "An empty tree has depth 0. That's the base case that stops the recursion.",
  ],
  "trees/diameter-of-binary-tree": [
    "The longest path may or may not pass through the root. Look at it from each node's point of view.",
    "At any node, the longest path through it is the left height plus the right height.",
    "Compute heights as the function's return value, and track the best sum seen in a variable outside the recursion.",
  ],
  "trees/balanced-binary-tree": [
    "A tree is balanced only if every node's subtrees differ in height by at most one.",
    "Compute heights bottom-up and check the difference at every node.",
    "Return a special value such as -1 to signal 'already unbalanced' so you don't recompute heights repeatedly.",
  ],
  "trees/binary-tree-level-order-traversal": [
    "You must visit nodes level by level rather than going deep first.",
    "Use a queue. Process the nodes currently in the queue as one level, and enqueue their children for the next.",
    "Record the queue size at the start of each level so you know how many nodes belong to it.",
  ],
  "trees/lowest-common-ancestor-of-a-binary-search-tree": [
    "The BST ordering tells you which side a value lives on, so you do not need to explore everything.",
    "Compare both targets with the current node. If both are smaller, go left; if both are larger, go right.",
    "The first node where the targets split to different sides (or equals one of them) is the answer.",
  ],
  "trees/validate-binary-search-tree": [
    "Checking only a node against its direct children is not enough.",
    "Every node must lie inside an allowed range that gets narrower as you go down.",
    "Pass a lower and upper bound down the recursion. Going left tightens the upper bound, going right tightens the lower bound. An in-order traversal must be strictly increasing too.",
  ],

  // ───────── Backtracking ─────────
  "backtracking/subsets": [
    "For every element there are only two choices. What are they?",
    "Recursively decide to include or skip each element, recording the current selection when you reach the end.",
    "Choose, explore, then undo the choice. Copy the current path before saving it, otherwise later changes will alter your stored answers.",
  ],
  "backtracking/combination-sum": [
    "Numbers may be reused, so after choosing one you may stay on the same index.",
    "Recurse with the remaining target. Stop when it hits zero (a valid combination) or goes negative (a dead end).",
    "Pass a start index so you only look forward. That prevents the same combination from appearing in different orders.",
  ],
  "backtracking/permutations": [
    "Order matters now, so at each position every unused element is a candidate.",
    "Build the arrangement step by step, marking which elements are already used, and recurse until the length matches.",
    "Un-mark an element when you backtrack. A swap-based approach also works and needs no extra used array.",
  ],
  "backtracking/word-search": [
    "Try every cell as a starting point, then explore neighbours that match the next letter.",
    "Do a depth-first search in four directions and stop immediately when a letter doesn't match.",
    "A cell can't be used twice in one path. Mark it visited before going deeper and restore it when you come back.",
  ],

  // ───────── Graphs ─────────
  "graphs/number-of-islands": [
    "Each island is a group of connected land cells. How can you visit a whole group at once?",
    "When you find unvisited land, start a flood fill that marks every connected land cell, then count one island.",
    "Mark cells visited (for example, change them to water) so nothing is counted twice. Check bounds before reading a cell.",
  ],
  "graphs/max-area-of-island": [
    "It's the same flood fill as counting islands, with one extra thing to track.",
    "Let the fill return how many cells it visited, then keep the largest result.",
    "A cell's area is one plus the areas of its unvisited land neighbours.",
  ],
  "graphs/clone-graph": [
    "You need a new node for every original node, and the neighbour links must point to the new nodes.",
    "Traverse the graph and keep a map from each original node to its copy. Reuse the copy when you meet a node again.",
    "Create the copy and store it in the map before processing the neighbours, otherwise cycles cause infinite recursion.",
  ],
  "graphs/rotting-oranges": [
    "Rotting spreads in waves, one minute at a time, from all rotten oranges simultaneously.",
    "Start a BFS with every rotten orange in the queue, and process the queue one minute (level) at a time.",
    "Count fresh oranges up front. If any are left after the BFS ends, the answer is -1.",
  ],
  "graphs/course-schedule": [
    "Courses and prerequisites form a directed graph. Which property makes finishing everything impossible?",
    "Finishing everything is possible exactly when the graph has no cycle.",
    "Use DFS with three states (unvisited, visiting, done), or Kahn's algorithm: repeatedly remove courses with no remaining prerequisites.",
  ],

  // ───────── Dynamic Programming ─────────
  "dp/climbing-stairs": [
    "To land on step n, which steps could you have come from?",
    "The number of ways to reach step n is the ways to reach n-1 plus the ways to reach n-2.",
    "Only the last two values matter, so you can finish with two variables instead of a table.",
  ],
  "dp/house-robber": [
    "At each house you have exactly two choices. What does each choice cost you?",
    "Let best(i) be the most money from the first i houses. It's the larger of skipping house i, or robbing it plus best(i-2).",
    "You only need the previous two results, so two variables are enough.",
  ],
  "dp/coin-change": [
    "Try to define the answer for amount a in terms of smaller amounts.",
    "To make amount a, the last coin could be any coin. Take the best of 1 + ways(a - coin) over all coins.",
    "Fill a table from 0 up to the target. Use a value larger than any possible answer as 'impossible' and return -1 if it remains.",
  ],
  "dp/longest-increasing-subsequence": [
    "Define the answer for each index: the longest increasing run that ends exactly there.",
    "For each i, look at every earlier j with a smaller value and extend the best of those by one.",
    "The overall answer is the maximum over all indexes. For O(n log n), maintain the smallest possible tail for each length and binary search it.",
  ],
  "dp/unique-paths": [
    "A cell can only be reached from two neighbours. Which ones?",
    "The paths to a cell are the paths to the cell above plus the paths to the cell on its left.",
    "The first row and first column have exactly one path each. A single row of storage is enough.",
  ],
  "dp/longest-common-subsequence": [
    "Compare the two strings one character at a time, starting from the ends or the beginnings.",
    "Let dp[i][j] be the answer for the first i and j characters. If the characters match, extend the diagonal; otherwise take the better of dropping one character from either string.",
    "A matching pair adds exactly one to dp[i-1][j-1]. Pad the table with an empty-string row and column of zeros.",
  ],

  // ───────── Linked List: singly ─────────
  [L("intro-singly-linked-list")]: [
    "A list is nothing but nodes pointing at each other, and you only ever hold the head.",
    "Create a node for each value and connect it to the one after it. Decide whether it's easier to build from the front or from the back.",
    "Keep a reference to the head and a 'tail' pointer so you can attach each new node. The empty array should simply return no node.",
  ],
  [L("traversal-in-linked-list")]: [
    "You can't jump to the middle of a list, so how do you visit every node?",
    "Use a pointer that starts at the head and moves to the next node until it runs off the end.",
    "Collect each value as you pass it. Move the pointer, not the head itself, or you lose the start of the list.",
  ],
  [L("deletion-in-linked-list")]: [
    "To remove a node you have to change the pointer of the node that comes just before it.",
    "Walk the list while looking one node ahead. When the next node holds x, link the current node to the one after it.",
    "If the head itself holds x, there is no node before it, and the answer is head.next. If x never appears, nothing changes.",
  ],
  [L("insertion-in-linked-list")]: [
    "Inserting means finding the right node first, then changing two pointers.",
    "Walk until you reach the first node holding x, make the new node point at what x pointed to, then make x point at the new node.",
    "The order matters: if you redirect x first, you lose the rest of the list. If x is not found, change nothing.",
  ],
  [L("deletion-of-the-head-of-ll")]: [
    "The head has no previous node. What is the simplest thing the new head could be?",
    "The new head is the head's next node.",
    "Handle the empty list before touching head.next.",
  ],
  [L("deletion-of-the-tail-of-linked-list")]: [
    "To remove the last node, which node needs to change?",
    "Stop at the second-to-last node and set its next to nothing.",
    "A list with zero or one node needs special handling, because there's no second-to-last node.",
  ],
  [L("deletion-of-the-kth-element-of-linked-list")]: [
    "Think of head and tail deletion as special cases of one general rule.",
    "Walk to the node just before position k, then link it to the node after position k.",
    "Deleting position 1 has no node before it. If k runs past the end, leave the list unchanged.",
  ],
  [L("remove-linked-list-elements")]: [
    "The matching value can appear anywhere, including at the very start, and several times in a row.",
    "Walk the list and, whenever the next node matches, skip it by relinking.",
    "Put a dummy node in front of the head so removing the first node is no longer a special case, and don't advance after a removal.",
  ],
  [L("insertion-at-the-head-of-linked-list")]: [
    "Nothing needs to be found. The new node just needs to go first.",
    "Create the node, point it at the old head, and return it as the new head.",
    "This works even when the old head is empty.",
  ],
  [L("insertion-at-the-tail-of-linked-list")]: [
    "Which node has to be updated so the new one is reachable?",
    "Walk until you reach the last node (the one whose next is empty), then attach the new node.",
    "If the list is empty, the new node itself becomes the head.",
  ],
  [L("insertion-at-the-kth-position-of-linked-list")]: [
    "Head and tail insertion are both special cases of this one.",
    "Walk to the node just before position k and splice the new node in after it.",
    "Position 1 has no node before it. Position length + 1 is allowed (append), but anything beyond leaves the list unchanged.",
  ],
  [L("insertion-before-the-value-x-in-linked-list")]: [
    "To place a node before something, you need to be standing one step earlier.",
    "Look one node ahead as you walk, and insert as soon as the next node holds x.",
    "If the head itself holds x, the new node becomes the new head. If x never appears, change nothing.",
  ],
  [L("find-the-length-of-the-linked-list")]: [
    "There's no stored size, so how can you know it?",
    "Traverse the list once and count how many nodes you pass.",
    "An empty list gives 0. You'll reuse this idea in rotate and remove-nth-from-end.",
  ],
  [L("search-in-linked-list")]: [
    "You can only look at nodes one by one.",
    "Walk through the list and compare each node's value with the target.",
    "Return as soon as you find it. Reaching the end without a match means it isn't there.",
  ],

  // ───────── Linked List: doubly ─────────
  [L("introduction-to-doubly-ll")]: [
    "Every node now knows both its neighbours. What can you do with the extra pointer?",
    "Walk to the last node first, then follow prev pointers back to the head.",
    "An empty list has no tail. Collect values while walking backwards.",
  ],
  [L("deletion-in-doubly-ll")]: [
    "Deleting a node means its neighbours must stop pointing at it.",
    "Find the node, then connect its previous node's next to its next node, and the next node's prev back to its previous node.",
    "Check whether prev or next is missing. Deleting the head changes what you return.",
  ],
  [L("insertion-in-dll")]: [
    "A new tail has to be linked in both directions.",
    "Walk to the current tail, point its next at the new node, and set the new node's prev to that tail.",
    "If the list is empty, the new node is the head.",
  ],
  [L("convert-array-to-doubly-linked-list")]: [
    "Keep track of the last node you created.",
    "For each value, create a node whose prev is the last node, and set the last node's next to it.",
    "Remember the first node as the head. An empty array returns no head.",
  ],
  [L("delete-tail-of-doubly-linked-list")]: [
    "Because of prev, you can step back from the tail without a second pointer.",
    "Go to the tail, then clear the next pointer of the node before it.",
    "A single-node list becomes empty, and an empty list stays empty.",
  ],
  [L("delete-kth-element-of-doubly-linked-list")]: [
    "Decide first where the kth node is, and whether it is the head, the tail, or in the middle.",
    "Walk k - 1 steps, then unlink the node by fixing its neighbours' pointers.",
    "Handle each case separately: no prev (head), no next (tail), and both present. If k is out of range, change nothing.",
  ],
  [L("removing-given-node-in-doubly-linked-list")]: [
    "You already hold the node, so no searching is needed.",
    "Use the node's prev and next pointers to connect its neighbours directly to each other.",
    "If the node is the head, the new head is its next. Guard against missing neighbours on both sides.",
  ],
  [L("insert-node-before-head-in-doubly-linked-list")]: [
    "The new node becomes the head, so what should happen to the old head's prev?",
    "Point the new node's next at the old head, and set the old head's prev to the new node.",
    "An empty list simply returns the new node.",
  ],
  [L("insert-node-before-tail-in-doubly-linked-list")]: [
    "The new node must sit between the tail's previous node and the tail.",
    "Find the tail, then re-link four pointers: the previous node's next, the new node's prev and next, and the tail's prev.",
    "If the tail has no previous node, the new node becomes the head.",
  ],
  [L("insert-node-before-kth-node-in-doubly-linked-list")]: [
    "Find the kth node first. It tells you everything else you need.",
    "Insert the new node between the kth node's previous node and the kth node.",
    "If k is 1 the new node becomes the head. If k is beyond the length, change nothing.",
  ],
  [L("insert-before-given-node-in-doubly-linked-list")]: [
    "You hold the node, so its prev gives you the left neighbour for free.",
    "Link the new node between the given node's prev and the given node.",
    "If the given node has no prev, it was the head and the new node takes its place.",
  ],
  [L("delete-head-of-doubly-linked-list")]: [
    "Think about what the new head used to point back at.",
    "The new head is the old head's next, and its prev must be cleared.",
    "Don't forget the empty list and the single-node list.",
  ],
  [L("reverse-a-doubly-linked-list")]: [
    "Reversing means every node's two pointers trade places.",
    "Walk the list and swap prev and next on each node, remembering the last node you touched.",
    "Move on using the pointer you just swapped (the old prev) and return the last node visited as the new head.",
  ],

  // ───────── Linked List: logic building ─────────
  [L("add-two-numbers")]: [
    "Do it the way you add on paper, from the least significant digit.",
    "Walk both lists together, add the two digits plus a carry, and create a node for the last digit of the result.",
    "Keep going while either list has nodes or a carry remains. Treat a missing node as the digit 0.",
  ],
  [L("odd-even-linked-list")]: [
    "Imagine two separate chains being built from one list.",
    "Keep one chain for odd positions and another for even positions, linking each node into its chain as you walk.",
    "Remember the head of the even chain so you can attach it to the end of the odd chain. The even chain's last node must end the list.",
  ],
  [L("sort-a-linked-list-of-0s-1s-and-2s")]: [
    "There are only three different values, so you don't need a general sort.",
    "Count the zeros, ones and twos, then rewrite the values in order. Or build three separate lists and join them.",
    "Either approach is O(n). If you relink nodes instead of rewriting values, make sure the last node's next is cleared.",
  ],
  [L("remove-nth-node-from-end-of-list")]: [
    "You can't see the end from the start, so you need a way to measure distance.",
    "Move a fast pointer n steps ahead, then move fast and slow together until fast reaches the end.",
    "Slow then sits just before the node to remove. A dummy node handles the case where the head is removed.",
  ],
  [L("reverse-linked-list")]: [
    "Every node's next pointer has to turn around.",
    "Keep three references: the previous node, the current node, and the next node.",
    "Save the next node before flipping the pointer, otherwise you lose the rest of the list.",
  ],

  // ───────── Linked List: FAQs (Medium) ─────────
  [L("plus-one-linked-list")]: [
    "The least significant digit is at the end, but you can only start from the front. How do you fix that?",
    "Reverse the list, add one with carry from the front, then reverse it back.",
    "If the carry survives past the last digit, add a new node. Recursion is an alternative that handles the carry on the way back.",
  ],
  [L("middle-of-the-linked-list")]: [
    "You don't know the length. Is there a way to find the middle in one pass?",
    "Use two pointers: one moves one step at a time, the other two steps.",
    "When the fast pointer reaches the end, the slow pointer is at the middle. For an even length, check which of the two middles you need.",
  ],
  [L("delete-the-middle-node-of-a-linked-list")]: [
    "First find the middle, then think about what you need to delete it.",
    "Use slow and fast pointers, but arrange for the slow pointer to stop one node before the middle.",
    "Start the fast pointer one step ahead, or track the previous node. A one-node list becomes empty.",
  ],
  [L("palindrome-linked-list")]: [
    "Comparing the first half with the second half is easy if you could read the second half backwards.",
    "Find the middle, reverse the second half, then compare both halves node by node.",
    "Stop when the shorter half ends. Reverse the second half back afterwards if the list must stay unchanged.",
  ],
  [L("intersection-of-two-linked-lists")]: [
    "If the two lists were the same length, you could just walk both together. How can you equalise them?",
    "When a pointer reaches the end of its list, send it to the head of the other list.",
    "Both pointers then travel the same total distance and meet at the intersection, or at the end if there isn't one.",
  ],
  [L("linked-list-cycle")]: [
    "If you walk forever, something must repeat.",
    "Use one slow pointer and one fast pointer. In a loop, the fast one eventually catches up.",
    "If the fast pointer reaches the end, there is no cycle. If it meets the slow pointer, there is.",
  ],
  [L("linked-list-cycle-ii")]: [
    "Detecting the cycle is only the first half. The meeting point is related to the cycle's start.",
    "After the pointers meet, restart one pointer from the head and move both one step at a time.",
    "They meet again exactly at the first node of the cycle. The distance arithmetic guarantees it.",
  ],
  [L("length-of-loop-in-linked-list")]: [
    "Once you are inside the loop, how can you count its size?",
    "Detect the cycle with slow and fast pointers, then keep one pointer fixed at the meeting point.",
    "Walk another pointer around the loop and count the steps until it returns to the meeting point. No cycle means 0.",
  ],

  // ───────── Linked List: FAQs (Hard) ─────────
  [L("reverse-nodes-in-k-group")]: [
    "You already know how to reverse a list. The question is how to do it for a section only.",
    "Check that k nodes are available, reverse exactly those k nodes, and reconnect them to the previous group and the next group.",
    "Keep a pointer to the node before each group. A last group shorter than k stays as it is.",
  ],
  [L("rotate-list")]: [
    "Rotating by k is the same as moving the last k nodes to the front.",
    "Find the length, reduce k with the remainder, join the tail to the head, and break the ring at the right place.",
    "The new tail is at position length minus k. If k becomes 0 after the remainder, nothing changes.",
  ],
  [L("merge-two-sorted-lists")]: [
    "Think of two sorted lines of people merging into one.",
    "Keep a pointer on each list and repeatedly attach the smaller of the two current nodes to the result.",
    "A dummy head makes attaching the first node simple. When one list ends, attach the remainder of the other.",
  ],
  [L("flattening-of-linked-list")]: [
    "Each bottom chain is already sorted. Does that remind you of an earlier problem?",
    "Merging two sorted lists is the building block. Combine the columns one after another.",
    "Merge along the bottom pointer instead of next. Merging the last two columns first, using recursion, is a clean way.",
  ],
  [L("sort-list")]: [
    "You can't swap by index, so which sorting algorithm fits linked lists naturally?",
    "Merge sort. Split the list in the middle, sort both halves recursively, then merge them.",
    "Find the middle with slow and fast pointers, and cut the list in two by clearing the middle's next. Reuse the merge routine.",
  ],
  [L("copy-list-with-random-pointer")]: [
    "The random pointers point to nodes that may not be copied yet.",
    "Keep a map from every original node to its copy, create all copies first, then set next and random from the map.",
    "A null pointer maps to null. For O(1) space, interleave each copy right after its original node.",
  ],
  [L("delete-node-in-a-linked-list")]: [
    "Normally you'd need the previous node, but here you only get the node to delete.",
    "If you can't remove this node, can you make it look like the next node instead?",
    "Copy the next node's value into this node, then skip over the next node. That's why the tail is excluded.",
  ],
  [L("reorder-list")]: [
    "The result alternates between the front and the back of the list.",
    "Find the middle, reverse the second half, then merge the two halves by alternating nodes.",
    "Cut the list at the middle before reversing. Stop merging when the second half runs out.",
  ],
};

Object.assign(HINTS, HINTS_75);
