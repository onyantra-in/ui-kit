import * as React from "react";

/** True inside a dialog that is in view mode. */
export const ReadOnlyContext = React.createContext(false);

export function useReadOnly(): boolean {
  return React.useContext(ReadOnlyContext);
}

// When an "edit" action (not a "view" one) last asked for a record to open.
let editRequestedAt = 0;
// Long enough for a screen that fetches the record before mounting its dialog.
const EDIT_REQUEST_TTL_MS = 5000;

/** Call right before opening a record so its dialog starts in edit mode. */
export function requestEdit() {
  editRequestedAt = Date.now();
}

/**
 * View-before-edit state for a record dialog. Pass the id of the record being
 * shown, or nothing for a new entry. An existing record starts read-only until
 * `edit()` is called, unless it was opened after `requestEdit()`.
 */
export function useViewMode(recordId: unknown) {
  const [editingId, setEditingId] = React.useState<unknown>(null);
  // A layout effect, so an edit request never paints in view mode first.
  React.useLayoutEffect(() => {
    if (!recordId) {
      // Forget on close, so reopening the same record starts in view mode again.
      setEditingId(null);
    } else if (Date.now() - editRequestedAt < EDIT_REQUEST_TTL_MS) {
      editRequestedAt = 0;
      setEditingId(recordId);
    }
  }, [recordId]);
  return {
    readOnly: !!recordId && editingId !== recordId,
    edit: () => setEditingId(recordId),
    /** Back to view mode, e.g. after a save that keeps the dialog open. */
    lock: () => setEditingId(null),
  };
}
