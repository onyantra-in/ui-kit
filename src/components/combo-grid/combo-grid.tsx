"use client";

import { rankItem } from "@tanstack/match-sorter-utils";
import type { ColumnDef, RowData } from "@tanstack/react-table";
import { Search, X } from "lucide-react";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";

import { Button } from "../base/button";
import { Input } from "../base/input";
import { DataGrid } from "../data-grid/data-grid";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback";
import { useDataGrid, type UseDataGridProps } from "../../hooks/use-data-grid";
import { cn } from "../../lib/utils";

// Mirrors the grid's own selected-row look. Each cell paints an opaque
// background, so the tint is also applied as an inline style per cell.
const HIGHLIGHT_CLASSES = ["ring-inset", "ring-1", "ring-primary/60", "bg-primary/5"];
const HIGHLIGHT_CELL_BG = "color-mix(in oklab, var(--primary) 5%, var(--background))";
// A dropdown filter also renders a hidden form input, which must not take focus.
const FILTER_INPUT_SELECTOR =
  '[data-slot="data-grid-column-filter-row"] input:not([aria-hidden="true"])';

type ComboGridColumn<TData extends RowData> = ColumnDef<DataGridFeatures, TData>;

interface ComboGridProps<TData extends RowData>
  extends Omit<UseDataGridProps<TData>, "columns" | "onDataChange"> {
  columns: ComboGridColumn<TData>[];
  className?: string;
  loading?: boolean;
  height?: number;
  maxHeight?: string | null;
  stretchColumns?: boolean;
  searchPlaceholder?: string;
  /**
   * Filters each column from an input under its header, in place of the single
   * search bar. Tab and Shift+Tab move between those inputs only.
   */
  showColumnFilters?: boolean;
  /** Replaces the default fuzzy match across accessor columns. Return true to keep the row. */
  filterRow?: (row: TData, query: string) => boolean;
  /**
   * "multiple" (default): checkboxes; Enter toggles the highlighted row.
   * "single": no checkboxes; Enter or a click picks the row through `onSelect`.
   */
  selectionMode?: "single" | "multiple";
  /** Single mode: id (`getRowId`) of the current row, highlighted on open. */
  value?: string;
  /** Single mode: the picked row. */
  onSelect?: (row: TData) => void;
}

function getSearchValue<TData extends RowData>(
  column: ComboGridColumn<TData>,
  row: TData,
  index: number,
): unknown {
  if ("accessorFn" in column && column.accessorFn) {
    return column.accessorFn(row, index);
  }
  if ("accessorKey" in column && column.accessorKey) {
    return (row as Record<string, unknown>)[String(column.accessorKey)];
  }
  return undefined;
}

/**
 * DataGrid wrapped with a combobox-style search bar: arrow keys move a
 * highlighted row cursor (without moving real cell focus) and Enter toggles
 * that row's checkbox selection. The query fuzzy-filters `data` across every
 * accessor column before it reaches the grid.
 *
 * Selection only: cells cannot be focused or edited, and Tab stays on the
 * search input.
 */
export function ComboGrid<TData extends RowData>({
  data,
  columns,
  loading,
  height,
  maxHeight,
  stretchColumns,
  className,
  searchPlaceholder = "Search...",
  showColumnFilters = false,
  filterRow,
  selectionMode = "multiple",
  value,
  onSelect,
  ...rest
}: ComboGridProps<TData>) {
  const [query, setQuery] = React.useState("");
  const [appliedQuery, setAppliedQuery] = React.useState("");
  const [highlightIndex, setHighlightIndex] = React.useState<number | null>(null);
  const highlightedRowRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const lastFilterRef = React.useRef<HTMLElement | null>(null);
  const isSingle = selectionMode === "single";

  const filteredData = React.useMemo(() => {
    const needle = appliedQuery.trim();
    if (!needle) return data;
    if (filterRow) return data.filter((row) => filterRow(row, needle));
    return data.filter((row, index) =>
      columns.some((column) => {
        const value = getSearchValue(column, row, index);
        return value != null && rankItem(String(value), needle).passed;
      }),
    );
  }, [data, columns, appliedQuery, filterRow]);

  const dataGridProps = useDataGrid<TData>({
    ...rest,
    data: filteredData,
    columns,
    rowCheckboxes: !isSingle,
    readOnly: true,
    enableRowSelection: !isSingle,
  });

  const { table, rowMapRef, rowVirtualizerRef, dir } = dataGridProps;

  const columnFilters = table.state.columnFilters;

  // Row positions change with the column filters, so drop the highlight.
  React.useEffect(() => {
    if (!isSingle) setHighlightIndex(null);
  }, [isSingle, columnFilters]);

  // Column filter mode opens in the first filter, ready to type.
  React.useEffect(() => {
    if (!showColumnFilters) return;
    const frame = requestAnimationFrame(() => focusInput());
    return () => cancelAnimationFrame(frame);
  }, [showColumnFilters]);

  function focusInput() {
    const target = showColumnFilters
      ? (lastFilterRef.current?.isConnected
          ? lastFilterRef.current
          : gridRef.current?.querySelector<HTMLElement>(FILTER_INPUT_SELECTOR))
      : inputRef.current;
    target?.focus({ preventScroll: true });
  }

  // Reflect highlightIndex onto the row's DOM node, like a combobox "active
  // option" cursor that never moves real focus. Runs every render so a
  // re-mounted (virtualized) row picks the highlight back up.
  React.useEffect(() => {
    const targetEl =
      highlightIndex === null ? null : (rowMapRef.current.get(highlightIndex) ?? null);

    if (targetEl === highlightedRowRef.current) return;

    if (highlightedRowRef.current) {
      highlightedRowRef.current.classList.remove(...HIGHLIGHT_CLASSES);
      for (const cell of highlightedRowRef.current.querySelectorAll<HTMLElement>(
        '[data-slot="data-grid-cell"]',
      )) {
        cell.style.background = "";
      }
    }

    if (targetEl) {
      targetEl.classList.add(...HIGHLIGHT_CLASSES);
      for (const cell of targetEl.querySelectorAll<HTMLElement>(
        '[data-slot="data-grid-cell"]',
      )) {
        cell.style.background = HIGHLIGHT_CELL_BG;
      }
    }

    highlightedRowRef.current = targetEl;
  });

  // Keeps the grid out of the Tab order (column filter inputs excepted): focus
  // stays on an input and the arrow keys drive the highlight. The grid re-adds tab stops as it
  // re-renders (and virtualizes), hence the observer.
  React.useEffect(() => {
    const root = gridRef.current;
    if (!root) return;
    const removeTabStops = () => {
      for (const el of root.querySelectorAll<HTMLElement>(
        "[tabindex], button, input, a[href]",
      )) {
        if (showColumnFilters && el.matches(FILTER_INPUT_SELECTOR)) continue;
        if (el.tabIndex !== -1) el.tabIndex = -1;
      }
    };
    removeTabStops();
    const observer = new MutationObserver(removeTabStops);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributeFilter: ["tabindex"],
    });
    return () => observer.disconnect();
  }, [showColumnFilters]);

  // Single mode opens on the current value, else on the first row, and moves to
  // the first match while searching, so Enter always has a row to pick.
  React.useEffect(() => {
    if (!isSingle) return;
    const rows = table.getRowModel().rows;
    const current = rows.findIndex((row) => row.id === value);
    const next = current >= 0 ? current : rows.length > 0 ? 0 : null;
    setHighlightIndex(next);
    if (next === null) return;
    // A frame later: on opening, the grid has no size to scroll within yet.
    const frame = requestAnimationFrame(() =>
      rowVirtualizerRef.current?.scrollToIndex(next, { align: "auto" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [isSingle, value, appliedQuery, columnFilters, data]);

  // Mouse events are taken over in the capture phase so the grid's own cell
  // focus, range selection and editing never run. That also covers the checkbox
  // cell, whose row is toggled here instead of by the checkbox.
  function getPressedRow(event: React.MouseEvent) {
    const target = event.target as Element;
    const cell = target.closest<HTMLElement>('[data-slot="data-grid-cell"]');
    if (!cell) return null;
    event.stopPropagation();
    const rows = table.getRowModel().rows;
    const index = rows.findIndex((row) => row.id === cell.dataset.rowId);
    return index < 0
      ? null
      : { row: rows[index]!, index, columnId: cell.dataset.columnId };
  }

  function onGridMouseDown(event: React.MouseEvent) {
    const target = event.target as Element;
    if (!target.closest('[data-slot="data-grid-body"]')) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onGridClick(event: React.MouseEvent) {
    const pressed = getPressedRow(event);
    if (!pressed) return;
    setHighlightIndex(pressed.index);
    if (isSingle) onSelect?.(pressed.row.original);
    else if (pressed.columnId === "select" || rest.enableRowClickSelection) {
      event.preventDefault();
      pressed.row.toggleSelected();
    }
    focusInput();
  }

  // Clicking a checkbox, blank space or the scrollbar must not strand the
  // arrow keys away from the input.
  function onGridFocus(event: React.FocusEvent) {
    const slot = (event.target as HTMLElement).dataset.slot;
    const isCheckbox = event.target.getAttribute("role") === "checkbox";
    if (isCheckbox || slot === "data-grid" || slot === "data-grid-cell") {
      focusInput();
    } else if (event.target.matches(FILTER_INPUT_SELECTOR)) {
      lastFilterRef.current = event.target as HTMLElement;
    }
  }

  const applyQuery = useDebouncedCallback((value: string) => {
    setAppliedQuery(value);
    setHighlightIndex(null);
  }, 150);

  function onQueryChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setQuery(value);
    // No debounce in single mode: a quick type + Enter must pick from the
    // filtered rows, not the previous ones.
    if (isSingle) setAppliedQuery(value);
    else applyQuery(value);
  }

  function onClear() {
    setQuery("");
    setAppliedQuery("");
    setHighlightIndex(null);
    inputRef.current?.focus();
  }

  // Captured, so the keys reach the grid before the filter input or a dialog.
  function onFilterKeyDown(event: React.KeyboardEvent) {
    const target = event.target as HTMLInputElement;
    if (!showColumnFilters || !target.matches(FILTER_INPUT_SELECTOR)) return;
    // An open dropdown filter keeps its arrows, Enter and Escape. Closed, they
    // drive the rows; typing, a click or Alt+Down opens it.
    const isOpenDropdown = target.getAttribute("aria-expanded") === "true";
    if (event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      const inputs = [...gridRef.current!.querySelectorAll<HTMLElement>(FILTER_INPUT_SELECTOR)];
      const step = event.shiftKey ? -1 : 1;
      inputs[(inputs.indexOf(target) + step + inputs.length) % inputs.length]?.focus();
      return;
    }
    // Escape clears the filter text first.
    if (isOpenDropdown || event.altKey || (event.key === "Escape" && target.value !== "")) return;
    onKeyDown(event);
    if (event.defaultPrevented) event.stopPropagation();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Tab") {
      // Stopped too, so a surrounding dialog's focus trap does not move focus.
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const rows = table.getRowModel().rows;
      if (rows.length === 0) return;

      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next =
        highlightIndex === null
          ? delta > 0
            ? 0
            : rows.length - 1
          : Math.min(rows.length - 1, Math.max(0, highlightIndex + delta));

      setHighlightIndex(next);
      rowVirtualizerRef.current?.scrollToIndex(next, { align: "auto" });
      return;
    }

    if (event.key === "Enter") {
      // Ctrl/Cmd+Enter is left to the surrounding form or dialog.
      if (highlightIndex === null || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const row = table.getRowModel().rows[highlightIndex];
      if (!row) return;
      if (isSingle) onSelect?.(row.original);
      else row.toggleSelected();
      return;
    }

    if (event.key === "Escape" && highlightIndex !== null) {
      event.preventDefault();
      setHighlightIndex(null);
    }
  }

  return (
    <div dir={dir} className={cn("flex flex-col gap-2", className)}>
      {!showColumnFilters && (
        <div
          role="search"
          className="flex items-center gap-2 rounded-md border bg-background px-3 py-1.5"
        >
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <Input
            ref={inputRef}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={searchPlaceholder}
            className="h-(--control-h-sm) flex-1 border-none bg-transparent px-0 shadow-none focus-visible:ring-0"
            value={query}
            onChange={onQueryChange}
            onKeyDown={onKeyDown}
          />
          {query.length > 0 && (
            <Button
              aria-label="Clear search"
              variant="ghost"
              size="icon"
              className="size-(--control-h-xs) shrink-0"
              onClick={onClear}
            >
              <X />
            </Button>
          )}
        </div>
      )}
      <div
        ref={gridRef}
        className={cn("flex min-h-0 flex-1 flex-col", isSingle && "cursor-pointer")}
        onMouseDownCapture={onGridMouseDown}
        onClickCapture={onGridClick}
        onDoubleClickCapture={getPressedRow}
        onContextMenuCapture={(event) => {
          if (getPressedRow(event)) event.preventDefault();
        }}
        onFocusCapture={onGridFocus}
        onKeyDownCapture={onFilterKeyDown}
      >
        <DataGrid
          {...dataGridProps}
          loading={loading}
          height={height}
          maxHeight={maxHeight}
          stretchColumns={stretchColumns}
          showColumnFilters={showColumnFilters}
        />
      </div>
    </div>
  );
}
