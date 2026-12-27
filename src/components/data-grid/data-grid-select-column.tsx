import { Subscribe, type ColumnDef, type RowData } from "@tanstack/react-table";

import type { DataGridFeatures } from "../../lib/data-grid-features";

import { Checkbox } from "./ui/checkbox";

/** The column `useDataGrid({ rowCheckboxes: true })` puts first: a box per row and one for all the filtered rows. */
export function getSelectColumn<TData extends RowData>(): ColumnDef<DataGridFeatures, TData> {
  return {
    id: "select",
    header: ({ table }) => (
      // Which rows "all" means depends on the filters, so both redraw the box.
      <Subscribe source={table.atoms.columnFilters}>
        {() => (
          <Subscribe source={table.atoms.rowSelection}>
            {() => (
              <div className="flex size-full items-center justify-center">
                <Checkbox
                  aria-label="Select all rows"
                  checked={table.getIsAllRowsSelected()}
                  indeterminate={!table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()}
                  onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
                />
              </div>
            )}
          </Subscribe>
        )}
      </Subscribe>
    ),
    cell: ({ row }) => (
      <div className="flex size-full items-center justify-center">
        <Checkbox
          aria-label={`Select row ${row.index + 1}`}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
          onClick={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
        />
      </div>
    ),
    size: 40,
    minSize: 40,
    enableResizing: false,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
  };
}
