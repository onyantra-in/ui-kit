"use client";

import type { VirtualItem } from "@tanstack/react-virtual";

import { type Row, type RowData } from "@tanstack/react-table";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";

import { cn } from "../../lib/utils";

interface DataGridSeparatorRowProps<TData extends RowData> {
  row: Row<DataGridFeatures, TData>;
  virtualItem: VirtualItem;
  rowMapRef: React.RefObject<Map<number, HTMLDivElement>>;
  rowSize: number;
  adjustLayout: boolean;
  headerRowCount: number;
  title?: React.ReactNode;
  content?: React.ReactNode;
  className?: string;
}

/** A full-width row with no cells, for rows matched by the `isSeparatorRow` table option. */
export function DataGridSeparatorRow<TData extends RowData>({
  row,
  virtualItem,
  rowMapRef,
  rowSize,
  adjustLayout,
  headerRowCount,
  title,
  content,
  className,
}: DataGridSeparatorRowProps<TData>) {
  const index = virtualItem.index;

  const ref = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (node) {
        rowMapRef.current.set(index, node);
      } else {
        rowMapRef.current.delete(index);
      }
    },
    [index, rowMapRef],
  );

  return (
    <div
      role="row"
      aria-rowindex={headerRowCount + index + 1}
      data-index={index}
      data-slot="data-grid-separator"
      data-row-id={row.id}
      tabIndex={-1}
      ref={ref}
      className={cn(
        "absolute flex w-full items-center border-b bg-muted/60",
        className,
      )}
      style={{
        height: `${rowSize}px`,
        ...(adjustLayout
          ? { top: `${virtualItem.start}px` }
          : { transform: `translateY(${virtualItem.start}px)` }),
      }}
    >
      <div
        role="gridcell"
        className="sticky start-0 flex items-center gap-2 px-3 text-sm font-medium text-muted-foreground"
      >
        {content ?? title}
      </div>
    </div>
  );
}
