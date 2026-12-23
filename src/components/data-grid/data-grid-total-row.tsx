"use client";

import type { Column, RowData, Table } from "@tanstack/react-table";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";
import type { ColumnWindow } from "../../lib/data-grid-types";
import {
  getColumnBorderVisibility,
  getColumnPinningStyle,
  getHeaderSizeVar,
  getIsDataColumn,
  getWindowedColumns,
} from "../../lib/data-grid-utils";
import { cn } from "../../lib/utils";

interface DataGridTotalRowProps<TData extends RowData> {
  table: Table<DataGridFeatures, TData>;
  /** Visible leaf columns in display order. */
  columns: Column<DataGridFeatures, TData>[];
  columnWindow: ColumnWindow | null;
  stretchColumns: boolean;
  rowIndex: number;
  locale?: string;
}

export function DataGridTotalRow<TData extends RowData>({
  table,
  columns,
  columnWindow,
  stretchColumns,
  rowIndex,
  locale,
}: DataGridTotalRowProps<TData>) {
  // The `table` instance is stable, so the compiler can't see its rows change.
  "use no memo";
  const rows = table.getRowModel().rows;
  const leafColumns = table.getAllLeafColumns();

  // Memoized because the grid re-renders on every scroll.
  const totals = React.useMemo(() => {
    const totalColumns = leafColumns.filter(
      (column) => !!column.columnDef.meta?.total,
    );
    const sums = new Map(totalColumns.map((column) => [column.id, 0]));
    for (const row of rows) {
      if (table.options.isSeparatorRow?.(row.original)) continue;
      for (const column of totalColumns) {
        const value = column.columnDef.meta!.total!(row.original);
        if (typeof value === "number" && Number.isFinite(value)) {
          sums.set(column.id, sums.get(column.id)! + value);
        }
      }
    }
    return sums;
  }, [table, rows, leafColumns]);

  // Without a `totalLabel`, "Total" goes in the first data column, unless that
  // column has a total.
  const hasCustomLabel = columns.some(
    (column) => column.columnDef.meta?.totalLabel != null,
  );
  const labelColumn = columns.find(getIsDataColumn);
  const defaultLabelColumnId =
    !hasCustomLabel && labelColumn && !totals.has(labelColumn.id)
      ? labelColumn.id
      : null;

  return (
    <div
      role="row"
      aria-rowindex={rowIndex}
      data-slot="data-grid-total-row"
      className="flex w-full overflow-x-clip border-t first:border-t-0"
    >
      {getWindowedColumns(columns, columnWindow).map((entry) => {
        if (entry.type === "spacer") {
          return (
            <div
              key={entry.key}
              aria-hidden="true"
              className="shrink-0"
              style={{ width: entry.size }}
            />
          );
        }

        const { item: column, colIndex } = entry;
        const isSelectColumn = column.id === "select";
        const { showEndBorder, showStartBorder } = getColumnBorderVisibility({
          column,
          nextColumn: columns[colIndex + 1],
        });
        const total = totals.get(column.id);
        const formatTotal = column.columnDef.meta?.formatTotal;

        return (
          <div
            key={column.id}
            role="gridcell"
            aria-colindex={colIndex + 1}
            data-slot="data-grid-total-cell"
            data-column-id={column.id}
            className={cn(
              "flex h-9 items-center overflow-hidden px-2 text-sm font-semibold whitespace-nowrap tabular-nums",
              {
                grow: stretchColumns && !isSelectColumn,
                "justify-end": column.columnDef.meta?.totalAlign === "right",
                "border-e": showEndBorder && !isSelectColumn,
                "border-s": showStartBorder && !isSelectColumn,
              },
            )}
            style={{
              ...getColumnPinningStyle(column),
              background: "var(--muted)",
              width: getHeaderSizeVar(column.id),
            }}
          >
            <span className="truncate">
              {total !== undefined
                ? formatTotal
                  ? formatTotal(total)
                  : total.toLocaleString(locale)
                : column.id === defaultLabelColumnId
                  ? "Total"
                  : column.columnDef.meta?.totalLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
