import { useRef, type ReactNode, type RefObject } from "react";
import { ReadOnlyContext } from "../hooks/use-view-mode";
import { Button } from "./base/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./base/dialog";

export interface SimpleDialogProps {
  trigger?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Custom footer content. Defaults to a Close button. */
  footer?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called when the dialog is about to close. Return false to prevent closing. */
  onClose?: () => boolean | void;
  /**
   * Element to restore focus to when the dialog closes. Defaults to whatever
   * had focus when a controlled dialog (`open`) opened.
   */
  restoreFocusRef?: RefObject<HTMLElement | null>;
  showCloseButton?: boolean;
  contentClassName?: string;
  titleClassName?: string;
  /**
   * View mode: fields and buttons in the body are disabled, grids are
   * read-only, a leading "Edit" in the title reads "View", and the footer is
   * replaced by Close (and Edit).
   */
  readOnly?: boolean;
  /**
   * Set false to leave the body usable in view mode, for a dialog that mixes
   * record fields with actions on other records. Wrap the fields in your own
   * disabled fieldset. Title and footer still follow `readOnly`.
   */
  lockBody?: boolean;
  /** Shows an Edit button in the view mode footer. */
  onEdit?: () => void;
  /** Extra view mode footer actions, on the left, e.g. Print. */
  viewActions?: ReactNode;
}

export function SimpleDialog({
  trigger,
  title,
  description,
  children,
  footer,
  open,
  onOpenChange,
  onClose,
  restoreFocusRef,
  showCloseButton = true,
  contentClassName,
  titleClassName,
  readOnly = false,
  lockBody = true,
  onEdit,
  viewActions,
}: SimpleDialogProps) {
  const handleClose = (e: Event) => {
    if (onClose?.() === false) e.preventDefault();
  };

  // Read during render: once mounted, the dialog has already taken focus.
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  if (!!open !== wasOpenRef.current) {
    wasOpenRef.current = !!open;
    if (open) openerRef.current = document.activeElement as HTMLElement | null;
  }

  const handleCloseAutoFocus = (e: Event) => {
    const el = restoreFocusRef?.current ?? openerRef.current;
    if (el?.isConnected && el !== document.body) {
      e.preventDefault();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.focus();
        });
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        showCloseButton={showCloseButton}
        className={contentClassName}
        onEscapeKeyDown={handleClose}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        onCloseAutoFocus={handleCloseAutoFocus}
        onFocusOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className={titleClassName}>
            {readOnly ? title.replace(/^Edit\b/, "View") : title}
          </DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-y-auto p-1">
          {/* Always rendered, so switching to edit does not remount the body. */}
          <fieldset
            disabled={readOnly && lockBody}
            className="contents [&_input:disabled]:opacity-100 [&_textarea:disabled]:opacity-100 [&_select:disabled]:opacity-100 [&_[role=combobox]:disabled]:opacity-100"
          >
            <ReadOnlyContext.Provider value={readOnly && lockBody}>{children}</ReadOnlyContext.Provider>
          </fieldset>
        </div>
        <DialogFooter>
          {readOnly ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">{viewActions}</div>
              <div className="flex items-center gap-2">
                <DialogClose asChild>
                  <Button variant="outline">Close</Button>
                </DialogClose>
                {onEdit && (
                  <Button onClick={onEdit}>Edit</Button>
                )}
              </div>
            </div>
          ) : (
            footer ?? (
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
            )
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
