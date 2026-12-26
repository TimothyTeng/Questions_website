# NTU Course Prep

Revision site for three NTU courses. The home page (`/`) picks the course; each course is one tab.

# SC1004 Linear Algebra for Computing (`/sc1004`)

All 12 topics: vectors, matrices, linear systems, linear transformations, matrix algebra, determinants and vector spaces (first half), then orthogonality, least squares, eigenvalues, complex numbers and the DFT (second half).

- **Learn** (`/sc1004/learn`): each topic taught as intuition → key ideas → formulas → step-by-step worked example → exam traps → recall cards, plus an "if you see X, do Y" playbook and interactive figures.
- **Practice** (`/sc1004/practice`): 100 concept + generated questions per topic plus past-paper-style questions written to the difficulty of the final. Choose random, a half of the semester, or specific topics/subtopics; filter to past-paper style; choose when answers are revealed. Progress is stored in the browser.
- **Mock final** (`/sc1004/mock`): the real format — 20 five-option MCQs (10 per half), 5 marks each, 2 hours.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # validate the question bank (counts, options, KaTeX)
npm run build
```

## Where things live

- `src/data/concepts/*.ts` – hand-written conceptual questions (True/False/NEI and MCQ)
- `src/lib/gen/*.ts` – seeded generators for the computational questions; answers are computed with exact fractions (`src/lib/math`)
- `src/data/exam/*.ts` – past-paper-style questions calibrated to the SC1004 final
- `src/lib/bank.ts` – assembles the question bank
- `src/data/lessons/*.ts` – Learn tab content

# SC1001 Prep (`/sc1001`)

Revision for SC1001 Introduction to Computational Thinking and Programming (Python). The final quiz is 90 min on HackerEarth.

- **Practice** (`/sc1001/practice`): 406 questions over 14 topics. MCQ, short answer ("type the exact output") and open-ended. Open-ended answers are marked against a rubric, either by Gemini or by you. Practice questions have AI hints.
- **Coding** (`/sc1001/code`): 41 LeetCode easy/medium-style problems in HackerEarth stdin/stdout format. Python 3.14 (Pyodide) runs in the browser, in a Monaco editor. Submit runs the hidden tests: 1 mark per test, with AC/WA/RE/TLE verdicts.
- **Mock test** (`/sc1001/mock`): a timed test (90-min preset or custom), or one built from questions you pick. It has a question navigator and mark-for-review, keeps your attempt across reloads, and shows marks at the end.

```bash
npm run check:sc1001            # run every "what is printed" answer and every reference solution with Pyodide
npm run check:sc1001 -- strings # only topics/problems matching "strings"
```

## Where things live

- `src/data/sc1001/questions/<topic>.ts`: questions (`verify: true` means the answer is the snippet's real output)
- `src/data/sc1001/problems/*.ts`: coding problems with samples, hidden tests, starter and reference code
- `src/lib/sc1001/harness.ts`: the Python runner shared by the browser worker (`public/sc1001/py-worker.js`) and the check script
- `src/lib/sc1001/ai-server.ts` + `src/app/api/sc1001/ai/route.ts`: Gemini hints, optional open-answer marking and code review. The browser sends only question/problem ids and the student's answer or code; the server builds the prompts. Set `GEMINI_API_KEY` (free from https://aistudio.google.com/apikey) in `.env.local` locally or in Vercel's Environment Variables — see `.env.example`. Test-case marks never depend on AI.

# SC1002 AI Foundation (`/sc1002`)

Written on 26 December 2026, before the course began. No syllabus, slides or past papers were public, so the topics follow the published course description and the detail comes from cited public sources (`src/lib/sc1002/sources.ts`). Check it against the lecture notes once teaching starts on 11 January 2027.

- **Learn** (`/sc1002/learn`): 8 topics with Python cells you can edit and run in the page. Exercise cells check the printed output. Edited code is saved in the browser only.
- **Test** (`/sc1002/test`): a concept quiz (`?mode=quiz`), coding questions with hidden tests (`?mode=code`) and flashcards (`?mode=cards`). `&topic=<id>` preselects a topic. The coding questions use the SC1001 workspace.

```bash
npm run check:sc1002             # run every cell, exercise solution, printed answer and reference solution with Pyodide
npm run check:sc1002 -- --print  # also show what each demo cell prints
```

Content is in `src/data/sc1002/topics/*.ts` and `src/data/sc1002/problems.ts`. Question ids come from their position in the file, so add new ones at the end to keep saved progress correct.

# SC1005 Digital Logic (`/sc1005`)

13 chapters: introduction, number systems & codes, logic gates & Boolean algebra, digital arithmetic, K-maps, digital ICs/PLAs/floating point (Part 1), then combinational building blocks, Verilog for combinational circuits, sequential circuits, sequential Verilog, FSMs, FSMs in Verilog and a Verilog recap (Part 2).

- **Learn** (`/sc1005/learn`): each chapter as intuition → interactive figure → key ideas → diagrams → worked example → exam traps → recall cards, plus an exam playbook. The figures are live simulations: click gate inputs and watch wires change, minimise K-maps, clock flip-flops, step FSMs.
- **Practice** (`/sc1005/practice`): 400 questions at past-paper difficulty, from the lectures, tutorials and past papers: five-option OMR-style MCQs, short answers (numbers, codes, and Boolean expressions marked by truth-table equivalence, optionally requiring a minimal form) and structured design / Verilog questions marked against a rubric.

```bash
npm run check:sc1005            # validate questions, figures, KaTeX and lesson visual ids
npm run check:sc1005 -- kmaps   # only chapters whose id contains "kmaps"
```

## Where things live

- `src/lib/sc1005/types.ts`: question, figure and lesson types (the text markup is described at the top)
- `src/lib/sc1005/logic.ts`: Boolean expression parser, truth tables, Quine–McCluskey minimisation, gate/flip-flop simulation
- `src/components/sc1005/figures/*`: SVG renderers for circuits (auto-laid-out from a netlist), K-maps, timing diagrams and state diagrams
- `src/components/sc1005/viz/kit.tsx` + `viz/topics/<chapter>.tsx`: interactive Learn figures
- `src/data/sc1005/lessons/*.ts`, `src/data/sc1005/questions/*.ts`: chapter content

# SC1008 C and C++ Programming (`/sc1008`)

- **Learn** (`/sc1008/learn`): 12 topics in small steps. Most steps have a program to run and a task that is checked against tests.
- **Test** (`/sc1008/test`): concept quiz, coding questions and flashcards.
- C and C++ are compiled in the browser by Clang (WebAssembly, about 20 MB from jsDelivr on first use, then cached). Code runs in a worker that is stopped after 3 seconds.
- Scope comes from NTU's *SC1008 Freshmen Exemption Test Information* (December 2025). The explanations and most questions are not from lecture notes.

## Where things live

- `src/data/sc1008/`: content, one file per topic. In multiple-choice questions the quiz shuffles the options.
- `src/lib/sc1008/`: types, topic list, progress store, compiler and runner. `public/sc1008/cc-worker.js` loads Clang.
- `npm run check:sc1008` compiles and runs every program in the content and compares it with the stated answer. Add a topic id to check only that topic.
