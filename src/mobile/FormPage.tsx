import type { FormEvent, ReactNode } from "react";
import { PageBar } from "./PageBar";
import { Button } from "../components/base/button";

export interface FormPageProps {
  title: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  busy?: boolean;
  error?: string;
  saveLabel?: string;
  saveDisabled?: boolean;
  children: ReactNode;
}

/** Full-page form: PageBar, content, and a sticky Cancel / Save bar. Use for every add, edit and action form. */
export function FormPage({ title, onClose, onSubmit, busy, error, saveLabel = "Save", saveDisabled, children }: FormPageProps) {
  return (
    <form onSubmit={onSubmit} className="min-h-screen bg-background">
      <PageBar title={title} onBack={onClose} />
      <div className="mx-auto max-w-4xl space-y-6 px-3 py-4 pb-24">
        {children}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-background pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-4xl justify-end gap-2 px-3 py-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy || saveDisabled}>{busy ? "Saving..." : saveLabel}</Button>
        </div>
      </div>
    </form>
  );
}
