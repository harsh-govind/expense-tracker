import type { ChartTableProps } from "@/types/analytics/analytics.types";

export function ChartTable({ columns, rows }: ChartTableProps) {
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit text-[13px] text-subtle underline underline-offset-4">
        Show as table
      </summary>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-left text-subtle">
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`py-1 font-medium ${index ? "text-right" : ""}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((cell, index) => (
                <td
                  key={columns[index]}
                  className={`py-1.5 ${index ? "text-right tabular-nums" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
