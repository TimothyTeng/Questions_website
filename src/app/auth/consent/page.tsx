import type { Metadata } from "next";
import { Consent } from "./Consent";

export const metadata: Metadata = { title: "Allow access · NTU Course Prep" };

export default function ConsentPage() {
  return <Consent />;
}
