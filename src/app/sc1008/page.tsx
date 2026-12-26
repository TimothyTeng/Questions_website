import type { Metadata } from "next";
import { CARDS, PROBLEMS, QUESTIONS } from "@/lib/sc1008/bank";
import { Overview } from "./Overview";

export const metadata: Metadata = {
  title: "SC1008 Prep",
  description: "Learn and test yourself on SC1008 C and C++ Programming, with a C/C++ compiler in the browser.",
};

const FET = "https://www.ntu.edu.sg/media/docs/librariesprovider118/ug/exemptions/sc1008-fet-info.pdf";
const BOOK = "https://www.ntu.edu.sg/docs/librariesprovider118/ug/exemptions/sc1008---reference-book---introduction-to-c-programming.pdf";

export default function Sc1008Home() {
  const official = PROBLEMS.filter((p) => p.official).length;
  return (
    <div className="page">
      <h1>SC1008 · C and C++ Programming</h1>
      <p className="lead">
        3 AU. C comes first, from basic programs to linked lists, followed by C++: classes, the STL, inheritance and polymorphism. The Semester 2 course listing shows no exam scheduled.
      </p>
      <Overview counts={{ questions: QUESTIONS.length, problems: PROBLEMS.length, official, cards: CARDS.length }} />
      <section className="card" style={{ marginTop: 28 }}>
        <h2>Where this comes from</h2>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>
            <a href={FET} target="_blank" rel="noreferrer">
              NTU&apos;s SC1008 Freshmen Exemption Test Information
            </a>{" "}
            (December 2025) sets the topics, the order of weeks 1–8 and the {official} official sample questions.
          </li>
          <li>
            <a href={BOOK} target="_blank" rel="noreferrer">
              S.C. Hui, Introduction to C Programming
            </a>
            , a reference book for the course, was used to check the scope of the C topics.
          </li>
          <li>The explanations and the other questions were written for this site. They are not from your lecture slides, so when the two differ, follow the slides.</li>
          <li>The published information does not say how the course is assessed. Check NTULearn for that.</li>
        </ul>
      </section>
    </div>
  );
}
