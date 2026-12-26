"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AccountMenu } from "./AccountMenu";

const TABS = [
  { href: "/", label: "Home" },
  { href: "/sc1004", label: "Linear Algebra" },
  { href: "/sc1001", label: "SC1001" },
  { href: "/sc1002", label: "SC1002" },
  { href: "/sc1005", label: "SC1005" },
  { href: "/sc1008", label: "SC1008" },
  { href: "/hp1000", label: "HP1000" },
  { href: "/he1002", label: "HE1002" },
  { href: "/he1004", label: "HE1004S" },
  { href: "/leetcode", label: "LeetCode" },
];

/** Each course's own pages, shown after the course tabs while inside that course. */
const SUBTABS: Record<string, { href: string; label: string }[]> = {
  "/sc1004": [
    { href: "/sc1004/learn", label: "Learn" },
    { href: "/sc1004/practice", label: "Practice" },
    { href: "/sc1004/mock", label: "Mock final" },
  ],
  "/sc1001": [
    { href: "/sc1001/practice", label: "Practice" },
    { href: "/sc1001/code", label: "Coding" },
    { href: "/sc1001/mock", label: "Mock test" },
  ],
  "/sc1002": [
    { href: "/sc1002/learn", label: "Learn" },
    { href: "/sc1002/test", label: "Test" },
  ],
  "/sc1005": [
    { href: "/sc1005/learn", label: "Learn" },
    { href: "/sc1005/practice", label: "Practice" },
    { href: "/sc1005/code", label: "Verilog coding" },
  ],
  "/sc1008": [], // shows its tabs in the page, see CourseTabs
  "/hp1000": [
    { href: "/hp1000/learn", label: "Learn" },
    { href: "/hp1000/flashcards", label: "Flashcards" },
    { href: "/hp1000/questions", label: "Questions" },
  ],
  "/he1002": [
    { href: "/he1002/learn", label: "Learn" },
    { href: "/he1002/flashcards", label: "Flashcards" },
    { href: "/he1002/quiz", label: "Quiz" },
    { href: "/he1002/formulas", label: "Formulas" },
    { href: "/he1002/questions", label: "Questions" },
  ],
  "/he1004": [
    { href: "/he1004/learn", label: "Learn" },
    { href: "/he1004/flashcards", label: "Flashcards" },
    { href: "/he1004/quiz", label: "MCQ" },
    { href: "/he1004/formulas", label: "Formulas" },
    { href: "/he1004/questions", label: "Questions" },
  ],
  "/leetcode": [
    { href: "/leetcode/learn", label: "Topics" },
    { href: "/leetcode/patterns", label: "Pattern finder" },
    { href: "/leetcode/problems", label: "Problem list" },
  ],
};

export function Nav() {
  const path = usePathname();
  const course = Object.keys(SUBTABS).find((c) => path.startsWith(c));
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const tabs = useRef<HTMLElement>(null);

  // The sub-tabs sit after every course, so on narrower screens bring the current one into view.
  useEffect(() => {
    const nav = tabs.current;
    const tab = nav?.querySelector<HTMLElement>(".tab.sub.active") ?? nav?.querySelector<HTMLElement>(".tab.active");
    if (nav && tab) nav.scrollLeft += tab.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [path]);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        {course === "/sc1001" ? (
          <Link href="/sc1001" className="brand">
            SC1001<span>·</span>Python <small className="muted">Prep</small>
          </Link>
        ) : course === "/sc1002" ? (
          <Link href="/sc1002" className="brand">
            SC1002<span>·</span>AI Foundation <small className="muted">Prep</small>
          </Link>
        ) : course === "/sc1005" ? (
          <Link href="/sc1005" className="brand">
            SC1005<span>·</span>Digital Logic <small className="muted">Prep</small>
          </Link>
        ) : course === "/sc1008" ? (
          <Link href="/sc1008" className="brand">
            SC1008<span>·</span>C &amp; C++ <small className="muted">Prep</small>
          </Link>
        ) : course === "/hp1000" ? (
          <Link href="/hp1000" className="brand">
            HP1000<span>·</span>Psychology <small className="muted">Prep</small>
          </Link>
        ) : course === "/he1002" ? (
          <Link href="/he1002" className="brand">
            HE1002<span>·</span>Macroeconomics <small className="muted">Prep</small>
          </Link>
        ) : course === "/he1004" ? (
          <Link href="/he1004" className="brand">
            HE1004S<span>·</span>Maths for Economists <small className="muted">Prep</small>
          </Link>
        ) : course === "/leetcode" ? (
          <Link href="/leetcode" className="brand">
            LeetCode<span>·</span>Patterns <small className="muted">Prep</small>
          </Link>
        ) : course === "/sc1004" ? (
          <Link href="/sc1004" className="brand">
            SC1004<span>·</span>Linear Algebra <small className="muted">Prep</small>
          </Link>
        ) : (
          <Link href="/" className="brand">
            NTU<span>·</span>Prep
          </Link>
        )}
        <nav className="tabs" ref={tabs}>
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={`tab ${isActive(t.href) ? "active" : ""}`}>
              {t.label}
            </Link>
          ))}
          {course && SUBTABS[course].length > 0 && <span className="tab-sep" aria-hidden />}
          {course &&
            SUBTABS[course].map((t) => (
              <Link key={t.href} href={t.href} className={`tab sub ${isActive(t.href) ? "active" : ""}`}>
                {t.label}
              </Link>
            ))}
        </nav>
        <AccountMenu />
      </div>
    </header>
  );
}
