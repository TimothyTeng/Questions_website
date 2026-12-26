import { CourseTabs } from "@/components/sc1008/CourseTabs";
import "../sc1001/sc1001.css";
import "./sc1008.css";

export default function Sc1008Layout({ children }: LayoutProps<"/sc1008">) {
  return (
    <div className="sc8">
      <CourseTabs />
      {children}
    </div>
  );
}
