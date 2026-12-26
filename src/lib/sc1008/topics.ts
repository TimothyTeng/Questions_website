import type { Lang, TopicId } from "./types";

export interface TopicMeta {
  id: TopicId;
  n: number;
  name: string;
  lang: Lang;
  /** Teaching week in NTU's published schedule, which only lists weeks 1–8 (the C half). */
  week?: number;
  blurb: string;
  color: string;
  /** Where the scope comes from. "FET" = NTU's SC1008 Freshmen Exemption Test Information (Dec 2025). */
  source: string;
}

const HUI = "S.C. Hui, Introduction to C Programming";

export const TOPICS: TopicMeta[] = [
  { id: "c-basics", n: 1, name: "Basic C Programming", lang: "c", week: 1, blurb: "Program structure, data types, operators, assignments, printf / scanf", color: "var(--t-vec)", source: `FET topic 1, week 1 · ${HUI}, ch. 1, 3–5` },
  { id: "control", n: 2, name: "Control Constructs & Functions", lang: "c", week: 2, blurb: "Branching, looping, functions, parameter passing, scope, side effects, #define", color: "var(--t-mat)", source: `FET topic 1, week 2 · ${HUI}, ch. 6–8, 13–14` },
  { id: "pointers", n: 3, name: "Pointers", lang: "c", week: 3, blurb: "Addresses, dereferencing, pointer operations, pass by reference", color: "var(--t-ls)", source: `FET topic 2, week 3 · ${HUI}, §8.5–8.6` },
  { id: "arrays", n: 4, name: "Arrays", lang: "c", week: 4, blurb: "1-D and 2-D arrays, arrays and pointers, arrays as arguments", color: "var(--t-sys)", source: `FET topic 2, week 4 · ${HUI}, ch. 9` },
  { id: "strings", n: 5, name: "Character Strings", lang: "c", week: 5, blurb: "String constants and variables, string I/O, character and string functions", color: "var(--t-ltr)", source: `FET topic 2, week 5 · ${HUI}, ch. 10` },
  { id: "structs", n: 6, name: "Structures", lang: "c", week: 6, blurb: "typedef, arrays of structures, nested structures, pointers to structures, enum", color: "var(--t-alg)", source: `FET topic 2, week 6 · ${HUI}, ch. 11` },
  { id: "recursion", n: 7, name: "Recursion", lang: "c", week: 7, blurb: "Base and recursive cases, tracing, recursive versus iterative", color: "var(--t-eig)", source: `FET topic 3, week 7 · ${HUI}, §8.7` },
  { id: "linked-lists", n: 8, name: "Linked Lists", lang: "c", week: 8, blurb: "malloc / free, nodes, traversal, insertion, deletion", color: "var(--t-det)", source: "FET topic 4, week 8" },
  { id: "cpp-basics", n: 9, name: "Basic C++", lang: "cpp", blurb: "cin / cout, references, strings, overloading, function templates, new / delete", color: "var(--t-dft)", source: "FET topic 5 and sample C++ questions 1–2" },
  { id: "classes", n: 10, name: "Classes & Objects", lang: "cpp", blurb: "Constructors, destructors, methods, static members, access control, unions", color: "var(--t-cx)", source: "FET topic 6 and sample C++ question 3" },
  { id: "stl", n: 11, name: "STL Basics", lang: "cpp", blurb: "std::array, std::vector, iterators, sort and accumulate", color: "var(--t-vsp)", source: "FET topic 7 and sample C++ question 5" },
  { id: "inheritance", n: 12, name: "Inheritance & Polymorphism", lang: "cpp", blurb: "Overriding, multilevel and multiple inheritance, virtual functions", color: "var(--t-orth)", source: "FET topic 8 and sample C++ question 4" },
];

export const topicById = (id: TopicId) => TOPICS.find((t) => t.id === id)!;
export const PARTS = [
  { lang: "c" as const, name: "Part 1 · C", note: "weeks 1–8 of the published schedule" },
  { lang: "cpp" as const, name: "Part 2 · C++", note: "after the C half; the published schedule gives no week numbers" },
];
