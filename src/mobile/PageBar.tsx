import type { ReactNode } from "react";
import { ArrowLeft } from "@mynaui/icons-react";

export interface PageBarProps {
  title: string;
  onBack: () => void;
  /** Actions on the right of the bar. */
  right?: ReactNode;
}

/** Sticky primary-colour bar for full-page screens: back arrow, title, optional actions. */
export function PageBar({ title, onBack, right }: PageBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-primary text-primary-foreground shadow-lg">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-2 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={onBack} title="Back" aria-label="Back"
            className="-ml-1 rounded-sm p-2 transition-colors hover:bg-white/10">
            <ArrowLeft className="size-6" />
          </button>
          <h1 className="truncate text-base font-bold">{title}</h1>
        </div>
        <div className="flex items-center gap-2">{right}</div>
      </div>
    </header>
  );
}
