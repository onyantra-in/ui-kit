import { rankItem } from "@tanstack/match-sorter-utils";
import type { Column, FilterFn, Row, RowData, Table } from "@tanstack/react-table";

import type { DataGridFeatures } from "./data-grid-features";
import type { ColumnSelectOption } from "./data-grid-types";

import { getColumnVariantOptions, stringifyUnknown } from "./data-grid-utils";

export type ColumnFilterVariant = "text" | "select" | "multi-select";

const BOOLEAN_FILTER_OPTIONS: ColumnSelectOption[] = [
  { label: "Yes", value: "true" },
  { label: "No", value: "false" },
];

function getOptionTexts(options: ColumnSelectOption[], value: unknown) {
  const key = stringifyUnknown(value);
  const option = options.find((item) => item.value === key);
  return option ? [option.label, option.shortLabel ?? ""] : [key];
}

/** Filter control for a column: its `meta.filterVariant`, else a default by cell variant. */
export function getColumnFilterVariant<TData extends RowData>(
  column: Column<DataGridFeatures, TData>,
): ColumnFilterVariant {
  const meta = column.columnDef.meta;
  if (meta?.filterVariant) return meta.filterVariant;
  return meta?.variant === "select" ||
    meta?.variant === "multi-select" ||
    meta?.variant === "boolean"
    ? "select"
    : "text";
}

/**
 * Dropdown choices that come with the column: `meta.filterOptions`, or the
 * options of a select, multi-select, boolean or static combobox column.
 * Null when the choices have to come from the data.
 */
export function getColumnFilterOptions<TData extends RowData>(
  column: Column<DataGridFeatures, TData>,
): ColumnSelectOption[] | null {
  const meta = column.columnDef.meta;
  if (meta?.filterOptions) return meta.filterOptions;
  switch (meta?.variant) {
    case "select":
      return getColumnVariantOptions(column, "select")?.options ?? null;
    case "multi-select": {
      const options = getColumnVariantOptions(column, "multi-select")?.options;
      return typeof options === "function" ? null : (options ?? null);
    }
    case "boolean":
      return BOOLEAN_FILTER_OPTIONS;
    case "combobox": {
      const options = getColumnVariantOptions(column, "combobox")?.options;
      return Array.isArray(options) ? options : null;
    }
    default:
      return null;
  }
}

/**
 * The text a person sees for a cell, so typing "In Progress" matches a select
 * column whose stored value is "in-progress". Falls back to the raw value.
 */
export function getCellFilterText<TData extends RowData>(
  row: Row<DataGridFeatures, TData>,
  column: Column<DataGridFeatures, TData>,
): string {
  const value = row.getValue(column.id);
  if (value === null || value === undefined) return "";

  switch (column.columnDef.meta?.variant) {
    case "select": {
      const options = getColumnVariantOptions(column, "select")?.options ?? [];
      return getOptionTexts(options, value).join(" ");
    }
    case "combobox": {
      const source = getColumnVariantOptions(column, "combobox")?.options;
      const options =
        typeof source === "function"
          ? source(row.original, row.index)
          : (source ?? []);
      return getOptionTexts(options, value).join(" ");
    }
    case "multi-select": {
      const source = getColumnVariantOptions(column, "multi-select")?.options;
      const options =
        typeof source === "function"
          ? source(row.original, row.index)
          : (source ?? []);
      return (Array.isArray(value) ? value : [value])
        .flatMap((item) => getOptionTexts(options, item))
        .join(" ");
    }
    default:
      return stringifyUnknown(value);
  }
}

/** The distinct visible values in a column, for a dropdown with no fixed options. */
export function getDistinctFilterOptions<TData extends RowData>(
  table: Table<DataGridFeatures, TData>,
  column: Column<DataGridFeatures, TData>,
): ColumnSelectOption[] {
  const texts = new Set<string>();
  for (const row of table.getCoreRowModel().rows) {
    const text = getCellFilterText(row, column).trim();
    if (text) texts.add(text);
  }
  return [...texts]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((text) => ({ label: text, value: text }));
}

function getIsSelected<TData extends RowData>(
  row: Row<DataGridFeatures, TData>,
  column: Column<DataGridFeatures, TData>,
  selected: string,
  hasOptions: boolean,
): boolean {
  if (!hasOptions) {
    // Choices came from the data, so compare visible text.
    return getCellFilterText(row, column).trim().toLowerCase() === selected.toLowerCase();
  }
  const value = row.getValue(column.id);
  if (column.columnDef.meta?.variant === "boolean") {
    return Boolean(value) === (selected === "true");
  }
  if (Array.isArray(value)) {
    return value.some((item) => stringifyUnknown(item) === selected);
  }
  return stringifyUnknown(value) === selected;
}

/**
 * Case-insensitive "starts with", also from the text after a "/", so "4" finds
 * "FY2627/44" as well as text that begins with 4.
 */
function startsWithAfterSlash(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  const needle = query.toLowerCase();
  if (haystack.startsWith(needle)) return true;
  for (let i = haystack.indexOf("/"); i !== -1; i = haystack.indexOf("/", i + 1)) {
    if (haystack.startsWith(needle, i + 1)) return true;
  }
  return false;
}

/**
 * Column filter: "starts with" (or fuzzy when `meta.filterFuzzy`) (case-insensitive, also after a "/") on the visible text for text columns, an exact
 * match on the chosen option for dropdown columns.
 */
export function textFilterFn<TData extends RowData>(): FilterFn<
  DataGridFeatures,
  TData
> {
  return (row, columnId, filterValue) => {
    if (Array.isArray(filterValue)) {
      if (filterValue.length === 0) return true;
      const column = row.table.getColumn(columnId);
      if (!column) return true;
      const hasOptions = getColumnFilterOptions(column) !== null;
      return filterValue.some((selected) =>
        getIsSelected(row, column, stringifyUnknown(selected), hasOptions),
      );
    }
    const raw = stringifyUnknown(filterValue);
    if (!raw.trim()) return true;
    const column = row.table.getColumn(columnId);
    if (!column) return true;

    if (getColumnFilterVariant(column) === "select") {
      return getIsSelected(row, column, raw, getColumnFilterOptions(column) !== null);
    }
    const text = getCellFilterText(row, column);
    return column.columnDef.meta?.filterFuzzy
      ? rankItem(text, raw.trim()).passed
      : startsWithAfterSlash(text, raw.trim());
  };
}
