"use client";

import { rankItem } from "@tanstack/match-sorter-utils";
import type { ColumnDef, RowData } from "@tanstack/react-table";
import { Search, X } from "lucide-react";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";
import type { DataChangeDetails } from "../../lib/data-grid-types";

import { Button } from "../base/button";
import { Input } from "../base/input";
import { DataGrid } from "../data-grid/data-grid";
import { Checkbox } from "../data-grid/ui/checkbox";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback";
import { useDataGrid, type UseDataGridProps } from "../../hooks/use-data-grid";
import { cn } from "../../lib/utils";

// Mirrors the grid's own selected-row look. Each cell paints an opaque
// background, so the tint is also applied as an inline style per cell.
const HIGHLIGHT_CLASSES = ["ring-inset", "ring-1", "ring-primary/60", "bg-primary/5"];
const HIGHLIGHT_CELL_BG = "color-mix(in oklab, var(--primary) 5%, var(--background))";

type ComboGridColumn<TData extends RowData> = ColumnDef<DataGridFeatures, TData>;

interface ComboGridProps<TData extends RowData>
  extends Omit<UseDataGridProps<TData>, "columns"> {
  columns: ComboGridColumn<TData>[];
  className?: string;
  loading?: boolean;
  height?: number;
  maxHeight?: string | null;
  stretchColumns?: boolean;
  searchPlaceholder?: string;
  /** Replaces the default fuzzy match across accessor columns. Return true to keep the row. */
  filterRow?: (row: TData, query: string) => boolean;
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
 * Edits made while a query is active are merged back into the full `data` by
 * `getRowId`, which must not depend on the row index. Without `getRowId` the
 * grid is read-only while filtered.
 */
export function ComboGrid<TData extends RowData>({
  data,
  columns,
  onDataChange,
  readOnly,
  loading,
  height,
  maxHeight,
  stretchColumns,
  className,
  searchPlaceholder = "Search...",
  filterRow,
  ...rest
}: ComboGridProps<TData>) {
  const [query, setQuery] = React.useState("");
  const [appliedQuery, setAppliedQuery] = React.useState("");
  const [highlightIndex, setHighlightIndex] = React.useState<number | null>(null);
  const highlightedRowRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const selectColumn = React.useMemo<ComboGridColumn<TData>>(
    () => ({
      id: "select",
      header: ({ table }) => (
        <div className="flex size-full items-center justify-center px-3">
          <Checkbox
            aria-label="Select all rows"
            checked={table.getIsAllRowsSelected()}
            indeterminate={table.getIsSomeRowsSelected()}
            onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex size-full items-center justify-center">
          <Checkbox
            aria-label={`Select row ${row.index + 1}`}
            checked={row.getIsSelected()}
            onCheckedChange={(checked) => row.toggleSelected(checked)}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ),
      size: 40,
      enableResizing: false,
    }),
    [],
  );

  const gridColumns = React.useMemo(
    () => [selectColumn, ...columns],
    [selectColumn, columns],
  );

  const isFiltered = appliedQuery.trim().length > 0;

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

  const getRowId = rest.getRowId;
  const onFilteredDataChange = React.useCallback(
    (next: TData[], details: DataChangeDetails<TData>) => {
      if (!isFiltered || !getRowId) {
        onDataChange?.(next, details);
        return;
      }
      const idOf = (row: TData) => getRowId(row, 0);
      const nextById = new Map(next.map((row) => [idOf(row), row]));
      const removed = new Set(details.removedRows.map(idOf));
      const merged = data
        .filter((row) => !removed.has(idOf(row)))
        .map((row) => nextById.get(idOf(row)) ?? row);
      onDataChange?.([...merged, ...details.addedRows], details);
    },
    [isFiltered, getRowId, data, onDataChange],
  );

  const dataGridProps = useDataGrid<TData>({
    ...rest,
    data: filteredData,
    columns: gridColumns,
    onDataChange: onFilteredDataChange,
    readOnly: readOnly || (isFiltered && !getRowId),
    enableRowSelection: true,
  });

  const { table, rowMapRef, rowVirtualizerRef, dir } = dataGridProps;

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

  const applyQuery = useDebouncedCallback((value: string) => {
    setAppliedQuery(value);
    setHighlightIndex(null);
  }, 150);

  function onQueryChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setQuery(value);
    applyQuery(value);
  }

  function onClear() {
    setQuery("");
    setAppliedQuery("");
    setHighlightIndex(null);
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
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
      if (highlightIndex === null) return;
      event.preventDefault();
      table.getRowModel().rows[highlightIndex]?.toggleSelected();
      return;
    }

    if (event.key === "Escape" && highlightIndex !== null) {
      event.preventDefault();
      setHighlightIndex(null);
    }
  }

  return (
    <div dir={dir} className={cn("flex flex-col gap-2", className)}>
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
      <DataGrid
        {...dataGridProps}
        loading={loading}
        height={height}
        maxHeight={maxHeight}
        stretchColumns={stretchColumns}
      />
    </div>
  );
}
