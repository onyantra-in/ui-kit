import type { Meta, StoryObj } from "@storybook/react";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertCircle, CheckCircle, Plus, Trash2, X, XCircle } from "lucide-react";
import * as React from "react";

import type { DataGridFeatures } from "@/lib/data-grid-features";
import type { FileCellData, RowHeightValue } from "@/lib/data-grid-types";

import { Button, Input } from "@/components/base";
import { SimpleSelect } from "@/components/SimpleSelect";
import { DataGrid } from "@/components/data-grid/data-grid";
import { useDataGrid } from "@/hooks/use-data-grid";
import { useDataGridRowSelection } from "@/hooks/use-data-grid-row-selection";

const meta: Meta<typeof DataGrid> = {
  title: "Components/DataGrid",
  component: DataGrid,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof DataGrid>;

// ─── Sample data ──────────────────────────────────────────────────────────────

interface Task {
  id: string;
  name: string;
  status: string;
  priority: string;
  assignee: string;
  dueDate: string;
  estimate: number;
  done: boolean;
}

type TaskColumn = ColumnDef<DataGridFeatures, Task>;

const STATUS_OPTIONS = [
  { label: "To Do", value: "todo" },
  { label: "In Progress", value: "in-progress" },
  { label: "Completed", value: "completed" },
];

const PRIORITY_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const ASSIGNEES = ["Alice Johnson", "Bob Smith", "Carol White", "David Brown", "Eve Davis"];

const ASSIGNEE_OPTIONS = ASSIGNEES.map((name) => ({
  value: name,
  label: `${name} (${name.split(" ")[0]!.slice(0, 1)}.)`,
  shortLabel: name,
}));

const TASK_NAMES = [
  "Implement user authentication",
  "Design landing page",
  "Fix mobile responsiveness",
  "Write API documentation",
  "Optimize database queries",
  "Set up CI pipeline",
  "Review pull requests",
  "Plan quarterly roadmap",
];

function makeTask(index: number): Task {
  const date = new Date(2026, 3, 1 + (index % 28));
  return {
    id: String(index + 1),
    name: `${TASK_NAMES[index % TASK_NAMES.length]} #${index + 1}`,
    status: STATUS_OPTIONS[index % STATUS_OPTIONS.length]!.value,
    priority: PRIORITY_OPTIONS[(index * 7) % PRIORITY_OPTIONS.length]!.value,
    assignee: ASSIGNEES[index % ASSIGNEES.length]!,
    dueDate: date.toISOString().slice(0, 10),
    estimate: ((index * 13) % 40) + 1,
    done: index % 3 === 0,
  };
}

function makeTasks(count: number): Task[] {
  return Array.from({ length: count }, (_, index) => makeTask(index));
}

// ─── Basic: editable grid with every variant used in the apps ─────────────────

function BasicExample() {
  const [data, setData] = React.useState(() => makeTasks(8));
  const nextId = React.useRef(100);

  const columns = React.useMemo<TaskColumn[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: "Task",
        size: 280,
        meta: { label: "Task", variant: "text" },
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status", variant: "select", options: STATUS_OPTIONS },
      },
      {
        id: "priority",
        accessorKey: "priority",
        header: "Priority",
        meta: { label: "Priority", variant: "combobox", options: PRIORITY_OPTIONS },
      },
      {
        id: "assignee",
        accessorKey: "assignee",
        header: "Assignee (combobox, shortLabel)",
        size: 220,
        meta: { label: "Assignee", variant: "combobox", options: ASSIGNEE_OPTIONS },
      },
      {
        id: "dueDate",
        accessorKey: "dueDate",
        header: "Due",
        meta: { label: "Due", variant: "date", groupBoundary: "start" },
      },
      {
        id: "estimate",
        accessorKey: "estimate",
        header: "Est. (h)",
        size: 100,
        meta: {
          label: "Estimate",
          variant: "number",
          min: 0,
          step: 1,
          groupBoundary: "end",
          total: (row: Task) => row.estimate,
        },
      },
      {
        id: "done",
        accessorKey: "done",
        header: "Done",
        size: 80,
        meta: {
          label: "Done",
          variant: "boolean",
          total: (row: Task) => (row.done ? 1 : 0),
          formatTotal: (count) => `${count} done`,
        },
      },
      {
        id: "remove",
        header: "",
        size: 48,
        enableSorting: false,
        meta: {
          variant: "action",
          icon: Trash2,
          label: "Remove task",
          onAction: (row: Task) => setData((rows) => rows.filter((r) => r.id !== row.id)),
        },
      },
    ],
    [],
  );

  const { table, ...gridProps } = useDataGrid<Task>({
    data,
    columns,
    onDataChange: setData,
    getRowId: (row) => row.id,
    createRow: () => ({ ...makeTask(0), id: String(nextId.current++), name: "New task" }),
    enableRowDeletion: true,
  });

  return (
    <div className="p-5">
      <DataGrid table={table} {...gridProps} height={460} />
    </div>
  );
}

export const Basic: Story = { render: () => <BasicExample /> };

type NoteRow = { id: string; item: string; qty: number; last: string };

const LAST_COLUMN_OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
];

const LAST_COLUMNS: Record<string, ColumnDef<DataGridFeatures, NoteRow>> = {
  text: { id: "last", accessorKey: "last", header: "Note", size: 200, meta: { label: "Note", variant: "text" } },
  select: { id: "last", accessorKey: "last", header: "Piece", size: 200, meta: { label: "Piece", variant: "select", options: LAST_COLUMN_OPTIONS } },
  combobox: { id: "last", accessorKey: "last", header: "Assignee", size: 200, meta: { label: "Assignee", variant: "combobox", options: LAST_COLUMN_OPTIONS } },
  date: { id: "last", accessorKey: "last", header: "Due", size: 200, meta: { label: "Due", variant: "date" } },
  utility: { id: "last", accessorKey: "last", header: "Actions", size: 120, enableCellSelection: false, enableCellEditing: false, meta: { cellClassName: "px-1 py-0" }, cell: () => <div data-testid="icon" className="size-6 rounded bg-primary/40" /> },
  custom: { id: "last", accessorKey: "last", header: "Custom", size: 200, enableCellEditing: false, meta: { cellClassName: "p-0" }, cell: () => "A very long custom rendered value that cannot fit in this column" },
};

function TabAddsRowsGrid({ lastVariant }: { lastVariant: keyof typeof LAST_COLUMNS }) {
  const [data, setData] = React.useState<NoteRow[]>([
    { id: "1", item: "Cotton yarn", qty: 12, last: "" },
    { id: "2", item: "Polyester yarn", qty: 4, last: "" },
  ]);
  const nextId = React.useRef(3);
  const columns = React.useMemo<ColumnDef<DataGridFeatures, NoteRow>[]>(
    () => [
      { id: "item", accessorKey: "item", header: "Item", size: 200, meta: { label: "Item", variant: "text" } },
      { id: "qty", accessorKey: "qty", header: "Qty", size: 100, meta: { label: "Qty", variant: "number", min: 0, step: 1 } },
      LAST_COLUMNS[lastVariant]!,
    ],
    [lastVariant],
  );
  const { table, ...gridProps } = useDataGrid<NoteRow>({
    data,
    columns,
    onDataChange: setData,
    getRowId: (row) => row.id,
    createRow: () => ({ id: String(nextId.current++), item: "", qty: 0, last: "" }),
    enableRowDeletion: true,
  });
  return (
    <div data-testid={`grid-${lastVariant}`} className="space-y-1">
      <p className="text-xs text-muted-foreground">Last column: {lastVariant}</p>
      <DataGrid table={table} {...gridProps} height={170} stretchColumns />
    </div>
  );
}

function TabAddsRowsExample() {
  return (
    <div className="space-y-4 p-5">
      <p className="text-sm text-muted-foreground">
        Edit the last cell of the last row and press Tab to add a row.
      </p>
      {Object.keys(LAST_COLUMNS).map((variant) => (
        <TabAddsRowsGrid key={variant} lastVariant={variant} />
      ))}
    </div>
  );
}

export const TabAddsRows: Story = { render: () => <TabAddsRowsExample /> };

// ─── Rich cell variants: every variant, plus runtime-added columns ────────────

type RichTask = Omit<Task, "priority"> & {
  description: string;
  url: string;
  files: FileCellData[];
  priority: string[];
} & Record<string, unknown>;

interface DynamicColumn {
  id: string;
  label: string;
}

const HOURLY_RATE = 100;

function makeRichTask(index: number): RichTask {
  const task = makeTask(index);
  return {
    ...task,
    priority: [task.priority],
    description: `Details for "${task.name}". Edit this in the long-text editor.`,
    url: `https://example.com/tasks/${task.id}`,
    files: [],
  };
}

function RichCellVariantsExample() {
  const [data, setData] = React.useState<RichTask[]>(() =>
    Array.from({ length: 6 }, (_, index) => makeRichTask(index)),
  );
  const [extraColumns, setExtraColumns] = React.useState<DynamicColumn[]>([]);
  const nextIndexRef = React.useRef(1);
  const nextRowIdRef = React.useRef(1000);

  // "cost" is derived from "estimate" on every render to simulate a calculated
  // field: it recomputes on Tab/Enter commit and on click-away commit.
  const dataWithCost = React.useMemo(
    () => data.map((row) => ({ ...row, cost: (Number(row.estimate) || 0) * HOURLY_RATE })),
    [data],
  );

  const addColumn = React.useCallback(() => {
    // Stable, unique id per column, never derived from array length/index.
    const id = `custom_${crypto.randomUUID()}`;
    const label = `Custom ${nextIndexRef.current++}`;
    setExtraColumns((prev) => [...prev, { id, label }]);
    setData((prev) => prev.map((row) => ({ ...row, [id]: "" })));
  }, []);

  const removeColumn = React.useCallback((id: string) => {
    setExtraColumns((prev) => prev.filter((col) => col.id !== id));
    setData((prev) =>
      prev.map((row) => {
        const { [id]: _removed, ...rest } = row;
        return rest as RichTask;
      }),
    );
  }, []);

  const columns = React.useMemo<ColumnDef<DataGridFeatures, RichTask>[]>(
    () => [
      { id: "id", accessorKey: "id", header: "ID", size: 60, enableCellEditing: false, meta: { label: "ID", variant: "text" } },
      { id: "done", accessorKey: "done", header: "Done", size: 80, enableSorting: false, meta: { label: "Done", variant: "boolean" } },
      { id: "name", accessorKey: "name", header: "Task Name", meta: { label: "Task Name", variant: "text" } },
      { id: "description", accessorKey: "description", header: "Description", size: 300, meta: { label: "Description", variant: "long-text" } },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        meta: {
          label: "Status",
          variant: "select",
          options: [
            { label: "To Do", value: "todo", icon: AlertCircle },
            { label: "In Progress", value: "in-progress", icon: CheckCircle },
            { label: "Completed", value: "completed", icon: XCircle },
          ],
        },
      },
      {
        id: "priority",
        accessorKey: "priority",
        header: "Priority",
        meta: { label: "Priority", variant: "multi-select", options: PRIORITY_OPTIONS },
      },
      { id: "estimate", accessorKey: "estimate", header: "Hours", size: 100, meta: { label: "Hours", variant: "number", min: 0, max: 100, step: 0.5 } },
      { id: "cost", accessorKey: "cost", header: "Cost ($)", size: 100, enableCellEditing: false, meta: { label: "Cost", variant: "number" } },
      { id: "assignee", accessorKey: "assignee", header: "Assignee", meta: { label: "Assignee", variant: "combobox", options: ASSIGNEE_OPTIONS } },
      { id: "dueDate", accessorKey: "dueDate", header: "Due Date", meta: { label: "Due Date", variant: "date" } },
      { id: "url", accessorKey: "url", header: "Link", meta: { label: "Link", variant: "url" } },
      {
        id: "files",
        accessorKey: "files",
        header: "Attachments",
        size: 220,
        meta: { label: "Attachments", variant: "file", maxFiles: 5, maxFileSize: 5 * 1024 * 1024 },
      },
      {
        id: "delete",
        header: "",
        size: 48,
        enableSorting: false,
        meta: {
          variant: "action",
          icon: Trash2,
          label: "Delete row",
          onAction: (row: RichTask) => setData((prev) => prev.filter((r) => r.id !== row.id)),
        },
      },
      ...extraColumns.map(
        (col): ColumnDef<DataGridFeatures, RichTask> => ({
          id: col.id,
          accessorKey: col.id,
          size: 160,
          header: () => (
            <div className="flex w-full items-center justify-between">
              <span>{col.label}</span>
              <button
                type="button"
                onClick={() => removeColumn(col.id)}
                aria-label={`Remove ${col.label}`}
                className="flex cursor-pointer border-none bg-transparent p-0 leading-none"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ),
          meta: { label: col.label, variant: "text" },
        }),
      ),
    ],
    [extraColumns, removeColumn],
  );

  const { table, ...gridProps } = useDataGrid<RichTask>({
    data: dataWithCost,
    columns,
    onDataChange: setData,
    getRowId: (row) => row.id,
    createRow: () => ({
      ...makeRichTask(0),
      id: String(nextRowIdRef.current++),
      name: "",
      description: "",
      assignee: "",
      dueDate: "",
      url: "",
      estimate: 0,
      done: false,
      priority: [],
      ...Object.fromEntries(extraColumns.map((col) => [col.id, ""])),
    }),
    enableRowDeletion: true,
    uploadFiles: async ({ files }) =>
      files.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        type: file.type,
        url: URL.createObjectURL(file),
      })),
    deleteFiles: async () => {},
  });

  return (
    <div className="p-5">
      <div className="mb-3">
        <Button size="sm" onClick={addColumn}>
          <Plus className="size-4" />
          Add Column
        </Button>
      </div>
      <div className="mb-3 max-w-[300px]">
        <Input placeholder="Input above grid (tab into grid from here)" />
      </div>
      <DataGrid table={table} {...gridProps} height={560} stretchColumns />
      <div className="mt-3 max-w-[300px]">
        <Input placeholder="Input below grid (tab out of grid to here)" />
      </div>
    </div>
  );
}

export const RichCellVariants: Story = {
  render: () => <RichCellVariantsExample />,
  parameters: {
    docs: {
      description: {
        story:
          "All cell variants, plus columns added or removed at runtime via the 'Add Column' button and the X in a dynamic column's header. Each dynamic column gets a stable `crypto.randomUUID()`-based id, not an index, so column identity (sizing, focus, cell keys) survives add and remove without remounting the grid.",
      },
    },
  },
};

// ─── List mode: click selects a row, arrows move it, keys go to onRowKeyDown ──

function RowClickListExample() {
  const data = React.useMemo(() => makeTasks(30), []);
  const [lastKey, setLastKey] = React.useState("none yet");

  const columns = React.useMemo<TaskColumn[]>(
    () => [
      { id: "name", accessorKey: "name", header: "Task", size: 320, meta: { label: "Task", variant: "text" } },
      { id: "status", accessorKey: "status", header: "Status", meta: { label: "Status", variant: "select", options: STATUS_OPTIONS } },
      { id: "assignee", accessorKey: "assignee", header: "Assignee", size: 180, meta: { label: "Assignee", variant: "text" } },
      { id: "dueDate", accessorKey: "dueDate", header: "Due", meta: { label: "Due", variant: "date" } },
    ],
    [],
  );

  const { table, ...gridProps } = useDataGrid<Task>({
    data,
    columns,
    readOnly: true,
    getRowId: (row) => row.id,
    enableRowClickSelection: true,
    onRowKeyDown: (event, row: Task) => {
      if (event.key === "Enter" || event.key === "Delete") {
        event.preventDefault();
        setLastKey(`${event.key} on "${row.name}"`);
      }
    },
  });

  const selectedCount = Object.keys(useDataGridRowSelection(table)).length;

  return (
    <div className="space-y-3 p-5">
      <p className="text-sm text-muted-foreground" data-testid="selected-count">
        Selected rows: {selectedCount}
      </p>
      <button type="button" data-testid="outside" className="rounded-md border px-3 py-1 text-sm" disabled={selectedCount === 0}>
        Acts on the selected row
      </button>
      <p className="text-sm text-muted-foreground">
        Click a row, then use Up/Down. Enter and Delete reach <code>onRowKeyDown</code>. Last: {lastKey}
      </p>
      <DataGrid table={table} {...gridProps} height={460} stretchColumns />
    </div>
  );
}

export const RowClickList: Story = { render: () => <RowClickListExample /> };

// ─── Separator rows ───────────────────────────────────────────────────────────

type GroupRow =
  | { kind: "row"; id: string; item: string; qty: number }
  | { kind: "separator"; id: string; title: string };

const isGroupSeparator = (row: GroupRow) => row.kind === "separator";

function SeparatorRowsExample() {
  const [data, setData] = React.useState<GroupRow[]>(() => [
    { kind: "separator", id: "s1", title: "Warp yarn" },
    { kind: "row", id: "r1", item: "30s cotton", qty: 120 },
    { kind: "row", id: "r2", item: "40s cotton", qty: 80 },
    { kind: "separator", id: "s2", title: "Weft yarn" },
    { kind: "row", id: "r3", item: "20s polyester", qty: 200 },
    { kind: "row", id: "r4", item: "20s viscose", qty: 60 },
  ]);

  const columns = React.useMemo<ColumnDef<DataGridFeatures, GroupRow>[]>(
    () => [
      { id: "item", accessorFn: (row) => (row.kind === "row" ? row.item : ""), header: "Item", size: 260, meta: { label: "Item", variant: "text" } },
      { id: "qty", accessorFn: (row) => (row.kind === "row" ? row.qty : null), header: "Qty (kg)", meta: { label: "Qty", variant: "number", min: 0 } },
    ],
    [],
  );

  const { table, ...gridProps } = useDataGrid<GroupRow>({
    data,
    columns,
    onDataChange: setData,
    getRowId: (row) => row.id,
    isSeparatorRow: isGroupSeparator,
  });

  return (
    <div className="space-y-3 p-5">
      <p className="text-sm text-muted-foreground">Arrow keys skip the separator rows.</p>
      <DataGrid
        table={table}
        {...gridProps}
        height={360}
        getSeparatorTitle={(row) => (row.kind === "separator" ? row.title : null)}
      />
    </div>
  );
}

export const SeparatorRows: Story = { render: () => <SeparatorRowsExample /> };

// ─── Column filters (read-only) + loading ────────────────────────────────────────────────────

function ColumnFiltersExample() {
  const data = React.useMemo(() => makeTasks(60), []);
  const [loading, setLoading] = React.useState(false);

  const columns = React.useMemo<TaskColumn[]>(
    () => [
      { id: "name", accessorKey: "name", header: "Task", enableSorting: true, size: 300, meta: { label: "Task", variant: "text" } },
      { id: "status", accessorKey: "status", header: "Status", enableSorting: true, meta: { label: "Status", variant: "select", options: STATUS_OPTIONS } },
      { id: "priority", accessorKey: "priority", header: "Priority", enableSorting: true, meta: { label: "Priority", variant: "select", options: PRIORITY_OPTIONS, filterVariant: "multi-select" } },
      { id: "assignee", accessorKey: "assignee", header: "Assignee", enableSorting: true, size: 200, meta: { label: "Assignee", variant: "combobox", options: ASSIGNEE_OPTIONS, filterVariant: "select" } },
      { id: "dueDate", accessorKey: "dueDate", header: "Due", enableSorting: true, meta: { label: "Due", variant: "date" } },
      { id: "estimate", accessorKey: "estimate", header: "Est. (h)", enableSorting: true, size: 110, meta: { label: "Estimate", variant: "number" } },
      { id: "done", accessorKey: "done", header: "Done", enableSorting: true, size: 90, meta: { label: "Done", variant: "boolean" } },
    ],
    [],
  );

  const { table, ...gridProps } = useDataGrid<Task>({
    data,
    columns,
    readOnly: true,
    getRowId: (row) => row.id,
    initialState: {
      columnFilters: [{ id: "priority", value: PRIORITY_OPTIONS.slice(0, 2).map((option) => option.value) }],
    },
  });

  function simulateLoad() {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  }

  return (
    <div className="space-y-3 p-5">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          Read-only grid. Status, Priority and Done get dropdowns by default, Assignee opts in with filterVariant: "select", Priority is a multi-select starting with two options chosen, the rest are text boxes.
        </span>
        <button type="button" className="rounded-md border px-3 py-1 text-sm" onClick={simulateLoad}>
          Simulate loading
        </button>
      </div>
      <DataGrid table={table} {...gridProps} height={460} loading={loading} showColumnFilters />
    </div>
  );
}

export const ColumnFilters: Story = { render: () => <ColumnFiltersExample /> };

// ─── 10,000 rows ──────────────────────────────────────────────────────────────

const ROW_HEIGHT_OPTIONS = [
  { value: "short", label: "Short (1 line)" },
  { value: "medium", label: "Medium (2 lines)" },
  { value: "tall", label: "Tall (3 lines)" },
  { value: "extra-tall", label: "Extra tall (4 lines)" },
];

function TenThousandRowsExample() {
  const data = React.useMemo(() => makeTasks(10_000), []);

  const columns = React.useMemo<TaskColumn[]>(
    () => [
      { id: "id", accessorKey: "id", header: "#", enableSorting: true, size: 80, enableCellEditing: false, meta: { label: "#", variant: "text" } },
      { id: "name", accessorKey: "name", header: "Task", enableSorting: true, size: 320, meta: { label: "Task", variant: "long-text", totalLabel: "All shown tasks" } },
      { id: "status", accessorKey: "status", header: "Status", enableSorting: true, meta: { label: "Status", variant: "select", options: STATUS_OPTIONS } },
      { id: "priority", accessorKey: "priority", header: "Priority", enableSorting: true, meta: { label: "Priority", variant: "select", options: PRIORITY_OPTIONS } },
      { id: "assignee", accessorKey: "assignee", header: "Assignee", enableSorting: true, size: 180, meta: { label: "Assignee", variant: "combobox", options: ASSIGNEE_OPTIONS } },
      { id: "dueDate", accessorKey: "dueDate", header: "Due", enableSorting: true, meta: { label: "Due", variant: "date" } },
      { id: "estimate", accessorKey: "estimate", header: "Est. (h)", enableSorting: true, size: 110, meta: { label: "Estimate", variant: "number", total: (row: Task) => row.estimate } },
      { id: "done", accessorKey: "done", header: "Done", enableSorting: true, size: 90, meta: { label: "Done", variant: "boolean", total: (row: Task) => (row.done ? 1 : 0) } },
    ],
    [],
  );

  const { table, ...gridProps } = useDataGrid<Task>({
    data,
    columns,
    readOnly: true,
    getRowId: (row) => row.id,
    enableSearch: true,
  });

  return (
    <div className="space-y-3 p-5">
      <div className="flex items-center gap-3">
        <table.Subscribe selector={(state) => state.rowHeight}>
          {(rowHeight) => (
            <SimpleSelect
              options={ROW_HEIGHT_OPTIONS}
              value={rowHeight}
              onValueChange={(next) => table.setRowHeight(next as RowHeightValue)}
              size="sm"
              className="w-40"
              placeholder="Row size"
            />
          )}
        </table.Subscribe>
        <span className="text-sm text-muted-foreground">
          {data.length.toLocaleString()} rows, virtualized and read-only. Pick a row size, filter any column, sort, or Ctrl+F to search.
        </span>
      </div>
      <DataGrid table={table} {...gridProps} height={560} showColumnFilters />
    </div>
  );
}

export const TenThousandRows: Story = { render: () => <TenThousandRowsExample /> };
