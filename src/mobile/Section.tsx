import type { ReactNode } from "react";
import { Label } from "../components/base/label";

/** Flat section: uppercase label with a divider line, then its content. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <Label className="shrink-0 text-sm uppercase tracking-wide text-muted-foreground">{title}</Label>
        <div className="flex-1 border-t border-border" />
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/** Label/value row. Renders nothing for an empty value. Pass `href` to make the value a link. */
export function Row({ label, value, href }: { label: string; value?: ReactNode; href?: string }) {
  if (value === null || value === undefined || value === "" || value === false) return null;
  return (
    <div className="text-sm">
      <Label className="text-muted-foreground">{label}</Label>
      {href ? (
        <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
          className="block break-words text-primary underline">{value}</a>
      ) : (
        <p className="whitespace-pre-line break-words">{value}</p>
      )}
    </div>
  );
}
