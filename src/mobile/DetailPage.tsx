import type { ReactNode } from "react";
import { PageBar } from "./PageBar";

/** Full-page details screen: PageBar plus padded, spaced content. */
export function DetailPage({ title, onBack, right, children }: { title: string; onBack: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <PageBar title={title} onBack={onBack} right={right} />
      <div className="mx-auto max-w-4xl space-y-6 px-3 py-4 pb-24">{children}</div>
    </div>
  );
}
