import "./leetcode.css";

export default function LeetcodeLayout({ children }: LayoutProps<"/leetcode">) {
  return <div className="lc">{children}</div>;
}
