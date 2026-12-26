import type { TopicContent, TopicId } from "@/lib/sc1008/types";
import { cBasics } from "./c-basics";
import { control } from "./control";
import { pointers } from "./pointers";
import { arrays } from "./arrays";
import { strings } from "./strings";
import { structs } from "./structs";
import { recursion } from "./recursion";
import { linkedLists } from "./linked-lists";
import { cppBasics } from "./cpp-basics";
import { classes } from "./classes";
import { stl } from "./stl";
import { inheritance } from "./inheritance";

export const CONTENT: Record<TopicId, TopicContent> = {
  "c-basics": cBasics,
  control,
  pointers,
  arrays,
  strings,
  structs,
  recursion,
  "linked-lists": linkedLists,
  "cpp-basics": cppBasics,
  classes,
  stl,
  inheritance,
};
