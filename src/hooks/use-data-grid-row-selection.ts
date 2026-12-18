import * as React from "react";
import type { RowSelectionState } from "@tanstack/react-table";

interface RowSelectionTable {
  atoms: {
    rowSelection: {
      get: () => RowSelectionState;
      subscribe: (listener: () => void) => { unsubscribe: () => void } | (() => void);
    };
  };
}

/**
 * Re-renders the caller when the grid's row selection changes. `useDataGrid`
 * does not subscribe to it on purpose, so a grid with thousands of rows does
 * not re-render its page on every click; read it only where you display it.
 */
export function useDataGridRowSelection(table: RowSelectionTable): RowSelectionState {
  const subscribe = React.useCallback(
    (listener: () => void) => {
      const subscription = table.atoms.rowSelection.subscribe(listener);
      return typeof subscription === "function"
        ? subscription
        : () => subscription.unsubscribe();
    },
    [table],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => table.atoms.rowSelection.get(),
    () => table.atoms.rowSelection.get(),
  );
}
