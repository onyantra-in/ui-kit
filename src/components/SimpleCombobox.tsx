import * as React from "react";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "./base/combobox";
import { Label } from "./base/label";
import { cn } from "../lib/utils";
import { rankItem } from "@tanstack/match-sorter-utils";

export interface ComboboxOption {
  value: string;
  label: string;
}

export type ComboboxFilter = (
  option: ComboboxOption,
  query: string,
) => boolean;

/** Returns the text the default fuzzy filter matches against. */
export type ComboboxFilterLabel = (option: ComboboxOption) => string;

/** Case-insensitive "starts with" on `getText(option)` (default `label`). The default filter. */
export const startsWithComboboxFilter = (
  option: ComboboxOption,
  query: string,
  getText: ComboboxFilterLabel = (o) => o.label,
): boolean => {
  const needle = query.trim().toLowerCase();
  return !needle || getText(option).toLowerCase().startsWith(needle);
};

/** Opt-in fuzzy match on `getText(option)` (default `label`) — e.g. "52" matches "5,235/-". */
export const fuzzyComboboxFilter = (
  option: ComboboxOption,
  query: string,
  getText: ComboboxFilterLabel = (o) => o.label,
): boolean => !query || rankItem(getText(option), query).passed;

interface SimpleComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  emptyMessage?: string;
  label?: string;
  id?: string;
  /** With a name, the chosen value (or values) is submitted with the surrounding form. */
  name?: string;
  className?: string;
  disabled?: boolean;
  showClear?: boolean;
  defaultOpen?: boolean;
  /** Seeds the search input on mount — e.g. a character typed to open the combobox. */
  defaultInputValue?: string;
  /** Custom option filter. Overrides `filterLabel`. Defaults to case-insensitive starts-with; pass `fuzzyComboboxFilter` for fuzzy. */
  filter?: ComboboxFilter;
  /** Text to fuzzy-match each option against instead of `label`. */
  filterLabel?: ComboboxFilterLabel;
  /** Boundary the popup avoids; defaults to the anchor's clipping ancestors. */
  collisionBoundary?: React.ComponentProps<typeof ComboboxContent>["collisionBoundary"];
}

export interface SimpleComboboxSingleProps extends SimpleComboboxBaseProps {
  multiple?: false;
  value?: string;
  onValueChange?: (value: string) => void;
}

export interface SimpleComboboxMultipleProps extends SimpleComboboxBaseProps {
  multiple: true;
  value?: string[];
  onValueChange?: (values: string[]) => void;
}

export type SimpleComboboxProps = SimpleComboboxSingleProps | SimpleComboboxMultipleProps;

export function SimpleCombobox(props: SimpleComboboxProps) {
  const {
    options,
    placeholder = "Select…",
    emptyMessage = "No results found.",
    label,
    id: givenId,
    name,
    className,
    disabled,
    showClear,
    defaultOpen,
    defaultInputValue,
    filterLabel,
    collisionBoundary,
  } = props;
  const ownId = React.useId();
  const id = givenId ?? ownId;
  const filter: ComboboxFilter =
    props.filter ?? ((option, query) => startsWithComboboxFilter(option, query, filterLabel));

  if (props.multiple) {
    const { value = [], onValueChange } = props;
    const selectedOptions = options.filter((o) => value.includes(o.value));
    const inputPlaceholder =
      selectedOptions.length > 0
        ? selectedOptions.map((o) => o.label).join(", ")
        : placeholder;

    return (
      <div className={cn("w-full space-y-1.5", className)}>
        {label && <Label htmlFor={id}>{label}</Label>}
        {name && value.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
        <Combobox
          multiple
          items={options}
          value={selectedOptions}
          defaultOpen={defaultOpen}
          defaultInputValue={defaultInputValue}
          autoHighlight="always"
          filter={filter}
          onValueChange={(opts) => onValueChange?.((opts ?? []).map((o) => o.value))}
        >
          <ComboboxInput
            id={id}
            placeholder={inputPlaceholder}
            showClear={showClear ?? value.length > 0}
            disabled={disabled}
            className="w-full"
          />
          <ComboboxContent collisionBoundary={collisionBoundary}>
            <ComboboxList>
              <ComboboxCollection>
                {(option: ComboboxOption) => (
                  <ComboboxItem key={option.value} value={option}>
                    {option.label}
                  </ComboboxItem>
                )}
              </ComboboxCollection>
              <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
    );
  }

  const { value, onValueChange } = props;
  // An option may have the value "" (such as "None"), which then shows as chosen.
  const selectedOption = options.find((o) => o.value === value) ?? null;

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      {label && <Label htmlFor={id}>{label}</Label>}
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <Combobox
        items={options}
        value={selectedOption}
        defaultOpen={defaultOpen}
        defaultInputValue={defaultInputValue}
        autoHighlight="always"
        filter={filter}
        onValueChange={(opt) => onValueChange?.(opt?.value ?? "")}
      >
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          showClear={!!value}
          disabled={disabled}
          className="w-full"
        />
        <ComboboxContent collisionBoundary={collisionBoundary}>
          <ComboboxList>
            <ComboboxCollection>
              {(option: ComboboxOption) => (
                <ComboboxItem key={option.value} value={option}>
                  {option.label}
                </ComboboxItem>
              )}
            </ComboboxCollection>
            <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

