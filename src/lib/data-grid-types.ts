import type {
  Cell,
  ColumnPinningPosition,
  RowData,
} from "@tanstack/react-table";
import type * as React from "react";

import type { DataGridFeatures } from "./data-grid-features";

export type Direction = "ltr" | "rtl";

export type RowHeightValue = "short" | "medium" | "tall" | "extra-tall";

export type NavigationDirection =
  | "up"
  | "down"
  | "left"
  | "right"
  | "home"
  | "end"
  | "ctrl+up"
  | "ctrl+down"
  | "ctrl+home"
  | "ctrl+end"
  | "pageup"
  | "pagedown"
  | "pageleft"
  | "pageright"
  | "tab"
  | "shift+tab";

export interface ColumnSelectOption {
  label: string;
  value: string;
  /** Shown in the collapsed cell instead of `label` (combobox only). `label` is for the list. */
  shortLabel?: string;
  count?: number;
  icon?: React.ComponentType<React.ComponentProps<"svg">>;
}

export type PlainColumnVariant = "text" | "long-text" | "url" | "date";

export interface ColumnVariantOptions {
  number: {
    min?: number;
    max?: number;
    step?: number;
    format?: Intl.NumberFormatOptions;
  };
  boolean: {
    control?: "checkbox" | "switch";
  };
  select: {
    options: ColumnSelectOption[];
  };
  "multi-select": {
    /** Static list, or a function of the row for per-row options. */
    // biome-ignore lint/suspicious/noExplicitAny: row type is erased in column meta
    options: ColumnSelectOption[] | ((row: any, rowIndex: number) => ColumnSelectOption[]);
  };
  combobox: {
    /** Static list, or a function of the row for per-row options. */
    // biome-ignore lint/suspicious/noExplicitAny: row type is erased in column meta
    options: ColumnSelectOption[] | ((row: any, rowIndex: number) => ColumnSelectOption[]);
  };
  action: {
    /** Decorative; the cell itself carries the accessible name. */
    icon: React.ComponentType<{ className?: string }>;
    /** Accessible name of the cell. */
    label: string;
    // biome-ignore lint/suspicious/noExplicitAny: row type is erased in column meta
    onAction: (row: any, rowIndex: number) => void;
    /** For actions that only show something: stays usable in a read-only grid. */
    allowReadOnly?: boolean;
  };
  file: {
    maxFileSize?: number;
    maxFiles?: number;
    accept?: string;
    multiple?: boolean;
  };
}

export type ColumnVariant = PlainColumnVariant | keyof ColumnVariantOptions;

export type ColumnVariantMeta =
  | { variant?: PlainColumnVariant }
  | {
      [TVariant in keyof ColumnVariantOptions]: {
        variant: TVariant;
      } & ColumnVariantOptions[TVariant];
    }[keyof ColumnVariantOptions];

export type DataGridColumnMeta = {
  label?: string;
  icon?: React.ComponentType<React.ComponentProps<"svg">>;
  editor?: React.ComponentType<CellEditorProps>;
  parseValue?: (text: string) => unknown;
  formatValue?: (value: unknown) => string;
  emptyValue?: unknown;
  /** Darkens the start/end border to mark this column as a column-group edge. */
  groupBoundary?: "start" | "end" | "both";
  /**
   * Extra classes for the column's cells. Merged last, so it can override the
   * defaults, e.g. `p-0` to remove the cell padding.
   */
  cellClassName?: string;
  /**
   * Control shown in the column filter row of a read-only grid. Defaults to
   * "select" for select, multi-select and boolean columns, otherwise "text".
   * "multi-select" keeps rows matching any chosen option; its filter value is
   * a string array, e.g. for `initialState.columnFilters`.
   */
  filterVariant?: "text" | "select" | "multi-select";
  /**
   * Text filter only: fuzzy match (e.g. "52" matches "5,235/-") instead of the default
   * case-insensitive "starts with". Default false.
   */
  filterFuzzy?: boolean;
  /**
   * Dropdown choices for `filterVariant: "select"` or `"multi-select"`. Defaults to the column's
   * own options, or to the distinct values found in the data.
   */
  filterOptions?: ColumnSelectOption[];
  writeCell?: (element: HTMLElement, value: unknown) => void;
  /**
   * Returns a row's contribution to this column's total. Setting it on any
   * visible column shows a total row fixed at the bottom of the grid. The
   * results are summed over the rows shown (filtered rows and separator rows
   * are left out); non-finite and empty results are skipped.
   */
  // biome-ignore lint/suspicious/noExplicitAny: row type is erased in column meta
  total?: (row: any) => number | null | undefined;
  /** Renders the column's total. Defaults to the locale's number format. */
  formatTotal?: (total: number) => React.ReactNode;
  /**
   * Fixed text in this column's total row cell, for a column without `total`.
   * Also shows the total row. There is no caption unless a column sets one.
   */
  totalLabel?: React.ReactNode;
  /** Alignment of this column's total row cell. Default "left". */
  totalAlign?: "left" | "right";
} & ColumnVariantMeta;

export interface CellEditorProps {
  value: unknown;
  pendingChar: string | null;
  onValueChange: (value: unknown) => void;
  onCommit: () => void;
  onCancel: () => void;
}

export interface FileCellData {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
}

export interface CellPosition {
  rowId: string;
  columnId: string;
}

export interface CellError extends CellPosition {
  message: string;
}

export interface CellPresence extends CellPosition {
  name: string;
  color: string;
}

export interface EditingCell extends CellPosition {
  pendingChar?: string;
}

export interface StartEditingOptions {
  pendingChar?: string;
}

export interface StopEditingOptions {
  direction?: NavigationDirection;
  moveToNextRow?: boolean;
}

export interface CellUpdate {
  rowId: string;
  columnId: string;
  value: unknown;
}

export interface RowUpdate {
  rowId: string;
  values: Record<string, unknown>;
}

export interface UpdateCellsOptions {
  batch?: boolean;
  history?: boolean;
}

export interface CellChange {
  rowId: string;
  columnId: string;
  previousValue: unknown;
  newValue: unknown;
}

export type DataChangeReason =
  | "edit"
  | "paste"
  | "update-cells"
  | "add-rows"
  | "delete-rows"
  | "undo"
  | "redo";

export interface DataChangeDetails<TData = unknown> {
  reason: DataChangeReason;
  changes: CellChange[];
  addedRows: TData[];
  removedRows: TData[];
}

export interface AddRowsOptions {
  afterRowId?: string;
  beforeRowId?: string;
}

export type CreateRowDetails =
  | {
      reason: "add-row-press";
      event?:
        | React.MouseEvent<HTMLElement>
        | React.KeyboardEvent<HTMLDivElement>;
    }
  | { reason: "insert-below"; event: KeyboardEvent; afterRowId: string }
  | { reason: "paste"; event?: undefined };

export interface UndoRedoState {
  canUndo: boolean;
  canRedo: boolean;
}

export interface ColumnValueReader<TData extends RowData = RowData> {
  (row: { original: TData; index: number }): unknown;
}

export interface ColumnWindowItem {
  index: number;
  start: number;
  end: number;
}

export interface ColumnWindow {
  items: ColumnWindowItem[];
  centerStart: number;
  centerEnd: number;
  startCount: number;
  centerCount: number;
}

export interface DataGridCellProps<TData extends RowData> {
  cell: Cell<DataGridFeatures, TData>;
  columnIndex: number;
  width: number;
  rowHeight: RowHeightValue;
  isEditing: boolean;
  isFocused: boolean;
  isSelected: boolean;
  isSearchMatch: boolean;
  isActiveSearchMatch: boolean;
  presence: CellPresence | null;
  errorMessage?: string;
  readOnly: boolean;
  pinned: ColumnPinningPosition;
  pinnedOffset: number;
  grow: boolean;
  showStartBorder: boolean;
  showEndBorder: boolean;
}

export interface PasteResult {
  cellCount: number;
  addedRowCount: number;
  skippedCount: number;
}

export interface ClipboardNotice {
  variant: "success" | "error";
  message: string;
  paste?: PasteResult;
}

export interface ContextMenuState {
  open: boolean;
  x: number;
  y: number;
}

export type ContextMenuBuiltInItem =
  | "copy"
  | "cut"
  | "paste"
  | "clear"
  | "deleteRows";

export interface ContextMenuCustomItems {
  label?: React.ReactNode;
  start?: React.ReactNode;
  end?: React.ReactNode;
}

export interface PasteDialogState {
  open: boolean;
  rowsNeeded: number;
  clipboardText: string;
}
