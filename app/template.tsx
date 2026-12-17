import { ScrollReveal } from "@/components/ui/ScrollReveal";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="zh-route-enter">
      <ScrollReveal />
      {children}
    </div>
  );
}
