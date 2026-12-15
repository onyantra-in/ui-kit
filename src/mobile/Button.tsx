import * as React from "react";
import { Button as BaseButton } from "../components/base/button";
import { cn } from "../lib/utils";

export type MobileButtonProps = React.ComponentProps<typeof BaseButton> & {
  /** Stretch to the full width of the container (primary actions on phones). */
  block?: boolean;
  /** Disables the button and swaps the label for `loadingText` while a request runs. */
  loading?: boolean;
  loadingText?: React.ReactNode;
};

/**
 * Button for mobile screens. Same variants as the base Button (default, outline, secondary,
 * ghost, destructive, link) but a larger default size, plus `block` and `loading`.
 */
export function Button({ block, loading, loadingText, size = "lg", className, disabled, children, ...props }: MobileButtonProps) {
  return (
    <BaseButton size={size} disabled={disabled || loading} className={cn(block && "w-full", className)} {...props}>
      {loading && loadingText !== undefined ? loadingText : children}
    </BaseButton>
  );
}
