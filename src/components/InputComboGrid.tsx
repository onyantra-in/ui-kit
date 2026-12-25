import type { RowData } from "@tanstack/react-table";
import { ChevronDownIcon } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./base/button";
import { ComboGrid } from "./combo-grid/combo-grid";
import { SimpleDialog } from "./SimpleDialog";

export interface InputComboGridProps<TData extends RowData> {
  data: TData[];
  columns: React.ComponentProps<typeof ComboGrid<TData>>["columns"];
  getRowId: (row: TData) => string;
  /** Text the field shows for the picked row. */
  getLabel: (row: TData) => string;
  value?: string;
  onValueChange?: (value: string, row: TData) => void;
  /** Popup title. */
  title?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  /** Field classes. */
  className?: string;
  /** Popup classes, e.g. a width. */
  contentClassName?: string;
}

/**
 * A single-select field, looking like a dropdown, that opens a ComboGrid popup
 * for picks that need more detail than one label.
 */
export function InputComboGrid<TData extends RowData>({
  data,
  columns,
  getRowId,
  getLabel,
  value,
  onValueChange,
  title = "Select",
  placeholder = "Select…",
  searchPlaceholder,
  disabled,
  className,
  contentClassName,
}: InputComboGridProps<TData>) {
  const [open, setOpen] = React.useState(false);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const selected = data.find((row) => getRowId(row) === value);

  const openPopup = () => {
    setOpen(true);
    requestAnimationFrame(() => bodyRef.current?.querySelector("input")?.focus());
  };

  // The dialog has no focusable trigger to return to, so hand focus back to the
  // field ourselves, once the closing dialog has released its focus trap.
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setTimeout(() => buttonRef.current?.focus(), 0);
  };

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        className={cn("justify-between gap-2 font-normal", className)}
        onClick={openPopup}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openPopup();
          }
        }}
      >
        <span className="truncate">{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </Button>
      <SimpleDialog
        title={title}
        open={open}
        onOpenChange={handleOpenChange}
        contentClassName={cn("!max-w-4xl h-[70vh] flex flex-col", contentClassName)}
        trigger={<span />}
        footer={<span className="text-xs text-muted-foreground">↑ ↓ move · Enter or click to select · Esc to close</span>}
      >
        <div ref={bodyRef} className="flex h-full min-h-0 flex-1 flex-col">
          <ComboGrid
            className="flex-1 min-h-0"
            selectionMode="single"
            data={data}
            columns={columns}
            getRowId={getRowId}
            value={value}
            onSelect={(row) => {
              onValueChange?.(getRowId(row), row);
              handleOpenChange(false);
            }}
            stretchColumns
            searchPlaceholder={searchPlaceholder}
          />
        </div>
      </SimpleDialog>
    </>
  );
}
