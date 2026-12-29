"use client";

import type {
  Column,
  Header,
  ReactTable,
  RowData,
} from "@tanstack/react-table";

import { ChevronDown, X } from "lucide-react";
import * as React from "react";

import type { DataGridFeatures } from "../../lib/data-grid-features";
import type { ColumnWindow } from "../../lib/data-grid-types";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../base/dropdown-menu";
import { SimpleCombobox } from "../SimpleCombobox";
import { Input } from "./ui/input";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback";
import { useReadOnly } from "../../hooks/use-view-mode";
import {
  getColumnFilterOptions,
  getColumnFilterVariant,
  getDistinctFilterOptions,
} from "../../lib/data-grid-text-filter";
import {
  getColumnBorderVisibility,
  getColumnLabel,
  getColumnPinningStyle,
  getHeaderSizeVar,
  getWindowedColumns,
} from "../../lib/data-grid-utils";
import { cn } from "../../lib/utils";

const FILTER_DEBOUNCE_MS = 250;
// SimpleCombobox spaces its children with space-y-1.5; the filter row has no label.
const COMBOBOX_FILTER_CLASS_NAME = "space-y-0";

/*
 * A dialog in view mode wraps its body in a disabled fieldset, which disables
 * every input and button inside it. Filtering only looks, so there the filters
 * are built from elements a fieldset cannot disable.
 */
const VIEW_MODE_CONTROL_CLASS_NAME =
  "h-8 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-lg border border-input px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

interface DataGridColumnFilterRowProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  headers: Header<DataGridFeatures, TData>[];
  columnWindow: ColumnWindow | null;
  stretchColumns: boolean;
  rowIndex: number;
}

/** A row of per-column filter controls under the header. */
export function DataGridColumnFilterRow<TData extends RowData>({
  table,
  headers,
  columnWindow,
  stretchColumns,
  rowIndex,
}: DataGridColumnFilterRowProps<TData>) {
  return (
    <table.Subscribe selector={(state) => state.columnFilters}>
      {(columnFilters) => (
        <div
          role="row"
          aria-rowindex={rowIndex}
          data-slot="data-grid-column-filter-row"
          tabIndex={-1}
          className="flex w-full overflow-x-clip border-t"
        >
          {getWindowedColumns(headers, columnWindow).map((entry) => {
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

            const { item: header, colIndex } = entry;
            const column = header.column;
            const isSelectColumn = column.id === "select";
            const { showEndBorder, showStartBorder } = getColumnBorderVisibility({
              column,
              nextColumn: headers[colIndex + 1]?.column,
            });
            const filterValue = columnFilters.find(
              (filter) => filter.id === column.id,
            )?.value;

            return (
              <div
                key={header.id}
                role="columnheader"
                aria-colindex={colIndex + 1}
                data-column-id={column.id}
                className={cn("bg-background p-0.5", {
                  grow: stretchColumns && !isSelectColumn,
                  "border-e": showEndBorder && !isSelectColumn,
                  "border-s": showStartBorder && !isSelectColumn,
                })}
                style={{
                  ...getColumnPinningStyle(column),
                  width: getHeaderSizeVar(header.id),
                }}
              >
                {!isSelectColumn && column.getCanFilter() ? (
                  getColumnFilterVariant(column) === "multi-select" ? (
                    <ColumnFilterMultiSelect
                      table={table}
                      column={column}
                      value={Array.isArray(filterValue) ? filterValue : []}
                    />
                  ) : getColumnFilterVariant(column) === "select" ? (
                    <ColumnFilterSelect
                      table={table}
                      column={column}
                      value={typeof filterValue === "string" ? filterValue : ""}
                    />
                  ) : (
                    <ColumnFilterInput
                      column={column}
                      value={typeof filterValue === "string" ? filterValue : ""}
                    />
                  )
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </table.Subscribe>
  );
}

interface ColumnFilterSelectProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  column: Column<DataGridFeatures, TData>;
  value: string;
}

function ColumnFilterSelect<TData extends RowData>({
  table,
  column,
  value,
}: ColumnFilterSelectProps<TData>) {
  const viewOnly = useReadOnly();
  const data = table.options.data;
  const options = React.useMemo(
    () => getColumnFilterOptions(column) ?? getDistinctFilterOptions(table, column),
    // The distinct values depend on the rows, so recompute when they change.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [column, table, data],
  );

  if (viewOnly) {
    return (
      <ViewModeFilterSelect
        label={getColumnLabel(column)}
        options={options}
        selected={value ? [value] : []}
        onToggle={(next) => column.setFilterValue(next === value ? undefined : next)}
      />
    );
  }

  return (
    <SimpleCombobox
      options={options.map(({ value: optionValue, label }) => ({
        value: optionValue,
        label,
      }))}
      value={value}
      onValueChange={(next) => column.setFilterValue(next || undefined)}
      placeholder="All"
      showClear
      className={COMBOBOX_FILTER_CLASS_NAME}
    />
  );
}

interface ColumnFilterMultiSelectProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  column: Column<DataGridFeatures, TData>;
  value: string[];
}

function ColumnFilterMultiSelect<TData extends RowData>({
  table,
  column,
  value,
}: ColumnFilterMultiSelectProps<TData>) {
  const viewOnly = useReadOnly();
  const data = table.options.data;
  const options = React.useMemo(
    () => getColumnFilterOptions(column) ?? getDistinctFilterOptions(table, column),
    // The distinct values depend on the rows, so recompute when they change.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [column, table, data],
  );

  if (viewOnly) {
    return (
      <ViewModeFilterSelect
        label={getColumnLabel(column)}
        options={options}
        selected={value}
        onToggle={(toggled) => {
          const next = value.includes(toggled)
            ? value.filter((item) => item !== toggled)
            : [...value, toggled];
          column.setFilterValue(next.length > 0 ? next : undefined);
        }}
      />
    );
  }

  return (
    <SimpleCombobox
      multiple
      options={options.map(({ value: optionValue, label }) => ({
        value: optionValue,
        label,
      }))}
      value={value}
      onValueChange={(next) =>
        column.setFilterValue(next.length > 0 ? next : undefined)
      }
      placeholder="All"
      className={COMBOBOX_FILTER_CLASS_NAME}
    />
  );
}

interface ColumnFilterInputProps<TData extends RowData> {
  column: Column<DataGridFeatures, TData>;
  value: string;
}

function ColumnFilterInput<TData extends RowData>({
  column,
  value,
}: ColumnFilterInputProps<TData>) {
  const viewOnly = useReadOnly();
  const [text, setText] = React.useState(value);
  const appliedRef = React.useRef(value);

  // Follow filter changes made elsewhere, such as `table.resetColumnFilters()`.
  if (value !== appliedRef.current) {
    appliedRef.current = value;
    setText(value);
  }

  const applyFilter = useDebouncedCallback((next: string) => {
    appliedRef.current = next;
    column.setFilterValue(next === "" ? undefined : next);
  }, FILTER_DEBOUNCE_MS);

  const onType = (next: string) => {
    setText(next);
    applyFilter(next);
  };

  const onClear = () => {
    setText("");
    appliedRef.current = "";
    column.setFilterValue(undefined);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && text !== "") {
      event.preventDefault();
      event.stopPropagation();
      onClear();
    }
  };

  if (viewOnly) {
    return (
      <ViewModeFilterInput
        label={getColumnLabel(column)}
        text={text}
        onType={onType}
        onKeyDown={onKeyDown}
      />
    );
  }

  return (
    <div className="relative">
      <Input
        value={text}
        onChange={(event) => onType(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Filter…"
        aria-label={`Filter ${getColumnLabel(column)}`}
        autoComplete="off"
        spellCheck={false}
        className="pe-7"
      />
      {text !== "" ? (
        <button
          type="button"
          aria-label="Clear filter"
          className="absolute end-1 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
          onClick={onClear}
        >
          <X className="size-3" />
        </button>
      ) : null}
    </div>
  );
}

interface ViewModeFilterInputProps {
  label: string;
  text: string;
  onType: (next: string) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}

function ViewModeFilterInput({
  label,
  text,
  onType,
  onKeyDown,
}: ViewModeFilterInputProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  // Written only when it differs, so typing keeps the caret where it is.
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (element && element.textContent !== text) element.textContent = text;
  }, [text]);

  return (
    <div
      ref={ref}
      role="textbox"
      aria-label={`Filter ${label}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder="Filter…"
      onInput={(event) => onType(event.currentTarget.textContent ?? "")}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
        onKeyDown(event);
      }}
      className={cn(
        VIEW_MODE_CONTROL_CLASS_NAME,
        "select-text empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
      )}
    />
  );
}

interface ViewModeFilterSelectProps {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  /** Picking a chosen option again clears it. */
  onToggle: (value: string) => void;
}

function ViewModeFilterSelect({
  label,
  options,
  selected,
  onToggle,
}: ViewModeFilterSelectProps) {
  const selectedText = options
    .filter((option) => selected.includes(option.value))
    .map((option) => option.label)
    .join(", ");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          aria-label={`Filter ${label}`}
          className={cn(VIEW_MODE_CONTROL_CLASS_NAME, "flex items-center gap-1")}
        >
          <span className={cn("flex-1 truncate", !selectedText && "text-muted-foreground")}>
            {selectedText || "All"}
          </span>
          <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={selected.includes(option.value)}
            onCheckedChange={() => onToggle(option.value)}
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
