"use client";

import { Plus } from "lucide-react";
import { clamp } from "@base-ui/utils/clamp";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import {
  type Column,
  flexRender,
  type HeaderGroup,
  type RowData,
  type TableState,
} from "@tanstack/react-table";
import {
  defaultRangeExtractor,
  type Range,
  useVirtualizer,
  type VirtualItem,
  type Virtualizer,
} from "@tanstack/react-virtual";
import { Button } from "../base/button";
import { cn } from "../../lib/utils";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";
import type { ColumnWindow } from "../../lib/data-grid-types";
import type { useDataGrid } from "../../hooks/use-data-grid";

import {
  getColumnBorderVisibility,
  getColumnPinningStyle,
  getHeaderSizeVar,
  getRowDisplayIndex,
  getRowHeightValue,
  getWindowedColumns,
  getGroupBoundaryClassNames,
} from "../../lib/data-grid-utils";
import { DataGridColumnHeader } from "./data-grid-column-header";
import { DataGridColumnFilterRow } from "./data-grid-column-filters";
import {
  DataGridContextMenu,
  type DataGridContextMenuProps,
} from "./data-grid-context-menu";
import { DataGridPasteDialog } from "./data-grid-paste-dialog";
import {
  DataGridRow,
  DataGridRowContext,
} from "./data-grid-row";
import { DataGridTotalRow } from "./data-grid-total-row";
import { Loader } from "../base/loader";
import { DataGridSearch } from "./data-grid-search";
import { DataGridSeparatorRow } from "./data-grid-separator-row";

const VIEWPORT_OFFSET = 1;
const COLUMN_OVERSCAN = 2;
const SERVER_VIEWPORT_WIDTH = 1920;
const SCROLL_JUMP_EXIT_ROWS_PER_COMMIT = 2;

interface DataGridProps<TData extends RowData>
  extends
    ReturnType<typeof useDataGrid<TData>>,
    Omit<React.ComponentProps<"div">, "dir">,
    Pick<
      DataGridContextMenuProps,
      "contextMenuItems" | "contextMenuHiddenItems"
    > {
  /** Caps the scroll area at this many px. Unset: fills the data-grid-wrapper (parent must be height-bounded). */
  height?: number;
  /** CSS max height of the scroll area; overrides `height` when set. */
  maxHeight?: string | null;
  /** Dims the body and shows a spinner with "Loading…". */
  loading?: boolean;
  /**
   * Shows a text filter input under each filterable column header. Only takes
   * effect on read-only grids, so a filter never hides rows being edited.
   * Opt a column out with `enableColumnFilter: false`.
   */
  showColumnFilters?: boolean;
  stretchColumns?: boolean;
  actionBar?: React.ReactNode;
  /** Title shown on separator rows (rows matched by the `isSeparatorRow` table option). */
  getSeparatorTitle?: (rowData: TData) => React.ReactNode;
  /** Custom separator content, such as an input. Replaces the title. */
  renderSeparator?: (rowData: TData, rowIndex: number) => React.ReactNode;
  /** Extra classes for separator rows; a function allows per-row styling. */
  separatorClassName?: string | ((rowData: TData) => string | undefined);
}

export function DataGrid<TData extends RowData>({
  table,
  dataGridRef,
  headerRef,
  footerRef,
  rowMapRef,
  rowVirtualizerRef,
  columnVirtualizerRef,
  rowVirtualizerOptions,
  dataGridBodyProps,
  columnSizeVars,
  dir,
  adjustLayout,
  height,
  maxHeight,
  loading,
  showColumnFilters = false,
  stretchColumns = false,
  actionBar,
  contextMenuItems,
  contextMenuHiddenItems,
  onRowAdd,
  getSeparatorTitle,
  renderSeparator,
  separatorClassName,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...props
}: DataGridProps<TData>) {
  return (
    <div
      data-slot="data-grid-wrapper"
      dir={dir}
      {...props}
      className={cn("relative flex min-h-0 w-full grow flex-col", className)}
    >
      {table.options.enableSearch && <DataGridSearch table={table} />}
      <DataGridContextMenu
        table={table}
        dataGridRef={dataGridRef}
        contextMenuItems={contextMenuItems}
        contextMenuHiddenItems={contextMenuHiddenItems}
      />
      <DataGridPasteDialog table={table} />
      <DataGridViewport
        table={table}
        dataGridRef={dataGridRef}
        headerRef={headerRef}
        footerRef={footerRef}
        rowMapRef={rowMapRef}
        rowVirtualizerRef={rowVirtualizerRef}
        columnVirtualizerRef={columnVirtualizerRef}
        rowVirtualizerOptions={rowVirtualizerOptions}
        dataGridBodyProps={dataGridBodyProps}
        columnSizeVars={columnSizeVars}
        dir={dir}
        adjustLayout={adjustLayout}
        height={height ?? DEFAULT_VIEWPORT_HEIGHT}
        capHeight={height != null}
        maxHeight={maxHeight}
        loading={loading}
        showColumnFilters={showColumnFilters}
        stretchColumns={stretchColumns}
        onRowAdd={onRowAdd}
        getSeparatorTitle={getSeparatorTitle}
        renderSeparator={renderSeparator}
        separatorClassName={separatorClassName}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
      />
      {actionBar ? (
        <DataGridActionBar table={table} actionBar={actionBar} />
      ) : null}
    </div>
  );
}

interface ViewportInsets {
  start: number;
  end: number;
  headerHeight: number;
}

const EMPTY_VIEWPORT_INSETS: ViewportInsets = {
  start: 0,
  end: 0,
  headerHeight: 0,
};

type DataGridViewportProps<TData extends RowData> = Pick<
  DataGridProps<TData>,
  | "table"
  | "dataGridRef"
  | "headerRef"
  | "footerRef"
  | "rowMapRef"
  | "rowVirtualizerRef"
  | "columnVirtualizerRef"
  | "rowVirtualizerOptions"
  | "dataGridBodyProps"
  | "columnSizeVars"
  | "dir"
  | "adjustLayout"
  | "onRowAdd"
  | "maxHeight"
  | "loading"
  | "showColumnFilters"
  | "getSeparatorTitle"
  | "renderSeparator"
  | "separatorClassName"
  | "aria-label"
  | "aria-labelledby"
  | "aria-describedby"
> &
  Required<Pick<DataGridProps<TData>, "height" | "stretchColumns">> & {
    capHeight: boolean;
  };

const DEFAULT_VIEWPORT_HEIGHT = 600;

function DataGridViewport<TData extends RowData>({
  table,
  dataGridRef,
  headerRef,
  footerRef,
  rowMapRef,
  rowVirtualizerRef,
  columnVirtualizerRef,
  rowVirtualizerOptions,
  dataGridBodyProps,
  columnSizeVars,
  dir,
  adjustLayout,
  height,
  capHeight,
  maxHeight,
  loading,
  showColumnFilters,
  stretchColumns,
  onRowAdd: onRowAddProp,
  getSeparatorTitle,
  renderSeparator,
  separatorClassName,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: DataGridViewportProps<TData>) {
  const isHydrated = React.useSyncExternalStore(
    subscribeToNothing,
    getIsHydrated,
    getIsServer,
  );
  const rows = table.getRowModel().rows;
  // The server can't read the root font size, so the server and hydration
  // renders size rows at the default scale.
  const rowSize = isHydrated
    ? table.getRowSize()
    : getRowHeightValue(table.getRowHeight(), 1);
  const readOnly = table.getIsReadOnly();
  const leafColumns = table.getAllLeafColumns();
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const headerGroups = table.getHeaderGroups();
  const startColumns = table.getStartVisibleLeafColumns();
  const centerColumns = table.getCenterVisibleLeafColumns();
  const startWidth = getColumnsWidth(startColumns);
  const centerWidth = getColumnsWidth(centerColumns);
  const endWidth = getColumnsWidth(table.getEndVisibleLeafColumns());
  const [insets, setInsets] = React.useState(EMPTY_VIEWPORT_INSETS);

  const isColumnVirtualizationEnabled =
    !stretchColumns && headerGroups.length === 1;
  const canEditCells = table.getCanEditCells();
  const hasAddRow = !readOnly && !!onRowAddProp;
  const hasTotalRow = table
    .getVisibleLeafColumns()
    .some(({ columnDef: { meta } }) => !!meta?.total || meta?.totalLabel != null);
  const hasFooter = hasAddRow || hasTotalRow;
  const footerRowCount = Number(hasAddRow) + Number(hasTotalRow);
  const insetsKey =
    rows.length * rowSize > height
      ? `overflow:${footerRowCount}`
      : `${rows.length}:${rowSize}:${footerRowCount}`;

  useIsoLayoutEffect(() => {
    const dataGrid = dataGridRef.current;
    if (!dataGrid) return;
    const header = headerRef.current;
    const footer = footerRef.current;

    const measure = () => {
      const gridRect = dataGrid.getBoundingClientRect();
      const next: ViewportInsets = {
        start:
          (header?.getBoundingClientRect().bottom ?? gridRect.top) -
          gridRect.top,
        end:
          gridRect.bottom -
          (footer?.getBoundingClientRect().top ?? gridRect.bottom),
        headerHeight: header?.offsetHeight ?? 0,
      };
      setInsets((prev) =>
        prev.start === next.start &&
        prev.end === next.end &&
        prev.headerHeight === next.headerHeight
          ? prev
          : next,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [dataGrid, header, footer]) {
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [dataGridRef, headerRef, footerRef, insetsKey]);

  const isScrollJumpingRef = React.useRef(false);
  const [jumpEndCount, setJumpEndCount] = React.useState(0);

  const rowRangeExtractor = React.useCallback(
    ({ startIndex, endIndex, overscan: overscanProp, count }: Range) => {
      const overscan = isScrollJumpingRef.current ? 0 : overscanProp;
      const direction = rowVirtualizerRef.current?.scrollDirection ?? null;
      const before =
        direction === "forward"
          ? Math.ceil(overscan / 3)
          : direction === "backward"
            ? overscan * 2 - Math.ceil(overscan / 3)
            : overscan;
      const total = getRowWindowSize({
        viewportHeight: rowVirtualizerRef.current?.scrollRect?.height ?? 0,
        rowSize,
        overscan,
        count,
        fallbackVisibleCount: endIndex - startIndex + 1,
      });
      let start = clamp(startIndex - before, 0, count - total);
      const focusedRowId = table.getFocusedCell()?.row.id;
      const focusedRowIndex =
        focusedRowId === undefined
          ? -1
          : getRowDisplayIndex(table, focusedRowId);
      // Row keys assume a contiguous window, so an adjacent focused row shifts it.
      if (focusedRowIndex !== -1 && focusedRowIndex === start - 1) start--;
      else if (focusedRowIndex === start + total) start++;
      const indexes: number[] = [];
      if (focusedRowIndex !== -1 && focusedRowIndex < start) {
        indexes.push(focusedRowIndex);
      }
      for (let index = start; index < start + total; index++) {
        indexes.push(index);
      }
      if (focusedRowIndex >= start + total && focusedRowIndex < count) {
        indexes.push(focusedRowIndex);
      }
      return indexes;
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a new row order moves the focused row and a finished jump restores overscan, so `rows` and `jumpEndCount` re-run the extractor
    [table, rowVirtualizerRef, rowSize, rows, jumpEndCount],
  );

  const getRowKey = React.useCallback(
    (index: number) => `${index}:${rowSize}`,
    [rowSize],
  );

  const preHydrationScrollRef = React.useRef<{
    top: number;
    left: number;
  } | null>(null);

  useIsoLayoutEffect(() => {
    const dataGrid = dataGridRef.current;
    if (!dataGrid) return;
    preHydrationScrollRef.current = {
      top: dataGrid.scrollTop,
      left: dataGrid.scrollLeft,
    };
  }, [dataGridRef]);

  const rowVirtualizer = useVirtualizer({
    // The server can't measure the grid, so the server and hydration renders
    // size the row window from the height prop.
    initialRect: isHydrated ? undefined : { width: 0, height },
    ...rowVirtualizerOptions,
    rangeExtractor: rowRangeExtractor,
    count: rows.length,
    getScrollElement: () => dataGridRef.current,
    getItemKey: getRowKey,
    estimateSize: () => rowSize,
    scrollPaddingStart: VIEWPORT_OFFSET,
    scrollPaddingEnd: insets.start + insets.end + VIEWPORT_OFFSET,
  });

  const centerColumnsRef = useValueAsRef(centerColumns);

  const columnRangeExtractor = React.useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range);
      const activeColumnIds = [
        table.getFocusedCell()?.column.id,
        table.atoms.editingCell.get()?.columnId,
      ];
      for (const columnId of activeColumnIds) {
        if (!columnId) continue;
        const index = centerColumnsRef.current.findIndex(
          (column) => column.id === columnId,
        );
        if (index !== -1 && !indexes.includes(index)) indexes.push(index);
      }
      return indexes.sort((a, b) => a - b);
    },
    [table, centerColumnsRef],
  );

  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    initialRect: isHydrated
      ? undefined
      : { width: SERVER_VIEWPORT_WIDTH, height },
    enabled: isColumnVirtualizationEnabled,
    isRtl: dir === "rtl",
    count: centerColumns.length,
    getScrollElement: () => dataGridRef.current,
    estimateSize: (index) => centerColumns[index]?.getSize() ?? 0,
    getItemKey: (index) => centerColumns[index]?.id ?? index,
    overscan: COLUMN_OVERSCAN,
    paddingStart: startWidth,
    scrollPaddingStart: startWidth + VIEWPORT_OFFSET,
    scrollPaddingEnd: endWidth + VIEWPORT_OFFSET,
    rangeExtractor: columnRangeExtractor,
  });

  // The virtualizers scroll to their initial offset when they attach, which
  // would undo a scroll made in the server-rendered grid before hydration.
  useIsoLayoutEffect(() => {
    const dataGrid = dataGridRef.current;
    const scroll = preHydrationScrollRef.current;
    preHydrationScrollRef.current = null;
    if (!dataGrid || !scroll) return;
    if (
      dataGrid.scrollTop === scroll.top &&
      dataGrid.scrollLeft === scroll.left
    ) {
      return;
    }
    dataGrid.scrollTo({ top: scroll.top, left: scroll.left });
    // Scrolling back within the same task fires no scroll event, so the
    // virtualizers wouldn't learn the restored offset. A microtask keeps their
    // synchronous rerender out of the commit.
    queueMicrotask(() => dataGrid.dispatchEvent(new Event("scroll")));
  }, [dataGridRef]);

  const scrollOffset = rowVirtualizer.scrollOffset ?? 0;
  const committedScrollRef = React.useRef({
    offset: scrollOffset,
    isJumping: false,
  });
  const scrollDelta = Math.abs(
    scrollOffset - committedScrollRef.current.offset,
  );
  const isScrolling =
    rowVirtualizer.isScrolling || columnVirtualizer.isScrolling;
  const isScrollJumping =
    rowVirtualizer.isScrolling &&
    scrollDelta >
      rowSize *
        (committedScrollRef.current.isJumping
          ? SCROLL_JUMP_EXIT_ROWS_PER_COMMIT
          : rowVirtualizer.options.overscan * 2);
  const deferredIsScrolling = React.useDeferredValue(isScrolling);

  useIsoLayoutEffect(() => {
    if (isScrollJumpingRef.current && !isScrollJumping) {
      setJumpEndCount((count) => count + 1);
    }
  }, [isScrollJumping]);

  useIsoLayoutEffect(() => {
    committedScrollRef.current = {
      offset: scrollOffset,
      isJumping: isScrollJumping,
    };
    isScrollJumpingRef.current = isScrollJumping;
  });

  const columnWindowKey = isColumnVirtualizationEnabled
    ? getColumnWindowKey({
        virtualizer: columnVirtualizer,
        startCount: startColumns.length,
        centerCount: centerColumns.length,
        centerStart: startWidth,
        centerEnd: startWidth + centerWidth,
      })
    : "";

  const columnWindow = React.useMemo(
    () => parseColumnWindowKey(columnWindowKey),
    [columnWindowKey],
  );

  useIsoLayoutEffect(() => {
    columnVirtualizerRef.current = columnVirtualizer;
    return () => {
      if (columnVirtualizerRef.current === columnVirtualizer) {
        columnVirtualizerRef.current = null;
      }
    };
  }, [columnVirtualizerRef, columnVirtualizer]);

  useIsoLayoutEffect(() => {
    rowVirtualizerRef.current = rowVirtualizer;
    return () => {
      if (rowVirtualizerRef.current === rowVirtualizer) {
        rowVirtualizerRef.current = null;
      }
    };
  }, [rowVirtualizerRef, rowVirtualizer]);

  useIsoLayoutEffect(() => {
    const rafId = requestAnimationFrame(() => {
      rowVirtualizer.measure();
      columnVirtualizer.measure();
    });
    return () => cancelAnimationFrame(rafId);
  }, [
    rowVirtualizer,
    columnVirtualizer,
    table.state.columnFilters,
    table.state.columnOrder,
    table.state.columnPinning,
    table.state.columnSizing,
    table.state.columnVisibility,
    table.state.sorting,
  ]);

  const readOnlyColumnIds = React.useMemo(
    () =>
      new Set(
        leafColumns
          .filter((column) => !column.getCanEdit())
          .map((column) => column.id),
      ),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `getCanEdit` reads this table capability, so it invalidates the set
    [leafColumns, canEditCells],
  );

  const hasColumnFilters = !!showColumnFilters;
  const headerRowCount = headerGroups.length + (hasColumnFilters ? 1 : 0);
  const isRowSelectionEnabled =
    table.options.enableRowSelection !== false &&
    leafColumns.some((column) => column.id === "select");

  const locale = String(table.options.locale ?? "");
  const rowContext = React.useMemo(
    () => ({
      stretchColumns,
      adjustLayout,
      readOnlyColumnIds,
      rowMapRef,
      headerRowCount,
      isRowSelectionEnabled,
      rowSize,
      locale,
    }),
    [
      stretchColumns,
      adjustLayout,
      readOnlyColumnIds,
      rowMapRef,
      headerRowCount,
      isRowSelectionEnabled,
      rowSize,
      locale,
    ],
  );

  const onRowAddRef = useValueAsRef(onRowAddProp);

  const onRowAdd = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      void onRowAddRef.current?.(event);
    },
    [onRowAddRef],
  );

  const virtualRows = rowVirtualizer.getVirtualItems();
  const focusedRowId = table.getFocusedCell()?.row.id;
  const rowSlots = getRowSlots(virtualRows, {
    focusedRowIndex:
      focusedRowId === undefined ? -1 : getRowDisplayIndex(table, focusedRowId),
    viewportHeight: rowVirtualizer.scrollRect?.height ?? 0,
    rowSize,
    overscan: rowVirtualizer.options.overscan,
    count: rows.length,
  });

  const onDataGridContextMenu = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.preventDefault();
    },
    [],
  );

  return (
    <div
      role="grid"
      aria-label={ariaLabel || (ariaLabelledBy ? undefined : "Data grid")}
      aria-labelledby={ariaLabelledBy || undefined}
      aria-describedby={ariaDescribedBy}
      aria-rowcount={rows.length + headerRowCount + footerRowCount}
      aria-colcount={visibleColumnCount}
      aria-multiselectable="true"
      data-slot="data-grid"
      tabIndex={0}
      ref={dataGridRef}
      className="relative isolate grid min-h-0 flex-1 content-start overflow-auto overscroll-x-contain rounded-md border select-none focus:outline-none"
      style={{
        ...columnSizeVars,
        maxHeight: maxHeight ?? (capHeight ? `${height}px` : undefined),
      }}
      onContextMenu={onDataGridContextMenu}
    >
      <DataGridHeader
        table={table}
        headerRef={headerRef}
        headerGroups={headerGroups}
        columnWindow={columnWindow}
        stretchColumns={stretchColumns}
        hasColumnFilters={hasColumnFilters}
      />
      <div
        role="rowgroup"
        data-slot="data-grid-body"
        {...dataGridBodyProps}
        className="relative grid"
        style={{
          ...dataGridBodyProps.style,
          height: `${rowVirtualizer.getTotalSize()}px`,
          minHeight: loading ? "6rem" : undefined,
        }}
      >
        {loading ? (
          <div className="absolute inset-0 z-50 flex items-center bg-background/60 backdrop-blur-[1px]">
            {/* The overlay is as wide as all columns; sticky keeps the spinner centred in the visible part. */}
            <Loader text="Loading..." className="sticky left-1/2 w-fit -translate-x-1/2" />
          </div>
        ) : null}
        <div
          data-slot="data-grid-rows"
          data-pinned={isScrollJumping ? "" : undefined}
          className="relative h-0 data-pinned:sticky"
          style={
            isScrollJumping
              ? {
                  top: insets.headerHeight,
                  transform: `translateY(${-scrollOffset}px)`,
                }
              : undefined
          }
        >
          <DataGridRowContext value={rowContext}>
              {virtualRows.map((virtualItem) => {
                const row = rows[virtualItem.index];
                if (!row) return null;

                if (table.options.isSeparatorRow?.(row.original)) {
                  return (
                    <DataGridSeparatorRow
                      key={getRowSlotKey(virtualItem.index, rowSlots)}
                      row={row}
                      virtualItem={virtualItem}
                      rowMapRef={rowMapRef}
                      rowSize={rowSize}
                      adjustLayout={adjustLayout}
                      headerRowCount={headerRowCount}
                      title={getSeparatorTitle?.(row.original)}
                      content={renderSeparator?.(row.original, virtualItem.index)}
                      className={
                        typeof separatorClassName === "function"
                          ? separatorClassName(row.original)
                          : separatorClassName
                      }
                    />
                  );
                }

                return (
                  <DataGridRow
                    key={getRowSlotKey(virtualItem.index, rowSlots)}
                    row={row}
                    leafColumns={leafColumns}
                    virtualItem={virtualItem}
                    columnWindow={columnWindow}
                    isScrolling={isScrolling || deferredIsScrolling}
                  />
                );
              })}
          </DataGridRowContext>
        </div>
      </div>
      {hasFooter && (
        <div
          role="rowgroup"
          data-slot="data-grid-footer"
          ref={footerRef}
          className="sticky bottom-0 z-30 grid border-t bg-background"
        >
          {hasAddRow && (
            <div
              role="row"
              aria-rowindex={headerRowCount + rows.length + 1}
              data-slot="data-grid-add-row"
              tabIndex={-1}
              className="flex w-full"
            >
              <div
                role="gridcell"
                className="relative flex h-9 grow items-center bg-muted/30"
                style={{
                  width: table.getTotalSize(),
                  minWidth: table.getTotalSize(),
                }}
              >
                <div className="sticky inset-s-0 flex items-center gap-3 px-2">
                  <Button type="button" variant="outline" size="sm" onClick={onRowAdd}>
                    <Plus className="size-3.5" />
                    Add row
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Shift + Enter to add new row
                    {table.getCanDeleteRows() && " · Ctrl + Del to delete a row"}
                  </span>
                </div>
              </div>
            </div>
          )}
          {hasTotalRow && (
            <DataGridTotalRow
              table={table}
              columns={[
                ...startColumns,
                ...centerColumns,
                ...table.getEndVisibleLeafColumns(),
              ]}
              columnWindow={columnWindow}
              stretchColumns={stretchColumns}
              rowIndex={headerRowCount + rows.length + Number(hasAddRow) + 1}
              locale={locale || undefined}
            />
          )}
        </div>
      )}
    </div>
  );
}

function subscribeToNothing() {
  return () => {};
}

function getIsHydrated() {
  return true;
}

function getIsServer() {
  return false;
}

function getColumnsWidth<TData extends RowData>(
  columns: Column<DataGridFeatures, TData>[],
) {
  let width = 0;
  for (const column of columns) width += column.getSize();
  return width;
}

interface RowSlots {
  windowLength: number;
  spareKey: number;
  anchorIndex: number | null;
}

function getRowWindowSize({
  viewportHeight,
  rowSize,
  overscan,
  count,
  fallbackVisibleCount,
}: {
  viewportHeight: number;
  rowSize: number;
  overscan: number;
  count: number;
  fallbackVisibleCount: number;
}) {
  const visibleCount =
    viewportHeight > 0
      ? Math.ceil(viewportHeight / rowSize) + 1
      : fallbackVisibleCount;
  return Math.min(count, visibleCount + overscan * 2);
}

// Window rows are keyed by the current window length, so a scroll jump that shrinks
// the window still reuses every row. The focused row keeps a key from the full window
// size, so it stays mounted while the window shrinks around it or it gets pinned.
function getRowSlots(
  items: VirtualItem[],
  {
    focusedRowIndex,
    ...windowOptions
  }: { focusedRowIndex: number } & Omit<
    Parameters<typeof getRowWindowSize>[0],
    "fallbackVisibleCount"
  >,
): RowSlots {
  const first = items[0];
  const second = items[1];
  const last = items.at(-1);
  const pinnedIndex =
    first && second && last && last.index - first.index + 1 !== items.length
      ? second.index - first.index > 1
        ? first.index
        : last.index
      : null;
  const windowLength = Math.max(
    pinnedIndex === null ? items.length : items.length - 1,
    1,
  );
  const spareKey = Math.max(
    windowLength,
    getRowWindowSize({ ...windowOptions, fallbackVisibleCount: windowLength }),
  );
  const isFocusedRowMounted =
    focusedRowIndex !== -1 &&
    items.some((item) => item.index === focusedRowIndex);
  return {
    windowLength,
    spareKey,
    anchorIndex: pinnedIndex ?? (isFocusedRowMounted ? focusedRowIndex : null),
  };
}

// The window row that shares the anchor's key takes the spare one.
function getRowSlotKey(
  index: number,
  { windowLength, spareKey, anchorIndex }: RowSlots,
) {
  if (anchorIndex === null) return index % windowLength;
  const anchorKey = anchorIndex % spareKey;
  if (index === anchorIndex) return anchorKey;
  const key = index % windowLength;
  return key === anchorKey ? spareKey : key;
}

function getColumnWindowKey(params: {
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  startCount: number;
  centerCount: number;
  centerStart: number;
  centerEnd: number;
}) {
  const { virtualizer, startCount, centerCount, centerStart, centerEnd } =
    params;
  const items = virtualizer.getVirtualItems();
  if (centerCount > 0 && items.length === 0) return "";
  let key = `${startCount}|${centerCount}|${centerStart}|${centerEnd}|`;
  for (const item of items) {
    key += `${item.index}:${item.start}:${item.end},`;
  }
  return key;
}

function parseColumnWindowKey(key: string): ColumnWindow | null {
  if (!key) return null;
  const [startCount, centerCount, centerStart, centerEnd, items = ""] =
    key.split("|");
  return {
    startCount: Number(startCount),
    centerCount: Number(centerCount),
    centerStart: Number(centerStart),
    centerEnd: Number(centerEnd),
    items: items
      .split(",")
      .filter(Boolean)
      .map((item) => {
        const [index, start, end] = item.split(":").map(Number);
        return { index: index ?? 0, start: start ?? 0, end: end ?? 0 };
      }),
  };
}

interface DataGridActionBarProps<TData extends RowData> extends Pick<
  DataGridProps<TData>,
  "table"
> {
  actionBar: React.ReactNode;
}

function DataGridActionBar<TData extends RowData>({
  table,
  actionBar,
}: DataGridActionBarProps<TData>) {
  return (
    <table.Subscribe
      selector={() =>
        table.getHasRowSelection() || table.getHasCellRangeSelection()
      }
    >
      {(hasSelection) => (hasSelection ? actionBar : null)}
    </table.Subscribe>
  );
}

interface DataGridHeaderProps<TData extends RowData>
  extends
    Pick<DataGridProps<TData>, "table" | "headerRef">,
    Required<Pick<DataGridProps<TData>, "stretchColumns">> {
  headerGroups: HeaderGroup<DataGridFeatures, TData>[];
  columnWindow: ColumnWindow | null;
  hasColumnFilters: boolean;
}

const DataGridHeader = React.memo(
  DataGridHeaderImpl,
  (prev, next) =>
    prev.table.atoms === next.table.atoms &&
    prev.headerGroups === next.headerGroups &&
    prev.columnWindow === next.columnWindow &&
    prev.headerRef === next.headerRef &&
    prev.stretchColumns === next.stretchColumns &&
    prev.hasColumnFilters === next.hasColumnFilters,
) as typeof DataGridHeaderImpl;

function DataGridHeaderImpl<TData extends RowData>({
  table,
  headerRef,
  headerGroups,
  columnWindow,
  stretchColumns,
  hasColumnFilters,
}: DataGridHeaderProps<TData>) {
  return (
    <table.Subscribe selector={selectHeaderState}>
      {({ sorting }) => (
        <div
          role="rowgroup"
          data-slot="data-grid-header"
          ref={headerRef}
          className="sticky top-0 z-30 grid border-b bg-background"
        >
          {headerGroups.map((headerGroup, rowIndex) => (
            <div
              key={headerGroup.id}
              role="row"
              aria-rowindex={rowIndex + 1}
              data-slot="data-grid-header-row"
              tabIndex={-1}
              className="flex w-full overflow-x-clip"
            >
              {getWindowedColumns(headerGroup.headers, columnWindow).map(
                (entry) => {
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

                  const { item: header, colIndex: columnIndex } = entry;
                  const primarySort =
                    sorting[0]?.id === header.column.id ? sorting[0] : null;

                  const nextHeader = headerGroup.headers[columnIndex + 1];
                  const isLastColumn =
                    columnIndex === headerGroup.headers.length - 1;

                  const { showEndBorder, showStartBorder } =
                    getColumnBorderVisibility({
                      column: header.column,
                      nextColumn: nextHeader?.column,
                    });

                  const cornerClassName = cn(
                    rowIndex === 0 && {
                      "rounded-ss-[calc(var(--radius-md)-1px)]":
                        columnIndex === 0,
                      "rounded-se-[calc(var(--radius-md)-1px)]": isLastColumn,
                    },
                  );

                  return (
                    <div
                      key={header.id}
                      role="columnheader"
                      aria-colindex={columnIndex + 1}
                      aria-sort={
                        primarySort
                          ? primarySort.desc
                            ? "descending"
                            : "ascending"
                          : undefined
                      }
                      data-slot="data-grid-header-cell"
                      data-column-id={header.column.id}
                      tabIndex={-1}
                      onMouseDown={onHeaderCellMouseDown}
                      className={cn("group/header relative", {
                        grow: stretchColumns && header.column.id !== "select",
                        // separates a group's title from its columns; not on placeholders, which run on into the header below
                        "border-b":
                          !header.isPlaceholder && header.column.columns.length > 0,
                        "border-e":
                          showEndBorder && header.column.id !== "select",
                        "border-s":
                          showStartBorder && header.column.id !== "select",
                        ...getGroupBoundaryClassNames(header.column, {
                          showStartBorder: showStartBorder && header.column.id !== "select",
                          showEndBorder: showEndBorder && header.column.id !== "select",
                        }),
                      })}
                      style={{
                        ...getColumnPinningStyle(header.column),
                        width: getHeaderSizeVar(header.id),
                        // A stretched group takes one share of the spare width per column under it, else its borders drift off theirs.
                        ...(stretchColumns && header.column.columns.length > 0 && {
                          flexGrow: header.column.getLeafColumns().filter((leaf) => leaf.getIsVisible() && leaf.id !== "select").length,
                        }),
                      }}
                    >
                      {header.isPlaceholder ? null : header.column.columnDef
                          .header !== undefined &&
                        typeof header.column.columnDef.header !== "string" ? (
                        <div
                          className={cn(
                            "size-full px-3 py-1.5 group-focus-within/header:ring-1 group-focus-within/header:ring-ring group-focus-within/header:ring-inset",
                            cornerClassName,
                          )}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                        </div>
                      ) : (
                        <DataGridColumnHeader
                          table={table}
                          header={header}
                          className={cornerClassName}
                        />
                      )}
                    </div>
                  );
                },
              )}
            </div>
          ))}
          {hasColumnFilters && headerGroups.length > 0 ? (
            <DataGridColumnFilterRow
              table={table}
              headers={headerGroups[headerGroups.length - 1]!.headers}
              columnWindow={columnWindow}
              stretchColumns={stretchColumns}
              rowIndex={headerGroups.length + 1}
            />
          ) : null}
        </div>
      )}
    </table.Subscribe>
  );
}

function selectHeaderState(state: TableState<DataGridFeatures>) {
  return {
    sorting: state.sorting,
    columnVisibility: state.columnVisibility,
    columnPinning: state.columnPinning,
    columnOrder: state.columnOrder,
    columnSizing: state.columnSizing,
    columnResizing: state.columnResizing,
  };
}

function onHeaderCellMouseDown(event: React.MouseEvent<HTMLDivElement>) {
  if (!event.currentTarget.querySelector("button, input, a[href]")) {
    event.preventDefault();
  }
}
