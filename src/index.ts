// ─── Simple prop-driven wrappers ──────────────────────────────────────────────
export { SimpleAlert } from './components/SimpleAlert';
export type { SimpleAlertProps, SimpleAlertType } from './components/SimpleAlert';

export { List, ListItem } from './components/List';
export type { ListProps, ListItemProps } from './components/List';

export { SimpleBadge } from './components/SimpleBadge';
export type { SimpleBadgeProps } from './components/SimpleBadge';

export { SimpleSelect } from './components/SimpleSelect';
export type { SimpleSelectProps, SelectOption, SelectOptionGroup } from './components/SimpleSelect';

export { LabeledInput } from './components/LabeledInput';
export type { LabeledInputProps } from './components/LabeledInput';

export { LabeledTextarea } from './components/LabeledTextarea';
export type { LabeledTextareaProps } from './components/LabeledTextarea';

export { LabeledSwitch } from './components/LabeledSwitch';
export type { LabeledSwitchProps } from './components/LabeledSwitch';

export { SimpleTooltip } from './components/SimpleTooltip';
export type { SimpleTooltipProps } from './components/SimpleTooltip';

export { SimpleDialog } from './components/SimpleDialog';
export type { SimpleDialogProps } from './components/SimpleDialog';

export { SimpleDrawer } from './components/SimpleDrawer';
export type { SimpleDrawerProps } from './components/SimpleDrawer';

export { SimpleAlertDialog } from './components/SimpleAlertDialog';
export type { SimpleAlertDialogProps } from './components/SimpleAlertDialog';

export { SimpleTabs } from './components/SimpleTabs';
export type { SimpleTabsProps, TabItem } from './components/SimpleTabs';

export { SimpleDropdownMenu } from './components/SimpleDropdownMenu';
export type { SimpleDropdownMenuProps, MenuGroup, MenuItemDef } from './components/SimpleDropdownMenu';

export { SimpleCombobox, fuzzyComboboxFilter, startsWithComboboxFilter } from './components/SimpleCombobox';
export type { SimpleComboboxProps, ComboboxOption, ComboboxFilter, ComboboxFilterLabel } from './components/SimpleCombobox';

// ─── Other components ─────────────────────────────────────────────────────────
export * as Form from './components/Form';

export { InputDate, InputDateBoundsProvider } from './components/InputDate';
export type { InputDateProps, InputDateBounds } from './components/InputDate';
export { parseDateText, isoToDisplay, checkDateBounds } from './lib/date-input';
export type { DateParseResult, DateBounds } from './lib/date-input';

export { NetworkStatusBar } from './components/NetworkStatusBar';
export type { NetworkStatusBarProps } from './components/NetworkStatusBar';

export { VoiceMicButton } from './components/VoiceMicButton';
export type { VoiceMicButtonProps } from './components/VoiceMicButton';

// Hooks
export { useViewMode, useReadOnly, requestEdit, ReadOnlyContext } from './hooks/use-view-mode';
export { useVoiceInput } from './hooks/useVoiceInput';
export type { UseVoiceInputOptions, UseVoiceInputReturn } from './hooks/useVoiceInput';

export { useDataGrid } from './hooks/use-data-grid';
export { useDataGridRowSelection } from './hooks/use-data-grid-row-selection';
export { DataGrid } from "./components/data-grid/data-grid";
export type {
  CellPosition,
  CellPresence,
  ColumnSelectOption,
  DataChangeDetails,
  DataGridColumnMeta,
  FileCellData,
} from "./lib/data-grid-types";
export type { DataGridColumnDef, DataGridFeatures } from "./lib/data-grid-features";
export { ComboGrid } from "./components/combo-grid/combo-grid";
export { MasterLookup, MasterLookupActions } from './components/MasterLookup';
export type { MasterLookupProps, MasterLookupActionsProps } from './components/MasterLookup';
export { InputComboGrid } from './components/InputComboGrid';
export type { InputComboGridProps } from './components/InputComboGrid';

// Utilities
export { cn, stringToHsl, stringToHslPair, formatDate, getAge } from './lib/utils';
