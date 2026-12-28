import { requestEdit } from "../hooks/use-view-mode";
import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "./base/button";
import { Label } from "./base/label";
import { SimpleCombobox, type SimpleComboboxSingleProps } from "./SimpleCombobox";
import { SimpleTooltip } from "./SimpleTooltip";
import { cn } from "../lib/utils";

export interface MasterLookupActionsProps {
  /** Usually "is something chosen": there is nothing to edit otherwise. */
  showEdit?: boolean;
  editTitle?: string;
  onEdit?: () => void;
  createLabel?: string;
  onCreate?: () => void;
}

/**
 * Edit and create icon buttons to put beside the label of a record picker. Pass titles without
 * the (F2)/(F3) hints. For a form library's own label row; otherwise use `MasterLookup`.
 */
export function MasterLookupActions({ showEdit, editTitle = "Edit", onEdit, createLabel = "Create", onCreate }: MasterLookupActionsProps) {
  // Never a Tab stop: Tab goes from field to field, and the keyboard has F2 and F3.
  const button = (title: string, onClick: () => void, icon: React.ReactNode) => (
    <SimpleTooltip content={title}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        tabIndex={-1}
        aria-label={title}
        onClick={(event) => {
          // The label row may itself be clickable.
          event.stopPropagation();
          onClick();
        }}
      >
        {icon}
      </Button>
    </SimpleTooltip>
  );
  return (
    <div className="flex h-3.5 items-center gap-1">
      {showEdit && onEdit && button(`${editTitle} (F2)`, () => { requestEdit(); onEdit(); }, <Pencil className="h-4 w-4" />)}
      {onCreate && button(`${createLabel} (F3)`, onCreate, <Plus className="h-4 w-4" />)}
    </div>
  );
}

export interface MasterLookupProps extends Omit<SimpleComboboxSingleProps, "multiple">, Omit<MasterLookupActionsProps, "showEdit"> {
  onView?: () => void;
  onSearch?: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
}

/**
 * Picker of a master record, such as a party or a shift: a `SimpleCombobox` whose record can be
 * handled without leaving the form. While it has focus: F3 create, F2 edit, F4 view, F7 search,
 * F8 delete, F9 duplicate, each only when its handler is given.
 *
 * With a `label` it shows that and the edit and create buttons above the box. Without one it is
 * the box alone, for a form that puts `MasterLookupActions` in its own label row.
 */
export function MasterLookup({
  label, id, className, editTitle, onEdit, createLabel, onCreate, onView, onSearch, onDelete, onDuplicate, ...combobox
}: MasterLookupProps) {
  const ownId = React.useId();
  const inputId = id ?? ownId;
  const noun = label?.toLowerCase() ?? "";

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const action = { F2: onEdit, F3: onCreate, F4: onView, F7: onSearch, F8: onDelete, F9: onDuplicate }[event.key];
    if (!action) return;
    // Some of these keys are the browser's own too, such as F3 for find.
    event.preventDefault();
    event.stopPropagation();
    action();
  }

  return (
    <div className={cn("w-full space-y-1.5", className)} onKeyDown={onKeyDown}>
      {label && (
        // As tall as a bare label, so fields with and without buttons line up.
        <div className="flex h-3.5 items-center justify-between gap-2">
          <Label htmlFor={inputId}>{label}</Label>
          <MasterLookupActions
            showEdit={!!combobox.value}
            editTitle={editTitle ?? `Edit ${noun}`}
            onEdit={onEdit}
            createLabel={createLabel ?? `Create ${noun}`}
            onCreate={onCreate}
          />
        </div>
      )}
      <SimpleCombobox {...combobox} id={inputId} />
    </div>
  );
}
