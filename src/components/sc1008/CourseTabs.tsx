"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/sc1008", label: "Overview" },
  { href: "/sc1008/learn", label: "Learn" },
  { href: "/sc1008/test", label: "Test" },
];

/** The course's own tabs. The top bar already lists every course, so there is no room for them there. */
export function CourseTabs() {
  const path = usePathname();
  return (
    <nav className="course-tabs" aria-label="SC1008">
      {TABS.map((t) => {
        const on = t.href === "/sc1008" ? path === t.href : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
