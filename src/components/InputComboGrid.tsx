import type { RowData } from "@tanstack/react-table";
import { ChevronDownIcon, XIcon } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./base/button";
import { Label } from "./base/label";
import { ComboGrid } from "./combo-grid/combo-grid";
import { MasterLookupActions, type MasterLookupActionsProps } from "./MasterLookup";
import { SimpleDialog } from "./SimpleDialog";
import { requestEdit } from "../hooks/use-view-mode";

export interface InputComboGridProps<TData extends RowData> extends Omit<MasterLookupActionsProps, "showEdit"> {
  /** Shows a label row with the edit and create buttons above the field. */
  label?: string;
  id?: string;
  /** Field height: "sm" for toolbars, "default" beside other form fields. */
  size?: "sm" | "default";
  /** Adds a button that empties the field. */
  onClear?: () => void;
  /** Extra controls above the popup grid, e.g. a "show all" checkbox. */
  toolbar?: React.ReactNode;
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
 * for picks that need more detail than one label. F2 edits and F3 creates while the
 * field has focus, each only when its handler is given.
 *
 * With a `label` it shows that and the edit and create buttons above the field. Without
 * one, a form puts `MasterLookupActions` in its own label row.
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
  label,
  id,
  size = "sm",
  editTitle,
  onEdit,
  createLabel,
  onCreate,
  onClear,
  toolbar,
}: InputComboGridProps<TData>) {
  const [open, setOpen] = React.useState(false);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const selected = data.find((row) => getRowId(row) === value);
  const ownId = React.useId();
  const inputId = id ?? ownId;
  const noun = label?.toLowerCase() ?? "";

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

  function onFieldKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openPopup();
      return;
    }
    const action = {
      F2: onEdit && value ? () => { requestEdit(); onEdit(); } : undefined,
      F3: onCreate,
    }[event.key];
    if (!action) return;
    // F3 is the browser's find too.
    event.preventDefault();
    event.stopPropagation();
    action();
  }

  const field = (
      <div className={cn("flex min-w-0 gap-1", className)}>
      <Button
        ref={buttonRef}
        id={inputId}
        type="button"
        variant="outline"
        size={size}
        disabled={disabled}
        className="min-w-0 flex-1 justify-between gap-2 font-normal"
        onClick={openPopup}
        onKeyDown={onFieldKeyDown}
      >
        <span className="truncate">{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </Button>
      {onClear && value && !disabled && (
        <Button type="button" variant="outline" size="icon" aria-label="Clear" className={cn("shrink-0", size === "sm" && "size-(--control-h-sm)")} onClick={onClear}>
          <XIcon className="size-4" />
        </Button>
      )}
      </div>
  );

  return (
    <>
      {label ? (
        <div className="w-full space-y-1.5">
          {/* As tall as a bare label, so fields with and without buttons line up. */}
          <div className="flex h-3.5 items-center justify-between gap-2">
            <Label htmlFor={inputId}>{label}</Label>
            <MasterLookupActions
              showEdit={!!value}
              editTitle={editTitle ?? `Edit ${noun}`}
              onEdit={onEdit}
              createLabel={createLabel ?? `Create ${noun}`}
              onCreate={onCreate}
            />
          </div>
          {field}
        </div>
      ) : (
        field
      )}
      <SimpleDialog
        title={title}
        open={open}
        onOpenChange={handleOpenChange}
        contentClassName={cn("!max-w-4xl h-[70vh] flex flex-col", contentClassName)}
        trigger={<span />}
        footer={<span className="text-xs text-muted-foreground">↑ ↓ move · Enter or click to select · Esc to close</span>}
      >
        <div ref={bodyRef} className="flex h-full min-h-0 flex-1 flex-col gap-2">
          {toolbar}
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
