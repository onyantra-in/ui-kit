import { useRef, type ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./base/dropdown-menu";

export type MenuItemDef =
  | { type: "item"; label: ReactNode; icon?: ReactNode; shortcut?: string; variant?: "default" | "destructive"; onClick?: () => void; disabled?: boolean, extra?: any }
  | { type: "separator" }
  | { type: "label"; label: ReactNode }
  | { type: "sub"; label: ReactNode; icon?: ReactNode; items: MenuItemDef[], extra?: any };

export interface MenuGroup {
  label?: string;
  items: MenuItemDef[];
}

export interface SimpleDropdownMenuProps {
  trigger: ReactNode;
  groups: MenuGroup[];
  align?: "start" | "center" | "end";
  /** Edge of the trigger the menu opens from. Flips and shifts to stay on screen. */
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
}

function renderItem(item: MenuItemDef, index: number, pick: (action?: () => void) => void): ReactNode {
  if (item.type === "separator") return <DropdownMenuSeparator key={index} />;
  if (item.type === "label") return <DropdownMenuLabel key={index}>{item.label}</DropdownMenuLabel>;
  if (item.type === "sub") {
    return (
      <DropdownMenuSub key={index}>
        <DropdownMenuSubTrigger>
          {item.icon}
          {item.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuPortal>
          <DropdownMenuSubContent>
            {item.items.map((sub, i) => renderItem(sub, i, pick))}
            {item.extra && <div className="ml-auto">{item.extra}</div>}
          </DropdownMenuSubContent>
        </DropdownMenuPortal>
      </DropdownMenuSub>
    );
  }
  return (
    <DropdownMenuItem
      key={index}
      variant={item.variant}
      disabled={item.disabled}
      onClick={() => pick(item.onClick)}
    >
      {item.icon}
      {item.label}
      {item.shortcut && <DropdownMenuShortcut>{item.shortcut}</DropdownMenuShortcut>}
      {item.extra && <div className="ml-auto">{item.extra}</div>}
    </DropdownMenuItem>
  );
}

export function SimpleDropdownMenu({
  trigger,
  groups,
  align = "start",
  side,
  className,
}: SimpleDropdownMenuProps) {
  // The picked action runs once the menu has closed. Run earlier, a dialog it opens loses focus to the
  // closing menu and then to the trigger.
  const picked = useRef<(() => void) | undefined>(undefined);
  const pick = (action?: () => void) => { picked.current = action; };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={side}
        collisionPadding={8}
        className={className}
        onCloseAutoFocus={() => {
          const action = picked.current;
          picked.current = undefined;
          // After the menu has returned focus to the trigger.
          if (action) setTimeout(action);
        }}
      >
        {groups.map((group, gi) => (
          <DropdownMenuGroup key={gi}>
            {group.label && <DropdownMenuLabel>{group.label}</DropdownMenuLabel>}
            {group.items.map((item, i) => renderItem(item, i, pick))}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
