import { DsaDifficulty, DsaProblem } from '../types';

export const DSA_TOPICS = [
  'Time and space complexity',
  'Arrays',
  'Strings',
  'Hashing',
  'Two pointers',
  'Sliding window',
  'Binary search',
  'Recursion',
  'Backtracking',
  'Linked lists',
  'Stacks',
  'Queues',
  'Trees',
  'BST',
  'Heaps',
  'Graphs',
  'Dynamic programming',
] as const;

type SeedRow = [string, (typeof DSA_TOPICS)[number], DsaDifficulty, string];

const RAW_PROBLEMS: SeedRow[] = [
  // 1. Time and space complexity (4)
  ['Analyze Loop & Nested Loop Complexity', 'Time and space complexity', 'Easy', 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/'],
  ['Recursive Call Stack Space Analysis', 'Time and space complexity', 'Easy', 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/'],
  ['Count Digits & Armstrong / Palindrome Number', 'Time and space complexity', 'Easy', 'https://leetcode.com/problems/palindrome-number/'],
  ['GCD / Euclidean Algorithm Complexity', 'Time and space complexity', 'Easy', 'https://www.geeksforgeeks.org/problems/lcm-and-gcd4516/1'],

  // 2. Arrays (13)
  ['Largest Element in an Array', 'Arrays', 'Easy', 'https://www.geeksforgeeks.org/problems/largest-element-in-array4009/1'],
  ['Second Largest Element without Sorting', 'Arrays', 'Easy', 'https://www.geeksforgeeks.org/problems/second-largest3735/1'],
  ['Check if Array is Sorted and Rotated', 'Arrays', 'Easy', 'https://leetcode.com/problems/check-if-array-is-sorted-and-rotated/'],
  ['Rotate Array by K Steps', 'Arrays', 'Medium', 'https://leetcode.com/problems/rotate-array/'],
  ['Missing Number', 'Arrays', 'Easy', 'https://leetcode.com/problems/missing-number/'],
  ['Max Consecutive Ones', 'Arrays', 'Easy', 'https://leetcode.com/problems/max-consecutive-ones/'],
  ['Sort Colors (Dutch National Flag)', 'Arrays', 'Medium', 'https://leetcode.com/problems/sort-colors/'],
  ['Majority Element (Moore Voting)', 'Arrays', 'Easy', 'https://leetcode.com/problems/majority-element/'],
  ['Maximum Subarray (Kadane Algorithm)', 'Arrays', 'Medium', 'https://leetcode.com/problems/maximum-subarray/'],
  ['Best Time to Buy and Sell Stock', 'Arrays', 'Easy', 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/'],
  ['Next Permutation', 'Arrays', 'Medium', 'https://leetcode.com/problems/next-permutation/'],
  ['Set Matrix Zeroes', 'Arrays', 'Medium', 'https://leetcode.com/problems/set-matrix-zeroes/'],
  ['Merge Intervals', 'Arrays', 'Medium', 'https://leetcode.com/problems/merge-intervals/'],

  // 3. Strings (8)
  ['Remove Outermost Parentheses', 'Strings', 'Easy', 'https://leetcode.com/problems/remove-outermost-parentheses/'],
  ['Reverse Words in a String', 'Strings', 'Medium', 'https://leetcode.com/problems/reverse-words-in-a-string/'],
  ['Longest Common Prefix', 'Strings', 'Easy', 'https://leetcode.com/problems/longest-common-prefix/'],
  ['Isomorphic Strings', 'Strings', 'Easy', 'https://leetcode.com/problems/isomorphic-strings/'],
  ['Valid Anagram', 'Strings', 'Easy', 'https://leetcode.com/problems/valid-anagram/'],
  ['Sort Characters by Frequency', 'Strings', 'Medium', 'https://leetcode.com/problems/sort-characters-by-frequency/'],
  ['String to Integer (atoi)', 'Strings', 'Medium', 'https://leetcode.com/problems/string-to-integer-atoi/'],
  ['Longest Palindromic Substring', 'Strings', 'Medium', 'https://leetcode.com/problems/longest-palindromic-substring/'],

  // 4. Hashing (6)
  ['Two Sum', 'Hashing', 'Easy', 'https://leetcode.com/problems/two-sum/'],
  ['Subarray Sum Equals K', 'Hashing', 'Medium', 'https://leetcode.com/problems/subarray-sum-equals-k/'],
  ['Longest Consecutive Sequence', 'Hashing', 'Medium', 'https://leetcode.com/problems/longest-consecutive-sequence/'],
  ['Group Anagrams', 'Hashing', 'Medium', 'https://leetcode.com/problems/group-anagrams/'],
  ['Top K Frequent Elements', 'Hashing', 'Medium', 'https://leetcode.com/problems/top-k-frequent-elements/'],
  ['Count Subarrays with Given XOR K', 'Hashing', 'Medium', 'https://www.interviewbit.com/problems/subarray-with-given-xor/'],

  // 5. Two pointers (7)
  ['Remove Duplicates from Sorted Array', 'Two pointers', 'Easy', 'https://leetcode.com/problems/remove-duplicates-from-sorted-array/'],
  ['Move Zeroes', 'Two pointers', 'Easy', 'https://leetcode.com/problems/move-zeroes/'],
  ['Two Sum II — Input Array Is Sorted', 'Two pointers', 'Medium', 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/'],
  ['3Sum', 'Two pointers', 'Medium', 'https://leetcode.com/problems/3sum/'],
  ['4Sum', 'Two pointers', 'Medium', 'https://leetcode.com/problems/4sum/'],
  ['Container With Most Water', 'Two pointers', 'Medium', 'https://leetcode.com/problems/container-with-most-water/'],
  ['Trapping Rain Water', 'Two pointers', 'Hard', 'https://leetcode.com/problems/trapping-rain-water/'],

  // 6. Sliding window (7)
  ['Longest Substring Without Repeating Characters', 'Sliding window', 'Medium', 'https://leetcode.com/problems/longest-substring-without-repeating-characters/'],
  ['Max Consecutive Ones III', 'Sliding window', 'Medium', 'https://leetcode.com/problems/max-consecutive-ones-iii/'],
  ['Fruit Into Baskets', 'Sliding window', 'Medium', 'https://leetcode.com/problems/fruit-into-baskets/'],
  ['Longest Repeating Character Replacement', 'Sliding window', 'Medium', 'https://leetcode.com/problems/longest-repeating-character-replacement/'],
  ['Binary Subarrays With Sum', 'Sliding window', 'Medium', 'https://leetcode.com/problems/binary-subarrays-with-sum/'],
  ['Subarrays with K Different Integers', 'Sliding window', 'Hard', 'https://leetcode.com/problems/subarrays-with-k-different-integers/'],
  ['Minimum Window Substring', 'Sliding window', 'Hard', 'https://leetcode.com/problems/minimum-window-substring/'],

  // 7. Binary search (10)
  ['Binary Search', 'Binary search', 'Easy', 'https://leetcode.com/problems/binary-search/'],
  ['Search Insert Position / Lower Bound', 'Binary search', 'Easy', 'https://leetcode.com/problems/search-insert-position/'],
  ['Find First and Last Position of Element', 'Binary search', 'Medium', 'https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/'],
  ['Search in Rotated Sorted Array', 'Binary search', 'Medium', 'https://leetcode.com/problems/search-in-rotated-sorted-array/'],
  ['Find Minimum in Rotated Sorted Array', 'Binary search', 'Medium', 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/'],
  ['Find Peak Element', 'Binary search', 'Medium', 'https://leetcode.com/problems/find-peak-element/'],
  ['Koko Eating Bananas', 'Binary search', 'Medium', 'https://leetcode.com/problems/koko-eating-bananas/'],
  ['Capacity To Ship Packages Within D Days', 'Binary search', 'Medium', 'https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/'],
  ['Aggressive Cows / Magnetic Force Between Two Balls', 'Binary search', 'Medium', 'https://leetcode.com/problems/magnetic-force-between-two-balls/'],
  ['Median of Two Sorted Arrays', 'Binary search', 'Hard', 'https://leetcode.com/problems/median-of-two-sorted-arrays/'],

  // 8. Recursion (6)
  ['Pow(x, n)', 'Recursion', 'Medium', 'https://leetcode.com/problems/powx-n/'],
  ['Count Good Numbers', 'Recursion', 'Medium', 'https://leetcode.com/problems/count-good-numbers/'],
  ['Generate All Binary Strings Without Consecutive 1s', 'Recursion', 'Medium', 'https://www.geeksforgeeks.org/problems/generate-all-binary-strings/1'],
  ['Generate Parentheses', 'Recursion', 'Medium', 'https://leetcode.com/problems/generate-parentheses/'],
  ['Subsets (Power Set)', 'Recursion', 'Medium', 'https://leetcode.com/problems/subsets/'],
  ['Subsets II (Unique Subsets)', 'Recursion', 'Medium', 'https://leetcode.com/problems/subsets-ii/'],

  // 9. Backtracking (7)
  ['Combination Sum', 'Backtracking', 'Medium', 'https://leetcode.com/problems/combination-sum/'],
  ['Combination Sum II', 'Backtracking', 'Medium', 'https://leetcode.com/problems/combination-sum-ii/'],
  ['Permutations', 'Backtracking', 'Medium', 'https://leetcode.com/problems/permutations/'],
  ['Letter Combinations of a Phone Number', 'Backtracking', 'Medium', 'https://leetcode.com/problems/letter-combinations-of-a-phone-number/'],
  ['Palindrome Partitioning', 'Backtracking', 'Medium', 'https://leetcode.com/problems/palindrome-partitioning/'],
  ['Word Search', 'Backtracking', 'Medium', 'https://leetcode.com/problems/word-search/'],
  ['N-Queens', 'Backtracking', 'Hard', 'https://leetcode.com/problems/n-queens/'],

  // 10. Linked lists (9)
  ['Reverse Linked List', 'Linked lists', 'Easy', 'https://leetcode.com/problems/reverse-linked-list/'],
  ['Middle of the Linked List', 'Linked lists', 'Easy', 'https://leetcode.com/problems/middle-of-the-linked-list/'],
  ['Linked List Cycle II', 'Linked lists', 'Medium', 'https://leetcode.com/problems/linked-list-cycle-ii/'],
  ['Palindrome Linked List', 'Linked lists', 'Easy', 'https://leetcode.com/problems/palindrome-linked-list/'],
  ['Odd Even Linked List', 'Linked lists', 'Medium', 'https://leetcode.com/problems/odd-even-linked-list/'],
  ['Remove Nth Node From End of List', 'Linked lists', 'Medium', 'https://leetcode.com/problems/remove-nth-node-from-end-of-list/'],
  ['Merge Two Sorted Lists', 'Linked lists', 'Easy', 'https://leetcode.com/problems/merge-two-sorted-lists/'],
  ['Sort List (Merge Sort on LL)', 'Linked lists', 'Medium', 'https://leetcode.com/problems/sort-list/'],
  ['Reverse Nodes in k-Group', 'Linked lists', 'Hard', 'https://leetcode.com/problems/reverse-nodes-in-k-group/'],

  // 11. Stacks (8)
  ['Valid Parentheses', 'Stacks', 'Easy', 'https://leetcode.com/problems/valid-parentheses/'],
  ['Min Stack', 'Stacks', 'Medium', 'https://leetcode.com/problems/min-stack/'],
  ['Next Greater Element I', 'Stacks', 'Easy', 'https://leetcode.com/problems/next-greater-element-i/'],
  ['Next Greater Element II', 'Stacks', 'Medium', 'https://leetcode.com/problems/next-greater-element-ii/'],
  ['Asteroid Collision', 'Stacks', 'Medium', 'https://leetcode.com/problems/asteroid-collision/'],
  ['Sum of Subarray Minimums', 'Stacks', 'Medium', 'https://leetcode.com/problems/sum-of-subarray-minimums/'],
  ['Largest Rectangle in Histogram', 'Stacks', 'Hard', 'https://leetcode.com/problems/largest-rectangle-in-histogram/'],
  ['LRU Cache', 'Stacks', 'Medium', 'https://leetcode.com/problems/lru-cache/'],

  // 12. Queues (5)
  ['Implement Queue using Stacks', 'Queues', 'Easy', 'https://leetcode.com/problems/implement-queue-using-stacks/'],
  ['Implement Stack using Queues', 'Queues', 'Easy', 'https://leetcode.com/problems/implement-stack-using-queues/'],
  ['Sliding Window Maximum', 'Queues', 'Hard', 'https://leetcode.com/problems/sliding-window-maximum/'],
  ['Rotting Oranges (Multi-source BFS Queue)', 'Queues', 'Medium', 'https://leetcode.com/problems/rotting-oranges/'],
  ['Design Circular Queue', 'Queues', 'Medium', 'https://leetcode.com/problems/design-circular-queue/'],

  // 13. Trees (10)
  ['Binary Tree Inorder / Preorder / Postorder Traversal', 'Trees', 'Easy', 'https://leetcode.com/problems/binary-tree-inorder-traversal/'],
  ['Binary Tree Level Order Traversal', 'Trees', 'Medium', 'https://leetcode.com/problems/binary-tree-level-order-traversal/'],
  ['Maximum Depth of Binary Tree', 'Trees', 'Easy', 'https://leetcode.com/problems/maximum-depth-of-binary-tree/'],
  ['Balanced Binary Tree', 'Trees', 'Easy', 'https://leetcode.com/problems/balanced-binary-tree/'],
  ['Diameter of Binary Tree', 'Trees', 'Easy', 'https://leetcode.com/problems/diameter-of-binary-tree/'],
  ['Binary Tree Maximum Path Sum', 'Trees', 'Hard', 'https://leetcode.com/problems/binary-tree-maximum-path-sum/'],
  ['Binary Tree Zigzag Level Order Traversal', 'Trees', 'Medium', 'https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal/'],
  ['Binary Tree Right Side View', 'Trees', 'Medium', 'https://leetcode.com/problems/binary-tree-right-side-view/'],
  ['Lowest Common Ancestor of a Binary Tree', 'Trees', 'Medium', 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/'],
  ['Construct Binary Tree from Preorder and Inorder', 'Trees', 'Medium', 'https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/'],

  // 14. BST (6)
  ['Search in a Binary Search Tree', 'BST', 'Easy', 'https://leetcode.com/problems/search-in-a-binary-search-tree/'],
  ['Insert into a Binary Search Tree', 'BST', 'Medium', 'https://leetcode.com/problems/insert-into-a-binary-search-tree/'],
  ['Delete Node in a BST', 'BST', 'Medium', 'https://leetcode.com/problems/delete-node-in-a-bst/'],
  ['Kth Smallest Element in a BST', 'BST', 'Medium', 'https://leetcode.com/problems/kth-smallest-element-in-a-bst/'],
  ['Validate Binary Search Tree', 'BST', 'Medium', 'https://leetcode.com/problems/validate-binary-search-tree/'],
  ['Lowest Common Ancestor of a BST', 'BST', 'Medium', 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/'],

  // 15. Heaps (6)
  ['Kth Largest Element in an Array', 'Heaps', 'Medium', 'https://leetcode.com/problems/kth-largest-element-in-an-array/'],
  ['Merge k Sorted Lists', 'Heaps', 'Hard', 'https://leetcode.com/problems/merge-k-sorted-lists/'],
  ['Task Scheduler', 'Heaps', 'Medium', 'https://leetcode.com/problems/task-scheduler/'],
  ['Hand of Straights', 'Heaps', 'Medium', 'https://leetcode.com/problems/hand-of-straights/'],
  ['Kth Largest Element in a Stream', 'Heaps', 'Easy', 'https://leetcode.com/problems/kth-largest-element-in-a-stream/'],
  ['Find Median from Data Stream', 'Heaps', 'Hard', 'https://leetcode.com/problems/find-median-from-data-stream/'],

  // 16. Graphs (11)
  ['Number of Provinces', 'Graphs', 'Medium', 'https://leetcode.com/problems/number-of-provinces/'],
  ['Flood Fill', 'Graphs', 'Easy', 'https://leetcode.com/problems/flood-fill/'],
  ['01 Matrix', 'Graphs', 'Medium', 'https://leetcode.com/problems/01-matrix/'],
  ['Surrounded Regions', 'Graphs', 'Medium', 'https://leetcode.com/problems/surrounded-regions/'],
  ['Number of Islands', 'Graphs', 'Medium', 'https://leetcode.com/problems/number-of-islands/'],
  ['Is Graph Bipartite?', 'Graphs', 'Medium', 'https://leetcode.com/problems/is-graph-bipartite/'],
  ['Course Schedule (Cycle Detection)', 'Graphs', 'Medium', 'https://leetcode.com/problems/course-schedule/'],
  ['Course Schedule II (Topological Sort)', 'Graphs', 'Medium', 'https://leetcode.com/problems/course-schedule-ii/'],
  ['Word Ladder', 'Graphs', 'Hard', 'https://leetcode.com/problems/word-ladder/'],
  ['Network Delay Time (Dijkstra)', 'Graphs', 'Medium', 'https://leetcode.com/problems/network-delay-time/'],
  ['Cheapest Flights Within K Stops', 'Graphs', 'Medium', 'https://leetcode.com/problems/cheapest-flights-within-k-stops/'],

  // 17. Dynamic programming (12)
  ['Climbing Stairs', 'Dynamic programming', 'Easy', 'https://leetcode.com/problems/climbing-stairs/'],
  ['House Robber', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/house-robber/'],
  ['House Robber II', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/house-robber-ii/'],
  ['Unique Paths', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/unique-paths/'],
  ['Minimum Path Sum', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/minimum-path-sum/'],
  ['Partition Equal Subset Sum', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/partition-equal-subset-sum/'],
  ['Coin Change', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/coin-change/'],
  ['Target Sum', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/target-sum/'],
  ['Longest Common Subsequence', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/longest-common-subsequence/'],
  ['Edit Distance', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/edit-distance/'],
  ['Best Time to Buy and Sell Stock with Cooldown', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/'],
  ['Longest Increasing Subsequence', 'Dynamic programming', 'Medium', 'https://leetcode.com/problems/longest-increasing-subsequence/'],
];

export const INITIAL_DSA_PROBLEMS: DsaProblem[] = RAW_PROBLEMS.map(([name, topic, difficulty, link], idx) => ({
  id: `dsa-${idx + 1}`,
  name,
  topic,
  difficulty,
  link,
  status: 'Todo',
  notes: '',
  approach: '',
  attempts: 0,
}));

