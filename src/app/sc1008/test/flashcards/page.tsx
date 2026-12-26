import type { Metadata } from "next";
import { Flashcards } from "./Flashcards";

export const metadata: Metadata = { title: "Flashcards · SC1008 Prep" };

export default function Sc1008FlashcardsPage() {
  return <Flashcards />;
}
